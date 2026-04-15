import { z } from "zod";

import { WeekDay } from "../generated/prisma/browser.js";

export const ErrorSchema = z.object({
  error: z.string().describe("Mensagem de erro"),
  code: z.string().describe("Código do erro"),
});

export const WorkoutPlanSchema = z.object({
  id: z.string().uuid().describe("ID único do plano de treino"),
  name: z.string().describe("Nome do plano de treino"),
  workoutDays: z.array(
    z.object({
      id: z.string().describe("ID único do dia de treino"),
      name: z.string().describe("Nome do dia de treino"),
      weekDay: z.enum(WeekDay).describe("Dia da semana"),
      isRest: z.boolean().describe("Indica se é um dia de descanso"),
      estimatedDurationInSeconds: z
        .number()
        .describe("Duração estimada em segundos"),
      workoutExercises: z.array(
        z.object({
          id: z.string().describe("ID único do exercício"),
          order: z.number().describe("Ordem do exercício na sequência"),
          name: z.string().describe("Nome do exercício"),
          sets: z.number().describe("Número de séries"),
          reps: z.number().describe("Número de repetições"),
          restTimeInSeconds: z.number().describe("Tempo de descanso em segundos"),
        }),
      ),
    }),
  ),
});

export const WorkoutExerciseCreateSchema = z.object({
  order: z.number().describe("Ordem do exercício na sequência"),
  name: z.string().describe("Nome do exercício"),
  sets: z.number().describe("Número de séries"),
  reps: z.number().describe("Número de repetições"),
  restTimeInSeconds: z.number().describe("Tempo de descanso em segundos"),
});

export const WorkoutDayCreateSchema = z.object({
  name: z.string().describe("Nome do dia de treino"),
  weekDay: z.enum(WeekDay).describe("Dia da semana"),
  isRest: z.boolean().describe("Indica se é um dia de descanso"),
  coverImageUrl: z
    .string()
    .optional()
    .describe("URL da imagem de capa do dia"),
  estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos"),
  workoutExercises: z
    .array(WorkoutExerciseCreateSchema)
    .describe("Lista de exercícios do dia"),
});

export const WorkoutPlanCreateSchema = z.object({
  name: z.string().describe("Nome do plano de treino"),
  workoutDays: z
    .array(WorkoutDayCreateSchema)
    .describe("Lista de dias de treino do plano"),
});

// Schemas para Workout Session
export const StartWorkoutSessionParamsSchema = z.object({
  workoutPlanId: z.string().uuid().describe("ID do plano de treino"),
  workoutDayId: z.string().uuid().describe("ID do dia de treino"),
});

export const StartWorkoutSessionResponseSchema = z.object({
  userWorkoutSessionId: z.string().uuid().describe("ID da sessão de treino criada"),
});

// Schemas para Update Workout Session
export const UpdateWorkoutSessionParamsSchema = z.object({
  workoutPlanId: z.string().uuid().describe("ID do plano de treino"),
  workoutDayId: z.string().uuid().describe("ID do dia de treino"),
  sessionId: z.string().uuid().describe("ID da sessão de treino"),
});

export const UpdateWorkoutSessionBodySchema = z.object({
  completedAt: z
    .string()
    .datetime()
    .describe("Data e hora de conclusão em formato ISO 8601"),
});

export const UpdateWorkoutSessionResponseSchema = z.object({
  id: z.string().uuid().describe("ID da sessão de treino"),
  completedAt: z
    .string()
    .datetime()
    .describe("Data e hora de conclusão em formato ISO 8601"),
  startedAt: z
    .string()
    .datetime()
    .describe("Data e hora de início em formato ISO 8601"),
});

// Schemas for Get Home Data
export const GetHomeDataParamsSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .describe("Data no formato YYYY-MM-DD"),
});

export const ConsistencyDaySchema = z.object({
  workoutDayCompleted: z.boolean().describe("Indica se o dia foi completado"),
  workoutDayStarted: z.boolean().describe("Indica se o dia foi iniciado"),
});

export const TodayWorkoutDaySchema = z.object({
  workoutPlanId: z.string().uuid().describe("ID do plano de treino"),
  id: z.string().uuid().describe("ID do dia de treino"),
  name: z.string().describe("Nome do dia de treino"),
  isRest: z.boolean().describe("Indica se é um dia de descanso"),
  weekDay: z.enum(WeekDay).describe("Dia da semana"),
  estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos"),
  coverImageUrl: z
    .string()
    .optional()
    .describe("URL da imagem de capa"),
  exercisesCount: z.number().describe("Quantidade de exercícios"),
});

export const GetHomeDataResponseSchema = z.object({
  activeWorkoutPlanId: z.string().uuid().describe("ID do plano de treino ativo"),
  todayWorkoutDay: TodayWorkoutDaySchema.describe(
    "Informações do dia de treino de hoje",
  ),
  workoutStreak: z.number().describe("Sequência atual de treinos em dias"),
  consistencyByDay: z
    .record(z.string(), ConsistencyDaySchema)
    .describe("Mapa de consistência por data"),
});

// Schemas for Get Workout Plan by ID
export const GetWorkoutPlanByIdParamsSchema = z.object({
  id: z.string().uuid().describe("ID do plano de treino"),
});

export const WorkoutDaySummarySchema = z.object({
  id: z.string().uuid().describe("ID do dia de treino"),
  weekDay: z.enum(WeekDay).describe("Dia da semana"),
  name: z.string().describe("Nome do dia de treino"),
  isRest: z.boolean().describe("Indica se é um dia de descanso"),
  coverImageUrl: z
    .string()
    .optional()
    .describe("URL da imagem de capa"),
  estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos"),
  exercisesCount: z.number().describe("Quantidade de exercícios"),
});

export const GetWorkoutPlanByIdResponseSchema = z.object({
  id: z.string().uuid().describe("ID do plano de treino"),
  name: z.string().describe("Nome do plano de treino"),
  workoutDays: z
    .array(WorkoutDaySummarySchema)
    .describe("Lista de dias de treino do plano"),
});

// Schemas for Get Workout Day by ID
export const GetWorkoutDayByIdParamsSchema = z.object({
  id: z.string().uuid().describe("ID do plano de treino"),
  dayId: z.string().uuid().describe("ID do dia de treino"),
});

export const WorkoutExerciseSchema = z.object({
  id: z.string().uuid().describe("ID do exercício"),
  name: z.string().describe("Nome do exercício"),
  order: z.number().describe("Ordem do exercício na sequência"),
  workoutDayId: z.string().uuid().describe("ID do dia de treino"),
  sets: z.number().describe("Número de séries"),
  reps: z.number().describe("Número de repetições"),
  restTimeInSeconds: z.number().describe("Tempo de descanso em segundos"),
});

export const WorkoutSessionSchema = z.object({
  id: z.string().uuid().describe("ID da sessão de treino"),
  workoutDayId: z.string().uuid().describe("ID do dia de treino"),
  startedAt: z
    .string()
    .datetime()
    .optional()
    .describe("Data e hora de início em formato ISO 8601"),
  completedAt: z
    .string()
    .datetime()
    .optional()
    .describe("Data e hora de conclusão em formato ISO 8601"),
});

export const GetWorkoutDayByIdResponseSchema = z.object({
  id: z.string().uuid().describe("ID do dia de treino"),
  name: z.string().describe("Nome do dia de treino"),
  isRest: z.boolean().describe("Indica se é um dia de descanso"),
  coverImageUrl: z
    .string()
    .optional()
    .describe("URL da imagem de capa"),
  estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos"),
  exercises: z.array(WorkoutExerciseSchema).describe("Lista de exercícios"),
  weekDay: z.enum(WeekDay).describe("Dia da semana"),
  sessions: z
    .array(WorkoutSessionSchema)
    .describe("Lista de sessões de treino"),
});

// Schemas for Get Stats
export const GetStatsQuerySchema = z.object({
  from: z.string().date().describe("Data inicial no formato YYYY-MM-DD"),
  to: z.string().date().describe("Data final no formato YYYY-MM-DD"),
});

export const GetStatsResponseSchema = z.object({
  workoutStreak: z.number().describe("Sequência atual de treinos em dias"),
  consistencyByDay: z
    .record(z.string(), ConsistencyDaySchema)
    .describe("Mapa de consistência por data"),
  completedWorkoutsCount: z.number().describe("Quantidade total de treinos concluídos"),
  conclusionRate: z.number().describe("Taxa de conclusão (0 a 1)"),
  totalTimeInSeconds: z.number().describe("Tempo total de treino em segundos"),
});

// Schemas for List Workout Plans
export const ListWorkoutPlansQuerySchema = z.object({
  active: z.coerce
    .boolean()
    .optional()
    .describe("Filtrar apenas planos ativos"),
});

export const ListWorkoutExerciseSummarySchema = z.object({
  id: z.string().uuid().describe("ID do exercício"),
  name: z.string().describe("Nome do exercício"),
  order: z.number().describe("Ordem do exercício na sequência"),
  sets: z.number().describe("Número de séries"),
  reps: z.number().describe("Número de repetições"),
  restTimeInSeconds: z.number().describe("Tempo de descanso em segundos"),
});

export const ListWorkoutDaySummarySchema = z.object({
  id: z.string().uuid().describe("ID do dia de treino"),
  name: z.string().describe("Nome do dia de treino"),
  isRest: z.boolean().describe("Indica se é um dia de descanso"),
  weekDay: z.enum(WeekDay).describe("Dia da semana"),
  estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos"),
  coverImageUrl: z.string().nullable().describe("URL da imagem de capa"),
  workoutExercises: z
    .array(ListWorkoutExerciseSummarySchema)
    .describe("Lista de exercícios do dia"),
});

export const WorkoutPlanSummarySchema = z.object({
  id: z.string().uuid().describe("ID do plano de treino"),
  name: z.string().describe("Nome do plano de treino"),
  description: z.string().nullable().describe("Descrição do plano"),
  isActive: z.boolean().describe("Indica se o plano está ativo"),
  createdAt: z
    .string()
    .datetime()
    .describe("Data de criação em formato ISO 8601"),
  updatedAt: z
    .string()
    .datetime()
    .describe("Data da última atualização em formato ISO 8601"),
  workoutDaysCount: z.number().describe("Quantidade de dias de treino"),
  workoutDays: z
    .array(ListWorkoutDaySummarySchema)
    .describe("Lista de dias de treino"),
});

export const ListWorkoutPlansResponseSchema = z.object({
  workoutPlans: z
    .array(WorkoutPlanSummarySchema)
    .describe("Lista de planos de treino"),
});
