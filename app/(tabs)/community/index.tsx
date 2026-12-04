import {useScrollToTop} from '@react-navigation/native';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Keyboard,Linking,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ImageBackground} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import Ionicons from '@/components/ui/BrandIcon';
import * as Location from 'expo-location';
import {router,useFocusEffect} from 'expo-router';
import BodyPageHeading from '@/components/BodyPageHeading';
import CommunityMentors from '@/components/CommunityMentors';
import CommunityConnections from '@/components/CommunityConnections';
import {colors,surface,type} from '@/theme/architect';
import {CommunityEvent,loadCommunityEvents} from '@/api/community';
import {cleanPlace,localActivityUrl,upcomingEvents,communityRoute} from '@/lib/community-location';
import {communityQuestionForWeek} from '@/lib/community-weekly-question';
import {openTreksorWeb} from '@/lib/treksor-links';
async function within<T>(work:Promise<T>,ms:number):Promise<T>{let timer:ReturnType<typeof setTimeout>;try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Location took too long. Enter your city or try again.')),ms)})])}finally{clearTimeout(timer!)}}
const activities=[{name:'Hiking & nature',icon:'trail-sign-outline',query:'hiking clubs'},{name:'Sport & movement',icon:'fitness-outline',query:'social sports clubs'},{name:'Coffee & conversation',icon:'cafe-outline',query:'community meetups'},{name:'Give something back',icon:'heart-outline',query:'volunteering opportunities'}] as const;
export default function Community(){
 const scroll=useRef<ScrollView>(null);
 const smoothScroll=useRef({scrollToTop:()=>scroll.current?.scrollTo({y:0,animated:true})});
 useScrollToTop(smoothScroll);
 useFocusEffect(useCallback(()=>{
  const frame=requestAnimationFrame(()=>smoothScroll.current.scrollToTop());
  return()=>cancelAnimationFrame(frame);
 },[]));
 const [city,setCity]=useState(''),[selected,setSelected]=useState(''),[events,setEvents]=useState<CommunityEvent[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[locating,setLocating]=useState(false),[retry,setRetry]=useState(0),[now,setNow]=useState(Date.now());
 const request=useRef(0),mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;++request.current}},[]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(!selected)return;const controller=new AbortController();let active=true;setLoading(true);setError('');setEvents([]);const timeout=setTimeout(()=>controller.abort(),15000);loadCommunityEvents(controller.signal).then(rows=>{if(active)setEvents(rows)}).catch(()=>{if(active)setError('Activities could not be loaded. Check your connection and try again.')}).finally(()=>{clearTimeout(timeout);if(active)setLoading(false)});return()=>{active=false;clearTimeout(timeout);controller.abort()}},[selected,retry]);
 const visible=useMemo(()=>upcomingEvents(events,selected,now),[events,selected,now]);
 function search(){++request.current;setLocating(false);const value=cleanPlace(city);if(value.length<2){setError('Enter a city or destination to begin.');return}Keyboard.dismiss();setSelected(value);setRetry(n=>n+1)}
 async function locate(){const id=++request.current;setLocating(true);setError('');try{const permission=await Location.requestForegroundPermissionsAsync();if(permission.status!=='granted')throw Error('Location access is off. You can enter any city instead.');const position=await within(Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced}),12000);const places=await within(Location.reverseGeocodeAsync(position.coords),10000);const place=places[0];const name=place?.city||place?.subregion;if(!name)throw Error('We could not identify your city. Please type it below.');if(mounted.current&&id===request.current){const value=cleanPlace([name,place.country].filter(Boolean).join(', '));setCity(value);setSelected(value);setRetry(n=>n+1)}}catch(e){if(mounted.current&&id===request.current)setError(e instanceof Error?e.message:'Location is unavailable. Enter a city instead.')}finally{if(mounted.current&&id===request.current)setLocating(false)}}
 function open(url:string){void Linking.openURL(url).catch(()=>Alert.alert('Unable to open link','Please try again when your browser is available.'))}
 return <SafeAreaView edges={[]} style={s.screen}><ImageBackground source={require("@/assets/images/mental-home-bg.jpeg")} style={StyleSheet.absoluteFill} contentFit="cover"/><LinearGradient colors={["rgba(2,5,12,0.74)","rgba(2,5,12,0.92)",colors.background]} locations={[0,0.32,0.85]} style={StyleSheet.absoluteFill} pointerEvents="none"/><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 <BodyPageHeading trail="CONNECT & EXPLORE" title="Community" goldTitle style={{marginHorizontal:-20,marginTop:0,marginBottom:2}}/>
 <View style={{marginTop:0,marginBottom:12,gap:3}}><Text style={[type.body,{lineHeight:22,flexShrink:1}]}>Find activities, meet people and connect with mentors.</Text><Text style={[type.body,{lineHeight:22,flexShrink:1}]}>Start where you are, at your own pace.</Text></View>
 <CommunityMentors/>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Explore Treksor events and registrations" onPress={()=>router.push("/community/events" as any)} style={{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:16,padding:14,flexDirection:"row",alignItems:"center",gap:12,marginBottom:14}}><Ionicons name="calendar-outline" size={25} color={colors.gold}/><View style={{flex:1}}><Text style={{color:colors.text,fontSize:16,lineHeight:21,fontWeight:"600"}}>Treksor experiences</Text><Text style={{color:colors.muted,fontSize:14,lineHeight:18,marginTop:2}}>Events · registration · your feedback</Text></View><Ionicons name="chevron-forward" size={20} color={colors.gold}/></TouchableOpacity>
 <View style={s.searchCard}>
  <Text style={type.eyebrow}>THIS WEEK'S INVITATION</Text>
  <Text accessibilityRole="header" style={s.weeklyQuestion}>{communityQuestionForWeek(new Date(now))}</Text>
  <Text style={s.searchHint}>Choose your city or next destination to explore what is happening nearby.</Text>
 <View style={s.row}><TextInput accessibilityLabel="City and country" placeholder="City, country" placeholderTextColor={colors.muted} value={city} maxLength={100} onChangeText={value=>{++request.current;setLocating(false);setCity(value)}} onSubmitEditing={search} returnKeyType="search" style={s.input}/><TouchableOpacity accessibilityRole="button" accessibilityLabel="Search activities in this city" onPress={search} style={s.searchButton}><Ionicons name="search-outline" size={22} color={colors.background}/><Text style={s.buttonText}>Search</Text></TouchableOpacity></View>
 <TouchableOpacity accessibilityRole="button" disabled={locating} onPress={()=>void locate()} style={s.location}>{locating?<ActivityIndicator color={colors.gold}/>:<Ionicons name="locate-outline" size={20} color={colors.gold}/>}<Text style={s.link}>{locating?'Finding your city…':'Use my current location'}</Text></TouchableOpacity>
 <Text style={type.caption}>Location is used only when you ask. Search is by city, not distance. Nothing is added to your public profile.</Text></View>
 {!!error&&<View accessibilityRole="alert" style={s.card}><Text style={{...type.body,color:colors.danger}}>{error}</Text>{!!selected&&!locating&&<TouchableOpacity onPress={()=>setRetry(n=>n+1)} style={s.location}><Text style={s.link}>Try again</Text></TouchableOpacity>}</View>}
 {selected?<><View style={s.selection}><Ionicons name="location-outline" size={20} color={colors.gold}/><View style={{flex:1}}><Text style={type.eyebrow}>EXPLORING</Text><Text style={type.card}>{selected}</Text></View></View>
 <Text style={type.section}>Upcoming Treksor activities</Text><Text style={[type.caption,{marginTop:6,marginBottom:14}]}>Published by Treksor. Dates are shown in your device time zone.</Text>
 {loading?<ActivityIndicator accessibilityLabel="Loading local activities" color={colors.gold} style={{padding:24}}/>:!error&&visible.length===0?<View style={s.card}><Ionicons name="calendar-outline" size={28} color={colors.gold}/><Text style={type.card}>Room for a first plan.</Text><Text style={type.body}>No upcoming Treksor activities in {selected} yet. Find a group or explore local options below.</Text><TouchableOpacity onPress={()=>void openTreksorWeb(communityRoute('community/groups',selected))} style={s.location}><Text style={s.link}>Find or start a group</Text><Ionicons name="open-outline" size={17} color={colors.gold}/></TouchableOpacity></View>:visible.map(event=><View key={event.id} style={s.card}><Text style={type.eyebrow}>{event.category.toUpperCase()} · {event.city}</Text><Text style={type.card}>{event.title}</Text><Text style={type.body}>{new Date(event.starts_at).toLocaleString()}</Text><Text style={type.caption}>Hosted by {event.organizer_name||'Treksor'}</Text><Text style={type.body}>{event.description}</Text></View>)}
 <CommunityConnections city={selected}/><Text style={type.section}>Explore beyond Treksor</Text><Text style={[type.body,{marginVertical:10}]}>Find local clubs and places in {selected}. These searches open Google Maps; availability is managed by each organiser.</Text><View style={s.grid}>{activities.map(a=><TouchableOpacity key={a.name} accessibilityRole="link" accessibilityLabel={`${a.name} in ${selected}, opens Google Maps`} onPress={()=>open(localActivityUrl(selected,a.query))} style={s.activity}><Ionicons name={a.icon} size={26} color={colors.gold}/><Text style={type.card}>{a.name}</Text><View style={s.row}><Text style={type.caption}>Google Maps</Text><Ionicons name="open-outline" size={14} color={colors.muted}/></View></TouchableOpacity>)}</View></>:null}
 </ScrollView></SafeAreaView>
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{paddingHorizontal:20,paddingBottom:40},searchCard:{...surface.card,gap:8,padding:16},weeklyQuestion:{...type.section,fontSize:21,lineHeight:26,marginTop:3,marginBottom:2},searchHint:{...type.caption,fontSize:14,lineHeight:19,marginBottom:7},card:{...surface.card,gap:8,marginVertical:9},row:{flexDirection:'row',gap:10,alignItems:'center'},input:{flex:1,minWidth:0,color:colors.text,borderColor:colors.border,borderWidth:1,borderRadius:13,padding:13,fontSize:16,backgroundColor:colors.background},searchButton:{backgroundColor:colors.gold,borderRadius:13,padding:13,alignItems:'center',gap:3},buttonText:{color:colors.background,fontWeight:'600',fontSize:14},location:{flexDirection:'row',alignItems:'center',gap:9,minHeight:42},link:{color:colors.gold,fontSize:14,fontWeight:'600'},selection:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:15},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginVertical:10},activity:{...surface.card,width:'48%',flexGrow:1,gap:10,padding:14}});
