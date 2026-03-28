import { FastifyInstance } from "fastify/types/instance.js";
import { NotFoundError } from "../errors/index.js";
import { CreateWorkoutPlan } from "../usecases/CreateWorkoutPlan.js";
import { ErrorSchema } from "../schemas/index.js";
import { WorkoutPlanCreateSchema, WorkoutPlanSchema } from "../schemas/index.js";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export const workoutPlanRoutes = async (fastify: FastifyInstance) => {
    fastify.withTypeProvider<ZodTypeProvider>().route({
        method: "POST",
        url: "/create",
        schema: {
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
                const result = await createWorkoutPlan.execute({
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
}