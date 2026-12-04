import { articleUnreadCounts } from "@/lib/pillar-navigation";
import { canonicalCategory } from "@/lib/content-publication";
import { colors, layout, type } from "@/theme/architect";
import { useContentRefresh } from "@/hooks/useContentRefresh";
import BodyPageHeading from "@/components/BodyPageHeading";
"use client";

import ArticleCard from "@/components/ArticleCard";
import { fetchArticlePopularity, recordArticleEngagement } from "@/lib/article-engagement";
import CategoryFilter from "@/components/ui/CategoryFilter";
import { useArticleStore } from "@/store/article-store";
import { Article } from "@/types/article";
import Ionicons from '@/components/ui/BrandIcon';
import { router, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

interface ArticlesScreenProps {
  mode?: "tab" | "stack";
  category?: string
}
type TabType = "newest" | "popular";


export default function ArticlesScreen({ mode = "tab", category = "All Articles" }: ArticlesScreenProps) {
  const { fetchArticles, loading, articles, error } = useArticleStore();
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState(category === "All Articles" ? category : canonicalCategory(category))
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("newest");
  const [popularity,setPopularity]=useState<Record<string,{opens:number;reads:number}>>({});
  useEffect(()=>{fetchArticlePopularity().then(setPopularity)},[activeTab]);
  const sortedArticles=useMemo(()=>[...(articles[activeCategory]||[])].sort((a,b)=>{
    const date=(item:Article)=>Date.parse(item.date||item.createdAt||"")||0;
    if(activeTab==="popular"){
      const score=(item:Article)=>{const stats=popularity[item._id];return (stats?.reads||0)*3+(stats?.opens||0)};
      return score(b)-score(a)||date(b)-date(a)||a._id.localeCompare(b._id);
    }
    return date(b)-date(a)||(Date.parse(b.createdAt||"")||0)-(Date.parse(a.createdAt||"")||0)||a._id.localeCompare(b._id);
  }),[articles,activeCategory,activeTab,popularity]);
  const categories = ["All Articles", "Body", "Mind", "Balance", "Purpose"]
  const counts = useMemo(()=>articleUnreadCounts(articles),[articles]);
  const unreadCounts = {"All Articles":counts.body+counts.mind+counts.balance+counts.purpose,Body:counts.body,Mind:counts.mind,Balance:counts.balance,Purpose:counts.purpose};

  const fetchArticlesMethod = async (pageNum = 1, refresh = false, category?: string) => {
    if (pageNum === 1) {
      refresh && setRefreshing(true); // : setLoading(true)
    } else {
      setLoadingMore(true);
    }
    const categoryParam = category && category !== "All Articles" ? `${category}` : "all"
    try {
      await fetchArticles(`category=${categoryParam}&page=${pageNum}`);
      //   const response = await fetch(`https://app.treksor.app/api/v1/article?category=Body&page=${pageNum}`)
      //   const data: ApiResponse = await response.json()

      //   if (data.success) {
      // if (pageNum === 1) {
      //   setArticles(data.data)
      // } else {
      //   setArticles((prev) => [...prev, ...data.data])
      // }
      // setTotalPages(data.totalPages)
      // setPage(pageNum)
      //   }
    } catch (error) {
      console.error("Error fetching articles:", error);
    } finally {
      //   setLoading(false)
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const refreshContent = useCallback(() => fetchArticles(`category=${encodeURIComponent(activeCategory === "All Articles" ? "all" : activeCategory)}&page=1`), [activeCategory, fetchArticles]);
  useContentRefresh(refreshContent);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await refreshContent(); } finally { setRefreshing(false); }
  }, [refreshContent]);

  const handleLoadMore = () => {
    if (!loadingMore && page < totalPages) {
      // fetchArticlesMethod(page + 1);
      fetchArticlesMethod(page + 1, false, activeCategory === "All Articles" ? undefined : activeCategory)
    }
  };

  const handleTabPress = (tab: TabType) => {
    setActiveTab(tab);
  };

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category)
  }

  const renderArticleCard = ({ item }: { item: Article }) => {
    return <ArticleCard item={item} handleArticlePress={handleArticlePress} />;
  };

  const handleArticlePress = (article: Article) => {
    const path = mode === "stack" ? `/${category === "Body" ? "body" : category === "Spiritual" ? "spiritual" : "mental"}/articles/${article._id}?category=${activeCategory}` : `/(tabs)/articles/${article._id}?category=${activeCategory}`;
    void recordArticleEngagement(article._id,"open");
    router.push(path as Href);
  };

  const renderFooter = () => {
    if (!loadingMore) return null;

    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#D7B877" />
        <Text style={styles.loadingText}>Loading more...</Text>
      </View>
    );
  };

  const renderEmptyState = () => {
    if (loading) return null;

    return (
      <View style={styles.emptyState}>
        <Ionicons name="document-text-outline" size={64} color="#666666" />
        <Text style={styles.emptyStateText}>No articles found</Text>
        <Text style={styles.emptyStateSubtext}>Pull down to refresh</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <StatusBar style="light" />

      {mode === "stack" && <BodyPageHeading trail={category === "Body" ? "BODY / READING" : category === "Spiritual" ? "BALANCE / READING" : "MIND / READING"} title="Articles" goldTitle style={{paddingTop:insets.top + layout.pageTop,paddingBottom:10}} />}
      {mode === "stack" && (
        <View style={styles.tabContainer}>
          <View style={styles.tabInnerContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === "newest" && styles.activeTab]}
              onPress={() => handleTabPress("newest")}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{selected:activeTab==="newest"}}
            >
              {activeTab === "newest" ? (
                <Text style={[styles.tabText, styles.activeTabText]}>
                  Newest
                </Text>
              ) : (
                <Text style={styles.tabText}>Newest</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === "popular" && styles.activeTab]}
              onPress={() => handleTabPress("popular")}
              activeOpacity={0.8}
            >
              {activeTab === "popular" ? (
                <Text style={[styles.tabText, styles.activeTabText]}>
                  Popular
                </Text>
              ) : (
                <Text style={styles.tabText}>Popular</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {(mode === 'tab' || mode === 'stack') && (
        <CategoryFilter categories={categories} activeCategory={activeCategory} onCategoryChange={handleCategoryChange} unreadCounts={unreadCounts} variant="editorial" />
      )}

      {error && <TouchableOpacity onPress={handleRefresh} accessibilityRole="button"><Text style={{ color: "#D7B877", padding: 16 }}>{error}. Tap to retry.</Text></TouchableOpacity>}
      <View style={styles.resultsRow}><Text style={styles.resultsLabel}>{activeCategory === "All Articles" ? "EXPLORE THE LIBRARY" : activeCategory.toUpperCase()}</Text><Text style={styles.resultsCount}>{sortedArticles.length} {sortedArticles.length===1?"article":"articles"}</Text></View>
      {/* Articles List */}
      <View style={styles.content}>
        {loading && !(articles[activeCategory]?.length) ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#D7B877" />
            <Text style={styles.loadingText}>Loading articles...</Text>
          </View>
        ) : (
          <FlatList
            data={sortedArticles}
            renderItem={renderArticleCard}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#D7B877"
              />
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.1}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={renderEmptyState}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pageHeading:{paddingHorizontal:22,paddingBottom:14},
  eyebrow:{color:"#D7B877",fontSize:13,fontWeight:"700",letterSpacing:1.6},
  pageTitle: { ...type.page, marginTop: 7 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabContainer: {paddingHorizontal:22,paddingTop:3,paddingBottom:8},
  tabInnerContainer: {
    flexDirection: "row",
    gap: 4,
    padding:4,
    backgroundColor: colors.surface,
    borderWidth:1,
    borderColor:colors.border,
    height: 44,
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: colors.goldSoft,
    borderRadius: 9,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.secondary,
  },
  activeTabText: {color:colors.gold},
  resultsRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:22,paddingTop:4,paddingBottom:8},
  resultsLabel:{fontSize:12,fontWeight:"700",letterSpacing:.8,color:colors.gold},
  resultsCount:{...type.caption},
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#AAAAAA",
    fontSize: 16,
    marginTop: 10,
  },
  listContainer: {
    paddingHorizontal: 22,
    paddingVertical: 4,
    paddingBottom: 32,
    gap: 12,
  },
  footerLoader: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#AAAAAA",
    marginTop: 8,
  },
});
