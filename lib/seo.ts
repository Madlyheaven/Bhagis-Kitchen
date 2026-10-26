export const SITE_URL = "https://bhagiskitchen.in";

export function searchDescription(description: string): string {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= 160) return normalized;

  const excerpt = normalized.slice(0, 157);
  return `${excerpt.slice(0, excerpt.lastIndexOf(" "))}…`;
}
