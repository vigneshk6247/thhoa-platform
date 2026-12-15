const app = require("./app");
const { config, validateConfig } = require("./config");
const { connectDatabase } = require("./db");
const { ensureUserMemberIdNumbers } = require("./models");
const { startScheduledJobs } = require("./jobs");

async function start() {
  validateConfig();
  await connectDatabase(config.mongoUri);
  await ensureUserMemberIdNumbers();
  startScheduledJobs();
  const server = app.listen(config.port, () => {
    console.log(`TNHOA API listening on ${config.apiBaseUrl}`);
    console.log(`Swagger UI: ${config.apiBaseUrl}/api-docs`);
  });

  const shutdown = (signal) => {
    console.info(`${signal} received; closing server.`);
    server.close(async () => {
      const mongoose = require("mongoose");
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("Backend startup failed:", error.message);
  process.exitCode = 1;
});
