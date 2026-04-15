import { WeekDay } from "../generated/prisma/client.js";

export interface InputDto {
  userId: string;
  workoutPlanId: string;
  workoutDayId: string;
}

export interface WorkoutExerciseDto {
  id: string;
  name: string;
  order: number;
  workoutDayId: string;
  sets: number;
  reps: number;
  restTimeInSeconds: number;
}

export interface WorkoutSessionDto {
  id: string;
  workoutDayId: string;
  startedAt?: Date;
  completedAt?: Date;
}

export interface OutputDto {
  id: string;
  name: string;
  isRest: boolean;
  coverImageUrl?: string;
  estimatedDurationInSeconds: number;
  exercises: WorkoutExerciseDto[];
  weekDay: WeekDay;
  sessions: WorkoutSessionDto[];
}
