import BrandIcon from "@/components/ui/BrandIcon";
import type { PillarGridAction } from "@/components/PillarActionGrid";
import { getSharedMoments, type SharedMoment } from "@/api/profile-moments";
import { useContentRefresh } from "@/hooks/useContentRefresh";
import { publicationDay, matchesCategory } from "@/lib/content-publication";
import { latestDated, pickThought, articleDate, sharedDate, momentDate, imageUri, reflectionPrompt } from "@/lib/mind-previews";
import { useArticleStore } from "@/store/article-store";
import { usePowerThoughtStore } from "@/store/thought-store";
import { useAuthStore } from "@/store/auth-store";
import { usePillarUpdates } from "@/store/pillar-updates-store";
import { colors } from "@/theme/architect";
import { Image } from "expo-image";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Preview = { eyebrow: string; text: string; image?: string; personal?: boolean };
type MomentResult = { owner: string; items: SharedMoment[]; failed: boolean };

function Thumbnail({ uri, personal }: { uri: string; personal?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <Image source={{ uri }} style={styles.thumbnail} contentFit="cover"
    cachePolicy={personal ? "none" : "memory-disk"} onError={() => setFailed(true)} />;
}

export default function MindDynamicGrid({ actions }: { actions: PillarGridAction[] }) {
  const owner = useAuthStore(s => s.user?.id);
  const thoughts = usePowerThoughtStore(s => s.powerThoughts);
  const thoughtLoading = usePowerThoughtStore(s => s.loading);
  const thoughtError = usePowerThoughtStore(s => s.error);
  const fetchThoughts = usePowerThoughtStore(s => s.fetchPowerThoughts);
  const articles = useArticleStore(s => s.articles);
  const articleLoading = useArticleStore(s => s.loading);
  const articleError = useArticleStore(s => s.error);
  const fetchArticles = useArticleStore(s => s.fetchArticles);
  const updates = usePillarUpdates(s => s.items);
  const updateOwner = usePillarUpdates(s => s.owner);
  const [day, setDay] = useState(publicationDay);
  const [moments, setMoments] = useState<MomentResult | null>(null);
  const request = useRef(0);

  const refresh = useCallback(async () => {
    setDay(publicationDay());
    const seq = ++request.current;
    const loadMoments = async () => {
      if (!owner) return;
      // The existing profile endpoint enforces sharing and account permissions.
      // Never use the private photo calendar as a public-photo fallback.
      try {
        const rows = await getSharedMoments(owner);
        if (seq === request.current && useAuthStore.getState().user?.id === owner) {
          setMoments({ owner, items: rows.filter(row => row.user_id === owner), failed: false });
        }
      } catch {
        if (seq === request.current && useAuthStore.getState().user?.id === owner) {
          setMoments({ owner, items: [], failed: true });
        }
      }
    };
    await Promise.allSettled([fetchThoughts(owner), fetchArticles("category=all&page=1"), loadMoments()]);
  }, [owner, fetchThoughts, fetchArticles]);
  useEffect(() => () => { request.current += 1; }, [owner]);
  useContentRefresh(refresh);

  const thought = pickThought(thoughts, day);
  // The complete article catalogue is independent from unread notification counts.
  const catalogue = articles["All Articles"] ?? [...(articles.Mind || []), ...(articles.Mental || [])];
  const mindArticles = Array.from(new Map(catalogue.filter(a => matchesCategory(a.category, "Mind")).map(a => [a._id, a])).values());
  const latest = latestDated(mindArticles, a => articleDate(a, owner && updateOwner === owner ? updates : []));
  const ownMoments = owner && moments?.owner === owner ? moments : null;
  const shared = latestDated(ownMoments?.items || [], sharedDate);
  const byPhotoDate = latestDated(ownMoments?.items || [], momentDate);
  const moment = shared.dated ? shared.item : byPhotoDate.item;
  const previews: Record<string, Preview> = {
    "Power thoughts": {
      eyebrow: thought ? (thought.date.slice(0, 10) === day ? "TODAY'S THOUGHT" : "LATEST THOUGHT") : "DAILY INSPIRATION",
      text: thought?.thought || (thoughtError ? "Thought unavailable. Open to retry." : thoughtLoading ? "Loading your thought…" : "Your next thought awaits."),
    },
    "Articles": {
      eyebrow: latest.dated ? "LATEST ARTICLE" : "READ & REFLECT",
      text: latest.item?.title || (articleError ? "Articles unavailable. Open to retry." : articleLoading ? "Loading articles…" : "Discover your next read."),
      image: imageUri(latest.item?.image),
    },
    "Life moments": {
      eyebrow: moment && shared.dated ? "LAST SHARED" : "YOUR SHARED MOMENTS",
      text: moment ? (moment.caption?.trim() || "A moment worth keeping.") : !owner ? "Your moments belong to you." : ownMoments?.failed ? "Open your calendar to explore." : !ownMoments ? "Loading your moments…" : "Share a moment from your calendar.",
      image: moment?.photoUrl,
      personal: true,
    },
    "My space": {
      eyebrow: "TODAY'S REFLECTION",
      text: reflectionPrompt(day),
    },
  };

  return <View style={styles.grid}>
    {actions.map(action => {
      const preview = previews[action.label];
      return <TouchableOpacity key={action.label} accessibilityRole="button"
        accessibilityLabel={`${action.label}${action.badge ? `, ${action.badge} new` : ""}${preview?.text ? `. ${preview.text}` : ""}`}
        activeOpacity={0.8} onPress={action.onPress} style={styles.card}>
        <View style={styles.top}>
          <BrandIcon name={action.icon} size={21} color={colors.gold}/>
          {!!action.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{action.badge > 99 ? "99+" : action.badge}</Text></View> : <BrandIcon name="arrow-forward" size={15} color={colors.gold}/>}
        </View>
        <View style={styles.preview}>
          {preview && <>
            <Text style={styles.eyebrow}>{preview.eyebrow}</Text>
            {!!preview.image && <Thumbnail key={preview.image} uri={preview.image} personal={preview.personal}/>}
            <Text numberOfLines={preview.image ? 2 : 4} style={styles.previewText}>{preview.text}</Text>
          </>}
        </View>
        <View style={styles.footer}>
          <Text style={styles.label}>{action.label}</Text>
        </View>
      </TouchableOpacity>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 11, flexGrow: 1, alignContent: "stretch" },
  card: { width: "48.5%", minHeight: 168, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 13, justifyContent: "space-between", gap: 9 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: "center", justifyContent: "center", backgroundColor: colors.notification },
  badgeText: { color: "#FFFFFF", fontSize: 9, lineHeight: 12, fontWeight: "800" },
  preview: { flexGrow: 1, justifyContent: "center", gap: 6 },
  eyebrow: { color: colors.gold, fontSize: 9, lineHeight: 13, fontWeight: "800", letterSpacing: 0.7 },
  previewText: { color: colors.secondary, fontSize: 12, lineHeight: 17, fontWeight: "500" },
  thumbnail: { width: "100%", height: 58, borderRadius: 8, backgroundColor: colors.surfaceRaised },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  label: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: "700" },
});
