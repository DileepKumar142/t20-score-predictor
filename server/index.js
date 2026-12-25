import express from "express";
const ML = process.env.ML_URL || "http://127.0.0.1:8000";
const app = express();
app.use(express.json());

app.post("/api/predict", async (req, res) => {
  try {
    const r = await fetch(`${ML}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(60000),
    });
    res.status(r.status).json(await r.json());
  } catch {
    res.status(502).json({ detail: "Model service is not running. Start it on port 8000." });
  }
});

app.listen(5000, () => console.log("Server on http://localhost:5000"));
