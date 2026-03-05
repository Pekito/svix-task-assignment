import { promises as fs } from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { FileMigrationProvider, Migrator } from "kysely";
import { db } from "./index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const migrator = new Migrator({
    db,
    provider: new FileMigrationProvider({
        fs,
        path,
        migrationFolder: path.join(__dirname, "migrations"),
    }),
});

const direction = process.argv[2];

if (direction === "down") {
    const { error, results } = await migrator.migrateDown();
    results?.forEach((it) => {
        if (it.status === "Success") {
            console.log(`migration "${it.migrationName}" rolled back`);
        } else if (it.status === "Error") {
            console.error(`failed to roll back migration "${it.migrationName}"`);
        }
    });
    if (error) {
        console.error(error);
        process.exit(1);
    }
} else {
    const { error, results } = await migrator.migrateToLatest();
    results?.forEach((it) => {
        if (it.status === "Success") {
            console.log(`migration "${it.migrationName}" applied`);
        } else if (it.status === "Error") {
            console.error(`failed to apply migration "${it.migrationName}"`);
        }
    });
    if (error) {
        console.error(error);
        process.exit(1);
    }
}

await db.destroy();
