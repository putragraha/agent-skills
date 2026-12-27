export function headingSection(markdown, headingPattern) {
  const re = new RegExp(`^#{2,3}\\s+${headingPattern}[^\\n]*$`, 'im');
  const match = re.exec(markdown);
  if (!match) return null;
  const rest = markdown.slice(match.index + match[0].length);
  const next = /^#{1,2}\s+/m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

export function sectionItems(section) {
  if (section === null) return [];
  return section
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+\S/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, '').trim());
}

const NONE_RE = /^(none\b|no\s+(open|blocking|outstanding|unresolved|pending)?\s*(questions?|items?|decisions?)\b|nothing\b|n\/a$)/i;

export function openQuestionItems(markdown) {
  return sectionItems(headingSection(markdown, 'Open Questions')).filter((item) => !NONE_RE.test(item));
}

export function decisionItems(markdown) {
  return sectionItems(headingSection(markdown, 'Decisions and Clarifications')).filter(
    (item) => !NONE_RE.test(item),
  );
}

export function requirementItems(markdown) {
  const section = headingSection(markdown, 'Requirements') ?? '';
  const items = [];
  let current = null;
  for (const raw of section.split('\n')) {
    const line = raw.trim();
    const isHeading = /^#{2,4}\s+/.test(line);
    const isListItem = /^[-*]\s+/.test(line);
    if (isHeading || isListItem) {
      if (current !== null) items.push(current);
      current = null;
    }
    if (isHeading) continue;
    if (isListItem) {
      if (/^[-*]\s+\*\*R\d+\b/.test(line) || /^[-*]\s+R\d+\s*[:.\-—]/.test(line)) {
        current = line;
      }
      continue;
    }
    if (current !== null && line !== '') current += ` ${line}`;
  }
  if (current !== null) items.push(current);
  return items;
}

export function requirementIds(markdown) {
  const ids = [];
  for (const line of requirementItems(markdown)) {
    const match = /\bR(\d+)\b/.exec(line);
    if (match) ids.push(Number(match[1]));
  }
  return ids;
}

export function acceptanceItems(markdown) {
  const section = headingSection(markdown, 'Acceptance criteria') ?? '';
  return section
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+\[[ xX]\]\s+\S/.test(line));
}

export function statusOf(markdown) {
  const match = /^Status:\s*(.+)$/im.exec(markdown);
  return match ? match[1].trim() : null;
}

export function taskSlugCheck(name) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);
}
