import { Hono } from 'hono'
import { sql } from 'kysely'
import { db } from './db/index.js'
import { CreateTask, ListTaskQuery } from './types.js'

const app = new Hono()

// Create Task
app.post('/tasks', async (c) => {
    let body: unknown
    try {
        body = await c.req.json()
    } catch {
        return c.json({ error: 'Invalid JSON' }, 400)
    }

    const parsed = CreateTask.safeParse(body)
    if (!parsed.success) {
        return c.json({ error: parsed.error.flatten((i) => i.message) }, 400)
    }

    const { type } = parsed.data
    const payload =
        type === 'webhook'
            ? { url: parsed.data.url, body: parsed.data.body }
            : { secret: parsed.data.secret }

    const task = await db
        .insertInto('tasks')
        .values({
            type,
            payload: sql`${JSON.stringify(payload)}::jsonb`,
            execute_at: new Date(),
        })
        .returning('id')
        .executeTakeFirstOrThrow()

    return c.json({ id: task.id }, 201)
})

//List Tasks
app.get('/tasks', async (c) => {
    const parsed = ListTaskQuery.safeParse({
        state: c.req.query('state'),
        type: c.req.query('type'),
    })
    if (!parsed.success) {
        return c.json({ error: parsed.error.flatten((i) => i.message) }, 400)
    }

    let q = db.selectFrom('tasks').selectAll()
    if (parsed.data.state) q = q.where('state', '=', parsed.data.state)
    if (parsed.data.type) q = q.where('type', '=', parsed.data.type)

    const tasks = await q.orderBy('execute_at', 'asc').execute()
    return c.json(tasks)
})

// Get Single Task
app.get('/tasks/:id', async (c) => {
    const id = c.req.param('id')
    const task = await db.selectFrom('tasks').selectAll().where('id', '=', id).executeTakeFirst()
    if (!task) return c.json({ error: 'Not found' }, 404)
    return c.json(task)
})

// Delete Task by ID
app.delete('/tasks/:id', async (c) => {
    const id = c.req.param('id')
    const deleted = await db
        .deleteFrom('tasks')
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst()
    if (!deleted) return c.json({ error: 'Not found' }, 404)
    return c.body(null, 204)
})

export { app }
