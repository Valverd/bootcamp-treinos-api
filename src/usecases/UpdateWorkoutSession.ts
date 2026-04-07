import { ForbiddenError, NotFoundError } from "../errors/index.js";
import { prisma } from "../lib/db.js";

interface InputDto {
  userId: string;
  workoutPlanId: string;
  workoutDayId: string;
  sessionId: string;
  completedAt: Date;
}

export interface OutputDto {
  id: string;
  completedAt: Date;
  startedAt: Date;
}

export class UpdateWorkoutSession {
  async execute(dto: InputDto): Promise<OutputDto> {
    // Find workout plan and verify ownership
    const workoutPlan = await prisma.workoutPlan.findUnique({
      where: { id: dto.workoutPlanId },
    });

    if (!workoutPlan) {
      throw new NotFoundError("Workout plan not found");
    }

    // Verify ownership
    if (workoutPlan.userId !== dto.userId) {
      throw new ForbiddenError("Only the owner can update a workout session");
    }

    // Verify workout day exists and belongs to this plan
    const workoutDay = await prisma.workoutDay.findFirst({
      where: {
        id: dto.workoutDayId,
        workoutPlanId: dto.workoutPlanId,
      },
    });

    if (!workoutDay) {
      throw new NotFoundError("Workout day not found");
    }

    // Verify session exists and belongs to this day
    const session = await prisma.workoutSession.findFirst({
      where: {
        id: dto.sessionId,
        workoutDayId: dto.workoutDayId,
      },
    });

    if (!session) {
      throw new NotFoundError("Workout session not found");
    }

    if (session.completedAt) {
      throw new ForbiddenError("Cannot update a session that is already completed");
    }

    // Update the session
    const updatedSession = await prisma.workoutSession.update({
      where: { id: dto.sessionId },
      data: {
        completedAt: dto.completedAt,
      },
    });

    return {
      id: updatedSession.id,
      completedAt: updatedSession.completedAt!,
      startedAt: updatedSession.startedAt!,
    };
  }
}
