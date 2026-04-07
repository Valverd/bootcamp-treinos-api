import { FastifyInstance } from "fastify/types/instance.js";
import {
    ForbiddenError,
    NotFoundError,
    WorkoutPlanNotActiveError,
    WorkoutSessionAlreadyStartedError,
} from "../errors/index.js";
import { CreateWorkoutPlan, OutputDto } from "../usecases/CreateWorkoutPlan.js";
import { StartWorkoutSession } from "../usecases/StartWorkoutSession.js";
import {
    ErrorSchema,
    StartWorkoutSessionParamsSchema,
    StartWorkoutSessionResponseSchema,
    WorkoutPlanCreateSchema,
    WorkoutPlanSchema,
} from "../schemas/index.js";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export const workoutPlanRoutes = async (fastify: FastifyInstance) => {
    fastify.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/create",
        schema: {
            tags: ["Workout Plan"],
            summary: "Create a new workout plan",
            description: "Create a new workout plan. The user must be authenticated to create a workout plan.",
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
                })

                if (!session) {
                    return reply.status(401).send({
                        error: "Unauthorized",
                        code: "UNAUTHORIZED",
                    });
                }

                const createWorkoutPlan = new CreateWorkoutPlan();
                const result: OutputDto = await createWorkoutPlan.execute({
                    userId: session.user.id,
                    name: request.body.name,
                    workoutDays: request.body.workoutDays
                });

                return reply.status(201).send(result)
            }
            catch (error) {
                fastify.log.error("Error creating workout plan:", error as undefined);
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({
                        error: error.message,
                        code: "NOT_FOUND"
                    });
                }
                return reply.status(500).send({
                    error: "Internal server error",
                    code: "INTERNAL_SERVER_ERROR"
                });
            }
        },
    });

    fastify.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/:workoutPlanId/days/:workoutDayId/sessions",
        schema: {
            tags: ["Workout Session"],
            summary: "Start a workout session for a specific workout day",
            description: "Start a workout session for a specific workout day. The user must be authenticated and have the necessary permissions to start a session.",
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
            }
            catch (error) {
                fastify.log.error("Error starting workout session:", error as undefined);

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
}