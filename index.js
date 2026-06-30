// index.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { router as campaignRouter } from "./routes/campaigns.js";
import { runAgent } from "./agent.js";
import { initSchema } from "./db.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Your SaaS API
app.use("/api/campaigns", campaignRouter);

// Chat endpoint — keeps conversation history in memory per session
const sessions = {};

app.post("/chat", async (req, res) => {
  const { message, sessionId = "default" } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ error: "message is required" });
  }

  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(500).json({ error: "OPENROUTER_API_KEY not set in .env" });
  }

  try {
    const history = sessions[sessionId] ?? [];
    const result  = await runAgent(message, history);

    sessions[sessionId] = result.history;

    const response = {
      reply:     result.reply,
      docsUsed:  result.docsUsed,
      sessionId
    };

    if (result.retryIn) {
      response.retryIn = result.retryIn;
      return res.status(503).json(response);
    }

    res.json(response);
  } catch (err) {
    console.error("Agent error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Reset conversation
app.delete("/chat/:sessionId", (req, res) => {
  delete sessions[req.params.sessionId];
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;

// Initialize DB then start server
initSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 Campaign Agent running at http://localhost:${PORT}`);
      console.log(`📡 API:  http://localhost:${PORT}/api/campaigns`);
      console.log(`💬 Chat: http://localhost:${PORT}\n`);
    });
  })
  .catch((err) => {
    console.error("❌ Database is required but unavailable:", err.message);
    process.exit(1);
  });
