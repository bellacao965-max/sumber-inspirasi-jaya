// server.js - Render-ready Express server (ESM)
import express from "express";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Serve static files from /public
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

// Simple info route
app.get("/info", (req, res) => res.json({ service: "KisahSukses / Sumber Inspirasi", env: process.env.NODE_ENV || "production" }));

// AI proxy endpoint - OpenAI Responses API (fallbacks included)
// Expects JSON { provider: "openai", model?: "...", input?: "...", message?: "..." }
// For backward compatibility this also accepts { message: "..." } and uses OpenAI
app.post("/api/ai", async (req, res) => {
  try {
    const body = req.body || {};
    const provider = (body.provider || "openai").toLowerCase();
    const message = body.input || body.message || "";
    if (!message) return res.status(400).json({ success: false, error: "Missing message/input" });

    if (provider === "openai") {
      const OPENAI_KEY = process.env.OPENAI_KEY;
      if (!OPENAI_KEY) return res.status(500).json({ success: false, error: "OPENAI_KEY not set in env" });

      // Try Responses API first
      const resp = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${OPENAI_KEY}`
        },
        body: JSON.stringify({
          model: body.model || "gpt-4o-mini",
          input: message
        })
      });
      const j = await resp.json();
      // Attempt to extract sensible text from common shapes
      const text = j.output_text || j.output?.[0]?.content || j.choices?.[0]?.message?.content || JSON.stringify(j);
      return res.json({ success: true, result: text, raw: j });
    }

    // Unknown provider
    return res.status(400).json({ success: false, error: "Unsupported provider" });
  } catch (err) {
    console.error("API /api/ai error:", err);
    return res.status(500).json({ success: false, error: err?.message || String(err) });
  }
});

// Fallback to serve index.html for SPA routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));


app.post('/api/ai', async (req, res) => {
  const key = process.env.OPENAI_KEY;
  const { message } = req.body || {};
  if (!key) {
    return res.json({ reply: "AI demo aktif: Saya tidak memiliki API key, namun sistem berjalan normal." });
  }
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: message || "Halo?"
      })
    });
    const data = await response.json();
    return res.json({ reply: data.output_text || "Tidak ada respon." });
  } catch (e) {
    return res.status(500).json({ reply: "Error server AI." });
  }
});
