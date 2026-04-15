import { randomUUID } from "node:crypto";
import { callTool, getAvailableTools } from "./mcpClient.js";

const REQUIRED_TOOLS = [
  "write_file",
  "read_file",
  "list_directory",
  "create_directory",
  "move_file",
];
const NOTES_DIR = process.env.MCP_NOTES_DIR || ".";
const NOTE_PREFIX = "note-";
const NOTE_EXTENSION = ".txt";
const DELETED_DIR_NAME = ".deleted_notes";

let verified = false;

function extractTextContent(result) {
  const text = (result.content || [])
    .filter((item) => item.type === "text" && item.text)
    .map((item) => item.text)
    .join("\n")
    .trim();

  return text;
}

function safeJsonParse(value, fallbackValue) {
  try {
    return JSON.parse(value);
  } catch {
    return fallbackValue;
  }
}

function getNoteFileName(noteId) {
  return `${NOTE_PREFIX}${noteId}${NOTE_EXTENSION}`;
}

function getNotePath(noteId) {
  return NOTES_DIR === "." ? getNoteFileName(noteId) : `${NOTES_DIR}/${getNoteFileName(noteId)}`;
}

function getDeletedDirPath() {
  return NOTES_DIR === "." ? DELETED_DIR_NAME : `${NOTES_DIR}/${DELETED_DIR_NAME}`;
}

function getDeletedNotePath(noteId) {
  return `${getDeletedDirPath()}/${getNoteFileName(noteId)}`;
}

function extractFileNames(parsedList, rawText) {
  if (Array.isArray(parsedList)) {
    return parsedList.map((entry) => String(entry));
  }

  if (parsedList && Array.isArray(parsedList.files)) {
    return parsedList.files.map((entry) => String(entry));
  }

  if (typeof rawText === "string" && rawText.trim()) {
    return rawText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => line.startsWith("[FILE]"))
      .map((line) => line.replace(/^\[FILE\]\s*/, ""));
  }

  return [];
}

function getBaseName(filePath) {
  const normalized = String(filePath).trim();
  const parts = normalized.split(/[\\/]/);
  return parts[parts.length - 1] || normalized;
}

function parseStoredNote(content, id) {
  const parsed = safeJsonParse(content, null);
  if (parsed && typeof parsed === "object") {
    return {
      id,
      text: String(parsed.text || "").trim(),
      done: Boolean(parsed.done),
    };
  }

  return {
    id,
    text: String(content || "").trim(),
    done: false,
  };
}

async function readNoteById(id) {
  const fileContent = await callTool("read_file", { path: getNotePath(id) });
  const raw = extractTextContent(fileContent);
  return parseStoredNote(raw, id);
}

async function ensureFilesystemTools() {
  if (verified) {
    return;
  }

  const tools = await getAvailableTools();
  const missingTools = REQUIRED_TOOLS.filter((name) => !tools.includes(name));
  if (missingTools.length) {
    throw new Error(
      `Filesystem MCP tools are missing: ${missingTools.join(", ")}`,
    );
  }

  verified = true;
}

export async function saveNote(text) {
  await ensureFilesystemTools();

  const cleanText = String(text || "").trim();
  if (!cleanText) {
    throw new Error("Note text is required");
  }

  const id = randomUUID();
  const payload = JSON.stringify({ text: cleanText, done: false });
  await callTool("write_file", { path: getNotePath(id), content: payload });

  return { id, text: cleanText, done: false };
}

export async function listNotes() {
  await ensureFilesystemTools();

  const listed = await callTool("list_directory", { path: NOTES_DIR });
  const filesText = extractTextContent(listed);
  const files = extractFileNames(safeJsonParse(filesText, null), filesText);

  const noteFileNames = files
    .map((fileName) => getBaseName(fileName))
    .filter(
      (fileName) =>
        fileName.startsWith(NOTE_PREFIX) && fileName.endsWith(NOTE_EXTENSION),
    );

  const notes = [];
  for (const fileName of noteFileNames) {
    const id = fileName
      .replace(new RegExp(`^${NOTE_PREFIX}`), "")
      .replace(new RegExp(`${NOTE_EXTENSION}$`), "");
    const note = await readNoteById(id);
    notes.push(note);
  }

  return notes;
}

export async function searchNotes(query) {
  await ensureFilesystemTools();

  const normalizedQuery = String(query || "").trim().toLowerCase();
  if (!normalizedQuery) {
    return [];
  }

  const notes = await listNotes();
  return notes.filter((note) => note.text.toLowerCase().includes(normalizedQuery));
}

export async function updateNoteDone(id, done) {
  await ensureFilesystemTools();

  const noteId = String(id || "").trim();
  if (!noteId) {
    throw new Error("Note id is required");
  }

  const existing = await readNoteById(noteId);
  const updated = {
    id: noteId,
    text: existing.text,
    done: Boolean(done),
  };

  await callTool("write_file", {
    path: getNotePath(noteId),
    content: JSON.stringify({ text: updated.text, done: updated.done }),
  });

  return updated;
}

export async function deleteNote(id) {
  await ensureFilesystemTools();

  const noteId = String(id || "").trim();
  if (!noteId) {
    throw new Error("Note id is required");
  }

  await callTool("create_directory", { path: getDeletedDirPath() });
  await callTool("move_file", {
    source: getNotePath(noteId),
    destination: getDeletedNotePath(noteId),
  });

  return { id: noteId, deleted: true };
}
