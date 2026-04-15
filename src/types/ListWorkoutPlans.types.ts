import { WeekDay } from "../generated/prisma/enums.js";

export interface InputDto {
  userId: string;
  active?: boolean;
}

export interface WorkoutExerciseSummary {
  id: string;
  name: string;
  order: number;
  sets: number;
  reps: number;
  restTimeInSeconds: number;
}

export interface WorkoutDaySummary {
  id: string;
  name: string;
  isRest: boolean;
  weekDay: WeekDay;
  estimatedDurationInSeconds: number;
  coverImageUrl: string | null;
  workoutExercises: WorkoutExerciseSummary[];
}

export interface WorkoutPlanSummary {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  workoutDaysCount: number;
  workoutDays: WorkoutDaySummary[];
}

export interface OutputDto {
  workoutPlans: WorkoutPlanSummary[];
}
