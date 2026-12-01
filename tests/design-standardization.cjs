'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(file,'utf8');
function listScreens(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?listScreens(path.join(dir,entry.name)):entry.name.endsWith('.tsx')&&!entry.name.startsWith('_layout')?[path.join(dir,entry.name)]:[])}

const screens=listScreens('app');
assert(screens.length>=66,`Expected the complete route tree; found ${screens.length} screens`);
const root=read('app/_layout.tsx'),frame=read('components/AppFrame.tsx'),trail=read('lib/route-trail.ts');
assert(root.includes('<AppFrame enabled={isAuthenticated}>'),'Authenticated screens must share AppFrame');
assert(root.includes('headerShown: false'),'Native stack headers must stay hidden');
const brand=frame.indexOf('accessibilityLabel="Go to Home"');
const back=frame.indexOf('accessibilityLabel="Go back"');
const picker=frame.indexOf('accessibilityLabel={pendingCount?');
const avatar=frame.indexOf('accessibilityLabel="Open profile"');
assert(brand>=0&&brand<back&&back<picker&&picker<avatar,'Internal header order: brand, back, pillar picker, avatar');
assert(frame.includes('{!primaryScreen&&<TouchableOpacity')&&frame.includes("const primaryScreen=isPrimaryRoute(pathname)"),'Only real primary routes suppress global back');
assert(frame.includes('style={[s.identity,primaryScreen&&s.mainIdentity]}')&&frame.includes('onPress={goHome}'),'Brand remains a single Home touch target');
assert(frame.includes('BUILT WITH PURPOSE')&&frame.includes('adjustsFontSizeToFit')&&frame.includes('minimumFontScale={0.92}'),'Brand caption remains complete and responsive');
for(const route of ['/home','/chat','/tracking','/community','/body','/mental','/spiritual','/purpose'])assert(trail.includes(`'${route}'`),'Missing primary route '+route);

const theme=read('theme/architect.ts'),heading=read('components/BodyPageHeading.tsx'),menu=read('components/PillarMenuScreen.tsx');
for(const token of ['pageTop: 10','compactTop: 8','pageGutter: 22','headingGap: 12','cardGap: 12','pageBottom: 16'])assert(theme.includes(token),'Missing shared layout token '+token);
assert(heading.includes('paddingHorizontal: layout.pageGutter')&&heading.includes('title: type.page'),'Page headings use shared margins and type');
assert(menu.includes('paddingTop:layout.compactTop')&&menu.includes('height:layout.headingGap'),'Pillar titles follow the compact shared rhythm');
assert(read('app/(tabs)/tracking/index.tsx').includes('paddingTop:layout.compactTop'),'Progress aligns to the shared top rhythm');
assert(read('app/(tabs)/community/index.tsx').includes('marginTop:layout.compactTop'),'Community aligns to the shared top rhythm');

const body=read('app/body/index.tsx'),access=read('components/DailyWorkoutAccess.tsx'),walks=read('app/body/walks.tsx'),gym=read('app/body/workout/index.tsx');
for(const label of ['Daily walks','Nutrition','Workout plans','Gym progress','YOUR WEEK IN MOTION','Connected devices'])assert(body.includes(label),'Body missing '+label);
assert(body.includes('Body_2.png'),'Body retains its original photo');
assert(!body.includes('PART OF YOUR DAILY PRACTICE')&&!body.includes('TODAY')&&!body.includes('GUIDE'),'Body does not restore redundant links');
for(const state of ['Start workout','Resume workout','View session','View training plan','Recovery day','Set up workout'])assert(access.includes(state),'Daily workout missing state/action '+state);
assert(access.includes('useWorkoutStore.getState().startGymWorkout')&&access.includes('/body/workout/session'),'Daily access reuses the active workout system');
assert(walks.includes('paddingTop:layout.pageTop')&&walks.includes('gap:layout.cardGap'),'Daily walks removes its extra top offset');
assert(gym.includes('minHeight:100')&&/paddingTop:\s*insets\.top\s*\+\s*layout\.pageTop/.test(gym),'Gym hero no longer pushes its title down');

const mind=read('app/mental/index.tsx'),purpose=read('app/purpose/index.tsx'),balance=read('app/spiritual/index.tsx'),premium=read('components/PremiumPillarScreen.tsx'),grid=read('components/PillarActionGrid.tsx');
assert(body.includes('PillarActionGrid')&&premium.includes('<PillarActionGrid')&&balance.includes('<PillarActionGrid'),'All four pillars reuse the same compact access card grid');
assert(grid.includes('width: "48.5%"')&&grid.includes('minHeight: 94'),'Pillar cards share Body proportions and comfortable touch size');
for(const label of ['Power thoughts','Articles','Life moments','My space'])assert(mind.includes(label),'Mind missing '+label);
for(const label of ['Goals & reflections','Vision & reflection','Habits & goals'])assert(purpose.includes(label),'Purpose missing '+label);
assert(!premium.includes('Fresh in Mind')&&!premium.includes('PART OF YOUR DAILY PRACTICE')&&!premium.includes('TODAY')&&!premium.includes('GUIDE'),'Mind does not restore removed duplicate sections');
assert(balance.includes('YOUR NEXT QUIET MOMENT')&&balance.includes('/spiritual/practice')&&balance.includes('/spiritual/sleep'),'Balance retains its recommended practice, practice routes, and sleep route');

const nutrition=read('app/body/nutrition/index.tsx'),artwork=read('components/nutrition/NutritionArtwork.tsx');
assert(nutrition.includes('beverageFocus={key==="beverages"}')&&nutrition.includes('supplementFocus={key==="supplements"}'),'Nutrition categories use per-photo framing');
assert(artwork.includes('top:"12%"')&&artwork.includes('top:"29%"')&&artwork.includes('contentFit={cover?"cover":"contain"}'),'Beverage crop changes without stretching or changing Supplements');
for(const image of ['assets/images/beverages-home.png','assets/images/supplements-home.png','assets/images/Body_2.png'])assert(fs.existsSync(image),'Missing original asset '+image);
console.log(`PASS: global design and navigation contracts across ${screens.length} registered screens`);
