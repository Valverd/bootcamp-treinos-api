export interface InputDto {
  userId: string;
  from: string;
  to: string;
}

export interface ConsistencyDay {
  workoutDayCompleted: boolean;
  workoutDayStarted: boolean;
}

export interface OutputDto {
  workoutStreak: number;
  consistencyByDay: {
    [key: string]: ConsistencyDay;
  };
  completedWorkoutsCount: number;
  conclusionRate: number;
  totalTimeInSeconds: number;
}
