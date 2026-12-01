import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

const ENDPOINT = "https://treksor-admin-production.up.railway.app/api/public/article-engagement";
const SESSION_KEY = "treksor-article-engagement-session-v1";
let sessionPromise: Promise<string> | null = null;

async function getSession() {
  if (!sessionPromise) sessionPromise = (async () => {
    const existing = await AsyncStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated = Crypto.randomUUID();
    await AsyncStorage.setItem(SESSION_KEY, generated);
    return generated;
  })().catch(error => { sessionPromise = null; throw error; });
  return sessionPromise;
}

export async function recordArticleEngagement(articleId: string, event: "open" | "read") {
  if (!articleId) return;
  try {
    const session_id = await getSession();
    await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ article_id: articleId, session_id, event }),
    });
  } catch (error) {
    console.warn("Article engagement could not be recorded", error);
  }
}

export async function fetchArticlePopularity(): Promise<Record<string, { opens: number; reads: number }>> {
  try {
    const response = await fetch(ENDPOINT, { headers: { "Cache-Control": "no-cache" } });
    if (!response.ok) return {};
    const payload = await response.json();
    const result: Record<string, { opens: number; reads: number }> = {};
    for (const item of Array.isArray(payload.data) ? payload.data : []) {
      if (typeof item.article_id === "string") result[item.article_id] = {
        opens: Number(item.opens) || 0,
        reads: Number(item.reads) || 0,
      };
    }
    return result;
  } catch { return {}; }
}
