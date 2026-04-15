import { FastifyInstance } from "fastify/types/instance.js";
import {
  ForbiddenError,
  NotFoundError,
  WorkoutPlanNotActiveError,
  WorkoutSessionAlreadyStartedError,
} from "../errors/index.js";
import { CreateWorkoutPlan } from "../usecases/CreateWorkoutPlan.js";
import { OutputDto as CreateWorkoutPlanOutputDto } from "../types/CreateWorkoutPlan.types.js";
import { StartWorkoutSession } from "../usecases/StartWorkoutSession.js";
import { UpdateWorkoutSession } from "../usecases/UpdateWorkoutSession.js";
import { GetWorkoutPlanById } from "../usecases/GetWorkoutPlanById.js";
import { GetWorkoutDayById } from "../usecases/GetWorkoutDayById.js";
import { ListWorkoutPlans } from "../usecases/ListWorkoutPlans.js";
import {
  ErrorSchema,
  StartWorkoutSessionParamsSchema,
  StartWorkoutSessionResponseSchema,
  UpdateWorkoutSessionParamsSchema,
  UpdateWorkoutSessionBodySchema,
  UpdateWorkoutSessionResponseSchema,
  WorkoutPlanCreateSchema,
  WorkoutPlanSchema,
  GetWorkoutPlanByIdParamsSchema,
  GetWorkoutPlanByIdResponseSchema,
  GetWorkoutDayByIdParamsSchema,
  GetWorkoutDayByIdResponseSchema,
  ListWorkoutPlansQuerySchema,
  ListWorkoutPlansResponseSchema,
} from "../schemas/index.js";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export const workoutPlanRoutes = async (fastify: FastifyInstance) => {
  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "GET",
    url: "/",
    schema: {
      tags: ["Workout Plan"],
      summary: "List workout plans",
      description:
        "Returns a list of workout plans for the authenticated user. Optionally filter by active status using the 'active' query parameter.",
      querystring: ListWorkoutPlansQuerySchema,
      response: {
        200: ListWorkoutPlansResponseSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const listWorkoutPlans = new ListWorkoutPlans();
        const result = await listWorkoutPlans.execute({
          userId: session.user.id,
          active: request.query.active,
        });

        return reply.status(200).send({
          workoutPlans: result.workoutPlans.map((plan) => ({
            id: plan.id,
            name: plan.name,
            description: plan.description,
            isActive: plan.isActive,
            createdAt: plan.createdAt.toISOString(),
            updatedAt: plan.updatedAt.toISOString(),
            workoutDaysCount: plan.workoutDaysCount,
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
        });
      } catch (error) {
        fastify.log.error("Error listing workout plans:", error as undefined);
        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });

  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "POST",
    url: "/create",
    schema: {
      tags: ["Workout Plan"],
      summary: "Create a new workout plan",
      description:
        "Create a new workout plan. The user must be authenticated to create a workout plan.",
      body: WorkoutPlanCreateSchema,
      response: {
        201: WorkoutPlanSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        404: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const createWorkoutPlan = new CreateWorkoutPlan();
        const result: CreateWorkoutPlanOutputDto = await createWorkoutPlan.execute({
          userId: session.user.id,
          name: request.body.name,
          workoutDays: request.body.workoutDays,
        });

        return reply.status(201).send(result);
      } catch (error) {
        fastify.log.error("Error creating workout plan:", error as undefined);
        if (error instanceof NotFoundError) {
          return reply.status(404).send({
            error: error.message,
            code: "NOT_FOUND",
          });
        }
        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });

  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "POST",
    url: "/:workoutPlanId/days/:workoutDayId/sessions",
    schema: {
      tags: ["Workout Plan"],
      summary: "Start a workout session for a specific workout day",
      description:
        "Start a workout session for a specific workout day. The user must be authenticated and have the necessary permissions to start a session.",
      params: StartWorkoutSessionParamsSchema,
      response: {
        201: StartWorkoutSessionResponseSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
        409: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const startWorkoutSession = new StartWorkoutSession();
        const result = await startWorkoutSession.execute({
          userId: session.user.id,
          workoutPlanId: request.params.workoutPlanId,
          workoutDayId: request.params.workoutDayId,
        });

        return reply.status(201).send(result);
      } catch (error) {
        fastify.log.error(
          "Error starting workout session:",
          error as undefined,
        );

        if (error instanceof NotFoundError) {
          return reply.status(404).send({
            error: error.message,
            code: "NOT_FOUND",
          });
        }

        if (error instanceof ForbiddenError) {
          return reply.status(403).send({
            error: error.message,
            code: "FORBIDDEN",
          });
        }

        if (error instanceof WorkoutPlanNotActiveError) {
          return reply.status(409).send({
            error: error.message,
            code: "WORKOUT_PLAN_NOT_ACTIVE",
          });
        }

        if (error instanceof WorkoutSessionAlreadyStartedError) {
          return reply.status(409).send({
            error: error.message,
            code: "WORKOUT_SESSION_ALREADY_STARTED",
          });
        }

        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });

  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "PATCH",
    url: "/:workoutPlanId/days/:workoutDayId/sessions/:sessionId",
    schema: {
      tags: ["Workout Plan"],
      summary: "Update a workout session",
      description:
        "Update a workout session (e.g., mark as completed). The user must be authenticated and be the owner of the workout plan.",
      params: UpdateWorkoutSessionParamsSchema,
      body: UpdateWorkoutSessionBodySchema,
      response: {
        200: UpdateWorkoutSessionResponseSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const updateWorkoutSession = new UpdateWorkoutSession();
        const result = await updateWorkoutSession.execute({
          userId: session.user.id,
          workoutPlanId: request.params.workoutPlanId,
          workoutDayId: request.params.workoutDayId,
          sessionId: request.params.sessionId,
          completedAt: new Date(request.body.completedAt),
        });

        return reply.status(200).send({
          id: result.id,
          completedAt: result.completedAt.toISOString(),
          startedAt: result.startedAt.toISOString(),
        });
      } catch (error) {
        fastify.log.error(
          "Error updating workout session:",
          error as undefined,
        );

        if (error instanceof NotFoundError) {
          return reply.status(404).send({
            error: error.message,
            code: "NOT_FOUND",
          });
        }

        if (error instanceof ForbiddenError) {
          return reply.status(403).send({
            error: error.message,
            code: "FORBIDDEN",
          });
        }

        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });

  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "GET",
    url: "/:id",
    schema: {
      tags: ["Workout Plan"],
      summary: "Get workout plan by ID",
      description:
        "Returns a specific workout plan with its workout days summary (without exercises details). The user must be authenticated and be the owner of the workout plan.",
      params: GetWorkoutPlanByIdParamsSchema,
      response: {
        200: GetWorkoutPlanByIdResponseSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const getWorkoutPlanById = new GetWorkoutPlanById();
        const result = await getWorkoutPlanById.execute({
          userId: session.user.id,
          workoutPlanId: request.params.id,
        });

        return reply.status(200).send(result);
      } catch (error) {
        fastify.log.error("Error getting workout plan:", error as undefined);

        if (error instanceof NotFoundError) {
          return reply.status(404).send({
            error: error.message,
            code: "NOT_FOUND",
          });
        }

        if (error instanceof ForbiddenError) {
          return reply.status(403).send({
            error: error.message,
            code: "FORBIDDEN",
          });
        }

        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });

  fastify.withTypeProvider<ZodTypeProvider>().route({
    method: "GET",
    url: "/:id/days/:dayId",
    schema: {
      tags: ["Workout Plan"],
      summary: "Get workout day by ID",
      description:
        "Returns a specific workout day with its exercises and workout sessions. The user must be authenticated and be the owner of the workout plan.",
      params: GetWorkoutDayByIdParamsSchema,
      response: {
        200: GetWorkoutDayByIdResponseSchema,
        400: ErrorSchema,
        401: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
        500: ErrorSchema,
      },
    },

    handler: async (request, reply) => {
      try {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          return reply.status(401).send({
            error: "Unauthorized",
            code: "UNAUTHORIZED",
          });
        }

        const getWorkoutDayById = new GetWorkoutDayById();
        const result = await getWorkoutDayById.execute({
          userId: session.user.id,
          workoutPlanId: request.params.id,
          workoutDayId: request.params.dayId,
        });

        // Format dates to YYYY-MM-DD for response
        return reply.status(200).send({
          id: result.id,
          name: result.name,
          isRest: result.isRest,
          coverImageUrl: result.coverImageUrl,
          estimatedDurationInSeconds: result.estimatedDurationInSeconds,
          exercises: result.exercises,
          weekDay: result.weekDay,
          sessions: result.sessions.map((s) => ({
            id: s.id,
            workoutDayId: s.workoutDayId,
            startedAt: s.startedAt
              ? s.startedAt.toISOString().split("T")[0]
              : undefined,
            completedAt: s.completedAt
              ? s.completedAt.toISOString().split("T")[0]
              : undefined,
          })),
        });
      } catch (error) {
        fastify.log.error("Error getting workout day:", error as undefined);

        if (error instanceof NotFoundError) {
          return reply.status(404).send({
            error: error.message,
            code: "NOT_FOUND",
          });
        }

        if (error instanceof ForbiddenError) {
          return reply.status(403).send({
            error: error.message,
            code: "FORBIDDEN",
          });
        }

        return reply.status(500).send({
          error: "Internal server error",
          code: "INTERNAL_SERVER_ERROR",
        });
      }
    },
  });
};
