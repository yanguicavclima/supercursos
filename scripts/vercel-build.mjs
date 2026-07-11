import { execSync } from "node:child_process";

function run(command) {
  execSync(command, { stdio: "inherit" });
}

run("prisma generate");

if (process.env.VERCEL_ENV === "production") {
  run("prisma migrate deploy");
}

run("next build");
