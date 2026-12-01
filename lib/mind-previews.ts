import type { Article } from "@/types/article";
import type { PowerThought } from "@/types/powerThought";
import type { PillarUpdate } from "@/store/pillar-updates-store";

function timeField(row: object, keys: string[]): number {
  const fields = row as Record<string, unknown>;
  for (const key of keys) {
    const value = fields[key];
    if (typeof value !== "string" || !value.trim()) continue;
    const timestamp = Date.parse(value);
    if (Number.isFinite(timestamp)) return timestamp;
  }
  return NaN;
}

// Do not invent a publication date for a legacy item without one.
export function latestDated<T>(rows: T[], date: (row: T) => number, now = Date.now()): { item?: T; dated: boolean } {
  const eligible = rows.map(item => ({ item, time: date(item) })).filter(row => !Number.isFinite(row.time) || row.time <= now);
  const ordered = eligible.filter(row => Number.isFinite(row.time)).sort((a, b) => b.time - a.time);
  return { item: (ordered[0] || eligible[0])?.item, dated: ordered.length > 0 && ordered.length === eligible.length };
}

export function pickThought(rows: PowerThought[], day: string): PowerThought | undefined {
  return rows.filter(row => typeof row.thought === "string" && row.thought.trim() && /^\d{4}-\d{2}-\d{2}/.test(row.date) && row.date.slice(0, 10) <= day)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function articleDate(article: Article, updates: PillarUpdate[]): number {
  const time = timeField(article, ["publishedAt", "published_at", "publish_date", "scheduled_at", "date"]);
  if (Number.isFinite(time)) return time;
  const id = article._id;
  const matching = updates.filter(item => {
    const kind = (item.kind || item.id.split(":")[0]).toLowerCase().replace(/[ _-]/g, "");
    const href = item.href.split(/[?#]/)[0].replace(/\/$/, "");
    const contentId = (item as unknown as Record<string, unknown>).contentId;
    return item.pillar === "Mind" && (kind === "article" || kind === "articles" || /^\/(?:mental\/articles|article|\(tabs\)\/articles)\//.test(href)) &&
      (item.id === id || item.id.endsWith(":" + id) || item.id.endsWith("-" + id) || contentId === id || href.endsWith("/" + id));
  }).map(item => Date.parse(item.publishedAt)).filter(Number.isFinite);
  return matching.length ? Math.max(...matching) : timeField(article, ["createdAt", "created_at"]);
}

export const sharedDate = (row: object) => timeField(row, ["sharedAt", "shared_at", "publishedAt", "published_at", "createdAt", "created_at"]);
export const momentDate = (row: object) => timeField(row, ["taken_on"]);

export function imageUri(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return undefined;
  return "https://app.treksor.com/" + value.replace(/^\/+/, "");
}

const prompts = [
  "What deserves your attention today?",
  "What small action would make today meaningful?",
  "What have you learned about yourself lately?",
  "What is worth protecting your energy for?",
  "What are you grateful for right now?",
  "What can you approach with more clarity?",
  "What progress is worth recognising?",
];
export function reflectionPrompt(day: string): string {
  const timestamp = Date.parse(day + "T00:00:00Z");
  const index = Number.isFinite(timestamp) ? Math.floor(timestamp / 86400000) : 0;
  return prompts[((index % prompts.length) + prompts.length) % prompts.length];
}
