import Ionicons from '@/components/ui/BrandIcon';
import {LinearGradient} from "expo-linear-gradient";
import {StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {clockText,workoutClock} from "@/lib/workout-clock";
import {colors} from "@/theme/architect";

type Props={active:{startedAt:string;restEndsAt?:string|null;restDuration?:number;workoutPausedAt?:string|null;workoutPausedMs?:number;workoutResetAt?:string|null;restPausedSeconds?:number|null};now:number;completed:number;planned:number;topInset:number;onSkip:()=>void;onExtend:()=>void;onToggleWorkout:()=>void;onResetWorkout:()=>void;onToggleRest:()=>void;onResetRest:()=>void};

export default function WorkoutClock({active,now,completed,planned,topInset,onSkip,onExtend,onToggleWorkout,onResetWorkout,onToggleRest,onResetRest}:Props){
 const {elapsed,remaining,resting,fraction}=workoutClock(active,now);
 const restActive=resting||active.restPausedSeconds!=null;
 return <View style={[s.shell,{paddingTop:topInset+8}]} accessibilityLabel="Workout and rest timers">
  <View style={s.row}>
   <View style={[s.panel,s.workoutPanel]}>
    <Text style={s.label}>WORKOUT</Text>
    <Text style={s.time} numberOfLines={1} adjustsFontSizeToFit>{clockText(elapsed)}</Text>
    
    <View style={s.controls}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={active.workoutPausedAt?"Resume workout timer":"Pause workout timer"} onPress={onToggleWorkout} style={s.primaryButton}><Ionicons name={active.workoutPausedAt?"play":"pause"} size={15} color={colors.gold}/><Text style={s.buttonLabel}>{active.workoutPausedAt?"RESUME":"PAUSE"}</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Reset workout timer" onPress={onResetWorkout} style={s.iconButton}><Ionicons name="refresh" size={16} color={colors.secondary}/></TouchableOpacity>
    </View>
   </View>
   <LinearGradient colors={resting?["#D7B877","#BA985C"]:[colors.surfaceRaised,colors.surface]} style={[s.panel,s.restPanel,resting&&s.lit]}>
    <Text style={[s.label,resting&&s.dark]}>REST</Text>
    <Text style={[s.time,!restActive&&s.inactive,resting&&s.dark]} numberOfLines={1} adjustsFontSizeToFit>{clockText(remaining)}</Text>
    
    <View style={s.controls}>
     <TouchableOpacity disabled={!restActive} accessibilityRole="button" accessibilityLabel={active.restPausedSeconds!=null?"Resume rest timer":"Pause rest timer"} accessibilityState={{disabled:!restActive}} onPress={onToggleRest} style={[s.primaryButton,resting&&s.darkBorder,!restActive&&s.disabledButton]}><Ionicons name={active.restPausedSeconds!=null?"play":"pause"} size={16} color={resting?"#261C0F":restActive?colors.gold:"#78818B"}/><Text style={[s.buttonLabel,resting&&s.dark,!restActive&&s.disabledText]}>{active.restPausedSeconds!=null?"RESUME":"PAUSE"}</Text></TouchableOpacity>
     <TouchableOpacity disabled={!restActive} accessibilityRole="button" accessibilityLabel="Reset rest timer" accessibilityState={{disabled:!restActive}} onPress={onResetRest} style={[s.iconButton,resting&&s.darkBorder,!restActive&&s.disabledButton]}><Ionicons name="refresh" size={16} color={resting?"#261C0F":restActive?colors.secondary:"#78818B"}/></TouchableOpacity>
    </View>
   </LinearGradient>
  </View>
  {restActive&&<View style={s.restActions}><View style={[s.progress,{width:`${Math.min(100,Math.max(0,fraction*100))}%`}]}/><View style={s.restActionButtons}><TouchableOpacity accessibilityRole="button" onPress={onExtend} style={s.restAction}><Text style={s.restActionText}>+15 SEC</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={onSkip} style={s.restAction}><Text style={s.restActionText}>NEXT SET</Text><Ionicons name="play" size={12} color={colors.gold}/></TouchableOpacity></View></View>}
 </View>;
}
const s=StyleSheet.create({
 shell:{paddingHorizontal:14,paddingBottom:9,backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:"rgba(215,184,119,.18)"},
 row:{flexDirection:"row",gap:10,alignItems:"stretch"},
 panel:{flex:1,minWidth:0,paddingHorizontal:10,paddingVertical:8,justifyContent:"center",alignItems:"center",borderRadius:13,borderWidth:1,borderColor:"rgba(215,184,119,.13)"},
 workoutPanel:{backgroundColor:colors.surfaceRaised},
 restPanel:{borderRadius:13},lit:{borderColor:"#EDD6A6"},
 label:{color:colors.muted,fontSize:11,fontWeight:"800",letterSpacing:.8},
 time:{color:colors.text,textAlign:"center",width:"100%",fontSize:26,lineHeight:31,fontWeight:"650",fontVariant:["tabular-nums"],marginTop:1},
 inactive:{color:"#74808D"},dark:{color:"#261C0F"},
 detail:{color:"#A5AAAF",fontSize:11,lineHeight:16,marginTop:1},
 controls:{width:"100%",flexDirection:"row",alignItems:"center",gap:6,marginTop:5,minHeight:31},
 primaryButton:{height:31,flex:1,minWidth:0,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,borderWidth:1,borderColor:"rgba(215,184,119,.42)",borderRadius:9,paddingHorizontal:8},
 iconButton:{height:31,width:34,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:colors.border,borderRadius:9},
 buttonLabel:{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:.2},
 disabledButton:{opacity:.65},disabledText:{color:"#8B929A"},
 darkBorder:{borderColor:"rgba(38,28,15,.42)"},
 inactiveControls:{height:30,flexDirection:"row",alignItems:"center",gap:6},
 inactiveText:{color:"#7D858D",fontSize:10,fontWeight:"700",letterSpacing:.7},
 restActions:{marginTop:3,position:"relative",borderTopWidth:1,borderTopColor:colors.border,paddingTop:3},
 progress:{position:"absolute",top:-1,left:0,height:2,backgroundColor:colors.gold},
 restActionButtons:{flexDirection:"row",justifyContent:"flex-end",gap:13},
 restAction:{minHeight:29,flexDirection:"row",alignItems:"center",gap:5,paddingHorizontal:8},
 restActionText:{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:.5}
});
