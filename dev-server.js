import "dotenv/config";
import express from "express";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { runAiFill, aiFillErrorStatus } from "./lib/aiFill.js";

// Local development server only. Production (Vercel) serves the static
// files directly and runs api/ai-fill.js / api/health.js as separate
// functions — both share the same prompt logic via lib/aiFill.js.
const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(express.json({ limit: "1mb" }));

// Real routes are registered before the static/blocking middleware below so
// they always win, even though their paths start with the same "/api/"
// prefix that gets blocked as a source file path further down.
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL || "gpt-4.1",
  });
});

app.post("/api/ai-fill", async (req, res) => {
  try {
    const result = await runAiFill(req.body);
    res.json(result);
  } catch (error) {
    res.status(aiFillErrorStatus(error)).json({
      error: error.message || "OpenAI request mislukt",
    });
  }
});

// express.static() below serves the whole project root — fine for this
// local-only dev server, but keep source/config files that aren't part of
// the client bundle from being served as plain text even here.
const PRIVATE_PATHS = /^\/(dev-server\.js|package(-lock)?\.json|scripts\/|README\.md|\.claude\/|lib\/|api\/|\.env)/i;
app.use((req, res, next) => {
  if (PRIVATE_PATHS.test(req.path)) return res.status(404).end();
  next();
});
app.use(express.static(__dirname));

const PORT = Number(process.env.PORT || 4180);
const HOST = process.env.HOST || "127.0.0.1";

app.listen(PORT, HOST, () => {
  console.log(`Social Generator draait op http://${HOST}:${PORT}`);
});
