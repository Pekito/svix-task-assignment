# Svix Take Home Assignment


## Before you run

Make sure to run `npm install` and prepare the `DATABASE_URL` environment variable. I used [devenv](https://devenv.sh/) to create the developer environment.
Command to run the project in dev mode: `npm run dev`
Command to build the project: `npm run build`
Command to run the built project: `npm run start`

## Tech Stack

- PostgreSQL 18
- Nodejs 24
- TypeScript
- Hono (web server)
- Kysely (database connection)



## Architecture Choices for v1

- Tasks have 4 possible
    - pending
    - running
    - completed
    - failed
- Tasks have 2 types
    - hash
    - webhook
- Tasks are stored in the same database table
    - Easier to query tasks by Id
    - Tasks share the same lifecycle
- Tasks are polled periodically (check worker.ts)
    - To ensure tasks are executed only once, I lock them using SELECT FOR UPDATE, already locked rows are skipped from the select
        - This allow us to scale the application layer horizontally


## Things for v2

- Graceful shutdown for current running tasks
- "Garbage Collector" for tasks in the "running" state that are taking too long
- Retry logic with back off for failed tasks
- Proper logging 
- Test strategies to improve hash tasks performance
    - I was really worried about making a too-fancy-solution so I chose to simply poll all tasks and run then in the same batch. I think the hash task was intentionally CPU intensive (600k iterations is a lot) and this is definitely the bottle neck of the project
    - Simply increasing the UV_THREADPOOL_SIZE seems to make a good improvement
