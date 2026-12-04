import { useScrollToTop } from "@react-navigation/native";
import UnreadBadge from "@/components/UnreadBadge";
import { useNotificationStore } from "@/store/notification-store";
import { useAuthStore } from "@/store/auth-store";
import { pillarUnreadCounts } from "@/lib/pillar-navigation";
import {useWorkoutStore} from "@/store/workout-store";
import { useContentRefresh } from "@/hooks/useContentRefresh";
import { colors, navyOverlay, type } from "@/theme/architect";
import { pillars as pillarIdentity } from "@/lib/pillar-navigation";
import {useReducedMotion} from "@/hooks/useReducedMotion";
import { scheduleTodaysPowerThought } from "@/lib/daily-thought-notification";
import { playCompletionFeedback } from "@/lib/completion-feedback";
import { usePowerThoughtStore } from "@/store/thought-store";
import Ionicons from '@/components/ui/BrandIcon';
import { Image, ImageBackground } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, type Href } from "expo-router";
import { onRouteScrollTop } from "@/lib/navigation-frame-context";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFixedRouteHeader } from "@/lib/navigation-frame-context";

const PILLAR_INSET = 20;
const PILLAR_GAP = 12;
const PILLAR_PEEK = 32;
const GOLD = "#D7B877";
const ATMOSPHERE_ENDPOINT = "https://niakfwerfqmrmhuypkpd.supabase.co/rest/v1/atmosphere_images?select=*&published_at=lte.&order=published_at.desc&limit=1";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WxFupUF8wM6SuEcTXYuqHw_dRoSpLs8";
const DAILY_MESSAGES = [
["Move with","intention.","Strength. Clarity. Balance. Purpose."],
["Become who","you envision.","Your future begins with today's choices."],
["Build a life","worth living.","Choose direction over distraction."],
["Find strength","in stillness.","A clear mind changes everything."],
["Progress is","a practice.","Show up every day with purpose."],
["Own your","direction.","Every step shapes who you become."],
["Live with","purpose.","Small actions. Extraordinary change."]
] as const;
const DAILY_HERO_IMAGES = [
  require("@/assets/images/purpose-background.png"),
  require("@/assets/images/Body_2.png"),
  require("@/assets/images/purpose-background.png"),
  require("@/assets/images/mental-home-bg.jpeg"),
  require("@/assets/images/Body_2.png"),
  require("@/assets/images/spiritual-ritual.png"),
  require("@/assets/images/purpose-background.png"),
];
const pillars: { name: string; subtitle: string; route: Href; image: number | {uri:string}; icon: string; index: string }[] = [
  { name: "Body", subtitle: "Strength & movement", route: "/body", image: require("@/assets/images/Body_2.png"), icon: pillarIdentity.body.icon, index: "01" },
  { name: "Mind", subtitle: "Clarity & focus", route: "/mental", image: require("@/assets/images/mental-home-bg.jpeg"), icon: pillarIdentity.mind.icon, index: "02" },
  { name: "Balance", subtitle: "Recovery & presence", route: "/spiritual", image: {uri:"https://images.unsplash.com/photo-1758005304002-c820fae5087b?auto=format&fit=crop&w=1200&q=85"}, icon: pillarIdentity.balance.icon, index: "03" },
  { name: "Purpose", subtitle: "Direction & intention", route: "/purpose", image: require("@/assets/images/purpose-background.png"), icon: pillarIdentity.purpose.icon, index: "04" },
];

export default function HomeScreen() {
  const mainScrollRef=useRef<ScrollView>(null);
  const instantHomeScroll=useRef({scrollToTop:()=>mainScrollRef.current?.scrollTo({y:0,animated:true})});
  useScrollToTop(instantHomeScroll);
  useFocusEffect(useCallback(()=>{
    const frame=requestAnimationFrame(()=>instantHomeScroll.current.scrollToTop());
    const unsubscribe=onRouteScrollTop(path=>{if(path==="/home")instantHomeScroll.current.scrollToTop()});
    return()=>{cancelAnimationFrame(frame);unsubscribe()};
  },[]));
  // AppFrame already owns the top safe area when the fixed route is visible.
  // Counting it again here produced the large empty band above the brand.
  const hasFixedHeader=useFixedRouteHeader();
  const {width,fontScale}=useWindowDimensions();
  const [pillarViewportWidth,setPillarViewportWidth]=useState(width);
  // Measure the rail itself: Home padding must not hide the next card.
  const pillarCardWidth=Math.max(1,Math.min(pillarViewportWidth-PILLAR_INSET-PILLAR_GAP-PILLAR_PEEK,360));
  // Panoramic editorial cards: keep the entire pillar identity visible without
  // making visitors scroll through a tall portrait card.
  // Additional height preserves readability at larger accessibility text sizes.
  const pillarCardHeight=Math.max(204,Math.round(pillarCardWidth*0.60))+Math.max(0,Math.ceil((fontScale-1)*88));
  const pillarStep=pillarCardWidth+PILLAR_GAP;
  const pillarList=useRef<FlatList<(typeof pillars)[number]>>(null);
  const pillarScroll=useRef(new Animated.Value(0)).current;
  const activePillarRef=useRef(0);
  const [activePillar,setActivePillar]=useState(0);
  const updateActivePillar=useCallback((event:NativeSyntheticEvent<NativeScrollEvent>)=>{
    const next=Math.max(0,Math.min(pillars.length-1,Math.round(event.nativeEvent.contentOffset.x/pillarStep)));
    if(next!==activePillarRef.current){activePillarRef.current=next;setActivePillar(next);}
  },[pillarStep]);
  useEffect(()=>{
    // Keep the selected pillar aligned after a window/container resize.
    const frame=requestAnimationFrame(()=>{
      const offset=activePillarRef.current*pillarStep;
      pillarList.current?.scrollToOffset({offset,animated:false});
      pillarScroll.setValue(offset);
    });
    return()=>cancelAnimationFrame(frame);
  },[pillarStep,pillarViewportWidth,pillarScroll]);
  const activeWorkout=useWorkoutStore(state=>state.activeGymWorkout);
  const trainingPlan=useWorkoutStore(state=>state.trainingPlan);
  const notificationInbox = useNotificationStore();
  const accountId = useAuthStore(state => state.user?.id);
  const pillarCounts = pillarUnreadCounts(notificationInbox.ready && notificationInbox.owner===accountId ? notificationInbox.items : []);
  const powerThoughts = usePowerThoughtStore(state => state.powerThoughts);
  const fetchPowerThoughts = usePowerThoughtStore(state => state.fetchPowerThoughts);
  const markRead = usePowerThoughtStore(state => state.markPowerThoughtAsRead);
  useContentRefresh(fetchPowerThoughts);

  const [now,setNow]=useState(()=>new Date());
  const [atmosphereUrl,setAtmosphereUrl]=useState<string | null>(null);
  const [atmosphereReady,setAtmosphereReady]=useState(false);
  const [atmosphereMessage,setAtmosphereMessage]=useState<readonly [string,string,string] | null>(null);
  const refreshAtmosphere=useCallback(async()=>{
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);
    try{const response=await fetch(ATMOSPHERE_ENDPOINT.replace("published_at=lte.","published_at=lte."+encodeURIComponent(new Date().toISOString())),{headers:{apikey:SUPABASE_PUBLISHABLE_KEY},signal:controller.signal});if(!response.ok)return;const rows=await response.json();const url=rows?.[0]?.public_url;if(typeof url==="string"&&url.startsWith("https://")){setAtmosphereUrl(url);const row=rows[0];const heading=typeof row.headline==="string"?row.headline.trim():typeof row.title==="string"?row.title.trim():"";const subtitle=typeof row.subtitle==="string"?row.subtitle.trim():typeof row.caption==="string"?row.caption.trim():"";const lines=heading.split(/\n|\|/).map((part:string)=>part.trim()).filter(Boolean);setAtmosphereMessage(lines.length>=2?[lines[0],lines.slice(1).join(" "),subtitle]:null)}}catch{}finally{setAtmosphereReady(true);clearTimeout(timeout)}
  },[]);
  useContentRefresh(refreshAtmosphere);
  const reveal=useRef(new Animated.Value(0)).current;
  const reducedMotion=useReducedMotion();
  const showPillar=(index:number)=>{
    pillarList.current?.scrollToOffset({offset:index*pillarStep,animated:!reducedMotion});
  };
  const pulse=useRef(new Animated.Value(0)).current;
  useEffect(()=>{pulse.setValue(0);const loop=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:1550,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),Animated.timing(pulse,{toValue:0,duration:1050,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false})]),{resetBeforeIteration:true});loop.start();return()=>loop.stop()},[pulse]);
  useEffect(()=>{Animated.timing(reveal,{toValue:1,duration:reducedMotion?0:480,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start()},[reveal,reducedMotion]);
  useEffect(()=>{const refresh=()=>setNow(new Date());const timer=setInterval(refresh,15000);const sub=AppState.addEventListener("change",v=>{if(v==="active")refresh()});return()=>{clearInterval(timer);sub.remove()}},[]);
  const hour = now.getHours();
  const dailyIndex=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)%DAILY_MESSAGES.length;
  const dailyMessage=atmosphereUrl&&atmosphereMessage?atmosphereMessage:DAILY_MESSAGES[dailyIndex];
  const greeting = hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : hour >= 17 && hour < 21 ? "Good evening" : "Good night";
  const todayThought = powerThoughts?.find(item => item.isToday) || powerThoughts?.[0];
  const unreadThoughtCount = powerThoughts.filter(item => !item.isRead).length;
  const isCurrentThought = !!todayThought?.isToday;
  useEffect(() => { if (todayThought?.isToday && todayThought.thought) void scheduleTodaysPowerThought(todayThought.thought, todayThought._id).catch(console.warn); }, [todayThought?._id, todayThought?.isToday, todayThought?.thought]);
  const completeThought = () => { if (!todayThought || todayThought.isRead) return; markRead(todayThought._id); void playCompletionFeedback(); };
  const thought = todayThought?.thought || "Your daily perspective will appear here when published.";

  return (
    <SafeAreaView style={styles.screen} edges={hasFixedHeader ? [] : ["top"]}>
      <ScrollView ref={mainScrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.hero,{opacity:reveal,transform:[{translateY:reveal.interpolate({inputRange:[0,1],outputRange:[12,0]})}]}]}>
          {atmosphereReady && <ImageBackground source={atmosphereUrl ? {uri:atmosphereUrl} : DAILY_HERO_IMAGES[dailyIndex]} onError={() => { if (atmosphereUrl) {setAtmosphereUrl(null);setAtmosphereMessage(null)} }} contentFit="cover" contentPosition={{left:"50%",top:"58%"}} cachePolicy="memory-disk" transition={0} style={StyleSheet.absoluteFill} />}
          <LinearGradient colors={[navyOverlay(0.96), navyOverlay(0.70), navyOverlay(0.50), colors.background]} locations={[0, 0.22, 0.57, 1]} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={styles.greetingWrap}>
            <View style={styles.greetingPulse}>
              <View style={styles.greetingDotSlot}>
                <Animated.View style={[styles.greetingDotHalo,{opacity:pulse.interpolate({inputRange:[0,1],outputRange:[0.12,0.28]}),transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[0.8,1.15]})}]}]}/>
                <Animated.View style={[styles.greetingDot,{transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[0.9,1.12]})}]}]}/>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={styles.heroGreeting}>{greeting}</Text>
            </View>
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.eyebrow}>YOUR DAILY DIRECTION</Text>
            <Text style={styles.heroTitle}>{dailyMessage[0]}{"\n"}<Text style={styles.name}>{dailyMessage[1]}</Text></Text>
            <Text style={styles.heroSub}>{dailyMessage[2]}</Text>
          </View>
        </Animated.View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Continue workout" onPress={()=>router.push(activeWorkout?"/body/workout/session":trainingPlan?"/body/workout/my-plan":"/body/workout/selection")} activeOpacity={.86} style={styles.workoutAction}>
          <Ionicons name="barbell-outline" size={20} color="#20180B"/>
          <View style={{flex:1}}><Text style={styles.workoutActionTitle}>CONTINUE WORKOUT</Text><Text numberOfLines={1} style={styles.workoutActionHint}>{activeWorkout?activeWorkout.dayName:trainingPlan?"View your next training day":"Choose your training plan"}</Text></View>
          <Ionicons name="arrow-forward" size={19} color="#20180B"/>
        </TouchableOpacity>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>THE TREKSOR METHOD</Text>
            <Text style={styles.sectionTitle}>Four pillars. One direction.</Text>
            <Text style={styles.sectionHint}>Choose a pillar to explore <Ionicons name="arrow-forward" size={12} color="#C6AE84"/></Text>
          </View>
        </View>

        <Animated.View style={{opacity:reveal,transform:[{translateY:reveal.interpolate({inputRange:[0,1],outputRange:[18,0]})}]}}>
          <Animated.FlatList
            ref={pillarList}
            horizontal
            data={pillars}
            keyExtractor={pillar=>pillar.name}
            showsHorizontalScrollIndicator={false}
            style={styles.pillarViewport}
            onLayout={event=>setPillarViewportWidth(event.nativeEvent.layout.width)}
            snapToInterval={pillarStep}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum
            directionalLockEnabled
            bounces={false}
            overScrollMode="never"
            initialNumToRender={pillars.length}
            removeClippedSubviews={false}
            scrollEventThrottle={16}
            contentContainerStyle={[styles.pillarRail,{paddingRight:Math.max(PILLAR_INSET,pillarViewportWidth-PILLAR_INSET-pillarCardWidth)}]}
            ItemSeparatorComponent={()=><View style={{width:PILLAR_GAP}}/>}
            onScroll={Animated.event([{nativeEvent:{contentOffset:{x:pillarScroll}}}],{useNativeDriver:true,listener:updateActivePillar})}
            onMomentumScrollEnd={updateActivePillar}
            renderItem={({item:pillar,index})=>(
              <Animated.View style={{width:pillarCardWidth,...(!reducedMotion&&{
                opacity:pillarScroll.interpolate({inputRange:[(index-1)*pillarStep,index*pillarStep,(index+1)*pillarStep],outputRange:[0.84,1,0.84],extrapolate:"clamp"}),
                transform:[{scale:pillarScroll.interpolate({inputRange:[(index-1)*pillarStep,index*pillarStep,(index+1)*pillarStep],outputRange:[0.97,1,0.97],extrapolate:"clamp"})}],
              })}}>
              <TouchableOpacity activeOpacity={0.88} style={[styles.pillarSlide,{minHeight:pillarCardHeight}]} onPress={()=>router.push(pillar.route)} onFocus={()=>showPillar(index)} accessibilityRole="button" accessibilityLabel={`${pillar.name}, ${index+1} of ${pillars.length}: ${pillar.subtitle}`} accessibilityHint={`Open ${pillar.name}`}>
                <ImageBackground source={pillar.image} contentFit="cover" contentPosition={pillar.name==="Mind"?{left:"50%",top:"18%"}:"center"} style={StyleSheet.absoluteFill} transition={reducedMotion?0:180} cachePolicy="memory-disk"/>
                <LinearGradient colors={pillar.name==="Balance"?["transparent","rgba(5,20,12,0.08)","rgba(5,12,9,0.86)"]:[navyOverlay(0.04),navyOverlay(0.32),navyOverlay(0.98)]} locations={pillar.name==="Balance"?[0,0.48,1]:[0,0.32,1]} style={StyleSheet.absoluteFill}/>
                <View style={styles.slideTop}>
                  <Text style={styles.slideNumber}>{pillar.index} / 04</Text>
                  <View style={styles.slideIconGroup}>
                    {pillarCounts[pillar.name.toLowerCase() as keyof typeof pillarCounts]>0&&<View style={styles.slideNew}><Text style={styles.slideNewText}>NEW</Text></View>}
                    <View style={styles.pillarIcon}>{pillar.name==="Mind"?<Ionicons name="brain" color={colors.text} size={20}/>:<Ionicons name={pillar.icon as keyof typeof Ionicons.glyphMap} color={colors.text} size={20}/>}</View>
                  </View>
                </View>
                <View style={styles.slideBottom}>
                  <Text style={styles.slideTitle}>{pillar.name}</Text>
                  <Text style={styles.slideCaption}>{pillar.subtitle}</Text>
                  <View style={styles.slideAction}><Text style={styles.slideActionText}>ENTER {pillar.name.toUpperCase()}</Text><Ionicons name="arrow-forward" size={15} color={GOLD}/></View>
                </View>
              </TouchableOpacity>
              </Animated.View>
            )}
          />
          <View style={styles.pillarDots}>{pillars.map((pillar,index)=>
            <TouchableOpacity key={pillar.name} style={styles.pillarDotButton} activeOpacity={0.8} onPress={()=>showPillar(index)} accessibilityRole="button" accessibilityLabel={`Show ${pillar.name}, pillar ${index+1} of ${pillars.length}`} accessibilityState={{selected:index===activePillar}}>
              <Animated.View style={[styles.pillarDot,reducedMotion?{opacity:index===activePillar?1:0.3,transform:[{scaleX:index===activePillar?1.3:0.35}]}:{
                opacity:pillarScroll.interpolate({inputRange:[(index-1)*pillarStep,index*pillarStep,(index+1)*pillarStep],outputRange:[0.3,1,0.3],extrapolate:"clamp"}),
                transform:[{scaleX:pillarScroll.interpolate({inputRange:[(index-1)*pillarStep,index*pillarStep,(index+1)*pillarStep],outputRange:[0.35,1.3,0.35],extrapolate:"clamp"})}],
              }]}/>
            </TouchableOpacity>
          )}</View>
          <Text style={styles.swipeHint}>Swipe to explore · Tap a card to enter</Text>
        </Animated.View>


        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Quick Notes" onPress={()=>router.push("/notes" as Href)} activeOpacity={0.82} style={[styles.todayShortcut,{marginTop:9}]}>
          <View style={styles.todayShortcutIcon}><Ionicons name="create-outline" size={24} color={colors.gold}/></View>
          <View style={{flex:1}}><Text style={styles.todayShortcutEyebrow}>CAPTURE IT QUICKLY</Text><Text style={styles.todayShortcutTitle}>Quick Notes</Text></View>
          <Ionicons name="arrow-forward" size={19} color={colors.gold}/>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open daily practice in Progress" activeOpacity={0.82} onPress={()=>router.push("/(tabs)/tracking" as Href)} style={styles.todayShortcut}>
          <View style={styles.todayShortcutIcon}><Ionicons name="today-outline" size={24} color={colors.gold}/></View>
          <View style={{flex:1}}><Text style={styles.todayShortcutEyebrow}>YOUR DAILY PRACTICE</Text><Text style={styles.todayShortcutTitle}>Daily practice</Text></View>
          <Ionicons name="arrow-forward" size={19} color={colors.gold}/>
        </TouchableOpacity>
        <View style={styles.thoughtSection}>
          <View style={styles.thoughtHeading}>
            <Ionicons name="sunny-outline" color={GOLD} size={19}/>
            <Text style={styles.thoughtLabel}>POWER THOUGHT</Text>
            {unreadThoughtCount>0&&<View style={styles.thoughtNew}><Text style={styles.thoughtNewText}>NEW</Text></View>}
            {todayThought && !todayThought.isRead && <UnreadBadge dot label="unread Power Thought"/>}
          </View>
          <View style={styles.thoughtCard}>
            <Text style={styles.thoughtText}>{thought}</Text>
            <View style={styles.thoughtFooter}>
              <TouchableOpacity disabled={!todayThought || !!todayThought.isRead} accessibilityRole="checkbox" accessibilityState={{checked:!!todayThought?.isRead}} onPress={completeThought} style={[styles.thoughtRead,(!todayThought || todayThought.isRead)&&styles.thoughtReadDone]}>
                <Ionicons name={todayThought?.isRead?"checkmark-circle":"checkmark-circle-outline"} size={18} color={GOLD}/>
                <Text style={styles.thoughtReadText}>{todayThought?.isRead?"READ":"MARK AS READ"}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/mental/thoughts")} style={styles.thoughtExplore}>
                <Text style={styles.thoughtLink}>EXPLORE THOUGHTS</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.background}/>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <Text style={styles.footer}>TREKSOR · BUILT WITH PURPOSE</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 0, paddingBottom: 28 },
  hero: { minHeight: 234, marginHorizontal: -20, marginTop: 0, marginBottom: 10, overflow: "hidden", backgroundColor: colors.surface },
  heroContent: { flex: 1, paddingTop: 16, justifyContent: "flex-end", paddingHorizontal: 24, paddingBottom: 17 },
  heroTitle: { ...type.page, color: colors.text, lineHeight: 36, includeFontPadding: false },
  heroSub: { color: "#D0C8B9", fontSize:15, lineHeight:19, letterSpacing: 0.15, marginTop: 5 },
  sectionCount: { color: GOLD, fontSize:14, fontWeight: "700", letterSpacing: 1.5 },
  greetingWrap:{position:"absolute",top:17,right:24,zIndex:2,maxWidth:"62%",alignSelf:"flex-end"},
  greetingPulse:{flexDirection:"row",alignItems:"center",gap:7},
  greetingDotSlot:{width:18,height:18,alignItems:"center",justifyContent:"center",overflow:"hidden"},
  greetingDot:{width:7,height:7,borderRadius:4,backgroundColor:GOLD,shadowColor:GOLD,shadowOpacity:.8,shadowRadius:6,shadowOffset:{width:0,height:0}},
  greetingDotHalo:{position:"absolute",width:12,height:12,borderRadius:6,backgroundColor:GOLD},
  heroGreeting:{...type.caption,color:GOLD,fontSize:15,fontWeight:"600",letterSpacing:0.35,textShadowColor:"rgba(0,0,0,0.35)",textShadowOffset:{width:0,height:1},textShadowRadius:3},
  intro: { marginBottom: 34 },
  eyebrow: { color: GOLD, fontSize:14, fontWeight: "700", letterSpacing: 1.2, marginBottom: 3 },
  greeting: { ...type.page, color: colors.text },
  name: { color: GOLD },
  subtitle: { color: "#A9A7A4", fontSize: 14, lineHeight:19, marginTop: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 8 },
  sectionEyebrow: { color: "#C6AE84", fontSize:14, lineHeight:18, letterSpacing: 1.1, fontWeight: "700", marginBottom: 3 },
  sectionTitle: { ...type.section, lineHeight:26 },
  sectionHint:{color:"#AFA89C",fontSize:14,lineHeight:18,marginTop:3,letterSpacing:0.1},
  fourBadge: { width: 37, height: 37, borderRadius: 19, borderWidth: 1, borderColor: "#514332", alignItems: "center", justifyContent: "center" },
  fourBadgeText: { color: GOLD, fontSize:14, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 13 },
  pillarViewport:{marginHorizontal:-PILLAR_INSET},
  pillarRail:{paddingLeft:PILLAR_INSET},
  pillarSlide:{flex:1,borderRadius:18,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},
  slideTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:16,paddingTop:14},
  slideNumber:{color:"rgba(245,244,241,0.80)",fontSize:14,fontWeight:"700",letterSpacing:1.5},
  pillarIcon:{width:36,height:36,borderRadius:12,alignItems:"center",justifyContent:"center",backgroundColor:navyOverlay(0.58),borderWidth:1,borderColor:colors.border},
  slideBottom:{flex:1,justifyContent:"flex-end",paddingHorizontal:18,paddingBottom:14,paddingTop:12},
  slideTitle:{color:colors.text,fontSize:26,lineHeight:29,fontWeight:"600",letterSpacing:-0.5},
  slideCaption:{color:"#E5DED2",fontSize:15,lineHeight:18,marginTop:2},
  slideAction:{marginTop:7,paddingTop:7,borderTopWidth:1,borderTopColor:colors.border,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  slideActionText:{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:1.0},
  pillarDots:{flexDirection:"row",alignItems:"center",justifyContent:"center",marginTop:4},
  pillarDotButton:{width:44,height:44,alignItems:"center",justifyContent:"center"},
  pillarDot:{width:18,height:4,borderRadius:2,backgroundColor:GOLD},
  swipeHint:{color:colors.muted,fontSize:14,lineHeight:18,textAlign:"center",marginTop:0},
  tile: { width: "48.3%", minHeight: 230, borderRadius: 13, overflow: "hidden", backgroundColor: colors.surface },
  tileTop: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", padding: 13 },
  tileIcon: { height: 34, width: 34, borderRadius: 11, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" },
  tileIndex: { color: "#FFFFFF", fontSize:14, fontWeight: "700", opacity: 0.85 },
  tileBottom: { flex: 1, justifyContent: "flex-end", padding: 13 },
  tileTitle: { color: "#F5F4F1", fontSize: 22, fontWeight: "600", letterSpacing: -0.2, lineHeight: 29, includeFontPadding: false, },
  tileCaption: { color: "#E4DBCA", fontSize:14, lineHeight: 18, marginTop: 6 },
  tileFooter: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  explore: { color: GOLD, fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  workoutAction:{backgroundColor:GOLD,borderRadius:12,minHeight:57,marginTop:2,marginBottom:16,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:12},
  workoutActionTitle:{color:"#20180B",fontSize:14,lineHeight:18,fontWeight:"900",letterSpacing:.4},
  workoutActionHint:{color:"#493A22",fontSize:14,lineHeight:18,fontWeight:"600",marginTop:1},
  todayShortcut:{flexDirection:"row",alignItems:"center",gap:13,padding:14,marginTop:12,borderRadius:18,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface},
  todayShortcutIcon:{height:46,width:46,borderRadius:14,alignItems:"center",justifyContent:"center",backgroundColor:colors.goldSoft},
  todayShortcutEyebrow:{color:colors.gold,fontSize:14,lineHeight:18,fontWeight:"700",letterSpacing:.9},
  todayShortcutTitle:{color:colors.text,fontSize:21,lineHeight:24,fontWeight:"600",marginTop:2},
  todayShortcutHint:{color:colors.muted,fontSize:14,lineHeight:18,marginTop:2},
  slideIconGroup:{flexDirection:"row",alignItems:"center",gap:7},
  slideNew:{backgroundColor:"#FF3B30",borderRadius:9,paddingHorizontal:9,minHeight:25,alignItems:"center",justifyContent:"center"},
  slideNewText:{color:"#FFFFFF",fontSize:12,fontWeight:"900",letterSpacing:.7},
  thoughtSection: { marginTop: 18 },
  thoughtHeading: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 10 },
  thoughtLabel: { color: GOLD, fontSize:14, lineHeight:18, fontWeight: "800", letterSpacing: 1.1 },
  thoughtCard: { borderRadius: 19, backgroundColor: colors.surface, borderWidth: 1, borderColor: "rgba(215,184,119,0.28)", padding: 16 },
  quoteMark: { color: GOLD, fontSize: 42, fontWeight: "700", height: 38 },
  thoughtText: { color: "#F4EEE5", fontSize: 19, lineHeight: 23, fontWeight: "500", marginTop: 0 },
  thoughtFooter: { flexDirection: "column", alignItems: "stretch", gap: 9, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  thoughtExplore:{width:"100%",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,minHeight:44,backgroundColor:GOLD,borderRadius:11,paddingHorizontal:12,paddingVertical:9},
  thoughtNew:{backgroundColor:"#FF3B30",borderRadius:7,paddingHorizontal:7,minHeight:20,alignItems:"center",justifyContent:"center"},
  thoughtNewText:{color:"#FFFFFF",fontSize:11,fontWeight:"900",letterSpacing:.6},
  thoughtCount:{minWidth:20,height:20,borderRadius:10,backgroundColor:"#C93E3E",alignItems:"center",justifyContent:"center",paddingHorizontal:5},
  thoughtCountText:{color:"#FFFFFF",fontSize:13,fontWeight:"900"},
  thoughtRead:{width:"100%",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,backgroundColor:colors.goldSoft,paddingHorizontal:12,minHeight:42,borderRadius:12},
  thoughtReadDone:{opacity:0.65},
  thoughtReadText:{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:0.2},
  thoughtLink: { color: colors.background, fontSize: 13, lineHeight:17, fontWeight: "800", letterSpacing: .45 },
  footer: { color: "#A99D88", textAlign: "center", marginTop: 24, fontSize: 14, lineHeight:18, fontWeight: "700", letterSpacing: 1.2 },
});
