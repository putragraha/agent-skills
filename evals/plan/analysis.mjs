export function extractTaskBlocks(todo) {
  const blocks = [];
  let current = null;
  for (const line of todo.split('\n')) {
    const match = /^##\s+Task\s+(\d+)\s*[:.\-—]?\s*(.*)$/i.exec(line);
    if (match) {
      if (current) blocks.push(current);
      current = { number: Number(match[1]), title: match[2].trim(), lines: [line] };
      continue;
    }
    if (current && /^##\s+/.test(line)) {
      blocks.push(current);
      current = null;
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) blocks.push(current);
  return blocks.map((block) => ({
    number: block.number,
    title: block.title,
    text: block.lines.join('\n'),
  }));
}

export function boldField(block, labelPattern) {
  const re = new RegExp(`\\*\\*${labelPattern}[^*\\n]*\\*\\*:?`, 'i');
  const match = re.exec(block);
  if (!match) return null;
  const rest = block.slice(match.index + match[0].length);
  const next = /\n\*\*[A-Z][^\n]*:\*\*/.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

export function headingSection(markdown, headingPattern) {
  const re = new RegExp(`^#{2,3}\\s+${headingPattern}[^\\n]*$`, 'im');
  const match = re.exec(markdown);
  if (!match) return null;
  const rest = markdown.slice(match.index + match[0].length);
  const next = /^#{1,2}\s+/m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

export function countPattern(text, regex) {
  const global = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  return (text.match(global) ?? []).length;
}

export function filesLikelyTouched(block) {
  const field = boldField(block, 'Files likely touched');
  if (field === null) return null;
  return field
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line));
}

export function estimatedScope(block) {
  const field = boldField(block, 'Estimated scope');
  return field === null ? null : field.split('\n')[0].trim();
}

export function dependencyLine(block) {
  const field = boldField(block, 'Dependencies');
  return field === null ? null : field.split('\n')[0].trim();
}

export function hasHeading(text, pattern) {
  return new RegExp(`^#{1,4}\\s+.*${pattern}`, 'im').test(text);
}

export function taskDirCheck(name) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);
}
