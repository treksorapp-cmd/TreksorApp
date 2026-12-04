import React,{useCallback,useEffect,useMemo} from "react";
import {Text,TouchableOpacity,View,StyleSheet} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {Image} from "expo-image";
import {LinearGradient} from "expo-linear-gradient";
import {useArticleStore} from "@/store/article-store";
import Ionicons from "@/components/ui/BrandIcon";
import PillarMenuScreen from "@/components/PillarMenuScreen";
import {getGymCatalogue} from "@/lib/gym-catalogue";
import {useWorkoutStore} from "@/store/workout-store";
import {colors,navyOverlay} from "@/theme/architect";

const GOLD="#D7B877",PANEL="rgba(9,14,21,.93)",BORDER="rgba(196,183,156,.19)";
const startOfWeek=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
const tiles=[
 {label:"Nutrition",icon:"nutrition-outline",href:"/body/nutrition"},
 {label:"Workout plans",icon:"calendar-outline",href:"/body/workout/my-plan"},
 {label:"Gym progress",icon:"stats-chart-outline",href:"/body/workout/progress"},
] as const;
function LatestBodyArticle(){
 const articles=useArticleStore(s=>s.articles.Body);
 const fetchArticles=useArticleStore(s=>s.fetchArticles);
 const loading=useArticleStore(s=>s.loading);
 useFocusEffect(useCallback(()=>{void fetchArticles("category=Body&page=1")},[fetchArticles]));
 const latest=useMemo(()=>[...(articles||[])].sort((a,b)=>{
  const ad=a.date?Date.parse(a.date):0,bd=b.date?Date.parse(b.date):0;
  return (Number.isFinite(bd)?bd:0)-(Number.isFinite(ad)?ad:0);
 })[0],[articles]);
 return <View style={s.wrapper}>
  <View style={s.header}><Text style={s.heading}>New to Explore</Text></View>
  {latest?<TouchableOpacity accessibilityRole="button" accessibilityLabel={`Read ${latest.title}`} activeOpacity={.88} onPress={()=>router.push({pathname:"/body/articles/[id]",params:{id:latest._id,category:"Body"}})} style={s.feature}>
    {latest.image?<Image source={{uri:latest.image}} contentFit="cover" style={StyleSheet.absoluteFill}/>:<Image source={require("@/assets/images/Body_2.png")} contentFit="cover" style={StyleSheet.absoluteFill}/>}
    <LinearGradient colors={[navyOverlay(.1),navyOverlay(.72),navyOverlay(.97)]} locations={[0,.42,1]} style={StyleSheet.absoluteFill}/>
    <View style={s.featureBadges}><View style={s.imageLabel}><Text style={s.imageLabelText}>FEATURED READING</Text></View>{!latest.isRead&&<View style={s.newBadge}><Text style={s.newText}>NEW</Text></View>}</View>
    <View style={s.featureCopy}><Text style={s.title} numberOfLines={2}>{latest.title}</Text>
     {!!(latest.description||latest.body)&&<Text style={s.excerpt} numberOfLines={3}>{(latest.description||latest.body).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()}</Text>}
     <View style={s.read}><Text style={s.readText}>READ ARTICLE</Text><Ionicons name="arrow-forward" color={colors.gold} size={17}/></View>
    </View>
   </TouchableOpacity>:<TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/body/articles")} style={s.empty}><Ionicons name="reader-outline" size={23} color={colors.gold}/><Text style={s.emptyText}>{loading?"Loading the latest article…":"Explore the Body articles library"}</Text><Ionicons name="arrow-forward" color={colors.gold} size={18}/></TouchableOpacity>}
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="View all Body articles" activeOpacity={.86} onPress={()=>router.push("/body/articles")} style={s.all}><Text style={s.allText}>VIEW ALL ARTICLES</Text><Ionicons name="arrow-forward" size={19} color={colors.background}/></TouchableOpacity>
 </View>;
}

export default function BodyScreen(){
 const plan=useWorkoutStore(s=>s.trainingPlan);
 const active=useWorkoutStore(s=>s.activeGymWorkout);
 const sessions=useWorkoutStore(s=>s.completedGymSessions)||[];
 const week=useMemo(()=>startOfWeek().getTime(),[]);
 const workouts=sessions.filter(s=>Date.parse(s.date)>=week).length;
 useEffect(()=>{void getGymCatalogue().catch(()=>{})},[]);
 const day=plan?Math.floor((Date.now()-new Date(plan.savedAt).getTime())/86400000)%7:0;
 const recovery=!!plan&&!active&&day>=plan.days;
 const todayTitle=active?.dayName||(plan?(recovery?"Recovery day":"Your workout is ready"):"Build your training plan");
 const todayDescription=active?"Continue your current workout.":!plan?"Create a plan built around your goals.":recovery?"Your saved plan has a recovery day today.":"Your saved training plan is ready for today.";
 const todayHref=active?"/body/workout/session":"/body/workout/my-plan";
 return <PillarMenuScreen title="Body" trail="YOUR FOUNDATION" subtitle="Train. Fuel. Recover. Repeat." image={require("@/assets/images/Body_2.png")} compactHeader>
   <View style={{backgroundColor:"rgba(11,15,20,.93)",borderWidth:1,borderColor:"rgba(215,184,119,.5)",borderRadius:19,padding:15,marginTop:2,marginBottom:13}}>
     <View style={{flexDirection:"row",alignItems:"center",gap:13,marginBottom:17}}>
       <View style={{height:62,width:62,borderRadius:13,backgroundColor:"rgba(215,184,119,.11)",alignItems:"center",justifyContent:"center"}}><Ionicons name="barbell-outline" size={29} color={GOLD}/></View>
       <View style={{flex:1}}><Text style={{color:GOLD,fontWeight:"800",fontSize:14,letterSpacing:1.8}}>YOUR TRAINING TODAY</Text><Text style={{color:"white",fontSize:23,fontWeight:"800",marginTop:4}}>{todayTitle}</Text><Text style={{color:"#BDB9B2",fontSize:14,marginTop:5,lineHeight:17}}>{todayDescription}</Text></View>
     </View>
     <TouchableOpacity accessibilityRole="button" onPress={()=>router.push(todayHref)} style={{backgroundColor:GOLD,minHeight:57,borderRadius:12,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:12}}><Text style={{color:"#20180B",fontSize:14,fontWeight:"900",letterSpacing:1.2}}>{active?"CONTINUE WORKOUT":"VIEW TRAINING PLAN"}</Text><Ionicons name="chevron-forward" color="#20180B" size={20}/></TouchableOpacity>
   </View>
   <View style={{marginBottom:10}}>
     <Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.6,marginBottom:8}}>EXPLORE BODY</Text>
     <View style={{flexDirection:"row",gap:8,marginBottom:8}}>
       {tiles.slice(0,2).map(item=><TouchableOpacity key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>router.push(item.href)} style={{flex:1,minWidth:0,minHeight:76,borderRadius:15,borderWidth:1,borderColor:BORDER,backgroundColor:PANEL,paddingHorizontal:12,paddingVertical:12,justifyContent:"center",gap:9}}>
         <View style={{flexDirection:"row",alignItems:"center",gap:9}}><Ionicons name={item.icon} color={GOLD} size={21}/><Text style={{color:"white",fontSize:14,fontWeight:"700",flex:1}} numberOfLines={1} adjustsFontSizeToFit>{item.label}</Text><Ionicons name="chevron-forward" color={GOLD} size={15}/></View>
       </TouchableOpacity>)}
     </View>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Gym progress" onPress={()=>router.push("/body/workout/progress")} style={{minHeight:59,borderRadius:16,borderWidth:1,borderColor:BORDER,backgroundColor:PANEL,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:14}}>
       <View style={{width:39,height:39,borderRadius:12,backgroundColor:"rgba(215,184,119,.09)",alignItems:"center",justifyContent:"center"}}><Ionicons name="stats-chart-outline" color={GOLD} size={22}/></View>
       <View style={{flex:1}}><Text style={{color:"white",fontSize:16,fontWeight:"700"}}>Gym progress</Text><Text style={{color:"#BDB9B2",fontSize:14,marginTop:3}}>Strength and training history</Text></View>
       <Ionicons name="chevron-forward" color={GOLD} size={18}/>
     </TouchableOpacity>
   </View>
   <View style={{backgroundColor:"rgba(10,15,21,.95)",borderRadius:19,borderWidth:1,borderColor:"rgba(215,184,119,.24)",paddingHorizontal:17,paddingVertical:17,marginBottom:15}}>
     <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10}}>
       <View style={{flex:1}}><Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.5}}>YOUR WEEK IN MOTION</Text><Text style={{color:"#B7B7B3",fontSize:14,marginTop:5}}>Monday – Sunday</Text></View>
       <View style={{width:39,height:39,borderRadius:13,backgroundColor:"rgba(215,184,119,.1)",alignItems:"center",justifyContent:"center"}}><Ionicons name="fitness-outline" size={21} color={GOLD}/></View>
     </View>
     <View style={{flexDirection:"row",alignItems:"baseline",gap:8,marginTop:13}}>
       <Text style={{color:"#F8F5EF",fontSize:37,lineHeight:43,fontWeight:"800"}}>{workouts}</Text>
       <Text style={{color:"#C7C0B3",fontSize:14}}> {workouts===1?"workout":"workouts"} completed</Text>
       {plan&&<Text style={{color:GOLD,fontSize:14,fontWeight:"700",marginLeft:"auto"}}>{Math.min(100,Math.round(workouts/plan.days*100))}% of goal</Text>}
     </View>
     <View style={{flexDirection:"row",gap:5,marginTop:14}}>
       {Array.from({length:7},(_,i)=>{
         const today=(new Date().getDay()+6)%7;
         const isToday=i===today;
         const date=new Date(startOfWeek());date.setDate(date.getDate()+i);
         const count=sessions.filter(session=>{const timestamp=Date.parse(session.date);return Number.isFinite(timestamp)&&new Date(timestamp).toDateString()===date.toDateString()}).length;
         return <View key={i} style={{flex:1,alignItems:"center",gap:7}}>
           <View style={{width:"100%",height:7,borderRadius:5,backgroundColor:count>0?GOLD:isToday?"rgba(215,184,119,.32)":"#26303B",borderWidth:isToday&&count===0?1:0,borderColor:GOLD}}/>
           <Text style={{color:isToday?GOLD:"#858D96",fontSize:12,fontWeight:isToday?"800":"600"}}>{["M","T","W","T","F","S","S"][i]}</Text>
         </View>;
       })}
     </View>
     <View style={{height:1,backgroundColor:"rgba(255,255,255,.09)",marginTop:15,marginBottom:12}}/>
     <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
       <Ionicons name={plan&&workouts>=plan.days?"checkmark-circle-outline":"trending-up-outline"} size={16} color={GOLD}/>
       <Text style={{color:"#C2C1BD",fontSize:14,flex:1,lineHeight:17}}>{!plan?"Set a weekly goal in Workout plans.":workouts>=plan.days?"Weekly goal reached. Keep your rhythm.":`${Math.max(0,plan.days-workouts)} ${plan.days-workouts===1?"session":"sessions"} to reach your weekly goal.`}</Text>
     </View>
   </View>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/body/connected-devices")} style={{backgroundColor:PANEL,borderRadius:15,borderWidth:1,borderColor:BORDER,padding:16,flexDirection:"row",alignItems:"center",gap:13}}>
     <Ionicons name="watch-outline" size={25} color={GOLD}/><View style={{flex:1}}><Text style={{color:"white",fontSize:16,fontWeight:"700"}}>Connected devices</Text><Text style={{color:"#BDB9B2",fontSize:14,marginTop:4}}>Apple Health, Garmin, Strava & more</Text></View><Ionicons name="chevron-forward" size={19} color={GOLD}/>
   </TouchableOpacity>
   <View style={{marginTop:16}}><LatestBodyArticle/></View>
 </PillarMenuScreen>;
}

const s=StyleSheet.create({
 wrapper:{marginBottom:19,gap:12},header:{flexDirection:"row",alignItems:"center",marginBottom:1},
 heading:{fontSize:21,fontWeight:"700",color:colors.text,marginTop:5},
 all:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:12,backgroundColor:colors.gold,borderRadius:12,minHeight:52,paddingVertical:14,paddingHorizontal:17},
 allText:{color:colors.background,fontSize:14,fontWeight:"800",letterSpacing:1.1},
 feature:{height:270,borderRadius:18,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:"rgba(215,184,119,.3)",justifyContent:"space-between",padding:17},
 featureBadges:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
 newBadge:{backgroundColor:"#FF3B30",borderRadius:8,paddingHorizontal:10,paddingVertical:7},
 newText:{color:"#FFFFFF",fontSize:12,fontWeight:"900",letterSpacing:.7},
 imageLabel:{alignSelf:"flex-start",backgroundColor:navyOverlay(.8),borderRadius:7,paddingHorizontal:9,paddingVertical:7},
 imageLabelText:{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:1.3},
 featureCopy:{gap:7},title:{color:colors.text,fontSize:23,lineHeight:28,fontWeight:"700"},
 excerpt:{color:"#D6D4CF",fontSize:14,lineHeight:19},read:{flexDirection:"row",alignItems:"center",gap:9,marginTop:6},
 readText:{color:colors.gold,fontSize:12,fontWeight:"800",letterSpacing:1.2},
 empty:{minHeight:105,backgroundColor:colors.surface,borderRadius:16,padding:18,flexDirection:"row",alignItems:"center",gap:12},
 emptyText:{color:colors.text,fontSize:14,flex:1}
});
