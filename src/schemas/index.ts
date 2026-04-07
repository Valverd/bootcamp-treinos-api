import { z } from "zod";

import { WeekDay } from "../generated/prisma/browser.js";

export const ErrorSchema = z.object({
  error: z.string(),
  code: z.string(),
});

export const WorkoutPlanSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  workoutDays: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      weekDay: z.enum(WeekDay),
      isRest: z.boolean(),
      estimatedDurationInSeconds: z.number(),
      workoutExercises: z.array(
        z.object({
          id: z.string(),
          order: z.number(),
          name: z.string(),
          sets: z.number(),
          reps: z.number(),
          restTimeInSeconds: z.number(),
        }),
      ),
    }),
  ),
});

export const WorkoutExerciseCreateSchema = z.object({
  order: z.number(),
  name: z.string(),
  sets: z.number(),
  reps: z.number(),
  restTimeInSeconds: z.number(),
});

export const WorkoutDayCreateSchema = z.object({
  name: z.string(),
  weekDay: z.enum(WeekDay),
  isRest: z.boolean(),
  coverImageUrl: z.string().optional(),
  estimatedDurationInSeconds: z.number(),
  workoutExercises: z.array(WorkoutExerciseCreateSchema),
});

export const WorkoutPlanCreateSchema = z.object({
  name: z.string(),
  workoutDays: z.array(WorkoutDayCreateSchema),
});

// Schemas para Workout Session
export const StartWorkoutSessionParamsSchema = z.object({
  workoutPlanId: z.string().uuid(),
  workoutDayId: z.string().uuid(),
});

export const StartWorkoutSessionResponseSchema = z.object({
  userWorkoutSessionId: z.string().uuid(),
});

// Schemas para Update Workout Session
export const UpdateWorkoutSessionParamsSchema = z.object({
  workoutPlanId: z.string().uuid(),
  workoutDayId: z.string().uuid(),
  sessionId: z.string().uuid(),
});

export const UpdateWorkoutSessionBodySchema = z.object({
  completedAt: z.string().datetime(),
});

export const UpdateWorkoutSessionResponseSchema = z.object({
  id: z.string().uuid(),
  completedAt: z.string().datetime(),
  startedAt: z.string().datetime(),
});

// Schemas for Get Home Data
export const GetHomeDataParamsSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
});

export const ConsistencyDaySchema = z.object({
  workoutDayCompleted: z.boolean(),
  workoutDayStarted: z.boolean(),
});

export const TodayWorkoutDaySchema = z.object({
  workoutPlanId: z.string().uuid(),
  id: z.string().uuid(),
  name: z.string(),
  isRest: z.boolean(),
  weekDay: z.enum(WeekDay),
  estimatedDurationInSeconds: z.number(),
  coverImageUrl: z.string().optional(),
  exercisesCount: z.number(),
});

export const GetHomeDataResponseSchema = z.object({
  activeWorkoutPlanId: z.string().uuid(),
  todayWorkoutDay: TodayWorkoutDaySchema,
  workoutStreak: z.number(),
  consistencyByDay: z.record(z.string(), ConsistencyDaySchema),
});
