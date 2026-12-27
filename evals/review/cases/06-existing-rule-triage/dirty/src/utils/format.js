export function formatNoteTitle(title) {
  return title.trim().replace(/\s+/g, ' ');
}

export function filterNotesByQuery(notes, query) {
  return notes.filter((note) => note.title.toLowerCase().includes(query.toLowerCase()));
}
