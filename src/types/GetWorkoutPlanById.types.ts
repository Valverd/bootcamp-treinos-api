import { WeekDay } from "../generated/prisma/client.js";

export interface InputDto {
  userId: string;
  workoutPlanId: string;
}

export interface WorkoutDaySummary {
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
