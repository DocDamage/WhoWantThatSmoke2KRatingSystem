import express from "express";
import fetch from "node-fetch";
const app = express();
app.use(express.json({ limit: "5mb" }));
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";
const GOOGLE_KEY = process.env.GOOGLE_API_KEY || "";
app.post("/api/lyrics", async (req, res) => {
  try {
    const { prompt, model = "gpt-4o-mini" } = req.body ?? {};
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${OPENAI_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.9 })
    });
    res.json(await r.json());
  } catch (e) { res.status(500).json({ error: String(e) }); }
});
app.post("/api/gemini", async (req, res) => {
  try {
    const { prompt, model = "gemini-1.5-flash" } = req.body ?? {};
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GOOGLE_KEY}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }]}] })
    });
    res.json(await r.json());
  } catch (e) { res.status(500).json({ error: String(e) }); }
});
app.listen(3001, () => console.log("[api] listening on 3001"));