import { z } from "zod";

export const TaskType = z.enum(["webhook", "hash"]);
export const TaskState = z.enum(["pending", "running", "completed", "failed"]);

export const TaskId = z.uuid({version: "v7"}).brand("TaskId");
export type TaskId = z.infer<typeof TaskId>;

export const WebhookPayload = z.object({
    url: z.url(),
    body: z.unknown()
});

export const HashPayload = z.object({
    secret: z.string().min(1)
});

export const TaskRow = z.object({
    id: TaskId,
    payload: z.union([WebhookPayload, HashPayload]),
    executeAt: z.iso.datetime(),
    state: TaskState,
    type: TaskType,
    result: z.unknown(),
    completedAt: z.iso.datetime().optional(),
    attempts: z.number()
});

export const CreateWebhookTask = z.object({
    type: z.literal("webhook"),
    url: z.url(),
    body: z.unknown()
});

export const CreateHashTask = z.object({
    type: z.literal("hash"),
    secret: z.string().min(1)
});

export const CreateTask = z.discriminatedUnion("type", [CreateWebhookTask, CreateHashTask]);

export const ListTaskQuery = z.object({
    state: TaskState.optional(),
    type: TaskType.optional(),
});

export type TaskType = z.infer<typeof TaskType>;
export type TaskState = z.infer<typeof TaskState>;
export type WebhookPayload = z.infer<typeof WebhookPayload>;
export type HashPayload = z.infer<typeof HashPayload>;
export type TaskRow = z.infer<typeof TaskRow>;
export type CreateWebhookTask = z.infer<typeof CreateWebhookTask>;
export type CreateHashTask = z.infer<typeof CreateHashTask>;
export type CreateTask = z.infer<typeof CreateTask>;
export type ListTaskQuery = z.infer<typeof ListTaskQuery>;
