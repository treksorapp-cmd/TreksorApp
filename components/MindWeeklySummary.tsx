import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadContentNotificationState, type ContentRead } from "@/api/content-notification-state";
import { getLifeMoments } from "@/lib/life-moments";
import { summarizeMindWeek, type MindWeeklySummary as Summary } from "@/lib/mind-weekly";
import { useAuthStore } from "@/store/auth-store";
import { colors } from "@/theme/architect";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Text, View } from "react-native";

const empty: Summary = { thoughts: null, articles: null, moments: 0 };

export default function MindWeeklySummary() {
  const owner = useAuthStore(state => state.user?.id);
  const [summary, setSummary] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [readsAvailable, setReadsAvailable] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!owner) {
      setSummary(empty);
      setLoading(false);
      setReadsAvailable(false);
      return;
    }
    setLoading(true);
    void Promise.all([
      loadContentNotificationState(owner).then(value => value.reads).catch(() => null),
      AsyncStorage.getItem(`treksor.content-read-pending.${owner}`).then(raw => {
        const value = JSON.parse(raw || "[]");
        return Array.isArray(value) ? value.filter((item): item is ContentRead => item && typeof item.content_kind === "string" && typeof item.content_id === "string" && typeof item.read_at === "string") : [];
      }).catch(() => [] as ContentRead[]),
      getLifeMoments(owner).catch(() => []),
    ]).then(([remote, pending, moments]) => {
      if (!active || useAuthStore.getState().user?.id !== owner) return;
      const reads = remote === null ? null : [...remote, ...pending];
      setReadsAvailable(reads !== null);
      setSummary(summarizeMindWeek(reads, moments));
      setLoading(false);
    });
    return () => { active = false; };
  }, [owner]));

  const value = (number: number | null) => loading ? "…" : number === null ? "—" : String(number);
  return <View accessibilityLabel="Your Mind this week" style={{ marginTop: 16, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
    <Text style={{ color: colors.gold, fontSize: 10, fontWeight: "800", letterSpacing: 1.35 }}>YOUR MIND THIS WEEK</Text>
    <View style={{ flexDirection: "row", gap: 8, marginTop: 13 }}>
      <Metric value={value(summary.thoughts)} label="Thoughts read" />
      <Metric value={value(summary.articles)} label="Articles read" />
      <Metric value={value(summary.moments)} label="Moments saved" />
    </View>
    {!readsAvailable && !loading && <Text style={{ color: colors.secondary, fontSize: 10, lineHeight: 15, marginTop: 10 }}>Read activity is unavailable right now. Your saved moments are still shown.</Text>}
  </View>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: colors.text, fontSize: 17, fontWeight: "700" }}>{value}</Text><Text numberOfLines={2} style={{ color: colors.secondary, fontSize: 10, lineHeight: 14, marginTop: 3 }}>{label}</Text></View>;
}
