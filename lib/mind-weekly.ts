import type { ContentRead } from "@/api/content-notification-state";
import type { LifeMoment } from "@/lib/life-moments";

export type MindWeeklySummary = { thoughts: number | null; articles: number | null; moments: number };

export function summarizeMindWeek(
  reads: ContentRead[] | null,
  moments: LifeMoment[],
  now = Date.now(),
): MindWeeklySummary {
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;
  const recent = reads?.filter(read => {
    const at = Date.parse(read.read_at);
    return Number.isFinite(at) && at >= weekStart && at <= now;
  }) ?? [];
  const count = (kind: "thought" | "article") => reads === null ? null : new Set(
    recent.filter(read => read.content_kind === kind).map(read => read.content_id),
  ).size;
  return {
    thoughts: count("thought"),
    articles: count("article"),
    moments: moments.filter(moment => {
      const at = Date.parse(moment.createdAt);
      return Number.isFinite(at) && at >= weekStart && at <= now;
    }).length,
  };
}
