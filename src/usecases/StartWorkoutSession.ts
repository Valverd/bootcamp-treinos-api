import { ForbiddenError, NotFoundError, WorkoutPlanNotActiveError, WorkoutSessionAlreadyStartedError } from "../errors/index.js";
import { prisma } from "../lib/db.js";

interface InputDto {
  userId: string;
  workoutPlanId: string;
  workoutDayId: string;
}

export interface OutputDto {
  userWorkoutSessionId: string;
}

export class StartWorkoutSession {
  async execute(dto: InputDto): Promise<OutputDto> {
    // Find workout plan and verify ownership
    const workoutPlan = await prisma.workoutPlan.findUnique({
      where: { id: dto.workoutPlanId },
      include: { workoutDays: true },
    });

    if (!workoutPlan) {
      throw new NotFoundError("Workout plan not found");
    }

    // Verify ownership
    if (workoutPlan.userId !== dto.userId) {
      throw new ForbiddenError("Only the owner can start a workout session");
    }

    // Check if workout plan is active
    if (!workoutPlan.isActive) {
      throw new WorkoutPlanNotActiveError();
    }

    // Verify workout day exists and belongs to this plan
    const workoutDay = workoutPlan.workoutDays.find(day => day.id === dto.workoutDayId);
    if (!workoutDay) {
      throw new NotFoundError("Workout day not found");
    }

    // Check if there's already an active session for this day
    const existingSession = await prisma.workoutSession.findFirst({
      where: {
        workoutDayId: dto.workoutDayId,
        startedAt: { not: null },
        completedAt: null,
      },
    });

    if (existingSession) {
      throw new WorkoutSessionAlreadyStartedError();
    }

    // Create the workout session
    // Calculate order based on existing sessions
    const existingSessionsCount = await prisma.workoutSession.count({
      where: { workoutDayId: dto.workoutDayId },
    });

    const session = await prisma.workoutSession.create({
      data: {
        name: `Session ${existingSessionsCount + 1}`,
        workoutDayId: dto.workoutDayId,
        order: existingSessionsCount + 1,
        startedAt: new Date(),
      },
    });

    return {
      userWorkoutSessionId: session.id,
    };
  }
}
