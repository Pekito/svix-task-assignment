import type { Kysely } from "kysely";
import { sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
    await sql`CREATE TYPE task_type AS ENUM ('webhook', 'hash')`.execute(db);
    await sql`CREATE TYPE task_state AS ENUM ('pending', 'running', 'completed', 'failed')`.execute(db);

    await db.schema
        .createTable("tasks")
        .addColumn("id", "uuid", (col) =>
            col.primaryKey().defaultTo(sql`uuidv7()`)
        )
        .addColumn("type", sql`task_type`, (col) => col.notNull())
        .addColumn("state", sql`task_state`, (col) =>
            col.notNull().defaultTo("pending")
        )
        .addColumn("payload", "jsonb", (col) => col.notNull())
        .addColumn("execute_at", "timestamptz", (col) => col.notNull())
        .addColumn("result", "jsonb")
        .addColumn("completed_at", "timestamptz")
        .addColumn("attempts", "integer", (col) => col.notNull().defaultTo(0))
        .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
    await db.schema.dropTable("tasks").execute();
    await sql`DROP TYPE task_state`.execute(db);
    await sql`DROP TYPE task_type`.execute(db);
}
