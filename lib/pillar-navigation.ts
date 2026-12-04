import { canonicalCategory } from "@/lib/content-publication";
import type { Article } from "@/types/article";
import type { Notice } from "@/lib/notification-inbox";
export const pillars = {
    body: { name: "Body", route: "/body", icon: "barbell-outline" },
    mind: { name: "Mind", route: "/mental", icon: "brain" },
    balance: { name: "Balance", route: "/spiritual", icon: "leaf-outline" },
    purpose: { name: "Purpose", route: "/purpose", icon: "compass-outline" },
} as const;
export type PillarKey = keyof typeof pillars;
export function resolvePillar(path: string, origin?: string): PillarKey | undefined {
    if (path === "/purpose" || path.startsWith("/purpose/"))
        return "purpose";
    if (path === "/body" || path.startsWith("/body/"))
        return "body";
    if (path === "/spiritual" || path.startsWith("/spiritual/"))
        return "balance";
    if (path.startsWith("/mental/myspace") && origin === "purpose")
        return "purpose";
    if (path === "/mental" || path.startsWith("/mental/") || path.startsWith("/mind/"))
        return "mind";
}
export function reflectionOrigin(path: string, origin?: string): "mind" | "purpose" {
    return resolvePillar(path, origin) === "purpose" ? "purpose" : "mind";
}
export function reflectionHome(origin: "mind" | "purpose") {
    return origin === "purpose" ? "/purpose/my-space" : "/mental/myspace";
}
export function displayLabel(value: string) {
    if (value !== value.toUpperCase())
        return value;
    return value.toLowerCase().replace(/^\S/, letter => letter.toUpperCase())
        .replace(/\bAi\b/g, "AI").replace(/\bPdf\b/g, "PDF");
}

/** Unread editorial updates per pillar; reminders do not decorate navigation. */
export function pillarUnreadCounts(items: Notice[]): Record<PillarKey,number> {
    const counts: Record<PillarKey,number> = {body:0,mind:0,balance:0,purpose:0};
    for (const item of items) {
        if (item.read || item.kind === "reminder") continue;
        const pillar = item.kind === "thought" || item.kind === "article" || item.route.startsWith("/article/")
            ? "mind"
            : resolvePillar(item.route);
        if (pillar) counts[pillar] += 1;
    }
    return counts;
}

/** Count each unread article once, using its actual editorial category. */
export function articleUnreadCounts(articles: Record<string, Article[]>): Record<PillarKey,number> {
    const counts: Record<PillarKey,number> = {body:0,mind:0,balance:0,purpose:0};
    const unique = new Map<string, Article>();
    for (const article of Object.values(articles).flat()) {
        const previous = unique.get(article._id);
        unique.set(article._id, {...article, isRead: !!article.isRead || !!previous?.isRead});
    }
    for (const article of unique.values()) {
        if (article.isRead) continue;
        const key = canonicalCategory(article.category).toLowerCase() as PillarKey;
        if (Object.prototype.hasOwnProperty.call(counts,key)) counts[key]++;
    }
    return counts;
}
