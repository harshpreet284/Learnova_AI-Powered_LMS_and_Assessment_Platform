import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer() {
  await connectDB();

  app.listen(env.port, () => {
    console.log(
      `[server] Learnova API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

startServer();
