import type { ColumnType, Generated, Insertable, Selectable, Updateable } from "kysely";
import type { WebhookPayload, HashPayload, TaskState, TaskType } from "../types.js";

export interface TaskTable {
    id: Generated<string>;
    type: TaskType;
    state: Generated<TaskState>;
    payload: WebhookPayload | HashPayload;
    execute_at: ColumnType<Date, string | Date, string | Date>;
    result: unknown | null;
    completed_at: ColumnType<Date | null, string | Date | null, string | Date | null>;
    attempts: Generated<number>;
}

export interface Database {
    tasks: TaskTable;
}

export type Task = Selectable<TaskTable>;
export type NewTask = Insertable<TaskTable>;
export type TaskUpdate = Updateable<TaskTable>;
