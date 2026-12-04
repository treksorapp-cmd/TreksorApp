import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme/architect';
import Icon from '@/components/ui/BrandIcon';

const steps = [
  { title: 'Log activity', body: 'Record your training, hike or walk.', icon: 'add-circle-outline', label: 'BODY  /  TODAY', metric: '01', sub: 'One day. Every effort.' },
  { title: 'Track progress', body: 'Tap a date to open its saved records.', icon: 'calendar-outline', label: 'PROGRESS  /  30 DAYS', metric: '07', sub: 'Your consistency, at a glance.' },
  { title: 'Connect your watch', body: 'Import saved Apple Health workouts.', icon: 'watch-outline', label: 'APPLE HEALTH  /  WORKOUTS', metric: 'SYNC', sub: 'Your training, in one place.' },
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
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={s.backdrop}><View style={s.panel}>
      <View style={s.top}><Text style={s.kicker}>THE TREKSOR METHOD</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close guide" onPress={onClose} style={s.close}><Icon name="close" color={colors.secondary} size={20}/></TouchableOpacity></View>
      <View style={s.visual}>
        <View style={s.visualHeader}><Text style={s.visualLabel}>{step.label}</Text><Icon name={step.icon} color={colors.gold} size={23}/></View>
        <View style={s.visualCenter}><Text style={s.visualMetric}>{step.metric}</Text><View style={s.goldRule}/><Text style={s.visualSub}>{step.sub}</Text></View>
        <View style={s.visualFooter}>{[0,1,2,3,4,5,6].map((i)=><View key={i} style={[s.visualBar, i<=index*2+1&&s.visualBarActive]}/>)}</View>
      </View>
      <Text style={s.stepNumber}>0{index+1}  /  0{steps.length}</Text>
      <Text style={s.title}>{step.title}</Text>
      <Text style={s.body}>{step.body}</Text>
      <View style={s.footer}><View style={s.dots}>{steps.map((_,i)=><View key={i} style={[s.dot,i===index&&s.activeDot]}/>)}</View><View style={s.buttons}>{index>0&&<TouchableOpacity accessibilityRole="button" onPress={()=>setIndex(i=>i-1)} style={s.secondary}><Text style={s.secondaryText}>Back</Text></TouchableOpacity>}<TouchableOpacity accessibilityRole="button" onPress={()=>index===steps.length-1?onClose():setIndex(i=>i+1)} style={s.primary}><Text style={s.primaryText}>{index===steps.length-1?'Finish':'Continue'}</Text><Icon name="arrow-forward" color={colors.background} size={17}/></TouchableOpacity></View></View>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'rgba(0,0,0,0.88)',justifyContent:'center',paddingHorizontal:22},
  panel:{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:22,padding:20},
  top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingBottom:14},
  kicker:{color:colors.gold,fontSize:13,fontWeight:'700',letterSpacing:2},
  close:{width:38,height:38,alignItems:'center',justifyContent:'center'},
  visual:{height:230,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:18,justifyContent:'space-between'},
  visualHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  visualLabel:{color:colors.secondary,fontSize:12,fontWeight:'600',letterSpacing:1.3},
  visualCenter:{alignItems:'center',justifyContent:'center',gap:12},
  visualMetric:{color:colors.gold,fontSize:64,fontWeight:'500',letterSpacing:-2},
  goldRule:{width:36,height:2,backgroundColor:colors.gold},
  visualSub:{color:colors.secondary,fontSize:14,textAlign:'center'},
  visualFooter:{flexDirection:'row',gap:6},
  visualBar:{height:3,flex:1,borderRadius:3,backgroundColor:colors.border},
  visualBarActive:{backgroundColor:colors.gold},
  stepNumber:{color:colors.gold,fontSize:13,fontWeight:'700',letterSpacing:1.6,marginTop:23},
  title:{color:colors.text,fontSize:25,lineHeight:31,fontWeight:'600',marginTop:8},
  body:{color:colors.secondary,fontSize:15,lineHeight:23,marginTop:8},
  footer:{marginTop:24},
  dots:{flexDirection:'row',gap:7,marginBottom:20},
  dot:{width:6,height:6,borderRadius:3,backgroundColor:colors.border},
  activeDot:{width:22,backgroundColor:colors.gold},
  buttons:{flexDirection:'row',gap:10,alignItems:'center'},
  secondary:{height:50,minWidth:90,paddingHorizontal:18,justifyContent:'center',alignItems:'center',borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surfaceRaised},
  secondaryText:{color:colors.text,fontSize:14,fontWeight:'600'},
  primary:{height:50,flex:1,flexDirection:'row',gap:10,backgroundColor:colors.gold,borderRadius:12,alignItems:'center',justifyContent:'center'},
  primaryText:{color:colors.background,fontSize:15,fontWeight:'700'},
});
