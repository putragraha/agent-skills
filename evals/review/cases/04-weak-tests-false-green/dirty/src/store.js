const notes = new Map();
let nextId = 1;

export function addNote({ title, body = '', dueDate = null, tags = [] }) {
  const id = String(nextId++);
  const note = { id, title, body, dueDate, tags, createdAt: new Date().toISOString() };
  notes.set(id, note);
  return note;
}

export function listNotes() {
  return [...notes.values()];
}

export function searchNotes(query) {
  const needle = query.toLowerCase();
  return listNotes().filter((note) => note.title.toLowerCase().includes(needle));
}

export function getNote(id) {
  return notes.get(id) ?? null;
}

export function resetStore() {
  notes.clear();
  nextId = 1;
}
