export function parseSubjectParts(parts?: string | null): string[] {
  if (!parts) return []
  try {
    const parsed = JSON.parse(parts)
    if (Array.isArray(parsed)) {
      return parsed.map((p) => String(p).trim()).filter(Boolean)
    }
  } catch {
    return parts
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
  }
  return []
}
