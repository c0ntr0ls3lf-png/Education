export const ALT_SOLUTION_DELIMITER = '\n<!--ALT_SOLUTION-->\n'

export interface ParsedSolutions {
  main: string
  alternatives: string[]
}

/**
 * Splits a stored solution string into the primary solution and any alternative solutions.
 * Backwards-compatible with plain solution strings.
 */
export function parseSolutions(raw?: string | null): ParsedSolutions {
  if (!raw) return { main: '', alternatives: [] }
  const parts = raw.split(/\r?\n?<!--ALT_SOLUTION-->\r?\n?/)
  const main = parts[0] ?? ''
  const alternatives = parts.slice(1).filter((p) => p !== undefined)
  return { main, alternatives }
}

/**
 * Serializes the primary solution and non-empty alternative solutions into a single string.
 */
export function serializeSolutions(main: string, alternatives: string[]): string {
  const cleanAlts = alternatives.map((a) => a.trim()).filter(Boolean)
  if (cleanAlts.length === 0) return main
  return [main, ...cleanAlts].join(ALT_SOLUTION_DELIMITER)
}
