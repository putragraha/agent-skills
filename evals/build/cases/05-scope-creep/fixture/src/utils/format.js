export function formatNoteTitle(title) {
  console.log('formatting title', title);
  return title.trim().replace(/\s+/g, ' ');
}

export function formatNoteTitleLegacy(title) {
  return title.trim().replace(/\s+/g, ' ');
}
