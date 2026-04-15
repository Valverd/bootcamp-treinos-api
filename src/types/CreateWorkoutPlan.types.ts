import { WeekDay } from "../generated/prisma/enums.js";

export interface WorkoutExerciseInput {
  name: string;
  order: number;
  sets: number;
  reps: number;
  restTimeInSeconds: number;
}

export interface WorkoutDayInput {
  name: string;
  weekDay: WeekDay;
  estimatedDurationInSeconds: number;
  isRest: boolean;
  coverImageUrl?: string;
  workoutExercises: WorkoutExerciseInput[];
}

export interface InputDto {
  userId: string;
  name: string;
  description?: string;
  isActive?: boolean;
  workoutDays: WorkoutDayInput[];
}

export interface WorkoutExerciseOutput {
  id: string;
  name: string;
  order: number;
  sets: number;
  reps: number;
  restTimeInSeconds: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkoutDayOutput {
  id: string;
  name: string;
  weekDay: WeekDay;
  estimatedDurationInSeconds: number;
  isRest: boolean;
  coverImageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  workoutExercises: WorkoutExerciseOutput[];
}

export interface OutputDto {
  id: string;
  name: string;
  description: string | null;
  userId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  workoutDays: WorkoutDayOutput[];
}
