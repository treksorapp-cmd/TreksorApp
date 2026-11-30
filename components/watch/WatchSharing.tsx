import { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@/components/ui/BrandIcon';
import { useAuthStore } from '@/store/auth-store';
import { changeSharing, readGrant, changeWorkoutSharing, readWorkoutGrant, watchBridge } from '@/lib/watch/connection';
import { colors,surface,type } from '@/theme/architect';
export default function WatchSharing() {
  const owner=useAuthStore(s=>s.user?.id);
  const [loaded,setLoaded]=useState<{owner:string;enabled:boolean}|null>(null),[busy,setBusy]=useState(false);
  const [gym,setGym]=useState<{owner:string;enabled:boolean}|null>(null),[gymBusy,setGymBusy]=useState(false);
  const [retry,setRetry]=useState(0),[failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;setFailed(false);setLoaded(null);setGym(null);
    if(watchBridge&&owner) Promise.all([readGrant(owner),readWorkoutGrant(owner)])
      .then(([progress,workout])=>{if(active){setLoaded({owner,enabled:!!progress});setGym({owner,enabled:!!workout})}})
      .catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[owner,retry]);
  if(!watchBridge || !owner) return null;
  const enabled=loaded?.owner===owner && loaded.enabled;
  async function toggle(){if(!owner || busy)return;setBusy(true);try{await changeSharing(owner,!enabled);setLoaded({owner,enabled:!enabled});}catch{Alert.alert('Could not update sharing','Open your account and try again.')}finally{setBusy(false)}}
  const gymEnabled=gym?.owner===owner && gym.enabled;
  async function toggleGym(){
    if(!owner||gymBusy)return;
    setGymBusy(true);
    try{await changeWorkoutSharing(owner,!gymEnabled);setGym({owner,enabled:!gymEnabled})}
    catch{Alert.alert('Could not update watch workouts','Open your signed-in account and try again.')}
    finally{setGymBusy(false)}
  }
  return <View style={{...surface.card,gap:12}}>
    <View style={{flexDirection:"row",alignItems:"center",gap:11}}>
      <View style={{width:38,height:38,borderRadius:12,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"}}><Ionicons name="watch-outline" size={22} color={colors.gold}/></View>
      <View style={{flex:1}}><Text style={type.card}>Apple Watch</Text><Text style={type.caption}>Choose what to show on your watch</Text></View>
    </View>
    <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
      <View style={{flex:1}}><Text style={type.body}>Progress summary</Text><Text style={type.caption}>7-day activity and sets</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={failed?"Retry watch connection":enabled?"Disable watch progress":"Enable watch progress"} disabled={busy || (!failed && loaded?.owner!==owner)} onPress={failed?()=>setRetry(n=>n+1):toggle} style={{paddingHorizontal:13,minHeight:42,justifyContent:"center",backgroundColor:colors.goldSoft,borderRadius:12}}><Text style={{color:colors.gold,fontWeight:"700",fontSize:13}}>{failed?"Retry":busy?"Saving…":enabled?"On":"Off"}</Text></TouchableOpacity>
    </View>
    <View style={{height:1,backgroundColor:colors.border}}/>
    <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
      <View style={{flex:1}}><Text style={type.body}>Gym controls</Text><Text style={type.caption}>Exercises, kg and reps</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={gymEnabled?"Disable watch workouts":"Enable watch workouts"} disabled={gymBusy||failed||gym?.owner!==owner} onPress={toggleGym} style={{paddingHorizontal:13,minHeight:42,justifyContent:"center",backgroundColor:colors.goldSoft,borderRadius:12}}><Text style={{color:colors.gold,fontWeight:"700",fontSize:13}}>{gymBusy?"Saving…":gymEnabled?"On":"Off"}</Text></TouchableOpacity>
    </View>
  </View>;
}
