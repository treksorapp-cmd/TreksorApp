'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');

const home = fs.readFileSync(
  'app/(tabs)/home/index.tsx','utf8'
);
const frame = fs.readFileSync(
  'components/AppFrame.tsx','utf8'
);
const tabs = fs.readFileSync(
  'app/(tabs)/_layout.tsx','utf8'
);
const nav = fs.readFileSync(
  'components/GlobalBottomNavigation.tsx','utf8'
);

const hero = home.indexOf('<Animated.View style={[styles.hero,');
const greeting = home.indexOf('style={styles.greetingWrap}',hero);
const content = home.indexOf('style={styles.heroContent}',hero);

assert(hero >= 0 && greeting > hero && content > greeting);
assert(home.includes('navyOverlay(0.96), navyOverlay(0.70), navyOverlay(0.50)'));
assert(home.includes('paddingTop: 0, paddingBottom: layout.pageBottom'));
assert(home.includes('edges={hasFixedHeader ? [] : ["top"]}'));
assert(home.includes('contentPosition={pillar.name==="Mind"?{left:"50%",top:"18%"}:"center"}'));

assert(frame.includes('style={s.brandName}>TREKSOR'));
assert(frame.includes('!primaryScreen&&'));
assert(frame.includes('showBottomNavigation&&<GlobalBottomNavigation/>'));
assert(frame.includes("overflow:'hidden'"));
assert(tabs.includes('tabBar={() => null}'));
assert(nav.includes('edges={["bottom"]}'));
assert(nav.includes('flexShrink: 0'));

console.log('PASS: Fixed header, Home hero and global navigation contracts');
