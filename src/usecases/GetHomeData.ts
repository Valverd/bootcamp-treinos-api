import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

import { ForbiddenError, NotFoundError } from "../errors/index.js";
import { prisma } from "../lib/db.js";
import { WeekDay } from "../generated/prisma/client.js";

// Extend dayjs with UTC plugin
dayjs.extend(utc);

interface InputDto {
  userId: string;
  date: string; // YYYY-MM-DD
}

interface ConsistencyDay {
  workoutDayCompleted: boolean;
  workoutDayStarted: boolean;
}

interface TodayWorkoutDay {
  workoutPlanId: string;
  id: string;
  name: string;
  isRest: boolean;
  weekDay: WeekDay;
  estimatedDurationInSeconds: number;
  coverImageUrl?: string;
  exercisesCount: number;
}

export interface OutputDto {
  activeWorkoutPlanId: string;
  todayWorkoutDay: TodayWorkoutDay;
  workoutStreak: number;
  consistencyByDay: {
    [key: string]: ConsistencyDay;
  };
}

export class GetHomeData {
  async execute(dto: InputDto): Promise<OutputDto> {
    const targetDate = dayjs.utc(dto.date).startOf("day");
    const weekStart = targetDate.startOf("week"); // Sunday 00:00:00 UTC
    const weekEnd = targetDate.endOf("week"); // Saturday 23:59:59 UTC

    // Find active workout plan for the user and verify ownership
    const activeWorkoutPlan = await prisma.workoutPlan.findFirst({
      where: {
        userId: dto.userId,
        isActive: true,
      },
      include: {
        workoutDays: {
          include: {
            workoutExercises: true,
          },
        },
      },
    });

    if (!activeWorkoutPlan) {
      throw new NotFoundError("No active workout plan found");
    }

    // Verify ownership (double-check even though we filtered by userId)
    if (activeWorkoutPlan.userId !== dto.userId) {
      throw new ForbiddenError("Only the owner can view this home data");
    }

    // Get today's workout day based on the target date
    const targetWeekDay = this.getWeekDayFromDate(targetDate);
    const todayWorkoutDay = activeWorkoutPlan.workoutDays.find(
      (day) => day.weekDay === targetWeekDay,
    );

    if (!todayWorkoutDay) {
      throw new NotFoundError("Workout day not found for the specified date");
    }

    // Calculate workout streak
    const workoutStreak = await this.calculateWorkoutStreak(
      dto.userId,
      activeWorkoutPlan.id,
      activeWorkoutPlan.workoutDays,
    );

    // Get consistency data for the week
    const consistencyByDay = await this.getConsistencyByDay(
      dto.userId,
      weekStart,
      weekEnd,
    );

    // Fill in days with no sessions
    const filledConsistency = this.fillConsistencyDays(
      consistencyByDay,
      weekStart,
      weekEnd,
    );

    return {
      activeWorkoutPlanId: activeWorkoutPlan.id,
      todayWorkoutDay: {
        workoutPlanId: activeWorkoutPlan.id,
        id: todayWorkoutDay.id,
        name: todayWorkoutDay.name,
        isRest: todayWorkoutDay.isRest,
        weekDay: todayWorkoutDay.weekDay,
        estimatedDurationInSeconds: todayWorkoutDay.estimatedDurationInSeconds,
        coverImageUrl: todayWorkoutDay.coverImageUrl ?? undefined,
        exercisesCount: todayWorkoutDay.workoutExercises.length,
      },
      workoutStreak,
      consistencyByDay: filledConsistency,
    };
  }

  private getWeekDayFromDate(date: dayjs.Dayjs): WeekDay {
    const dayMap: { [key: number]: WeekDay } = {
      0: "SUNDAY",
      1: "MONDAY",
      2: "TUESDAY",
      3: "WEDNESDAY",
      4: "THURSDAY",
      5: "FRIDAY",
      6: "SATURDAY",
    };
    return dayMap[date.day()];
  }

  private async calculateWorkoutStreak(
    userId: string,
    workoutPlanId: string,
    workoutDays: { id: string; weekDay: WeekDay }[],
  ): Promise<number> {
    // Get all workout day IDs for this plan
    const workoutDayIds = workoutDays.map((day) => day.id);

    // Get all completed sessions for these workout days
    const sessions = await prisma.workoutSession.findMany({
      where: {
        workoutDayId: { in: workoutDayIds },
        completedAt: { not: null },
      },
      orderBy: {
        completedAt: "desc",
      },
    });

    if (sessions.length === 0) {
      return 0;
    }

    // Group sessions by date (just the date part)
    const sessionsByDate = new Map<string, Date>();
    for (const session of sessions) {
      if (!session.completedAt) continue;
      const dateKey = dayjs.utc(session.completedAt).format("YYYY-MM-DD");
      // Keep the most recent session for each date
      if (!sessionsByDate.has(dateKey)) {
        sessionsByDate.set(dateKey, session.completedAt);
      }
    }

    // Get unique dates with completed sessions, sorted in descending order
    const completedDates = Array.from(sessionsByDate.keys()).sort().reverse();

    if (completedDates.length === 0) {
      return 0;
    }

    // Get workout days for this plan to know which days should have workouts
    const planWorkoutDays = await prisma.workoutDay.findMany({
      where: {
        workoutPlanId: workoutPlanId,
      },
      select: {
        weekDay: true,
      },
    });

    const planWeekDays = new Set(planWorkoutDays.map((d) => d.weekDay));

    // Calculate streak: count consecutive days where the user completed
    // a workout on days that are part of the plan
    let streak = 0;
    let currentDate = dayjs.utc(completedDates[0]);
    const oldestCompletedDate = dayjs.utc(
      completedDates[completedDates.length - 1],
    );

    while (
      currentDate.isAfter(oldestCompletedDate) ||
      currentDate.isSame(oldestCompletedDate)
    ) {
      const dateKey = currentDate.format("YYYY-MM-DD");
      const weekDay = this.getWeekDayFromDate(currentDate);

      // Check if this day is part of the workout plan
      if (planWeekDays.has(weekDay)) {
        if (sessionsByDate.has(dateKey)) {
          streak++;
        } else {
          // Streak is broken - a plan day was missed
          break;
        }
      }

      currentDate = currentDate.subtract(1, "day");
    }

    return streak;
  }

  private async getConsistencyByDay(
    userId: string,
    weekStart: dayjs.Dayjs,
    weekEnd: dayjs.Dayjs,
  ): Promise<{ [key: string]: ConsistencyDay }> {
    // Find all workout plans for this user
    const userWorkoutPlans = await prisma.workoutPlan.findMany({
      where: {
        userId: userId,
      },
      select: {
        id: true,
      },
    });

    const workoutPlanIds = userWorkoutPlans.map((plan) => plan.id);

    // Get all workout days for these plans
    const workoutDays = await prisma.workoutDay.findMany({
      where: {
        workoutPlanId: { in: workoutPlanIds },
      },
      select: {
        id: true,
      },
    });

    const workoutDayIds = workoutDays.map((day) => day.id);

    // Get all sessions in the week range
    const sessions = await prisma.workoutSession.findMany({
      where: {
        workoutDayId: { in: workoutDayIds },
        startedAt: {
          gte: weekStart.toDate(),
          lte: weekEnd.toDate(),
        },
      },
    });

    // Group by date
    const consistencyByDay: { [key: string]: ConsistencyDay } = {};

    for (const session of sessions) {
      if (!session.startedAt) continue;

      const dateKey = dayjs.utc(session.startedAt).format("YYYY-MM-DD");

      if (!consistencyByDay[dateKey]) {
        consistencyByDay[dateKey] = {
          workoutDayCompleted: false,
          workoutDayStarted: false,
        };
      }

      consistencyByDay[dateKey].workoutDayStarted = true;

      if (session.completedAt) {
        consistencyByDay[dateKey].workoutDayCompleted = true;
      }
    }

    return consistencyByDay;
  }

  private fillConsistencyDays(
    consistencyByDay: { [key: string]: ConsistencyDay },
    weekStart: dayjs.Dayjs,
    weekEnd: dayjs.Dayjs,
  ): { [key: string]: ConsistencyDay } {
    const result: { [key: string]: ConsistencyDay } = {};

    // Fill all days from Sunday to Saturday
    let currentDate = weekStart.clone();
    while (
      currentDate.isBefore(weekEnd) ||
      currentDate.isSame(weekEnd, "day")
    ) {
      const dateKey = currentDate.format("YYYY-MM-DD");

      result[dateKey] = consistencyByDay[dateKey] || {
        workoutDayCompleted: false,
        workoutDayStarted: false,
      };

      currentDate = currentDate.add(1, "day");
    }

    return result;
  }
}
