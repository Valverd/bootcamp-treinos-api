import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

import { prisma } from "../lib/db.js";
import { WeekDay } from "../generated/prisma/client.js";
import { InputDto, OutputDto, ConsistencyDay } from "../types/GetStats.types.js";

// Extend dayjs with UTC plugin
dayjs.extend(utc);

export class GetStats {
  async execute(dto: InputDto): Promise<OutputDto> {
    const fromDate = dayjs.utc(dto.from).startOf("day");
    const toDate = dayjs.utc(dto.to).endOf("day");

    // Find all workout plans for this user
    const userWorkoutPlans = await prisma.workoutPlan.findMany({
      where: {
        userId: dto.userId,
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

    // Get all sessions in the date range
    const sessions = await prisma.workoutSession.findMany({
      where: {
        workoutDayId: { in: workoutDayIds },
        startedAt: {
          gte: fromDate.toDate(),
          lte: toDate.toDate(),
        },
      },
    });

    // Calculate completed workouts count
    const completedSessions = sessions.filter((s) => s.completedAt);
    const completedWorkoutsCount = completedSessions.length;

    // Calculate conclusion rate
    const totalSessions = sessions.length;
    const conclusionRate =
      totalSessions > 0 ? completedWorkoutsCount / totalSessions : 0;

    // Calculate total time in seconds
    let totalTimeInSeconds = 0;
    for (const session of completedSessions) {
      if (session.startedAt && session.completedAt) {
        const duration = dayjs(session.completedAt).diff(
          dayjs(session.startedAt),
          "second",
        );
        totalTimeInSeconds += duration;
      }
    }

    // Build consistencyByDay - only days with sessions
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

    // Calculate workout streak
    const workoutStreak = await this.calculateWorkoutStreak(
      dto.userId,
      workoutPlanIds,
    );

    return {
      workoutStreak,
      consistencyByDay,
      completedWorkoutsCount,
      conclusionRate,
      totalTimeInSeconds,
    };
  }

  private async calculateWorkoutStreak(
    userId: string,
    workoutPlanIds: string[],
  ): Promise<number> {
    // Get all workout days for these plans with their weekDay
    const workoutDays = await prisma.workoutDay.findMany({
      where: {
        workoutPlanId: { in: workoutPlanIds },
      },
      select: {
        id: true,
        weekDay: true,
      },
    });

    const workoutDayIds = workoutDays.map((day) => day.id);
    const planWeekDays = new Set(workoutDays.map((d) => d.weekDay));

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
}
