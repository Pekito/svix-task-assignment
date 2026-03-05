import { pbkdf2, randomBytes } from 'crypto'
import { promisify } from 'util'
import { sql } from 'kysely'
import { db } from './db/index.js'
import type { Task } from './db/types.js'
import type { WebhookPayload, HashPayload } from './types.js'

const pbkdf2Async = promisify(pbkdf2)

const POLL_INTERVAL_MS = 1000
const BATCH_SIZE = 50
const TIMEOUT_MS = 10000

export async function processWebhook(payload: WebhookPayload): Promise<string> {
    const response = await fetch(payload.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload.body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
    })
    return response.status.toString()
}

export async function processHash(payload: HashPayload): Promise<string> {
    const salt = randomBytes(16)
    const derivedKey = await pbkdf2Async(payload.secret, salt, 600_000, 64, 'sha512')
    const result = derivedKey.toString('base64')
    return result
}

export async function claimTasks(): Promise<Task[]> {
    const { rows } = await sql<Task>`
        UPDATE tasks
        SET state = 'running', attempts = attempts + 1
        WHERE id IN (
            SELECT id FROM tasks
            WHERE state = 'pending' AND execute_at <= NOW()
            ORDER BY execute_at ASC
            LIMIT ${BATCH_SIZE}
            FOR UPDATE SKIP LOCKED
        )
        RETURNING *
    `.execute(db)
    return rows
}

export async function processTask(task: Task): Promise<void> {
    try {
        let result: string
        if (task.type === 'webhook') {
            result = await processWebhook(task.payload as WebhookPayload)
        } else {
            result = await processHash(task.payload as HashPayload)
        }
        const now = new Date();
        await db
            .updateTable('tasks')
            .set({
                state: 'completed',
                result: sql`${JSON.stringify(result)}::jsonb`,
                completed_at: now,
            })
            .where('id', '=', task.id)
            .execute()

        console.log(`Task ${task.id} (${task.type}) completed with result ${result}`)
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Task ${task.id} (${task.type}) failed: ${message}`)

        await db
            .updateTable('tasks')
            .set({
                state: 'failed',
                result: sql`${JSON.stringify(message)}::jsonb`,
            })
            .where('id', '=', task.id)
            .execute()
    }
}

export async function poll(): Promise<void> {
    const tasks = await claimTasks()
    if (tasks.length > 0) {
        console.log(`Claimed ${tasks.length} task(s)`)
        await Promise.all(tasks.map(processTask))
    }
}

export function runWorker(): void {

    async function tick() {
        try {
            await poll()
        } catch (err) {
            console.error('Poll error:', err)
        }
        setTimeout(tick, POLL_INTERVAL_MS)
    }

    tick()
}

