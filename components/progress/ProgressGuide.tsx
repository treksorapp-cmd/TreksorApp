import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme/architect';
import Icon from '@/components/ui/BrandIcon';

const steps = [
  { title: 'Record your day', body: 'Log a hike, walk or workout. Each date counts once, even with multiple activities.', icon: 'add-circle-outline' },
  { title: 'See your consistency', body: 'Gold dates have recorded activity. Tap any date to see its details.', icon: 'calendar-outline' },
  { title: 'Connect your workouts', body: 'Review and save Apple Health workouts to include them in Progress.', icon: 'watch-outline' },
] as const;
const key = (userId?: string) => 'treksor.progress.guide.v1.' + (userId || 'guest');
export function useProgressGuide(userId?: string) {
  const [open, setOpen] = useState(false);
  const [firstWeek, setFirstWeek] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const storageKey = key(userId);
        const raw = await AsyncStorage.getItem(storageKey);
        let record: { started: number; seen: boolean };
        if (raw) {
          const parsed = JSON.parse(raw);
          record = { started: Number(parsed.started) || Date.now(), seen: !!parsed.seen };
        } else {
          record = { started: Date.now(), seen: false };
          await AsyncStorage.setItem(storageKey, JSON.stringify(record));
        }
        if (!live) return;
        setFirstWeek(Date.now() - record.started < 7 * 24 * 60 * 60 * 1000);
        if (!record.seen) setOpen(true);
      } catch { /* Guide stays accessible from Profile even if local storage is unavailable. */ }
    })();
    return () => { live = false; };
  }, [userId]);
  const close = async () => {
    setOpen(false);
    try {
      const storageKey = key(userId);
      const raw = await AsyncStorage.getItem(storageKey);
      const record = raw ? JSON.parse(raw) : { started: Date.now() };
      await AsyncStorage.setItem(storageKey, JSON.stringify({ started: record.started || Date.now(), seen: true }));
    } catch { /* Dismiss remains functional. */ }
  };
  return { open, setOpen, close, firstWeek };
}
export default function ProgressGuide({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  useEffect(() => { if (visible) setIndex(0); }, [visible]);
  const step = steps[index];
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.backdrop}><View style={s.panel}>
      <View style={s.top}><Text style={s.kicker}>TREKSOR · QUICK GUIDE</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close guide" onPress={onClose} style={s.close}><Icon name="close" color={colors.secondary} size={22}/></TouchableOpacity></View>
      <View style={s.icon}><Icon name={step.icon} color={colors.gold} size={34}/></View>
      <Text style={s.title}>{step.title}</Text>
      <Text style={s.body}>{step.body}</Text>
      <View style={s.dots}>{steps.map((_, i) => <View key={i} style={[s.dot, i === index && s.activeDot]}/>)}</View>
      <View style={s.buttons}>{index > 0 && <TouchableOpacity accessibilityRole="button" onPress={() => setIndex(i => i - 1)} style={s.secondary}><Text style={s.secondaryText}>Back</Text></TouchableOpacity>}<TouchableOpacity accessibilityRole="button" onPress={() => index === steps.length - 1 ? onClose() : setIndex(i => i + 1)} style={s.primary}><Text style={s.primaryText}>{index === steps.length - 1 ? 'Done' : 'Next'}</Text></TouchableOpacity></View>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 24 },
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 22, padding: 24 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.gold, fontSize: 11, letterSpacing: 1.5, fontWeight: '600' },
  close: { padding: 8 },
  icon: { alignSelf: 'center', width: 76, height: 76, borderRadius: 38, borderColor: colors.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  title: { color: colors.text, fontSize: 24, fontWeight: '600', textAlign: 'center', marginTop: 20 },
  body: { color: colors.secondary, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 12, minHeight: 70 },
  dots: { flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 24 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  activeDot: { backgroundColor: colors.gold, width: 20 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 26 },
  secondary: { minHeight: 48, paddingHorizontal: 22, justifyContent: 'center' },
  secondaryText: { color: colors.secondary, fontSize: 15 },
  primary: { flex: 1, minHeight: 48, backgroundColor: colors.gold, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.background, fontSize: 15, fontWeight: '700' },
});
