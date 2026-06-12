import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import announcementsRouter   from "./routes/announcements";
import documentsRouter       from "./routes/documents";
import acknowledgmentsRouter from "./routes/acknowledgments";
import chatRouter            from "./routes/chat";

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/announcements",  announcementsRouter);
app.use("/api/documents",      documentsRouter);
app.use("/api/acknowledge",    acknowledgmentsRouter);
app.use("/api/chat",           chatRouter);

app.get("/api/health", (req, res) => {
  res.json({
    status:  "ok",
    message: "Academic Assistant API running",
    ollama:  "llama3.2:1b",
  });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});