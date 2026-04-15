import { prisma } from "../lib/db.js";
import { InputDto, OutputDto } from "../types/ListWorkoutPlans.types.js";

export class ListWorkoutPlans {
  async execute(dto: InputDto): Promise<OutputDto> {
    const workoutPlans = await prisma.workoutPlan.findMany({
      where: {
        userId: dto.userId,
        ...(dto.active !== undefined && { isActive: dto.active }),
      },
      include: {
        workoutDays: {
          include: {
            workoutExercises: {
              orderBy: {
                order: "asc",
              },
            },
          },
          orderBy: {
            weekDay: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      workoutPlans: workoutPlans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        isActive: plan.isActive,
        createdAt: plan.createdAt,
        updatedAt: plan.updatedAt,
        workoutDaysCount: plan.workoutDays.length,
        workoutDays: plan.workoutDays.map((day) => ({
          id: day.id,
          name: day.name,
          isRest: day.isRest,
          weekDay: day.weekDay,
          estimatedDurationInSeconds: day.estimatedDurationInSeconds,
          coverImageUrl: day.coverImageUrl,
          workoutExercises: day.workoutExercises.map((exercise) => ({
            id: exercise.id,
            name: exercise.name,
            order: exercise.order,
            sets: exercise.sets,
            reps: exercise.reps,
            restTimeInSeconds: exercise.restTimeInSeconds,
          })),
        })),
      })),
    };
  }
}
