import UnreadBadge from "@/components/UnreadBadge";
import GlobalWorkoutClock from "@/components/workout/GlobalWorkoutClock";
import { useNotificationStore } from "@/store/notification-store";
import { useArticleStore } from "@/store/article-store";
import { articleUnreadCounts, pillarUnreadCounts } from "@/lib/pillar-navigation";
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView, SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useGlobalSearchParams, usePathname, useSegments, type Href } from 'expo-router';
import BrandIcon from '@/components/ui/BrandIcon';
import { FixedRouteContext, requestRouteScrollTop } from '@/lib/navigation-frame-context';
import { routeTrail } from '@/lib/route-trail';
import { pillars, type PillarKey } from '@/lib/pillar-navigation';
import { colors, surface, type } from '@/theme/architect';
import { useAuthStore } from '@/store/auth-store';
export default function AppFrame({children,enabled}:{children:ReactNode;enabled:boolean}) {
  const pathname=usePathname(),segments=useSegments(),params=useGlobalSearchParams<{pillar?:string}>(),insets=useSafeAreaInsets();
  const trail=routeTrail(pathname,typeof params.pillar==='string'?params.pillar:undefined);
  const [picker,setPicker]=useState(false);
  // Measure the full fixed header, including the device safe area, so the menu
  // always opens immediately BELOW it (never over the route or iPhone status bar).
  const [headerHeight,setHeaderHeight]=useState(0);
  const user=useAuthStore(state=>state.user);
  const inbox=useNotificationStore();
  const articles=useArticleStore(state=>state.articles);
  const ready=inbox.ready && inbox.owner===user?.id;
  const pillarCounts=pillarUnreadCounts(ready ? inbox.items.filter(item=>item.kind!=="article") : []);
  const articleCounts=articleUnreadCounts(ready ? articles : {});
  for(const key of Object.keys(pillars) as PillarKey[]) pillarCounts[key]+=articleCounts[key];
  // The Mind library contains articles from every pillar. Mirror the library count
  // on Mind without counting those same articles twice on the main menu icon.
  const totalPillarUnread=Object.values(pillarCounts).reduce((sum,count)=>sum+count,0);
  pillarCounts.mind+=articleCounts.body+articleCounts.balance+articleCounts.purpose;
  useEffect(()=>setPicker(false),[pathname]);
  const visible=enabled&&trail.visible;
  const routeSegments=segments.filter(segment=>!segment.startsWith('('));
  const isHome=routeSegments.length===1&&routeSegments[0]==='home';
  const firstName=user?.name?.trim().split(' ')[0]||'Explorer';
  const avatar=user?.avatar?(user.avatar.startsWith('http')?user.avatar:`https://app.treksor.com/${user.avatar.replace(/^\//,'')}`):undefined;
  const navigate=(route:string)=>{setPicker(false);if(pathname===route){if(route==="/purpose")requestRouteScrollTop(route);return}router.push(route as Href)};
  const goHome=()=>{setPicker(false);if(isHome){requestRouteScrollTop("/home");return}router.replace(trail.home as Href)};
  // Native stacks handle their own edge-swipe. Tab roots have no stack entry
  // to pop, so this edge-only fallback uses the tab navigator's actual history.
  // Child responders (e.g. Progress daily details) take precedence.
  const tabRoot=visible&&segments.some(segment=>segment==='(tabs)')&&routeSegments.length===1;
  const tabSwipe=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponder:(_,g)=>Platform.OS==='ios'&&tabRoot&&!picker&&g.x0<=30&&g.dx>18&&g.dx>Math.abs(g.dy)*1.7&&router.canGoBack(),
    onPanResponderRelease:(_,g)=>{if(g.dx>65&&g.dx>Math.abs(g.dy)*1.5&&router.canGoBack())router.back()},
    onPanResponderTerminationRequest:()=>true,
  }),[tabRoot,picker]);
  return <FixedRouteContext.Provider value={visible}>
    <View style={s.root}>
      {visible&&<SafeAreaView edges={['top','left','right']} style={s.chrome} onLayout={event=>{
        const height=event.nativeEvent.layout.height;
        setHeaderHeight(previous=>previous===height?previous:height);
      }}>
        <View style={s.bar}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go to Home" accessibilityHint="Opens the main Home screen" activeOpacity={0.82} style={[s.identity,s.mainIdentity]} onPress={goHome}>
            <Image source={require('@/assets/images/appicon-treksor.png')} style={s.logo} contentFit="contain" />
            <View style={s.brandText}><Text numberOfLines={1} style={s.brandName}>TREKSOR</Text><Text numberOfLines={1} style={s.brandCaption}>BUILT WITH PURPOSE</Text></View>
          </TouchableOpacity>
          <GlobalWorkoutClock/>
          <View style={s.actions}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choose a pillar" accessibilityState={{expanded:picker}} style={s.icon} onPress={()=>setPicker(value=>!value)}><BrandIcon name="grid-outline" size={22} color={colors.gold}/>{totalPillarUnread>0&&<View pointerEvents="none" style={s.pickerBadge}><UnreadBadge count={totalPillarUnread}/></View>}</TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open profile" style={s.avatarButton} onPress={()=>navigate('/profile')}>{avatar?<Image source={{uri:avatar}} style={s.avatar} contentFit="cover" cachePolicy="memory-disk"/>:<Text style={s.avatarLetter}>{firstName.charAt(0).toUpperCase()}</Text>}</TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>}
      {visible && picker && headerHeight > 0 && <View pointerEvents="box-none" style={[s.pickerOverlay,{top:headerHeight}]}>
        <View style={s.picker}>{(Object.keys(pillars) as PillarKey[]).map(key=><TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={`Open ${pillars[key].name}`} onPress={()=>navigate(pillars[key].route)} style={s.choice}><BrandIcon name={pillars[key].icon} size={22} color={colors.gold}/><Text style={type.caption}>{pillars[key].name}</Text>{pillarCounts[key]>0&&<View pointerEvents="none" style={s.choiceBadge}><UnreadBadge count={pillarCounts[key]}/></View>}</TouchableOpacity>)}</View>
      </View>}
      <SafeAreaInsetsContext.Provider value={visible?{...insets,top:0}:insets}>
        <View style={s.content} {...(tabRoot?tabSwipe.panHandlers:{})}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  </FixedRouteContext.Provider>;
}
const s=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.background},content:{flex:1,minHeight:0},
  chrome:{backgroundColor:colors.background,borderBottomWidth:1,borderBottomColor:colors.border,zIndex:40,elevation:40},
  bar:{paddingHorizontal:12,paddingVertical:3,flexDirection:'row',alignItems:'center',gap:5,minHeight:50},
  identity:{flexDirection:'row',alignItems:'center',gap:8,minHeight:44,minWidth:90,paddingVertical:5,flexShrink:1},mainIdentity:{flex:1},logo:{width:34,height:34,borderRadius:9},
  brandText:{flex:1,minWidth:0},brandName:{...type.caption,fontSize:14.5,lineHeight:16,color:colors.text,fontWeight:'800',letterSpacing:1.3},brandCaption:{fontSize:10.5,lineHeight:12,color:colors.secondary,letterSpacing:0.5,fontWeight:'600'},
  trail:{...type.caption,color:colors.gold,flex:1,minWidth:0,marginHorizontal:3,fontWeight:'600',flexShrink:1},
  actions:{flexDirection:'row',gap:3,marginLeft:'auto'},icon:{...surface.icon,width:38,height:40},avatarButton:{width:38,height:40,alignItems:'center',justifyContent:'center'},avatar:{width:32,height:32,borderRadius:16},avatarLetter:{width:32,height:32,borderRadius:16,overflow:'hidden',textAlign:'center',textAlignVertical:'center',backgroundColor:colors.surface,color:colors.gold,fontWeight:'700',paddingTop:7},
  pickerOverlay:{position:'absolute',left:0,right:0,zIndex:30,elevation:30,paddingHorizontal:12},
  picker:{flexDirection:'row',padding:10,gap:8,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:14},
  choice:{flex:1,minHeight:66,alignItems:'center',justifyContent:'center',gap:7,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:13},
  pickerBadge:{position:'absolute',top:-4,right:-4},choiceBadge:{position:'absolute',top:4,right:4},
});
