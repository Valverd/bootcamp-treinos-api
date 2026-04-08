import { ForbiddenError, NotFoundError } from "../errors/index.js";
import { prisma } from "../lib/db.js";
import { WeekDay } from "../generated/prisma/client.js";

interface InputDto {
  userId: string;
  workoutPlanId: string;
}

interface WorkoutDaySummary {
  id: string;
  weekDay: WeekDay;
  name: string;
  isRest: boolean;
  coverImageUrl?: string;
  estimatedDurationInSeconds: number;
  exercisesCount: number;
}

export interface OutputDto {
  id: string;
  name: string;
  workoutDays: WorkoutDaySummary[];
}

export class GetWorkoutPlanById {
  async execute(dto: InputDto): Promise<OutputDto> {
    // Find workout plan and verify ownership
    const workoutPlan = await prisma.workoutPlan.findUnique({
      where: { id: dto.workoutPlanId },
      include: {
        workoutDays: {
          include: {
            _count: {
              select: {
                workoutExercises: true,
              },
            },
          },
        },
      },
    });

    if (!workoutPlan) {
      throw new NotFoundError("Workout plan not found");
    }

    // Verify ownership
    if (workoutPlan.userId !== dto.userId) {
      throw new ForbiddenError("Only the owner can view this workout plan");
    }

    return {
      id: workoutPlan.id,
      name: workoutPlan.name,
      workoutDays: workoutPlan.workoutDays.map((day) => ({
        id: day.id,
        weekDay: day.weekDay,
        name: day.name,
        isRest: day.isRest,
        coverImageUrl: day.coverImageUrl ?? undefined,
        estimatedDurationInSeconds: day.estimatedDurationInSeconds,
        exercisesCount: day._count.workoutExercises,
      })),
    };
  }
}
