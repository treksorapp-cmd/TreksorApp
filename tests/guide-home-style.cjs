'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const files=[
 'design/brand/icons.json','components/ui/BrandIcon.tsx','app/(tabs)/_layout.tsx',
 'app/(tabs)/chat/index.tsx','components/ChatModal.tsx','components/AppFrame.tsx',
 'components/ui/Header.tsx','components/BodyPageHeading.tsx','app/(tabs)/home/index.tsx'
];
const script=path.resolve('patches/guide-home-profile-windows.cjs');
const updated=new Map(files.map(p=>[p,fs.readFileSync(p,'utf8')]));
const icons=JSON.parse(updated.get(files[0]));
assert.equal(icons.guide.length,7,'Guide must remain an organic sunrise mark');
const brand=updated.get(files[1]);
assert(brand.includes("export const GUIDE_ICON = 'guide-outline' as const;"));
assert(brand.includes("export const HOME_ICON = 'home-outline' as const;"));
assert(brand.includes("'home-sharp':'home'"));
const tab=updated.get(files[2]);
assert(tab.includes('name={GUIDE_ICON}'));
assert(tab.includes('name={HOME_ICON}'));
for(const file of [files[3],files[4]]){
 const source=updated.get(file);
 assert(source.includes('import Ionicons, { GUIDE_ICON }'));
 assert(!source.includes('name="sparkles-outline"'));
 assert(source.includes('>Reflecting…</Text>'));
 assert(source.includes('backgroundColor: colors.surfaceRaised'));
 assert(source.includes('borderColor: colors.border'));
 assert.equal(source.split('name={GUIDE_ICON}').length-1,3);
}
const nav=updated.get(files[5]),home=updated.get(files[8]);
assert(nav.includes('const isHome=routeSegments.length===1&&routeSegments[0]===\'home\';'));
assert(nav.includes('accessibilityLabel="Go to Home"'));
assert(nav.includes('onPress={goHome}'));
assert(nav.includes('if(isHome)return;'));
assert(nav.includes('headerHeight > 0 && <View pointerEvents="box-none"'));
assert(home.includes('content: { paddingHorizontal: 20, paddingTop: 0, paddingBottom: 28 }'));
assert(home.includes('top: { height: 74, flexDirection: "row"'));
assert(home.includes('hero: { minHeight: 328, marginHorizontal: -20, marginTop: 0, marginBottom: 18'));
// The legacy Guide installer targets an older AppFrame and must not be replayed
// against the current fixed-header architecture. Its separate historical fixture
// is intentionally excluded from this current-layout regression test.
console.log('PASS: Guide icons, modern fixed Home navigation, and integrated Home layout');
