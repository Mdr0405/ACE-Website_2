/**
 * Expands a batch string into individual 1-year academic terms ("YYYY-YYYY").
 *
 * Examples:
 * - "2024-2025" -> ["2024-2025"]
 * - "2024-2026" -> ["2024-2025", "2025-2026"]
 * - "2024-25, 2025-26" -> ["2024-2025", "2025-2026"]
 * - "2024-2025 & 2025-2026" -> ["2024-2025", "2025-2026"]
 */
export function expandBatches(rawBatch: string | null | undefined): string[] {
  const trimmed = rawBatch?.trim();
  if (!trimmed) return [];

  const parts = trimmed
    .split(/[,&+/]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const terms: string[] = [];
  const seen = new Set<string>();

  const pushTerm = (term: string) => {
    if (!seen.has(term)) {
      seen.add(term);
      terms.push(term);
    }
  };

  for (const part of parts) {
    const match = part.match(/^(\d{4})\s*[-–]\s*(\d{2}|\d{4})$/);
    if (!match) {
      pushTerm(part);
      continue;
    }

    const startYear = Number(match[1]);
    const endRaw = match[2];
    const endYear =
      endRaw.length === 2
        ? Number(`${String(startYear).slice(0, 2)}${endRaw}`)
        : Number(endRaw);

    if (Number.isFinite(startYear) && Number.isFinite(endYear) && endYear > startYear && endYear - startYear <= 10) {
      for (let y = startYear; y < endYear; y++) {
        pushTerm(`${y}-${y + 1}`);
      }
    } else {
      pushTerm(`${startYear}-${endYear}`);
    }
  }

  return terms;
}

/**
 * Formats a batch string for card display, joining multi-year tenures with " & ".
 * e.g. "2024-2026" -> "2024-2025 & 2025-2026"
 */
export function formatBatchDisplay(rawBatch: string | null | undefined): string {
  const terms = expandBatches(rawBatch);
  return terms.length > 0 ? terms.join(" & ") : rawBatch?.trim() ?? "";
}
