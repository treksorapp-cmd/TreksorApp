import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@/components/ui/BrandIcon';
import { dayDate, displayDay } from '@/lib/progress-metrics';
import { buildProgressSummary, type RecentProgress } from '@/lib/progress-summary';
import { colors, type } from '@/theme/architect';

type Props = {
  children?: React.ReactNode; unavailable?: boolean;
  summary: ReturnType<typeof buildProgressSummary>; period: 7 | 30;
  loading: boolean; error: boolean; onRetry: () => void;
  health: { loading: boolean; error: boolean; hasSnapshot: boolean; savedAt: string | null };
  onConnections: () => void; onEvent: (event: RecentProgress) => void; onDetails: () => void;
  onPeriod: (period: 7 | 30) => void; onDay: (date: string) => void;
};

export default function ProgressSummary({ children, unavailable=false, summary, period, loading, error, onRetry, health, onConnections, onEvent, onDetails, onPeriod, onDay }: Props) {
  const [insightsOpen, setInsightsOpen] = useState(false);
  const active = summary.activeDays;
  const recorded = summary.recent.length;
  const watchSessions = summary.watch.sessions;
  const watchMinutes = summary.watch.minutes;
  const share = period ? active / period : 0;
  const wins = active === 0
    ? 'Your next chapter starts with one action.'
    : share >= 0.8 ? `${active} active days. Outstanding consistency.`
    : share >= 0.45 ? `${active} active days. You're building momentum.`
    : `${active} active ${active === 1 ? 'day' : 'days'}. Every step matters.`;
  const nextStep = active === 0
    ? 'Choose one achievable action to record today.'
    : active === period
      ? 'Protect your momentum with time to recover.'
      : 'Try adding one more active day to your next ' + period + '-day window.';
  const periodName = period === 7 ? 'LAST 7 DAYS' : 'LAST 30 DAYS';
  const dataCaution = error || health.error || health.loading;
  const at = health.savedAt ? new Date(health.savedAt) : null;
  const imported = at && Number.isFinite(+at) ? at.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : null;
  const healthLabel = health.loading ? 'Apple Health · Syncing' : health.error ? 'Apple Health · Retry' : health.hasSnapshot ? 'Apple Health · ' + (imported || 'Connected') : 'Connect Apple Health';
  return <>
    <View style={s.summary}>
      <View style={s.periodHeader}><Text style={s.eyebrow}>ACTIVITY</Text><View style={s.periodOptions}>{([7, 30] as const).map(value => <TouchableOpacity key={value} accessibilityRole="button" accessibilityLabel={`Show last ${value} days`} accessibilityState={{selected: period === value}} onPress={() => onPeriod(value)} style={[s.periodOption, period === value && s.periodSelected]}><Text style={[s.periodText, period === value && s.periodTextSelected]}>{value}D</Text></TouchableOpacity>)}</View></View>
      {unavailable ? <Text style={s.caption}>Progress unavailable</Text> : loading ? <View style={s.loading}><ActivityIndicator color={colors.gold}/><Text style={s.caption}>Loading…</Text></View> : <>
        <View accessible accessibilityLabel={summary.activeDays + ' of ' + period + ' days with recorded activity'} style={s.scoreRow}><Text style={s.score}>{summary.activeDays}<Text style={s.denominator}> / {period}</Text></Text><Text style={s.scoreLabel}>active days</Text></View>
        <View style={s.days}>{summary.days.map(day => <TouchableOpacity key={day.date} onPress={() => onDay(day.date)} accessibilityRole="button" style={s.day} accessibilityLabel={displayDay(day.date) + ': ' + (day.active ? 'activity recorded' : 'no record')}><View style={[s.dayCircle, day.active && s.dayActive]}><Text style={[s.dayNumber, day.active && s.dayNumberActive]}>{dayDate(day.date)?.getDate()}</Text></View>{period === 7 && <Text style={s.dayLabel}>{dayDate(day.date)?.toLocaleDateString(undefined, { weekday: 'narrow' })}</Text>}</TouchableOpacity>)}</View>
      </>}
      {!loading && !unavailable && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open your progress highlights and detailed activity" onPress={() => setInsightsOpen(true)} activeOpacity={0.84} style={s.insightCard}>
        <View style={s.insightHeader}><Text style={s.insightEyebrow}>{periodName + ' · YOUR HIGHLIGHTS'}</Text><Icon name="chevron-forward" color={colors.gold} size={17}/></View>
        <Text style={s.insightWin}>{wins}</Text>
        <Text style={s.insightNext}>NEXT STEP  ·  {nextStep}</Text>
        <Text style={s.insightLink}>View insights  →</Text>
      </TouchableOpacity>}
      <View style={s.legend}><View style={s.legendDot}/><Text style={s.caption}>Recorded</Text><View style={[s.legendDot, s.legendEmpty]}/><Text style={s.caption}>Not recorded</Text></View>
      {health.hasSnapshot && !health.loading && <View style={s.watchSummary}><Icon name="watch-outline" size={18} color={colors.gold}/><View style={s.flex}><Text style={s.watchTitle}>{summary.watch.sessions} imported workouts · {summary.watch.minutes} min</Text></View></View>}
      {(error || health.error) && <TouchableOpacity accessibilityRole="button" onPress={onRetry} style={s.retry}><Text accessibilityRole="alert" style={s.error}>Sync issue · Retry</Text></TouchableOpacity>}
    </View>
    <View style={s.actions}>{children}</View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Explore activity calendar and daily details" onPress={onDetails} style={s.detailsLink}><View style={s.flex}><Text style={s.detailsTitle}>Explore activity</Text><Text style={s.caption}>Daily details</Text></View><Icon name="chevron-forward" color={colors.gold} size={19}/></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Review saved workouts and Apple Health import settings" onPress={onConnections} style={s.connection}><Icon name="watch-outline" color={colors.muted} size={20}/><Text accessibilityLiveRegion="polite" style={s.healthStatus}>{healthLabel}</Text><Icon name="chevron-forward" color={colors.muted} size={17}/></TouchableOpacity>
    <Modal visible={insightsOpen} transparent animationType="slide" onRequestClose={() => setInsightsOpen(false)}>
      <View style={s.insightBackdrop}><View style={s.insightSheet}>
        <View style={s.insightSheetTop}><Text style={s.insightEyebrow}>{periodName} · IN REVIEW</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close progress details" onPress={() => setInsightsOpen(false)} style={s.closeButton}><Icon name="close" color={colors.text} size={23}/></TouchableOpacity></View>
        <ScrollView contentContainerStyle={s.insightSheetContent}>
          <Text style={s.insightTitle}>Progress worth noticing.</Text>
          <Text style={s.insightWin}>{wins}</Text>
          {dataCaution && <Text style={s.insightFootnote}>Some sources are still syncing or unavailable; totals may change.</Text>}
          <View style={s.insightMetrics}>
            <View style={s.insightMetric}><Text style={s.insightValue}>{active} / {period}</Text><Text style={s.caption}>Active days</Text></View>
            <View style={s.insightMetric}><Text style={s.insightValue}>{recorded}</Text><Text style={s.caption}>Recorded activity entries</Text></View>
            {health.hasSnapshot && <><View style={s.insightMetric}><Text style={s.insightValue}>{watchSessions}</Text><Text style={s.caption}>Apple Health workouts</Text></View><View style={s.insightMetric}><Text style={s.insightValue}>{watchMinutes}</Text><Text style={s.caption}>Apple Health minutes</Text></View></>}
          </View>
          <Text style={s.insightSubheading}>YOUR NEXT STEP</Text><Text style={s.insightBody}>{nextStep}</Text>
          <Text style={s.insightFootnote}>Based on saved Treksor actions and the latest imported Apple Health snapshot. Active days count each calendar day once; workout records from different sources are not automatically deduplicated. An unrecorded day is not a failed day.</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => setInsightsOpen(false)} style={s.insightDone}><Text style={s.insightDoneText}>Keep going</Text></TouchableOpacity>
        </ScrollView>
      </View></View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  insightCard: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14, paddingBottom: 3, gap: 6 },
  insightHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  insightEyebrow: { ...type.eyebrow, color: colors.gold, fontSize: 10, letterSpacing: 1.3 },
  insightWin: { color: colors.text, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  insightNext: { color: colors.secondary, fontSize: 12, lineHeight: 18 },
  insightLink: { color: colors.gold, fontSize: 12, fontWeight: '600', marginTop: 4 },
  insightBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  insightSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderColor: colors.border, borderWidth: 1, maxHeight: '85%' },
  insightSheetTop: { paddingHorizontal: 22, paddingTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  insightSheetContent: { paddingHorizontal: 22, paddingBottom: 42, paddingTop: 12, gap: 16 },
  insightTitle: { ...type.section, color: colors.text },
  insightMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  insightMetric: { width: '47%', flexGrow: 1, padding: 15, borderRadius: 13, backgroundColor: colors.surfaceRaised, gap: 4 },
  insightValue: { color: colors.gold, fontSize: 26, fontWeight: '600' },
  insightSubheading: { color: colors.gold, fontSize: 13, fontWeight: '600' },
  insightBody: { ...type.body, color: colors.text },
  insightFootnote: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  insightDone: { backgroundColor: colors.gold, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  insightDoneText: { color: colors.background, fontSize: 14, fontWeight: '700' },
  summary: { backgroundColor: colors.surface, borderColor: 'rgba(215,184,119,0.18)', borderWidth: 1, borderRadius: 22, padding: 20, gap: 16 },
  eyebrow: { ...type.eyebrow, fontSize: 12 },
  watchSummary: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 },
  watchTitle: { color: colors.text, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  periodHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  periodOptions: { flexDirection: 'row', gap: 6 },
  periodOption: { minWidth: 46, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  periodSelected: { borderColor: colors.gold, backgroundColor: colors.surfaceRaised },
  periodText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  periodTextSelected: { color: colors.gold },
  scoreRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 12 },
  score: { color: colors.gold, fontSize: 54, lineHeight: 66, fontWeight: '600', fontVariant: ['tabular-nums'] },
  denominator: { fontSize: 23, color: colors.muted, fontWeight: '400' }, scoreLabel: { color: colors.secondary, fontSize: 16, lineHeight: 24 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, day: { width: '12.4%', gap: 6, alignItems: 'center' }, dayCircle: { width: 34, height: 34, maxWidth: '100%', borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised, justifyContent: 'center', alignItems: 'center' }, dayActive: { backgroundColor: colors.gold, borderColor: colors.gold }, dayNumber: { color: colors.secondary, fontSize: 12, fontWeight: '600' }, dayNumberActive: { color: colors.background }, dayLabel: { color: colors.muted, fontSize: 11 }, legend: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }, legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold }, legendEmpty: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 19, flexShrink: 1 },
  actions: { marginTop: 16 },
  healthStatus: { color: colors.muted, fontSize: 14, lineHeight: 21, flexShrink: 1 },
  connection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8, minHeight: 52, marginTop: 18 },
  link: { color: colors.gold, fontSize: 14, fontWeight: '600', lineHeight: 21 }, flex: { flex: 1, minWidth: 0 },
  loading: { minHeight: 130, justifyContent: 'center', alignItems: 'center', gap: 10 }, retry: { minHeight: 44, justifyContent: 'center' }, error: { color: colors.danger, fontSize: 14, lineHeight: 21 },
  detailsLink: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, paddingVertical: 16, paddingHorizontal: 18, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface }, detailsTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 20 }, title: { ...type.card, flexShrink: 1 }, textButton: { minHeight: 44, justifyContent: 'center' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border }, eventTitle: { color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: '600' },
  empty: { paddingVertical: 20, color: colors.muted, fontSize: 14, lineHeight: 22 },
});
