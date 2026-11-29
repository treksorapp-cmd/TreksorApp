import Ionicons from '@/components/ui/BrandIcon';
import {LinearGradient} from "expo-linear-gradient";
import {StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {clockText,workoutClock} from "@/lib/workout-clock";
import {colors} from "@/theme/architect";

type Props={active:{startedAt:string;restEndsAt?:string|null;restDuration?:number;workoutPausedAt?:string|null;workoutPausedMs?:number;workoutResetAt?:string|null;restPausedSeconds?:number|null};now:number;completed:number;planned:number;topInset:number;onSkip:()=>void;onExtend:()=>void;onToggleWorkout:()=>void;onResetWorkout:()=>void;onToggleRest:()=>void;onResetRest:()=>void};

export default function WorkoutClock({active,now,completed,planned,topInset,onSkip,onExtend,onToggleWorkout,onResetWorkout,onToggleRest,onResetRest}:Props){
 const {elapsed,remaining,resting,fraction}=workoutClock(active,now);
 const restActive=resting||active.restPausedSeconds!=null;
 return <View style={[s.shell,{paddingTop:topInset+3}]} accessibilityLabel="Workout and rest timers">
  <View style={s.row}>
   <View style={s.panel}>
    <Text style={s.label}>WORKOUT</Text>
    <Text style={s.time} numberOfLines={1} adjustsFontSizeToFit>{clockText(elapsed)}</Text>
    <Text style={s.detail}>{completed}/{planned} sets saved</Text>
    <View style={s.controls}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={active.workoutPausedAt?"Resume workout timer":"Pause workout timer"} onPress={onToggleWorkout} style={s.primaryButton}><Ionicons name={active.workoutPausedAt?"play":"pause"} size={15} color={colors.gold}/><Text style={s.buttonLabel}>{active.workoutPausedAt?"RESUME":"PAUSE"}</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Reset workout timer" onPress={onResetWorkout} style={s.iconButton}><Ionicons name="refresh" size={16} color={colors.secondary}/></TouchableOpacity>
    </View>
   </View>
   <LinearGradient colors={resting?["#D7B877","#BA985C"]:[colors.surfaceRaised,colors.surface]} style={[s.panel,s.restPanel,resting&&s.lit]}>
    <Text style={[s.label,resting&&s.dark]}>REST</Text>
    <Text style={[s.time,!restActive&&s.inactive,resting&&s.dark]} numberOfLines={1} adjustsFontSizeToFit>{clockText(remaining)}</Text>
    <Text style={[s.detail,resting&&s.dark]}>{restActive?(active.restPausedSeconds!=null?"Paused":"Recovery"):"Starts after a set"}</Text>
    <View style={s.controls}>
     {restActive?<><TouchableOpacity accessibilityRole="button" accessibilityLabel={active.restPausedSeconds!=null?"Resume rest timer":"Pause rest timer"} onPress={onToggleRest} style={[s.primaryButton,resting&&s.darkBorder]}><Ionicons name={active.restPausedSeconds!=null?"play":"pause"} size={15} color={resting?"#261C0F":colors.gold}/><Text style={[s.buttonLabel,resting&&s.dark]}>{active.restPausedSeconds!=null?"RESUME":"PAUSE"}</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="Reset rest timer" onPress={onResetRest} style={[s.iconButton,resting&&s.darkBorder]}><Ionicons name="refresh" size={16} color={resting?"#261C0F":colors.secondary}/></TouchableOpacity></>:<View style={s.inactiveControls}><Ionicons name="timer-outline" size={15} color="#7D858D"/><Text style={s.inactiveText}>READY</Text></View>}
    </View>
   </LinearGradient>
  </View>
  {restActive&&<View style={s.restActions}><View style={[s.progress,{width:`${Math.min(100,Math.max(0,fraction*100))}%`}]}/><View style={s.restActionButtons}><TouchableOpacity accessibilityRole="button" onPress={onExtend} style={s.restAction}><Text style={s.restActionText}>+15 SEC</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={onSkip} style={s.restAction}><Text style={s.restActionText}>NEXT SET</Text><Ionicons name="play" size={12} color={colors.gold}/></TouchableOpacity></View></View>}
 </View>;
}
const s=StyleSheet.create({
 shell:{paddingHorizontal:16,paddingBottom:9,backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:"rgba(215,184,119,.18)"},
 row:{flexDirection:"row",gap:9,alignItems:"stretch"},
 panel:{flex:1,minWidth:0,paddingHorizontal:13,paddingVertical:12,borderWidth:1,borderColor:colors.border,borderRadius:15,justifyContent:"space-between"},
 restPanel:{overflow:"hidden"},lit:{borderColor:"#EDD6A6"},
 label:{color:colors.muted,fontSize:11,fontWeight:"800",letterSpacing:1.2},
 time:{color:colors.text,fontSize:29,lineHeight:36,fontWeight:"650",fontVariant:["tabular-nums"],marginTop:3},
 inactive:{color:"#74808D"},dark:{color:"#261C0F"},
 detail:{color:"#A5AAAF",fontSize:11,lineHeight:16,marginTop:1},
 controls:{flexDirection:"row",alignItems:"center",gap:7,marginTop:9,minHeight:33},
 primaryButton:{height:33,minWidth:84,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,borderWidth:1,borderColor:"rgba(215,184,119,.42)",borderRadius:9,paddingHorizontal:8},
 iconButton:{height:33,width:35,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:colors.border,borderRadius:9},
 buttonLabel:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:.35},
 darkBorder:{borderColor:"rgba(38,28,15,.42)"},
 inactiveControls:{height:33,flexDirection:"row",alignItems:"center",gap:6},
 inactiveText:{color:"#7D858D",fontSize:10,fontWeight:"700",letterSpacing:.7},
 restActions:{marginTop:9,position:"relative",borderTopWidth:1,borderTopColor:colors.border,paddingTop:7},
 progress:{position:"absolute",top:-1,left:0,height:2,backgroundColor:colors.gold},
 restActionButtons:{flexDirection:"row",justifyContent:"flex-end",gap:13},
 restAction:{minHeight:32,flexDirection:"row",alignItems:"center",gap:5,paddingHorizontal:8},
 restActionText:{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:.5}
});
