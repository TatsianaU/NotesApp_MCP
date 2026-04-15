const noteInput = document.getElementById("noteText");
const saveBtn = document.getElementById("saveBtn");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const resetBtn = document.getElementById("resetBtn");
const notesList = document.getElementById("notesList");

function renderNotes(notes) {
  notesList.innerHTML = "";

  if (!notes.length) {
    const li = document.createElement("li");
    li.textContent = "No notes yet";
    notesList.appendChild(li);
    return;
  }

  for (const note of notes) {
    const li = document.createElement("li");
    li.className = "note-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(note.done);
    checkbox.addEventListener("change", async () => {
      await fetchJson(`/api/notes/${encodeURIComponent(note.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ done: checkbox.checked }),
      });
      await loadNotes();
    });

    const textSpan = document.createElement("span");
    textSpan.textContent = note.text;
    if (note.done) {
      textSpan.className = "done";
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      await fetchJson(`/api/notes/${encodeURIComponent(note.id)}`, {
        method: "DELETE",
      });
      await loadNotes();
    });

    li.append(checkbox, textSpan, deleteBtn);
    notesList.appendChild(li);
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }

  return payload;
}

async function loadNotes() {
  const notes = await fetchJson("/api/notes");
  renderNotes(notes);
}

saveBtn.addEventListener("click", async () => {
  const text = noteInput.value.trim();
  if (!text) {
    return;
  }

  await fetchJson("/api/notes", {
    method: "POST",
    body: JSON.stringify({ text }),
  });

  noteInput.value = "";
  await loadNotes();
});

searchBtn.addEventListener("click", async () => {
  const q = searchInput.value.trim();
  if (!q) {
    await loadNotes();
    return;
  }

  const notes = await fetchJson(`/api/search?q=${encodeURIComponent(q)}`);
  renderNotes(notes);
});

resetBtn.addEventListener("click", async () => {
  searchInput.value = "";
  await loadNotes();
});

loadNotes().catch((error) => {
  notesList.innerHTML = "";
  const li = document.createElement("li");
  li.textContent = `Error: ${error.message}`;
  notesList.appendChild(li);
});
