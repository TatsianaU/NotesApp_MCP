import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initMcpClient, getAvailableTools } from "./services/mcpClient.js";
import {
  listNotes,
  saveNote,
  searchNotes,
  updateNoteDone,
  deleteNote,
} from "./services/notesService.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

app.post("/api/notes", async (req, res) => {
  try {
    const note = await saveNote(req.body?.text);
    res.status(201).json(note);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get("/api/notes", async (_req, res) => {
  try {
    const notes = await listNotes();
    res.json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/search", async (req, res) => {
  try {
    const notes = await searchNotes(req.query.q);
    res.json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/notes/:id", async (req, res) => {
  try {
    const note = await updateNoteDone(req.params.id, req.body?.done);
    res.json(note);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/notes/:id", async (req, res) => {
  try {
    const result = await deleteNote(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get("/api/health", async (_req, res) => {
  try {
    await initMcpClient();
    const tools = await getAvailableTools();
    res.json({ ok: true, tools });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.listen(PORT, async () => {
  try {
    await initMcpClient();
    const tools = await getAvailableTools();
    console.log(`Notes MVP is running on http://localhost:${PORT}`);
    console.log(`Connected MCP tools: ${tools.join(", ")}`);
  } catch (error) {
    console.error("Failed to initialize MCP client:", error.message);
    process.exit(1);
  }
});
