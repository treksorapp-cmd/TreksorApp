import React from "react";
import {Alert,RefreshControl,ScrollView,Share,StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {StatusBar} from "expo-status-bar";
import {LinearGradient} from "expo-linear-gradient";
import BodyPageHeading from "@/components/BodyPageHeading";
import Ionicons from "@/components/ui/BrandIcon";
import {colors,layout} from "@/theme/architect";
import {useContentRefresh} from "@/hooks/useContentRefresh";
import {usePowerThoughtStore} from "@/store/thought-store";
import type {PowerThought} from "@/types/powerThought";

export default function PowerThoughtsScreen(){
 const {powerThoughts,loading,error,fetchPowerThoughts,markPowerThoughtAsRead}=usePowerThoughtStore();
 useContentRefresh(fetchPowerThoughts);
 const insets=useSafeAreaInsets();
 const featured=powerThoughts.find(t=>t.isToday)||powerThoughts[0];
 const remaining=powerThoughts.filter(t=>t._id!==featured?._id);
 const unread=powerThoughts.filter(t=>!t.isRead);
 const markAllAsRead=()=>{unread.forEach(t=>markPowerThoughtAsRead(t._id));};
 const share=async(thought:PowerThought)=>{try{await Share.share({message:thought.thought+"\\n\\n— Power Thought from Treksor",title:"Power Thought"})}catch{Alert.alert("Unable to share","Please try again.")}};
 const card=(thought:PowerThought,hero=false)=><View key={thought._id} style={[styles.card,hero&&styles.hero]}>
  {hero&&<LinearGradient colors={["rgba(215,184,119,.12)","rgba(215,184,119,0)"]} style={StyleSheet.absoluteFill}/>}
  <View style={styles.cardTop}>
   <View style={styles.meta}><Ionicons name={hero?"sparkles-outline":"bulb-outline"} color={colors.gold} size={16}/><Text style={styles.kicker}>{thought.isToday?"TODAY":thought.date||"POWER THOUGHT"}</Text></View>
   {thought.isRead?<View style={styles.readBadge}><Ionicons name="checkmark" color={colors.secondary} size={13}/><Text style={styles.readLabel}>READ</Text></View>:<View style={styles.newBadge}><Text style={styles.newBadgeText}>NEW</Text></View>}
  </View>
  <Text style={[styles.quote,hero&&styles.heroQuote]}>{thought.thought}</Text>
  <View style={styles.cardActions}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={thought.isRead?"Thought already read":"Mark thought as read"} accessibilityState={{disabled:!!thought.isRead}} disabled={!!thought.isRead} onPress={()=>markPowerThoughtAsRead(thought._id)} style={[styles.markButton,thought.isRead&&styles.markDone]}><Ionicons name={thought.isRead?"checkmark-circle-outline":"checkmark-circle"} size={18} color={thought.isRead?colors.secondary:colors.background}/><Text style={[styles.markText,thought.isRead&&{color:colors.secondary}]}>{thought.isRead?"Completed":"Mark as read"}</Text></TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Share thought" onPress={()=>void share(thought)} style={styles.share}><Ionicons name="share-outline" size={19} color={colors.gold}/></TouchableOpacity>
  </View>
 </View>;
 return <View style={styles.screen}><StatusBar style="light"/>
  <BodyPageHeading trail="MIND" title="Power thoughts" style={{paddingTop:insets.top+layout.pageTop,paddingBottom:9}}/>
  <ScrollView style={{flex:1}} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPowerThoughts} tintColor={colors.gold}/>}>
   {powerThoughts.length>0&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Mark all as read" accessibilityState={{disabled:unread.length===0}} disabled={unread.length===0} onPress={markAllAsRead} style={[styles.markButton,styles.markAll,unread.length===0&&styles.markDone]}><Ionicons name="checkmark-circle-outline" size={18} color={unread.length===0?colors.secondary:colors.background}/><Text style={[styles.markText,unread.length===0&&{color:colors.secondary}]}>Mark All as Read</Text></TouchableOpacity>}
   {!!error&&<TouchableOpacity accessibilityRole="button" onPress={fetchPowerThoughts} style={styles.message}><Text style={styles.muted}>{error} · Tap to retry</Text></TouchableOpacity>}
   {!loading&&!error&&!featured&&<View style={styles.message}><Ionicons name="sparkles-outline" color={colors.gold} size={24}/><Text style={styles.muted}>Your next thought is on its way.</Text></View>}
   {!!featured&&<><View style={styles.sectionTitle}><Text style={styles.label}>A MOMENT TO REFLECT</Text></View>{card(featured,true)}</>}
   {remaining.length>0&&<><View style={[styles.sectionTitle,{marginTop:13}]}><Text style={styles.sectionHeading}>More thoughts</Text><Text style={styles.count}>{remaining.length}</Text></View>{remaining.map(t=>card(t))}</>}
  </ScrollView>
 </View>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:colors.background},
 content:{paddingHorizontal:20,paddingTop:8,paddingBottom:50,gap:12},
 sectionTitle:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:1},
 label:{color:colors.gold,fontSize:12,fontWeight:"800",letterSpacing:1.6},
 sectionHeading:{color:colors.text,fontSize:19,fontWeight:"700"},
 count:{color:colors.muted,fontSize:14},
 card:{borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,borderRadius:17,padding:18,overflow:"hidden",gap:17},
 hero:{borderColor:"rgba(215,184,119,.45)",padding:22,gap:22},
 cardTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 meta:{flexDirection:"row",alignItems:"center",gap:8},
 kicker:{color:colors.gold,fontSize:12,fontWeight:"800",letterSpacing:1.2,textTransform:"uppercase"},
 newBadge:{backgroundColor:"#FF3B30",borderRadius:8,paddingHorizontal:9,paddingVertical:5},
 newBadgeText:{color:"#FFFFFF",fontSize:12,fontWeight:"900",letterSpacing:.7},
 readBadge:{flexDirection:"row",alignItems:"center",gap:4},
 readLabel:{color:colors.secondary,fontSize:12,fontWeight:"700",letterSpacing:1},
 quote:{color:colors.text,fontSize:17,lineHeight:26,fontWeight:"500"},
 heroQuote:{fontSize:24,lineHeight:34,fontWeight:"600",letterSpacing:-.4},
 cardActions:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12},
 markButton:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,backgroundColor:colors.gold,borderRadius:11,paddingHorizontal:15,minHeight:43},
 markAll:{width:"100%",minHeight:43},
 markDone:{backgroundColor:colors.surfaceRaised,borderWidth:1,borderColor:colors.border},
 markText:{color:colors.background,fontSize:14,fontWeight:"800"},
 share:{width:43,height:43,borderRadius:11,borderWidth:1,borderColor:colors.border,alignItems:"center",justifyContent:"center"},
 message:{borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,borderRadius:15,padding:22,alignItems:"center",gap:12},
 muted:{color:colors.secondary,fontSize:14,textAlign:"center"}
});
