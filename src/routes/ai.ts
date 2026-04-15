import { createGroq } from "@ai-sdk/groq";
import { convertToModelMessages, stepCountIs, streamText, tool, UIMessage } from "ai";
import { create } from "domain";
import { FastifyInstance } from "fastify";
import { WorkoutPlanCreateSchema } from "../schemas/index.js";
import { CreateWorkoutPlan } from "../usecases/CreateWorkoutPlan.js";
import { auth } from "../lib/auth.js";
import { fromNodeHeaders } from "better-auth/node";

const groq = createGroq({
    baseURL: 'https://api.groq.com/openai/v1',
    apiKey: process.env.GROQ_API_KEY,
});

export const aiARoutes = async (app: FastifyInstance) => {
    app.post('/ai', async (request, res) => {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(request.headers),
        });
        if (!session) {
            return res.status(401).send({ error: 'Unauthorized' });
        }
        const { messages } = request.body as { messages: UIMessage[] };
        const result = streamText({
            model: groq('llama-3.1-8b-instant'),
            system: "",
            tools: {
                getUserTrainData: tool({
                    description: "Recupera os dados de treino do usuário.",
                    execute: async () => {
                    },
                }),
                updateUserTrainData: tool({
                    description: "Atualiza os dados de treino do usuário.",
                    inputSchema: WorkoutPlanCreateSchema,
                    execute: async (input) => {
                    },
                }),
                getWorkoutPlan: tool({
                    description: "Recupera o plano de treino ativo do usuário.",
                    execute: async () => {
                    },
                }),
                createWorkoutPlan: tool({
                    description: "Cria um novo plano de treino completo.",
                    inputSchema: WorkoutPlanCreateSchema,
                    execute: async (input) => {
                        const createWorkoutPlan = new CreateWorkoutPlan();
                        const result = await createWorkoutPlan.execute({
                            userId: session.user.id,
                            name: input.name,
                            workoutDays: input.workoutDays,
                        });

                        return result;
                    },
                }),
            },
            stopWhen: stepCountIs(5),
            messages: await convertToModelMessages(messages),
        })

        const response = result.toUIMessageStreamResponse();
        res.status(response.status);
        response.headers.forEach((value, key) => {
            res.header(key, value);
        });

        return res.send(response.body);
    });
};