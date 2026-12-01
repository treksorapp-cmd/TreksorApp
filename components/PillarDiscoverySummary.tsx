import React from "react";
import {Text,TouchableOpacity,View,StyleSheet} from "react-native";
import {router} from "expo-router";
import Ionicons from "@/components/ui/BrandIcon";
import {useAuthStore} from "@/store/auth-store";
import {useNotificationStore} from "@/store/notification-store";
import {resolvePillar,type PillarKey} from "@/lib/pillar-navigation";
import {colors} from "@/theme/architect";
import type {Notice} from "@/lib/notification-inbox";

const categories:Record<PillarKey,{label:string;route:string;icon:React.ComponentProps<typeof Ionicons>["name"];match:(n:Notice)=>boolean}[]>={
 mind:[
  {label:"Articles",route:"/mental/articles",icon:"reader-outline",match:n=>n.kind==="article"||n.route.startsWith("/article/")||n.route.startsWith("/mental/articles")},
  {label:"Power thoughts",route:"/mental/thoughts",icon:"bulb-outline",match:n=>n.kind==="thought"||n.route.startsWith("/mental/thoughts")},
 ],
 body:[],balance:[],purpose:[]
};
const belonging=(n:Notice,pillar:PillarKey)=>n.kind!=="reminder"&&(n.kind==="thought"||n.kind==="article"||n.route.startsWith("/article/")?"mind":resolvePillar(n.route))===pillar;
const routeGroup=(route:string)=>route.split("?")[0];
export default function PillarDiscoverySummary({pillar}:{pillar:string}){
 const key=({Body:"body",Mind:"mind",Balance:"balance",Purpose:"purpose"} as Record<string,PillarKey>)[pillar];
 const account=useAuthStore(s=>s.user?.id);
 const inbox=useNotificationStore();
 if(!key||!inbox.ready||inbox.owner!==account)return null;
 const unread=inbox.items.filter(n=>!n.read&&belonging(n,key));
 if(!unread.length)return null;
 const groups=[...categories[key].map(category=>({...category,items:unread.filter(category.match)}))];
 const assigned=new Set(groups.flatMap(g=>g.items.map(n=>n.id)));
 const rest=unread.filter(n=>!assigned.has(n.id));
 const byRoute=new Map<string,Notice[]>();
 for(const item of rest){const route=routeGroup(item.route);byRoute.set(route,[...(byRoute.get(route)||[]),item])}
 for(const [route,items] of byRoute){
  const label=route.startsWith("/spiritual/")?"Balance updates":route.startsWith("/purpose/")?"Purpose updates":route.startsWith("/body/")?"Body updates":route==="/mental"?"Mind updates":route.split("/").filter(Boolean).pop()?.replace(/-/g," ").replace(/^./,v=>v.toUpperCase())||"Other updates";
  groups.push({label,route,icon:"sparkles-outline",items});
 }
 return <View style={s.shell}>
  <View style={s.header}><View style={{flex:1}}><Text style={s.eyebrow}>NEW TO EXPLORE</Text><Text style={s.title}>{unread.length} {unread.length===1?"new discovery":"new discoveries"}</Text></View><View style={s.total}><Text style={s.totalText}>{unread.length>99?"99+":unread.length}</Text></View></View>
  {groups.filter(group=>group.items.length>0).map(group=><TouchableOpacity key={group.route} accessibilityRole="button" accessibilityLabel={group.label+", "+group.items.length+" unread"} activeOpacity={.85} onPress={()=>router.push(group.route as any)} style={s.row}>
   <View style={s.icon}><Ionicons name={group.icon} size={20} color={colors.gold}/></View>
   <Text style={s.label}>{group.label}</Text>
   <View style={s.badge}><Text style={s.badgeText}>{group.items.length>99?"99+":group.items.length}</Text></View>
   <Ionicons name="chevron-forward" size={17} color={colors.secondary}/>
  </TouchableOpacity>)}
 </View>;
}
const s=StyleSheet.create({
 shell:{backgroundColor:colors.surface,borderRadius:17,borderWidth:1,borderColor:colors.border,padding:15,marginBottom:16},
 header:{flexDirection:"row",alignItems:"center",gap:12,marginBottom:8},
 eyebrow:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.4},
 title:{color:colors.text,fontSize:19,fontWeight:"700",marginTop:5},
 total:{backgroundColor:"#FF3B30",borderRadius:14,minWidth:27,height:27,paddingHorizontal:6,alignItems:"center",justifyContent:"center"},
 totalText:{color:"#FFFFFF",fontWeight:"900",fontSize:12},
 row:{flexDirection:"row",alignItems:"center",gap:12,minHeight:54,borderTopWidth:1,borderTopColor:colors.border,paddingVertical:8},
 icon:{width:35,height:35,borderRadius:11,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"},
 label:{color:colors.text,fontSize:14,fontWeight:"600",flex:1},
 badge:{backgroundColor:"#FF3B30",borderRadius:11,minWidth:22,height:22,paddingHorizontal:5,alignItems:"center",justifyContent:"center"},
 badgeText:{color:"#FFFFFF",fontSize:11,fontWeight:"900"}
});
