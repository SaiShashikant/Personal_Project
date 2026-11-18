export interface RerankPassage {
  id: string;
  text: string;
  citation: string;
  score: number;
}

export function lexicalRerank<T extends RerankPassage>(query: string, passages: T[], limit: number): T[] {
  const terms = new Set(query.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) ?? []);
  return passages
    .map((passage) => {
      const haystack = passage.text.toLowerCase();
      let overlap = 0;
      for (const term of terms) {
        if (haystack.includes(term)) {
          overlap += 1;
        }
      }
      const phrase = query.trim().toLowerCase();
      const exact = phrase && haystack.includes(phrase) ? terms.size : 0;
      return { ...passage, score: overlap + exact };
    })
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id))
    .slice(0, limit);
}
