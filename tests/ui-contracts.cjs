// Server renders exercise the actual React hierarchy, without pretending to be a native screenshot.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const RN=require('react-native-web');
let pathname='/body/nutrition/beverage-details',params={};
let meditation={id:'beginner',title:'A calmer beginning',audioUrl:'https://example.invalid/audio',content:{description:'A clear introduction to this practice.',experience:['Notice your breath.']},tip:'Take your time.',isRead:false};
let isLocked=false;
const navigation=[];
const router={dismissTo:v=>navigation.push(v),push:v=>navigation.push(v),replace:v=>navigation.push(v),back:()=>{},canGoBack:()=>true};
const wrap=({children})=>React.createElement(RN.View,null,children);
wrap.Screen=()=>null;
const Redirect=()=>null;
let auth={isAuthenticated:false,isVerified:false,isChangePassword:false};
const media=({children,...props})=>React.createElement('div',{'data-media':'true','aria-label':props.accessibilityLabel},children);
const store={mediation:[meditation],locked:[],markMediationAsRead:()=>{},myspaces:[],deleteMySpace:()=>{}};
const mocks={
 'react-native':{...RN,Alert:{alert:()=>{}},Image:media},
 'expo-router':{router,Redirect,Stack:wrap,Tabs:wrap,usePathname:()=>pathname,useLocalSearchParams:()=>params},
 'react-native-toast-message':()=>null,
 '@/store/auth-store':{useAuthStore:()=>auth},
 'react-native-safe-area-context':{SafeAreaView:wrap,useSafeAreaInsets:()=>({top:44,bottom:34,left:0,right:0})},
 'expo-image':{Image:media,ImageBackground:media},'expo-linear-gradient':{LinearGradient:wrap},'expo-blur':{BlurView:wrap},
 'expo-status-bar':{StatusBar:()=>null},
 '@/components/ui/BrandIcon':({name,size,color})=>React.createElement('span',{'data-icon':name,style:{fontSize:size,color}}),
 '@expo/vector-icons':{Ionicons:({name})=>React.createElement('span',{'data-icon':name}),MaterialCommunityIcons:({name})=>React.createElement('span',{'data-icon':name}),Entypo:()=>null},
 'expo-av':{Audio:{}},'expo-file-system':{},
 '@/store/mediation-store':{useMediationStore:selector=>selector({...store,locked:isLocked?['beginner']:[]})},
 '@/store/myspace-store':{useMySpaceStore:()=>store},
};
const cache=new Map();
function load(name){
 const file=path.resolve(name);if(cache.has(file))return cache.get(file);
 const module={exports:{}};cache.set(file,module.exports);
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const req=n=>{
  if(n in mocks)return mocks[n];
  if(/\.(png|jpg|jpeg)$/.test(n))return 1;
  if(n.startsWith('@/')||n.startsWith('.')){
   const base=n.startsWith('@/')?path.resolve(n.slice(2)):path.resolve(path.dirname(file),n);
   for(const suffix of ['','.tsx','.ts','/index.tsx','/index.ts'])if(fs.existsSync(base+suffix)&&fs.statSync(base+suffix).isFile())return load(base+suffix);
   throw new Error(`Unresolved local import: ${n}`);
  }
  return require(n);
 };
 vm.runInNewContext(code,{module,exports:module.exports,require:req,console,setTimeout,clearTimeout,Date,Promise},{filename:file});
 cache.set(file,module.exports);return module.exports;
}
const {resolvePillar,reflectionHome,reflectionOrigin,displayLabel}=load('lib/pillar-navigation.ts');
const routeRules=load('lib/route-trail.ts',{'@/lib/pillar-navigation':load('lib/pillar-navigation.ts')});
for(const route of ['/(tabs)/home','/(tabs)/chat','/(tabs)/tracking','/community','/body','/mental','/spiritual','/purpose'])assert(routeRules.isPrimaryRoute(route),`${route} must not show global back`);
for(const route of ['/body/nutrition','/mental/articles/one','/profile','/profile/edit','/notes'])assert(!routeRules.isPrimaryRoute(route),`${route} must show global back`);
assert.equal(routeRules.routeTrail('/profile/edit').parent,'/profile');assert.equal(routeRules.routeTrail('/profile').parent,'/(tabs)/home');
// Both route groups have an index: startup redirects must use an explicit group.
const TabsIndex=load('app/(tabs)/index.tsx').default;
const TabsLayout=load('app/(tabs)/_layout.tsx').default;
const AuthLayout=load('app/(auth)/_layout.tsx').default;
assert.equal(TabsIndex().type,Redirect);
assert.equal(TabsIndex().props.href,'/(tabs)/home');
for(const state of [{isAuthenticated:false,isVerified:false},{isAuthenticated:true,isVerified:false}]){
 auth={...state,isChangePassword:false};
 assert.equal(TabsLayout().type,Redirect);
 assert.equal(TabsLayout().props.href,'/(auth)');
}
auth={isAuthenticated:true,isVerified:true,isChangePassword:false};
assert.equal(AuthLayout().props.href,'/(tabs)/home');
const tabs=React.Children.toArray(TabsLayout().props.children).find(child=>child.type===wrap);
assert.equal(tabs.props.initialRouteName,'home');
const indexScreen=React.Children.toArray(tabs.props.children).find(child=>child.props.name==='index');
assert.equal(indexScreen.props.options.href,null);
assert.equal(indexScreen.props.redirect,undefined,'The index redirect must remain reachable');
auth.isChangePassword=true;
assert.notEqual(AuthLayout().type,Redirect,'Password reset must remain reachable');
assert.equal(resolvePillar('/spiritual/mediation/beginner'),'balance');
assert.equal(resolvePillar('/mental/myspace/edit-entry/123','purpose'),'purpose');
assert.equal(resolvePillar('/body/workout','purpose'),'body');
assert.equal(resolvePillar('/purpose/my-space'),'purpose');
assert.equal(resolvePillar('/(tabs)/community'),undefined);
assert.equal(reflectionHome(reflectionOrigin('/purpose/my-space')),'/purpose/my-space');
assert.equal(displayLabel('BUILD MY PLAN'),'Build my plan');
assert.equal(displayLabel('AI SUPPORT'),'AI support');
assert.equal(displayLabel('Omega-3'),'Omega-3');
const Heading=load('components/BodyPageHeading.tsx').default;
for(const [route,pillar] of [['/body/workout','Body'],['/mental/myspace','Mind'],['/spiritual/mediation/beginner','Balance'],['/purpose/vision-board','Purpose']]){
 pathname=route;params={};
 const title='A longer heading that must retain its complete text';
 const html=renderToStaticMarkup(React.createElement(Heading,{trail:'YOUR JOURNEY',title}));
 assert(!html.includes(`Return to ${pillar}`));assert(!html.includes('Go to Home'));assert(!html.includes('YOUR JOURNEY'));
 assert.equal(html.split(title).length-1,1);
}
pathname='/mental/myspace';params={pillar:'purpose'};
const plainHeading=renderToStaticMarkup(React.createElement(Heading,{title:'Goals & reflections',trail:'PURPOSE'}));
assert(plainHeading.includes('Goals &amp; reflections'));assert(!plainHeading.includes('PURPOSE'));
pathname='/body/nutrition/beverage-details';
const nutrition=load('mock/nutrition.ts').Nutritions;
params={id:nutrition.beverages.data[0].id};
let html=renderToStaticMarkup(React.createElement(load('app/body/nutrition/beverage-details.tsx').default));
const beverageName=displayLabel(nutrition.beverages.data[0].name);
assert(html.indexOf(beverageName)<html.indexOf('data-media="true"'),'Drink heading must precede its photo');
for(const item of nutrition.beverages.data){params={id:item.id};const result=renderToStaticMarkup(React.createElement(load('app/body/nutrition/beverage-details.tsx').default));assert(result.indexOf(displayLabel(item.name))<result.indexOf('data-media="true"'));assert(result.includes('Ingredients'))}
pathname='/body/nutrition/supplement-details';
for(const item of nutrition.supplements.data){params={id:item.id};const result=renderToStaticMarkup(React.createElement(load('app/body/nutrition/supplement-details.tsx').default));assert(result.indexOf(displayLabel(item.name))<result.indexOf('data-media="true"'));assert(result.includes('Overview'))}
pathname='/spiritual/mediation/beginner';params={id:'beginner'};
const Meditation=load('app/spiritual/mediation/[id].tsx').default;
html=renderToStaticMarkup(React.createElement(Meditation));
assert(!html.includes('BALANCE /'),'Meditation headings no longer render a breadcrumb trail');
assert(html.indexOf(meditation.title)<html.indexOf(meditation.content.description));
assert(html.indexOf(meditation.content.description)<html.indexOf('data-media="true"'));
assert(html.indexOf('data-media="true"')<html.indexOf('Play meditation'));
isLocked=true;html=renderToStaticMarkup(React.createElement(Meditation));assert(html.includes('Complete the previous level first'));isLocked=false;
pathname='/purpose/my-space';params={};
html=renderToStaticMarkup(React.createElement(load('app/mental/myspace/index.tsx').default));
assert(!html.includes('PURPOSE /'),'Reflection headings no longer render a breadcrumb trail');assert(html.includes('Goals &amp; reflections'));assert(html.includes('Start with one thought'));
// Static layout regressions: headings must not return to floating coordinates.
for(const file of ['components/BodyPageHeading.tsx','components/PillarMenuScreen.tsx']){
 const source=fs.readFileSync(file,'utf8');assert(!source.includes('adjustsFontSizeToFit'));assert(!source.includes('numberOfLines='));
}
assert(!fs.readFileSync('app/_layout.tsx','utf8').includes('isPillarDetail'));
assert(!fs.readFileSync('app/(tabs)/tracking/_layout.tsx','utf8').includes('<Header'));
const frameSource=fs.readFileSync('components/AppFrame.tsx','utf8');
assert(frameSource.indexOf('accessibilityLabel="Go back"')<frameSource.indexOf('Choose a pillar'));
assert(frameSource.indexOf('Choose a pillar')<frameSource.indexOf('Open profile'));
assert(!frameSource.includes('s.trail'));
assert(fs.readFileSync('app/mental/index.tsx','utf8').includes('quickActions'));
assert(fs.readFileSync('theme/architect.ts','utf8').includes('notification: "#F04444"'));
const premiumPillar=fs.readFileSync('components/PremiumPillarScreen.tsx','utf8');
assert(premiumPillar.includes('<PillarActionGrid'));
assert(premiumPillar.includes('title==="Purpose"'));
assert(!premiumPillar.includes('styles.bridge'));
assert(fs.readFileSync('app/purpose/index.tsx','utf8').includes('Habits & goals'));
assert(!premiumPillar.includes('recentThoughts'));
const nutritionHome=fs.readFileSync('app/body/nutrition/index.tsx','utf8');
assert(nutritionHome.includes('cover supplementFocus={key==="supplements"}'));
const nutritionArtwork=fs.readFileSync('components/nutrition/NutritionArtwork.tsx','utf8');
assert(nutritionArtwork.includes('contentFit={cover?"cover":"contain"}'));
console.log('PASS: startup redirects, pillar navigation, unified Purpose cards, full heading text, beverage/meditation order, completion state, reflection empty state and duplicate-header regressions');
