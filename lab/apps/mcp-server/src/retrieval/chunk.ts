export interface MarkdownChunk {
  citation: string;
  heading: string;
  anchor: string;
  text: string;
}

const SENTENCE_LIMIT = 500;

export function chunkMarkdown(documentId: string, markdown: string): MarkdownChunk[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const chunks: MarkdownChunk[] = [];
  const headings: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const heading = /^#{1,6}\s+/.exec(line);
    if (heading) {
      const level = heading[0].trim().length;
      headings.splice(level - 1);
      headings[level - 1] = line.replace(/^#{1,6}\s+/, '').trim();
      index += 1;
      continue;
    }

    if (line.trim().startsWith('```')) {
      const fence = [line];
      index += 1;
      while (index < lines.length && !(lines[index] ?? '').trim().startsWith('```')) {
        fence.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) {
        fence.push(lines[index] ?? '');
        index += 1;
      }
      pushChunk(chunks, documentId, headings, fence.join('\n'));
      continue;
    }

    if (line.trim().startsWith('|')) {
      const table = [line];
      index += 1;
      while (index < lines.length && (lines[index] ?? '').trim().startsWith('|')) {
        table.push(lines[index] ?? '');
        index += 1;
      }
      pushChunk(chunks, documentId, headings, table.join('\n'));
      continue;
    }

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      (lines[index] ?? '').trim() &&
      !(lines[index] ?? '').trim().startsWith('|') &&
      !(lines[index] ?? '').trim().startsWith('```') &&
      !/^#{1,6}\s+/.test(lines[index] ?? '')
    ) {
      paragraph.push(lines[index] ?? '');
      index += 1;
    }
    for (const sentenceGroup of splitSentences(paragraph.join(' '))) {
      pushChunk(chunks, documentId, headings, sentenceGroup);
    }
  }

  return chunks;
}

function pushChunk(chunks: MarkdownChunk[], documentId: string, headings: string[], body: string): void {
  const text = body.trim();
  if (!text) {
    return;
  }
  const heading = headings.filter(Boolean).join(' / ') || documentId;
  const anchor = `${slug(heading)}-${chunks.length + 1}`;
  chunks.push({
    citation: `${documentId}#${anchor}`,
    heading,
    anchor,
    text: heading === documentId ? text : `${heading}\n\n${text}`,
  });
}

function splitSentences(paragraph: string): string[] {
  const sentences: string[] = [];
  let start = 0;
  for (let index = 0; index < paragraph.length; index += 1) {
    const char = paragraph[index];
    if (char !== '.' && char !== '!' && char !== '?') {
      continue;
    }
    let end = index + 1;
    while (paragraph[end] === char) {
      end += 1;
    }
    const next = paragraph[end];
    if (next && !/\s/.test(next)) {
      continue;
    }
    const sentence = paragraph.slice(start, end).trim();
    if (sentence) {
      sentences.push(sentence);
    }
    start = end;
  }
  const tail = paragraph.slice(start).trim();
  if (tail) {
    sentences.push(tail);
  }
  const groups: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence;
    if (current && next.length > SENTENCE_LIMIT) {
      groups.push(current);
      current = sentence;
    } else {
      current = next;
    }
  }
  if (current) {
    groups.push(current);
  }
  return groups;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
