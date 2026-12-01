import { matchesCategory } from "@/lib/content-publication";
import { api } from "@/api/axios";
import axios from "axios";
const CONTENT_FEED = "https://treksor-admin-production.up.railway.app/api/public/content";
import { Article } from "@/types/article";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

let epoch = 0;
const unreadCount = (articles: Record<string, Article[]>) => {
  const unique = new Map<string, boolean>();
  Object.values(articles).flat().forEach(a=>unique.set(a._id,!!a.isRead || !!unique.get(a._id)));
  return [...unique.values()].filter(read=>!read).length;
};

export interface fetchArticleRequest {
  id: string;
  category: string;
}

export interface ArticleResponse {
  data: Article[],
  total: Number,
  page: Number,
  totalPages: Number,
}

interface ArticleState {
  articles: Record<string, Article[]>
  unreadArticlesCount: number;
  loading: boolean;
  error: string | null;
  fetchArticles: (query: string) => Promise<void>;
  fetchArticleById: (data: fetchArticleRequest) => Promise<Article | undefined>;
  getUnreadArticlesCount: () => void;
  markArticleAsRead: (type: string, id: string) => void;
  clearData: () => void;
}

export const useArticleStore = create<ArticleState>()(
  persist(
    (set, get) => ({
      articles: {},
      unreadArticlesCount: 0,
      loading: false,
      error: null,

      fetchArticles: async (query) => {
        const version = epoch;
        set({ loading: true, error: null });
        const params = new URLSearchParams(query);
        const category = params.get("category") || "default";
        const key = category === "all" ? "All Articles" : category;
        try {
          // The legacy API can return only a small subset for category=all.
          // Collect every pillar separately, including their paginated results.
          const sourceCategories = category === "all"
            ? ["all", "Body", "Mental", "Mind", "Spiritual", "Balance", "Purpose"]
            : [category];
          const date = new Date().toISOString().slice(0,10);
          const fetchLegacyCategory = async (sourceCategory: string): Promise<Article[]> => {
            const loadPage = async (page: number) => {
              const response = await api.get<ArticleResponse>(`article?category=${encodeURIComponent(sourceCategory)}&page=${page}&date=${date}`, {timeout:12000});
              return response.data;
            };
            const first = await loadPage(1);
            const records = Array.isArray(first.data) ? [...first.data] : [];
            const declaredPages = Number(first.totalPages);
            const total = Number(first.total);
            const pages = Number.isFinite(declaredPages) && declaredPages > 0
              ? declaredPages
              : Number.isFinite(total) && total > records.length && records.length > 0
                ? Math.ceil(total / records.length)
                : 1;
            if (pages > 1) {
              for (let page=2;page<=pages;page++) {
                if(version!==epoch)return records;
                const result=await loadPage(page);
                if(!Array.isArray(result.data)||result.data.length===0)break;
                records.push(...result.data);
              }
            }
            return records;
          };
          const results = await Promise.allSettled([
            ...sourceCategories.map(fetchLegacyCategory),
            axios.get<ArticleResponse>(`${CONTENT_FEED}?type=articles`, {timeout:12000}),
          ]);
          const legacy:Article[] = [];
          for(const result of results.slice(0,sourceCategories.length)){
            if(result.status==="fulfilled" && Array.isArray(result.value))legacy.push(...result.value);
          }
          const editorialResult=results[sourceCategories.length];
          const editorialPayload=editorialResult.status==="fulfilled" && !Array.isArray(editorialResult.value) ? editorialResult.value.data : null;
          const editorial:Article[]=Array.isArray(editorialPayload?.data)?editorialPayload.data:[];
          if(results.every(result=>result.status==="rejected"))throw new Error("Unable to load articles");
          if(category==="all"&&results.slice(0,sourceCategories.length).some(result=>result.status==="rejected")){
            console.warn("Some article categories could not be loaded; showing available content");
          }
          const unique = Array.from(new Map([...legacy, ...editorial].filter(article => article && typeof article._id === "string").map(article => [article._id, article])).values()).sort((a,b) => {
            const aDate = Date.parse(a.date || "") || 0;
            const bDate = Date.parse(b.date || "") || 0;
            return bDate - aDate;
          });
          if(version !== epoch) return;
          set(state => {
            const records = unique.map(article => ({ ...article, isRead: Object.values(state.articles).flat().some(old => old._id === article._id && old.isRead) }));
            const next = { ...state.articles, [key]: records.filter(article => matchesCategory(article.category, category)) };
            // The dashboard returns the full editorial catalogue: populate every pillar
            // immediately, rather than leaving a stale category cache behind.
            for (const pillar of ["Body", "Mind", "Mental", "Balance", "Spiritual", "Purpose"]) {
              const previous = (category === "all" ? [] : state.articles[pillar] || []).filter(article => !editorial.some(item => item._id === article._id));
              const current = records.filter(article => matchesCategory(article.category, pillar));
              next[pillar] = Array.from(new Map([...previous, ...current].map(article => [article._id, article])).values());
            }
            if (category === "all") {
              // A full refresh is authoritative for every cached category.
              for (const cached of Object.keys(next)) next[cached] = records.filter(article=>matchesCategory(article.category,cached));
              next["All Articles"] = records;
            }
            return { loading: false, articles: next, unreadArticlesCount: unreadCount(next) };
          });
        } catch (error) {
          if(version !== epoch) return;
          set({ loading: false, error: "Unable to load articles" });
          console.error("Article sync failed", error);
        }
      },

      fetchArticleById: async ({id}) => {
        const find=()=>Object.values(get().articles).flat().find(article=>article._id===id);
        const cached=find();
        if(cached)return cached;
        // Fresh pillar cards can be the first entry point, before any article list was opened.
        await get().fetchArticles("category=all");
        return find();
      },

      clearData: () => {
        epoch++;
        set({ articles: {}, unreadArticlesCount: 0, loading: false, error: null });
      },

      getUnreadArticlesCount: () => set({unreadArticlesCount:unreadCount(get().articles)}),

      markArticleAsRead: (type: string, id: string) => {
        set(state => {
          const articles = Object.fromEntries(Object.entries(state.articles).map(([key, list]) => [key, list.map(article => article._id === id ? { ...article, isRead: true } : article)]));
          return { articles, unreadArticlesCount: unreadCount(articles) };
        });
      },

    }),
    {
      name: "article-storage-1.0",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        articles: state.articles,
        unreadArticlesCount: state.unreadArticlesCount,
      }),
    }
  )
);
