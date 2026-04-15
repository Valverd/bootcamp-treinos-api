export interface InputDto {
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
