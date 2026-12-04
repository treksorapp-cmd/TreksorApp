import UnreadBadge from "@/components/UnreadBadge";
import { useNotificationStore } from "@/store/notification-store";
import { useArticleStore } from "@/store/article-store";
import { articleUnreadCounts, pillarUnreadCounts } from "@/lib/pillar-navigation";
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { FullWindowOverlay } from 'react-native-screens';
import { SafeAreaView, SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useGlobalSearchParams, usePathname, useSegments, type Href } from 'expo-router';
import BrandIcon, { GUIDE_ICON, HOME_ICON } from '@/components/ui/BrandIcon';
import { FixedRouteContext, emitMainTabRepeat, type MainTab } from '@/lib/navigation-frame-context';
import { routeTrail } from '@/lib/route-trail';
import { pillars, type PillarKey } from '@/lib/pillar-navigation';
import { colors, surface, type } from '@/theme/architect';
import { useAuthStore } from '@/store/auth-store';
const mainTabs=[
  {key:'home',label:'Home',icon:HOME_ICON,href:'/(tabs)/home'},
  {key:'chat',label:'Guide',icon:GUIDE_ICON,href:'/(tabs)/chat'},
  {key:'tracking',label:'Progress',icon:'analytics-outline',href:'/(tabs)/tracking'},
  {key:'community',label:'Community',icon:'people-outline',href:'/(tabs)/community'},
] as const;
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
  const totalPillarUnread=Object.values(pillarCounts).reduce((sum,count)=>sum+count,0);
  useEffect(()=>setPicker(false),[pathname]);
  const visible=enabled&&trail.visible;
  const routeSegments=segments.filter(segment=>!segment.startsWith('('));
  const isHome=routeSegments.length===1&&routeSegments[0]==='home';
  // The same authenticated frame owns both bars, regardless of stack or tab.
  const showBottom=visible;
  // Match the Home reference: 94pt total, icon row starts 4pt from top.
  // Keep extra clearance only on devices with unusually large bottom insets.
  const bottomHeight=Platform.OS==='ios'?94+Math.max(0,insets.bottom-34):Math.max(60,56+insets.bottom);
  const routedTab=mainTabs.find(tab=>tab.key===routeSegments[0])?.key??(routeSegments[0]==='progress'?'tracking':undefined);
  const [lastTab,setLastTab]=useState<MainTab>('home');
  useEffect(()=>{if(routedTab)setLastTab(routedTab)},[routedTab]);
  const selectedTab=routedTab??lastTab;
  const reminderCount=ready?inbox.items.filter(item=>!item.read&&item.kind==='reminder').length:0;
  const openTab=(tab:typeof mainTabs[number])=>{
    setPicker(false);
    if(routeSegments.length===1&&routeSegments[0]===tab.key){emitMainTabRepeat(tab.key);return}
    router.navigate(tab.href as Href);
  };
  const firstName=user?.name?.trim().split(' ')[0]||'Explorer';
  const avatar=user?.avatar?(user.avatar.startsWith('http')?user.avatar:`https://app.treksor.com/${user.avatar.replace(/^\//,'')}`):undefined;
  const navigate=(route:string)=>{setPicker(false);if(pathname!==route)router.push(route as Href)};
  const goHome=()=>{if(isHome)return;setPicker(false);router.replace(trail.home as Href)};
  // Native stacks handle their own edge-swipe. Tab roots have no stack entry
  // to pop, so this edge-only fallback uses the tab navigator's actual history.
  // Child responders (e.g. Progress daily details) take precedence.
  const tabRoot=visible&&segments.some(segment=>segment==='(tabs)')&&routeSegments.length===1;
  const tabSwipe=useMemo(()=>PanResponder.create({
    onMoveShouldSetPanResponder:(_,g)=>Platform.OS==='ios'&&tabRoot&&!picker&&g.x0<=30&&g.dx>18&&g.dx>Math.abs(g.dy)*1.7&&router.canGoBack(),
    onPanResponderRelease:(_,g)=>{if(g.dx>65&&g.dx>Math.abs(g.dy)*1.5&&router.canGoBack())router.back()},
    onPanResponderTerminationRequest:()=>true,
  }),[tabRoot,picker]);
  // Native iOS navigation controllers can cover ordinary React siblings.
  // Render the one shared bar directly in the window, above native stacks.
  const bottomMenu=(<View accessibilityRole="tablist" style={[s.bottomBar,{height:bottomHeight}]}>
        <View pointerEvents="none" style={s.bottomDivider}/>
        {mainTabs.map(tab=>{
          const active=selectedTab===tab.key,color=active?colors.gold:'#BABABA';
          return <TouchableOpacity key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected:active}} activeOpacity={0.8} onPress={()=>openTab(tab)} style={s.bottomItem}>
            <View style={s.bottomIcon}><BrandIcon name={tab.icon} size={23} color={color}/>{tab.key==='tracking'&&reminderCount>0&&<View pointerEvents="none" style={s.bottomBadge}><UnreadBadge count={reminderCount}/></View>}</View>
            <Text numberOfLines={1} style={[s.bottomLabel,{color}]}>{tab.label}</Text>
          </TouchableOpacity>;
        })}
      </View>);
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
          <View style={s.actions}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choose a pillar" accessibilityState={{expanded:picker}} style={s.icon} onPress={()=>setPicker(value=>!value)}><BrandIcon name="grid-outline" size={22} color={colors.gold}/>{totalPillarUnread>0&&<View pointerEvents="none" style={s.pickerBadge}><UnreadBadge count={totalPillarUnread}/></View>}</TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open profile" style={s.avatarButton} onPress={()=>navigate('/profile')}>{avatar?<Image source={{uri:avatar}} style={s.avatar} contentFit="cover" cachePolicy="memory-disk"/>:<Text style={s.avatarLetter}>{firstName.charAt(0).toUpperCase()}</Text>}</TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>}
      {visible && picker && headerHeight > 0 && <View pointerEvents="box-none" style={[s.pickerOverlay,{top:headerHeight}]}>
        <View style={s.picker}>{(Object.keys(pillars) as PillarKey[]).map(key=><TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={`Open ${pillars[key].name}`} onPress={()=>navigate(pillars[key].route)} style={s.choice}><BrandIcon name={pillars[key].icon} size={22} color={colors.gold}/><Text style={type.caption}>{pillars[key].name}</Text>{pillarCounts[key]>0&&<View pointerEvents="none" style={s.choiceBadge}><UnreadBadge count={pillarCounts[key]}/></View>}</TouchableOpacity>)}</View>
      </View>}
      <View style={[s.content,{marginBottom:showBottom?bottomHeight:0}]} {...(tabRoot?tabSwipe.panHandlers:{})}>
        <SafeAreaInsetsContext.Provider value={visible?{...insets,top:0,bottom:showBottom?0:insets.bottom}:insets}>
          <View style={s.navigatorViewport}>{children}</View>
        </SafeAreaInsetsContext.Provider>
      </View>
      {showBottom&&(Platform.OS==='ios'?<FullWindowOverlay><View pointerEvents="box-none" style={StyleSheet.absoluteFill}>{bottomMenu}</View></FullWindowOverlay>:bottomMenu)}
    </View>
  </FixedRouteContext.Provider>;
}
const s=StyleSheet.create({
  root:{flex:1,position:'relative',backgroundColor:colors.background},content:{flex:1,flexBasis:0,minHeight:0,overflow:'hidden',zIndex:0},navigatorViewport:{flex:1,minHeight:0,overflow:'hidden'},
  bottomBar:{position:'absolute',left:0,right:0,bottom:0,flexDirection:'row',alignItems:'stretch',backgroundColor:colors.background,paddingTop:4,zIndex:100,elevation:24},
  bottomDivider:{position:'absolute',top:0,left:0,right:0,height:1,backgroundColor:'rgba(215,184,119,0.14)'},
  bottomItem:{flex:1,minWidth:0,alignItems:'center',justifyContent:'flex-start',gap:0},
  bottomIcon:{width:42,height:42,alignItems:'center',justifyContent:'center'},
  bottomLabel:{fontSize:13,fontWeight:'600',marginTop:2},
  bottomBadge:{position:'absolute',top:0,right:0},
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
