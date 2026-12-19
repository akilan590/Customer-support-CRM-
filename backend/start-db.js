import "dotenv/config";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// Only manage this project's existing Windows PostgreSQL cluster.
const url = new URL(process.env.DATABASE_URL);
if (process.platform === "win32" && url.host === "127.0.0.1:55432" &&
    existsSync(".pgdata/PG_VERSION")) {
  const pgCtl = join(process.env.ProgramFiles, "PostgreSQL", "19", "bin", "pg_ctl.exe");
  const status = spawnSync(pgCtl, ["-D", ".pgdata", "status"]);
  if (status.error) throw status.error;
  if (status.status !== 0) {
    console.log("Starting CRM PostgreSQL on port 55432...");
    const start = spawnSync(pgCtl, [
      "-D", ".pgdata", "-o", "-p 55432 -h 127.0.0.1",
      "-l", "postgres.log", "-w", "start"
    ], { stdio: "inherit" });
    if (start.status !== 0) {
      console.error("PostgreSQL failed to start. Check postgres.log.");
      process.exit(1);
    }
  }
}
