import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@/components/ui/BrandIcon';
import { useAuthStore } from '@/store/auth-store';
import { colors } from '@/theme/architect';

const sections: Record<string, { title: string; description: string; action: string; icon: string }> = {
  home: { title: 'Your starting point', description: 'Access your daily priorities and the four Treksor pillars.', action: 'Choose a section to begin.', icon: 'home-outline' },
  body: { title: 'Build your body', description: 'Find training, movement and your saved workout records.', action: 'Open a workout or activity to get started.', icon: 'barbell-outline' },
  mind: { title: 'Train your mind', description: 'Explore reflection, journaling and mental practices.', action: 'Choose a practice to begin.', icon: 'book-outline' },
  tracking: { title: 'See your progress', description: 'Gold dates represent recorded activity. Tap a date for its saved details.', action: 'Use 7D or 30D to change the period.', icon: 'analytics-outline' },
  progress: { title: 'Your activity history', description: 'Review recorded activities and imported workouts.', action: 'Select a date or a record to explore.', icon: 'calendar-outline' },
  community: { title: 'Your community', description: 'Discover people, conversations and shared experiences.', action: 'Explore the sections available here.', icon: 'people-outline' },
  chat: { title: 'Your guide', description: 'Ask questions and get help navigating your Treksor journey.', action: 'Start with a question.', icon: 'chatbubble-outline' },
  profile: { title: 'Your account', description: 'Manage your personal information and app settings.', action: 'Return here anytime to review your guides.', icon: 'person-outline' },
  today: { title: 'Your day', description: 'Review and record the activities that matter today.', action: 'Choose an activity to record.', icon: 'today-outline' },
};
const humanize = (s: string) => s.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function pageInfo(path: string) {
  const segments = path.split('/').filter(Boolean).filter(s => !/^\(.*\)$/.test(s));
  if (!segments.length || segments.some(s => ['auth','login','register','signup','verify-otp','reset-password'].includes(s))) return null;
  if (segments[0] === 'tracking' && segments.length === 1) return null; // Existing detailed Progress guide
  const last = segments[segments.length - 1] === 'index' ? segments[segments.length - 2] : segments[segments.length - 1];
  if (!last || /^\[/.test(last)) return null;
  const info = sections[last] || sections[segments[0]];
  return { title: info?.title || humanize(last), description: info?.description || 'Explore the tools and records available in this section.', action: info?.action || 'Select an option to continue.', icon: info?.icon || 'compass-outline' };
}
export default function ScreenTutorial() {
  const pathname = usePathname();
  const userId = useAuthStore(s => s.user?.id);
  const authenticated = useAuthStore(s => s.isAuthenticated);
  const [visible, setVisible] = useState(false);
  const [readyPath, setReadyPath] = useState('');
  const info = pageInfo(pathname);
  useEffect(() => {
    let live = true;
    setVisible(false);
    if (!authenticated || !userId || !info) return () => { live = false; };
    const storageKey = 'treksor.screen-guide.v1.' + userId + ':' + pathname;
    void AsyncStorage.getItem(storageKey).then(value => {
      if (live && !value) { setReadyPath(pathname); setVisible(true); }
    }).catch(() => {});
    return () => { live = false; };
  }, [pathname, userId, authenticated]);
  const close = () => {
    setVisible(false);
    if (userId) void AsyncStorage.setItem('treksor.screen-guide.v1.' + userId + ':' + pathname, 'seen').catch(() => {});
  };
  if (!authenticated || !info) return null;
  return <Modal visible={visible && readyPath === pathname} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
    <View style={s.backdrop}><View style={s.panel}>
      <View style={s.top}><Text style={s.eyebrow}>TREKSOR  /  DISCOVER</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close tutorial" onPress={close} style={s.close}><Icon name="close" color={colors.secondary} size={20}/></TouchableOpacity></View>
      <View style={s.visual}><View style={s.visualRing}><Icon name={info.icon} color={colors.gold} size={44}/></View><View style={s.rule}/></View>
      <Text style={s.title}>{info.title}</Text><Text style={s.description}>{info.description}</Text>
      <View style={s.tip}><Icon name="arrow-forward-circle-outline" color={colors.gold} size={20}/><Text style={s.tipText}>{info.action}</Text></View>
      <TouchableOpacity accessibilityRole="button" onPress={close} style={s.button}><Text style={s.buttonText}>Explore screen</Text><Icon name="arrow-forward" color={colors.background} size={18}/></TouchableOpacity>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop:{flex:1,justifyContent:'center',paddingHorizontal:22,backgroundColor:'rgba(0,0,0,0.88)'},
  panel:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:22,padding:22},
  top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  eyebrow:{color:colors.gold,fontSize:11,fontWeight:'700',letterSpacing:1.8},
  close:{width:38,height:38,alignItems:'center',justifyContent:'center'},
  visual:{height:174,backgroundColor:colors.background,borderRadius:16,borderWidth:1,borderColor:colors.border,alignItems:'center',justifyContent:'center',marginTop:12,gap:18},
  visualRing:{width:88,height:88,borderRadius:44,borderWidth:1,borderColor:colors.gold,alignItems:'center',justifyContent:'center'},
  rule:{height:2,width:42,backgroundColor:colors.gold},
  title:{color:colors.text,fontSize:25,lineHeight:32,fontWeight:'600',marginTop:22},
  description:{color:colors.secondary,fontSize:15,lineHeight:23,marginTop:8},
  tip:{flexDirection:'row',alignItems:'center',gap:10,marginTop:20,paddingVertical:14,borderTopWidth:1,borderColor:colors.border},
  tipText:{color:colors.secondary,fontSize:13,lineHeight:20,flex:1},
  button:{height:52,marginTop:10,backgroundColor:colors.gold,borderRadius:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12},
  buttonText:{color:colors.background,fontSize:15,fontWeight:'700'},
});
