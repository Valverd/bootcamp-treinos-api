import { NotFoundError } from "../errors/index.js";
import { WeekDay } from "../generated/prisma/enums.js";
import { prisma } from "../lib/db.js";

interface InputDto {
  userId: string;
  name: string;
  description?: string;
  isActive?: boolean;
  workoutDays: Array<{
    name: string;
    weekDay: WeekDay;
    estimatedDurationInSeconds: number;
    isRest: boolean;
    coverImageUrl?: string;
    workoutExercises: Array<{
      name: string;
      order: number;
      sets: number;
      reps: number;
      restTimeInSeconds: number;
    }>;
  }>;
}

export interface OutputDto {
  id: string;
  name: string;
  description: string | null;
  userId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  workoutDays: Array<{
    id: string;
    name: string;
    weekDay: WeekDay;
    estimatedDurationInSeconds: number;
    isRest: boolean;
    coverImageUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
    workoutExercises: Array<{
      id: string;
      name: string;
      order: number;
      sets: number;
      reps: number;
      restTimeInSeconds: number;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }>;
}

export class CreateWorkoutPlan {
  async execute(dto: InputDto): Promise<OutputDto> {

    const existingworkoutPlan = await prisma.workoutPlan.findFirst({
      where: {
        isActive: true,
      },
    });

    //Transaction = Atomicidade - Todas as operações devem ser realizadas ou nenhuma delas

    return prisma.$transaction(async (tx) => {

      if (existingworkoutPlan) {
        await tx.workoutPlan.update({
          where: {
            id: existingworkoutPlan.id,
          },
          data: {
            isActive: false,
          },
        });
      }

      const workoutPlan = await tx.workoutPlan.create({
        data: {
          name: dto.name,
          description: dto.description,
          userId: dto.userId,
          isActive: dto.isActive ?? true,
          workoutDays: {
            create: dto.workoutDays.map((day) => ({
              name: day.name,
              weekDay: day.weekDay,
              estimatedDurationInSeconds: day.estimatedDurationInSeconds,
              isRest: day.isRest,
              coverImageUrl: day.coverImageUrl,
              workoutExercises: {
                create: day.workoutExercises.map((exercise) => ({
                  name: exercise.name,
                  order: exercise.order,
                  sets: exercise.sets,
                  reps: exercise.reps,
                  restTimeInSeconds: exercise.restTimeInSeconds
                }))
              }
            }))
          }
        }
      });

      const result = await tx.workoutPlan.findUnique({
        where: {
          id: workoutPlan.id,
        },
        include: {
          workoutDays: {
            include: {
              workoutExercises: true,
            }
          }
        }
      });

      if (!result) {
        throw new NotFoundError("Workout plan not found");
      }

      return result
    });
  }
}