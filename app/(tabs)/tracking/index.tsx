import { useScrollToTop } from "@react-navigation/native";
import {readBalance,practiceStats} from "@/lib/balance/practice";
import ProgressGuide, { useProgressGuide } from "@/components/progress/ProgressGuide";
import ProgressSummary from "@/components/progress/ProgressSummary";
import { useProgressHealth } from "@/hooks/useProgressHealth";
import { buildProgressSummary } from "@/lib/progress-summary";
import JourneyCard from "@/components/JourneyCard";
import WeeklyHabits from "@/components/WeeklyHabits";
import DailyWork from "@/components/DailyWork";
import WalkingSummary from "@/components/WalkingSummary";
import { useWalks } from "@/hooks/useWalks";
import { useDailyActivities } from "@/hooks/useDailyActivities";
import Icon from "@/components/ui/BrandIcon";
import JourneyDashboard from "@/components/progress/JourneyDashboard";
import {getJourneyCheckIns} from "@/lib/journey-checkins";
import {getSharedTodayDates} from "@/lib/shared-today";
import {getLifeMoments} from "@/lib/life-moments";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ImageBackground } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BodyPageHeading from "@/components/BodyPageHeading";
import ProgressDashboard from "@/components/progress/ProgressDashboard";
import ProgressSyncStatus from "@/components/ProgressSyncStatus";
import ActivityLogModal from "@/components/ActivityLogModal";
import AddTrackerModal from "@/components/AddTrackerModal";
import CalendarModal from "@/components/ui/CalendarModal";
import { useAuthStore } from "@/store/auth-store";
import { useTrackingStore } from "@/store/tracking-store";
import { useWorkoutStore } from "@/store/workout-store";
import { useMySpaceStore } from "@/store/myspace-store";
import { useMediationStore } from "@/store/mediation-store";
import { useArticleStore } from "@/store/article-store";
import { getEntries } from "@/lib/mood-journal";
import { buildProgressOverview, dayKey, dayDate, displayDay } from "@/lib/progress-metrics";
import { isProgressAccountReady, prepareProgressAccount } from "@/lib/local-progress";
import { colors, layout, type } from "@/theme/architect";

export default function TrackingScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const health = useProgressHealth();
  const scroll = useRef<ScrollView>(null);
  const instantScroll = useRef({scrollToTop:()=>scroll.current?.scrollTo({y:0,animated:false})});
  useScrollToTop(instantScroll);
  useFocusEffect(useCallback(()=>{scroll.current?.scrollTo({y:0,animated:false});return()=>{scroll.current?.scrollTo({y:0,animated:false})}},[]));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"activity" | "wellbeing" | "plan">("activity");
  const walks = useWalks();
  const dailyWork = useDailyActivities();
  const userId = useAuthStore(s => s.user?.id);
  const guide = useProgressGuide(userId);
  const trackingData = useTrackingStore(s => s.trackingData);
  const { checkIns, gymSets, completedGymSessions } = useWorkoutStore();
  const reflections = useMySpaceStore(s => s.myspaces);
  const meditations = useMediationStore(s => s.mediation);
  const { articles } = useArticleStore();
  const [showRecorder,setShowRecorder]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const [showAdvanced,setShowAdvanced]=useState(false);
  const [period, setPeriod] = useState<7 | 30 | 180 | 365>(7);
  const [periodOffset, setPeriodOffset] = useState(0);
  const [now, setNow] = useState(new Date());
  const [reload, setReload] = useState(0);
  const [balanceStats,setBalanceStats]=useState<{sessions:number;streak:number}|null>(null);
  const [extras, setExtras] = useState<{ owner?: string; ready: boolean; accountError: boolean; activityError:boolean; journalDates: string[]; journeyDates:string[]; sharedToday:boolean|null; momentDates:string[]; visionAnswers: unknown[] | null; journalLoading: boolean; visionLoading: boolean; journalError: boolean; visionError: boolean }>({ ready: false, accountError: false, activityError:false, journalDates: [], journeyDates:[], sharedToday:null, momentDates:[], visionAnswers: null, journalLoading: true, visionLoading: true, journalError: false, visionError: false });
  const [showAddTracker, setShowAddTracker] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const pendingModalAction = useRef<(() => void) | null>(null);
  const afterDismiss = () => { const action = pendingModalAction.current; pendingModalAction.current = null; action?.(); };
  const afterClose = (close: () => void, action: () => void) => {
    if (Platform.OS === "ios") pendingModalAction.current = action;
    close();
    if (Platform.OS !== "ios") action();
  };
  const [log, setLog] = useState<{ date: string; trackerId?: string } | null>(null);

  useFocusEffect(useCallback(()=>{let active=true;setBalanceStats(null);if(userId)void readBalance(userId).then(data=>{if(active){const stats=practiceStats(data);setBalanceStats({sessions:stats.sessions,streak:stats.streak})}}).catch(()=>{});return()=>{active=false}},[userId,reload]));
  useFocusEffect(useCallback(() => {
    let active = true;
    setNow(new Date());
    setExtras(previous => previous.owner === userId && previous.ready ? previous : { owner: userId, ready: false, accountError: false, activityError:false, journalDates: [], journeyDates:[], sharedToday:null, momentDates:[], visionAnswers: null, journalLoading: true, visionLoading: true, journalError: false, visionError: false });
    void (async () => {
      try { if (userId && !isProgressAccountReady(userId)) await prepareProgressAccount(userId); }
      catch { if (active) setExtras(s => ({ ...s, accountError: true })); return; }
      if (!active) return;
      setExtras(s => ({ ...s, ready: true }));
    void Promise.allSettled([getJourneyCheckIns(userId||""),getSharedTodayDates(userId||"")]).then(results=>{if(!active)return;const local=results[0].status==="fulfilled"?results[0].value.map(row=>row.date):[];const remote=results[1].status==="fulfilled"?results[1].value:[];setExtras(s=>({...s,journeyDates:[...new Set([...local,...remote])].sort(),activityError:results.some(result=>result.status==="rejected"),sharedToday:results[1].status==="fulfilled"?remote.includes(dayKey()):null}))});
    void getLifeMoments(userId||"").then(rows=>{if(active)setExtras(s=>({...s,momentDates:rows.map(row=>row.date)}))}).catch(()=>{if(active)setExtras(s=>({...s,activityError:true}))});
    void getEntries(userId || "").then(entries => {
      if (active) setExtras(s => ({ ...s, journalDates: entries.map(e => e.date), journalLoading: false }));
    }).catch(() => { if (active) setExtras(s => ({ ...s, journalError: true, journalLoading: false })); });
    void AsyncStorage.getItem("treksor.vision-board.v1").then(raw => {
      const saved = raw ? JSON.parse(raw) : [];
      const answers = Array.isArray(saved) ? saved : saved?.answers;
      if (!Array.isArray(answers)) throw new Error("Invalid saved vision");
      if (active) setExtras(s => ({ ...s, visionAnswers: answers, visionLoading: false }));
    }).catch(() => { if (active) setExtras(s => ({ ...s, visionError: true, visionLoading: false })); });
    })();
    return () => { active = false; };
  }, [userId, reload]));
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => { if (state === "active") setReload(v => v + 1); });
    const clock = setInterval(() => setNow(new Date()), 60000);
    return () => { sub.remove(); clearInterval(clock); };
  }, []);

  const ownExtras = extras.owner === userId;
  const ownReady=ownExtras&&extras.ready;
  const anchor = new Date(now.getFullYear(), now.getMonth() - (period === 180 ? 5 : period === 365 ? 11 : 0) - periodOffset * (period === 7 ? 0 : period === 30 ? 1 : period === 180 ? 6 : 12), period === 7 ? now.getDate() - periodOffset * 7 : 1, 12);
  const rangeEnd = period === 7 ? anchor : new Date(anchor.getFullYear(), anchor.getMonth() + (period === 180 ? 6 : period === 365 ? 12 : 1), 0, 12);
  const end = rangeEnd > now ? now : rangeEnd;
  const start = period === 7 ? new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6, 12) : new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
  const dayCount = Math.round((Date.UTC(end.getFullYear(),end.getMonth(),end.getDate()) - Date.UTC(start.getFullYear(),start.getMonth(),start.getDate())) / 86400000) + 1;
  const data = buildProgressOverview({ walks: walks.rows, dailyActivities: dailyWork.entries, checkIns:ownReady?checkIns:{}, gymSets:ownReady?gymSets:[], completedGymSessions:ownReady?completedGymSessions:[], reflections:ownReady?reflections:[], meditations:ownReady?meditations:[], articles:ownReady?articles:{}, trackers:ownReady?trackingData:[], journalDates: ownExtras ? extras.journalDates : [], dailyCheckInDates:ownExtras?extras.journeyDates:[], momentDates:ownExtras?extras.momentDates:[], visionAnswers: ownExtras ? extras.visionAnswers : null }, dayCount, end);
  const openLog = (date: string, trackerId?: string) => setLog({ date, trackerId });
  const today=dayKey(now);
  const statsLoading=(!ownReady && !extras.accountError)||dailyWork.loading||walks.loading||(ownReady&&extras.journalLoading);
  const summary=buildProgressSummary(data,health.rows,health.sourceId,dayCount,end);
  const refresh=()=>{setReload(v=>v+1);void health.refresh();void dailyWork.reload();void walks.reload()};
  const pullRefresh=()=>{setRefreshing(true);setReload(v=>v+1);void Promise.allSettled([health.refresh(),dailyWork.reload(),walks.reload()]).finally(()=>setRefreshing(false))};
  const openDetails=(tab:typeof detailTab)=>{setSelectedDay(null);setDetailTab(tab);setShowAdvanced(true);scroll.current?.scrollTo({y:0,animated:false})};
  const openDay=(date:string)=>{setSelectedDay(date);setDetailTab("activity");setShowAdvanced(true);scroll.current?.scrollTo({y:0,animated:false})};
  const closeDetails=()=>{setSelectedDay(null);setShowAdvanced(false);scroll.current?.scrollTo({y:0,animated:false})};
  const openConnections=()=>router.push(("/progress/connections?source="+encodeURIComponent(health.sourceId)+"&period="+period) as any);
  const openEvent=(event:typeof summary.recent[number])=>{
    if(event.route==="/progress/connections")openConnections();
    else if(event.trackerId)openLog(event.date,event.trackerId);
    else if(event.route==="/(tabs)/today"){setShowRecorder(true);scroll.current?.scrollTo({y:0,animated:false})}
    else if(event.route==="/(tabs)/tracking")openDetails("wellbeing");
    else if(event.route)router.push(event.route as any);
  };

  return <SafeAreaView edges={[]} style={styles.screen}>
    <ImageBackground source={{uri:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&q=80&fit=crop"}} style={StyleSheet.absoluteFill} contentFit="cover" transition={0} pointerEvents="none"/>
    <LinearGradient colors={["rgba(2,5,12,0.76)","rgba(2,5,12,0.92)",colors.background]} locations={[0,0.35,0.86]} style={StyleSheet.absoluteFill} pointerEvents="none"/>
    <StatusBar style="light"/>
    <ScrollView ref={scroll} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={[styles.content,{paddingBottom: Math.max(180,tabBarHeight + insets.bottom + 90)}]} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pullRefresh} tintColor={colors.gold}/>}>
      <BodyPageHeading trail="YOUR JOURNEY" title="Progress" goldTitle style={styles.heading}/>
      {!showAdvanced && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Replay Progress guide" onPress={()=>guide.setOpen(true)} style={styles.guideShortcut}><Icon name="help-circle-outline" size={16} color={colors.gold}/><Text style={styles.guideText}>How it works</Text></TouchableOpacity>}
      {!showAdvanced ? <>
        <ProgressSummary summary={summary} period={period}
          loading={statsLoading} unavailable={!ownReady&&extras.accountError} error={extras.accountError||extras.activityError||extras.journalError||!!dailyWork.error||!!walks.error}
          onRetry={refresh} health={health}
          onConnections={openConnections} onEvent={openEvent} onDetails={()=>openDetails("activity")} onPeriod={value=>{setPeriod(value);setPeriodOffset(0);scroll.current?.scrollTo({y:0,animated:false})}} onNavigate={direction=>{setPeriodOffset(value=>Math.max(0,value+direction));scroll.current?.scrollTo({y:0,animated:false})}} periodOffset={periodOffset} onDay={openDay}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Log an activity" accessibilityState={{expanded:showRecorder}} onPress={()=>setShowRecorder(value=>!value)} style={styles.mainAction}>
            <Icon name={showRecorder?"close":"add"} size={18} color={colors.gold}/><Text style={styles.mainText}>{showRecorder?"Close activity log":"Log activity"}</Text><Icon name="chevron-forward" size={16} color={colors.gold}/>
          </TouchableOpacity>
          {showRecorder&&<DailyWork embedded onInputFocus={()=>{setTimeout(()=>scroll.current?.scrollToEnd({animated:false}),260)}}/>}
          {balanceStats&&<TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/spiritual")} style={{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:16,marginTop:12,marginBottom:0,gap:6}}><Text style={type.eyebrow}>BALANCE · MEDITATION</Text><Text style={type.section}>{balanceStats.sessions} saved sessions · {balanceStats.streak} day streak</Text><Text style={type.caption}>View your meditation history in My Balance</Text></TouchableOpacity>}
        </ProgressSummary>
      </> : <>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to progress overview" onPress={closeDetails} style={styles.back}><Icon name="chevron-back" color={colors.gold} size={20}/><Text style={styles.link}>Overview</Text></TouchableOpacity>
        {!ownReady && <View>{extras.accountError ? <TouchableOpacity accessibilityRole="button" onPress={refresh}><Text style={styles.error}>Some records unavailable · Retry</Text></TouchableOpacity> : <Text style={styles.caption}>Syncing records…</Text>}</View>}
        {selectedDay ? <>
          <View style={styles.dayHeader}>
            <View style={styles.flex}><Text style={styles.dayEyebrow}>DAILY ACTIVITY</Text><Text style={styles.dayTitle}>{displayDay(selectedDay)}</Text></View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Return to activity calendar" onPress={()=>setSelectedDay(null)} style={styles.calendarReturn}><Icon name="calendar-outline" size={20} color={colors.gold}/></TouchableOpacity>
          </View>
          <View style={styles.dayDetails}>
            {summary.recent.filter(event=>event.date===selectedDay).length ? summary.recent.filter(event=>event.date===selectedDay).map(event=><TouchableOpacity key={event.id} accessibilityRole="button" onPress={()=>openEvent(event)} style={styles.historyEvent}><View style={styles.recordIcon}><Icon name={event.id.startsWith("health:")?"watch-outline":event.id.startsWith("training:")?"barbell-outline":"checkmark"} color={colors.gold} size={19}/></View><View style={styles.flex}><Text style={styles.recordTitle}>{event.title}</Text><Text style={styles.caption}>{event.source}</Text></View><Icon name="chevron-forward" size={17} color={colors.muted}/></TouchableOpacity>) : <View style={styles.emptyDay}><Text style={styles.caption}>{summary.days.find(day=>day.date===selectedDay)?.active ? "Activity recorded · No individual details available" : statsLoading ? "Checking saved records…" : extras.accountError ? "Records unavailable · Try refreshing" : "No activity recorded"}</Text></View>}
          </View>
        </> : <>
          <View style={styles.periodRow}>
            <View><Text style={styles.actionTitle}>Explore activity</Text><Text style={styles.caption}>{summary.activeDays} active days</Text></View>
            <View style={styles.quickActions}>{([7,30] as const).map(value=><TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{selected:period===value}} accessibilityLabel={'Show last '+value+' days'} onPress={()=>{setPeriod(value);setPeriodOffset(0)}} style={[styles.periodButton,period===value&&styles.selected]}><Text style={[styles.label,period===value&&styles.link]}>{value}D</Text></TouchableOpacity>)}</View>
          </View>
          <View style={styles.calendarPanel}>
            {period === 30 && <View style={styles.calendarWeekdays}>{['M','T','W','T','F','S','S'].map((day,index)=><Text key={index} style={styles.calendarWeekday}>{day}</Text>)}</View>}
            <View style={styles.calendarGrid}>
              {period === 30 && summary.days.length > 0 && Array.from({length:((dayDate(summary.days[0].date)?.getDay() ?? 1)+6)%7},(_,index)=><View key={'pad-'+index} style={styles.calendarCell}/>)}
              {summary.days.map(day=><TouchableOpacity key={day.date} accessibilityRole="button" accessibilityLabel={displayDay(day.date)+(day.active?", activity recorded":", no activity logged")} onPress={()=>setSelectedDay(day.date)} style={styles.calendarCell}>
                {period===7 && <Text style={styles.calendarWeekday}>{dayDate(day.date)?.toLocaleDateString(undefined,{weekday:'short'})?.slice(0,2)}</Text>}
                <View style={[styles.calendarDay,day.active&&styles.calendarActive,day.date===today&&styles.calendarToday]}><Text style={[styles.calendarDayText,day.active&&styles.calendarActiveText]}>{dayDate(day.date)?.getDate()}</Text></View>
              </TouchableOpacity>)}
            </View>
            <View style={styles.calendarLegend}><View style={styles.legendDot}/><Text style={styles.caption}>Recorded</Text></View>
          </View>
        </>}
        <View style={styles.sync}><ProgressSyncStatus/></View>
      </>}
    </ScrollView>
    <ProgressGuide visible={guide.open} onClose={guide.close}/>
    <AddTrackerModal visible={showAddTracker} onClose={()=>setShowAddTracker(false)}/>
    <ActivityLogModal visible={!!log} onClose={()=>setLog(null)} selectedDate={log?.date??today} selectedCategory={log?.trackerId} onDismiss={afterDismiss} onCreate={()=>afterClose(()=>setLog(null),()=>setShowAddTracker(true))}/>
    <CalendarModal visible={showCalendar} onClose={()=>setShowCalendar(false)} onDismiss={afterDismiss} onDateSelect={date=>afterClose(()=>setShowCalendar(false),()=>openLog(date))} selectedDate={log?.date??today} maxDate={today}/>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:colors.background},
  guideShortcut:{alignSelf:"flex-end",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,minHeight:28,marginTop:-13,marginBottom:-3,paddingHorizontal:2},
  guideText:{color:colors.gold,fontSize:14,fontWeight:"600"},
  content:{paddingHorizontal:16,paddingTop:Math.max(0,layout.compactTop-5),paddingBottom:140,flexGrow:1},
  heading:{paddingHorizontal:0,paddingTop:0,paddingBottom:0,marginBottom:0},
  flex:{flex:1,minWidth:0}, eyebrow:{...type.eyebrow,fontSize:14},
  caption:{color:colors.muted,fontSize:14,lineHeight:18}, label:{color:colors.secondary,fontSize:14,lineHeight:19},
  link:{color:colors.gold,fontSize:14,fontWeight:"600",lineHeight:19},
  quickActions:{flexDirection:"row",flexWrap:"wrap",gap:10},
  mainAction:{minHeight:46,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13,paddingHorizontal:14,paddingVertical:10},
  mainText:{color:colors.gold,fontSize:14,fontWeight:"600"},
  actionTitle:{color:colors.text,fontSize:16,lineHeight:20,fontWeight:"600"},
  detailsButton:{minHeight:68,flexDirection:"row",alignItems:"center",gap:12,padding:16,marginTop:18,borderRadius:16,borderWidth:1,borderColor:colors.border},
  back:{minHeight:36,flexDirection:"row",alignItems:"center",gap:8},
  detailTabs:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:8},
  detailTab:{minHeight:48,justifyContent:"center",alignItems:"center",flexGrow:1,padding:12,borderRadius:12,borderWidth:1,borderColor:colors.border},
  selected:{backgroundColor:colors.goldSoft,borderColor:colors.gold},selectedText:{color:colors.gold},
  periodRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8,marginTop:8},periodButton:{padding:12,minHeight:44,minWidth:44},
  calendarPanel:{marginTop:9,padding:13,borderRadius:18,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,gap:8},
  calendarGrid:{flexDirection:"row",flexWrap:"wrap",width:"100%",rowGap:6},
  calendarWeekdays:{flexDirection:"row"},
  calendarWeekday:{width:"14.2857%",textAlign:"center",color:colors.muted,fontSize:13,lineHeight:17},
  calendarToday:{borderWidth:2,borderColor:colors.gold},
  calendarCell:{width:"14.2857%",padding:3,alignItems:"center",justifyContent:"center",gap:4},
  calendarDay:{width:38,height:38,maxWidth:"100%",justifyContent:"center",alignItems:"center",borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surfaceRaised},
  calendarLegend:{flexDirection:"row",alignItems:"center",gap:8,marginTop:12,paddingHorizontal:3},
  legendDot:{width:8,height:8,borderRadius:4,backgroundColor:colors.gold},
  dayDetails:{marginTop:9,gap:6},
  dayHeader:{flexDirection:"row",alignItems:"center",marginTop:2,paddingBottom:10,borderBottomWidth:1,borderBottomColor:colors.border},
  dayEyebrow:{color:colors.gold,fontSize:14,lineHeight:18,fontWeight:"600",letterSpacing:1.0,marginBottom:5},
  dayTitle:{color:colors.text,fontSize:24,lineHeight:28,fontWeight:"600"},
  calendarReturn:{width:44,height:44,justifyContent:"center",alignItems:"center",borderWidth:1,borderColor:colors.border,borderRadius:12},
  recordIcon:{width:40,height:40,justifyContent:"center",alignItems:"center",borderRadius:12,backgroundColor:colors.surfaceRaised},
  recordTitle:{color:colors.text,fontSize:15,fontWeight:"600",lineHeight:20},
  emptyDay:{paddingVertical:24,alignItems:"center"},
  healthLink:{marginTop:22,minHeight:44,flexDirection:"row",alignItems:"center",gap:10},
  calendarActive:{backgroundColor:colors.gold,borderColor:colors.gold},
  calendarSelected:{borderWidth:2,borderColor:colors.text},
  calendarDayText:{color:colors.secondary,fontSize:14,fontWeight:"600"},
  calendarActiveText:{color:colors.background},
  historyEvent:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.border},
  detailNote:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:18,gap:8,marginTop:12},
  loading:{paddingVertical:40,alignItems:"center",gap:16},error:{color:colors.danger,fontSize:14,lineHeight:19},sync:{marginTop:24}
});
