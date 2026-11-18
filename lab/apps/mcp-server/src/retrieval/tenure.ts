const KOVAAD_START = { year: 2020, month: 10 };

export function asksForTenure(query: string): boolean {
  return /\b(how many|how long|total|years?|duration|since)\b/i.test(query) && /\b(experience|career|working|worked)\b/i.test(query);
}

export function experienceTenure(now: Date): string {
  const months = Math.max(0, (now.getUTCFullYear() - KOVAAD_START.year) * 12 + (now.getUTCMonth() + 1 - KOVAAD_START.month));
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const duration = rest === 0 ? `${years} years` : `${years} years and ${rest} ${rest === 1 ? 'month' : 'months'}`;
  const asOf = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(now);
  return `Total experience as of ${asOf}: ${duration}. The Kovaad Technologies role started in October 2020 and continues to the present. The Vindago Innovations contract from January 2026 to August 2026 overlaps the Kovaad role, so those months are not added again.`;
}
