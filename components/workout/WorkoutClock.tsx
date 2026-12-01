import Ionicons from '@/components/ui/BrandIcon';
import {StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {clockText,workoutClock} from "@/lib/workout-clock";
import {colors} from "@/theme/architect";

type Props={active:{startedAt:string;restEndsAt?:string|null;restDuration?:number;workoutPausedAt?:string|null;workoutPausedMs?:number;workoutResetAt?:string|null;restPausedSeconds?:number|null};now:number;completed:number;planned:number;topInset:number;onSkip:()=>void;onExtend:()=>void;onToggleWorkout:()=>void;onResetWorkout:()=>void;onToggleRest:()=>void;onResetRest:()=>void};

export default function WorkoutClock({active,now,completed,planned,topInset,onSkip,onExtend,onToggleWorkout,onResetWorkout,onToggleRest,onResetRest}:Props){
 const {elapsed,remaining,resting,fraction}=workoutClock(active,now);
 const restActive=resting||active.restPausedSeconds!=null;
 return <View style={[s.shell,{paddingTop:topInset+2}]} accessibilityLabel="Workout and rest timers">
  <View style={s.row}>
   <View style={[s.panel,s.workoutPanel]}>
    <Text style={s.label}>WORKOUT</Text>
    <Text style={s.time} numberOfLines={1} adjustsFontSizeToFit>{clockText(elapsed)}</Text>
    
    <View style={s.controls}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={active.workoutPausedAt?"Resume workout timer":"Pause workout timer"} onPress={onToggleWorkout} style={s.primaryButton}><Ionicons name={active.workoutPausedAt?"play":"pause"} size={15} color={colors.gold}/><Text style={s.buttonLabel}>{active.workoutPausedAt?"RESUME":"PAUSE"}</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Reset workout timer" onPress={onResetWorkout} style={s.iconButton}><Ionicons name="refresh" size={16} color={colors.secondary}/></TouchableOpacity>
    </View>
   </View>
   <View style={[s.panel,s.restPanel,resting&&s.restLit]}>
    <Text style={[s.label,resting&&s.restInk]}>REST</Text>
    <Text style={[s.time,!restActive&&s.inactive,resting&&s.restInk]} numberOfLines={1} adjustsFontSizeToFit>{clockText(remaining)}</Text>
    
    <View style={s.controls}>
     <TouchableOpacity disabled={!restActive} accessibilityRole="button" accessibilityLabel={active.restPausedSeconds!=null?"Resume rest timer":"Pause rest timer"} accessibilityState={{disabled:!restActive}} onPress={onToggleRest} style={[s.primaryButton,resting&&s.restButton,!restActive&&s.disabledButton]}><Ionicons name={active.restPausedSeconds!=null?"play":"pause"} size={16} color={resting?"#20180B":restActive?colors.gold:"#78818B"}/><Text style={[s.buttonLabel,resting&&s.restInk,!restActive&&s.disabledText]}>{active.restPausedSeconds!=null?"RESUME":"PAUSE"}</Text></TouchableOpacity>
     <TouchableOpacity disabled={!restActive} accessibilityRole="button" accessibilityLabel="Reset rest timer" accessibilityState={{disabled:!restActive}} onPress={onResetRest} style={[s.iconButton,resting&&s.restButton,!restActive&&s.disabledButton]}><Ionicons name="refresh" size={16} color={resting?"#20180B":restActive?colors.secondary:"#78818B"}/></TouchableOpacity>
    </View>
   </View>
  </View>
  {restActive&&<View style={s.restActions}><View style={[s.progress,{width:`${Math.min(100,Math.max(0,fraction*100))}%`}]}/><View style={s.restActionButtons}><TouchableOpacity accessibilityRole="button" onPress={onExtend} style={s.restAction}><Text style={s.restActionText}>+15 SEC</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={onSkip} style={s.restAction}><Text style={s.restActionText}>NEXT SET</Text><Ionicons name="play" size={12} color={colors.gold}/></TouchableOpacity></View></View>}
 </View>;
}
const s=StyleSheet.create({
 shell:{paddingHorizontal:14,paddingBottom:5,backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:"rgba(215,184,119,.14)"},
 row:{flexDirection:"row",alignItems:"stretch"},
 panel:{flex:1,minWidth:0,paddingHorizontal:10,paddingVertical:2,justifyContent:"center",alignItems:"center"},
 workoutPanel:{borderRightWidth:1,borderRightColor:"rgba(215,184,119,.18)"},
 restPanel:{},
 restLit:{backgroundColor:"#D7B877",borderRadius:9},
 restInk:{color:"#20180B"},
 restButton:{borderColor:"rgba(32,24,11,.28)"},
 lit:{},
 label:{color:colors.muted,fontSize:10,fontWeight:"800",letterSpacing:1.1},
 time:{color:colors.text,textAlign:"center",width:"100%",fontSize:24,lineHeight:28,fontWeight:"600",fontVariant:["tabular-nums"],marginTop:0,includeFontPadding:false},
 restTime:{color:colors.gold},
 inactive:{color:"#74808D"},dark:{color:"#261C0F"},
 controls:{width:"100%",flexDirection:"row",alignItems:"center",gap:5,marginTop:3,minHeight:28},
 primaryButton:{height:28,flex:1,minWidth:0,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:4,borderWidth:1,borderColor:"rgba(215,184,119,.24)",borderRadius:7,paddingHorizontal:3},
 iconButton:{height:28,width:30,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:colors.border,borderRadius:7},
 buttonLabel:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:.2},
 disabledButton:{opacity:.5},disabledText:{color:"#8B929A"},darkBorder:{},
 restActions:{marginTop:3,position:"relative",borderTopWidth:1,borderTopColor:colors.border,paddingTop:2},
 progress:{position:"absolute",top:-1,left:0,height:2,backgroundColor:colors.gold},
 restActionButtons:{flexDirection:"row",justifyContent:"flex-end",gap:12},
 restAction:{minHeight:25,flexDirection:"row",alignItems:"center",gap:5,paddingHorizontal:8},
 restActionText:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:.5}
});
