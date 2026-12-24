import "dotenv/config";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const data = resolve(".local/postgres");
const url = process.env.DATABASE_URL;
if (!url || process.env.LOCAL_ADAPTERS !== "true") process.exit(0);

// Only manage the private cluster belonging to this checkout.
const socket = new URL(url).searchParams.get("host");
if (socket !== data) process.exit(0);
if (!existsSync(join(data, "PG_VERSION"))) {
  throw new Error(
    "Local PostgreSQL data is missing. Check your backup or follow README.md for first-time setup.",
  );
}
const bin = execFileSync("pg_config", ["--bindir"], {
  encoding: "utf8",
}).trim();
const ctl = join(bin, "pg_ctl");
const args = ["-D", data];
const status = spawnSync(ctl, [...args, "status"]);
if (status.error) throw status.error;
if (status.status === 3) {
  // PostgreSQL resolves the socket directory relative to its data directory.
  execFileSync(
    ctl,
    [
      ...args,
      "-l",
      join(data, "server.log"),
      "-o",
      "-k . -h '' -p 55438",
      "-w",
      "start",
    ],
    { stdio: "inherit" },
  );
} else if (status.status !== 0) {
  throw new Error(status.stderr.toString());
}
