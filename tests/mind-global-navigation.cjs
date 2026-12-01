const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
function loadTs(relative, stubs = {}) {
  const source = fs.readFileSync(path.join(root, relative), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(`(function(require,module,exports){${compiled}\n})`, { console, Date, Set, Map })(name => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    throw new Error(`Unexpected import ${name}`);
  }, module, module.exports);
  return module.exports;
}

const navigation = loadTs("lib/global-navigation.ts", { "@/lib/route-trail": { normalizeRoutePath: value => "/" + value.split("/").filter(part => part && !(part.startsWith("(") && part.endsWith(")"))).join("/") } });
for (const [route, tab] of [["/(tabs)/home", "home"], ["/(tabs)/chat", "guide"], ["/tracking/journey", "progress"], ["/community/events", "community"]]) {
  assert.equal(navigation.selectedGlobalTab(route), tab, `${route} selects ${tab}`);
}
for (const route of ["/body", "/mental/myspace", "/profile/edit"]) assert.equal(navigation.selectedGlobalTab(route), null, `${route} remains unselected`);
assert.equal(navigation.hideGlobalNavigation("/notes", true, false), true, "keyboard hides the global bar");
assert.equal(navigation.hideGlobalNavigation("/spiritual/practice", false, false), true, "immersive practice hides the bar");
assert.equal(navigation.hideGlobalNavigation("/spiritual/wake", false, false), true, "wake screen hides the bar");
assert.equal(navigation.hideGlobalNavigation("/spiritual/mediation/beginner", false, false), true, "meditation playback hides the bar");
assert.equal(navigation.hideGlobalNavigation("/body/workout/session", false, true), true, "active gym session hides the bar");
assert.equal(navigation.hideGlobalNavigation("/body/workout", false, true), false, "workout setup retains the bar");

const summary = loadTs("lib/mind-weekly.ts");
const now = Date.parse("2026-11-22T12:00:00Z");
const reads = [
  { content_kind: "thought", content_id: "t1", read_at: "2026-11-22T11:00:00Z" },
  { content_kind: "thought", content_id: "t1", read_at: "2026-11-22T11:00:00Z" },
  { content_kind: "article", content_id: "a1", read_at: "2026-11-16T12:01:00Z" },
  { content_kind: "article", content_id: "old", read_at: "2026-11-15T11:59:00Z" },
];
const moments = [
  { createdAt: "2026-11-22T10:00:00Z" },
  { createdAt: "2026-11-15T11:59:00Z" },
];
assert.deepEqual(JSON.parse(JSON.stringify(summary.summarizeMindWeek(reads, moments, now))), { thoughts: 1, articles: 1, moments: 1 });
assert.deepEqual(JSON.parse(JSON.stringify(summary.summarizeMindWeek(null, moments, now))), { thoughts: null, articles: null, moments: 1 });

const mind = fs.readFileSync(path.join(root, "app/mental/index.tsx"), "utf8");
const premium = fs.readFileSync(path.join(root, "components/PremiumPillarScreen.tsx"), "utf8");
const frame = fs.readFileSync(path.join(root, "components/AppFrame.tsx"), "utf8");
assert.match(mind, /Power thoughts[\s\S]*Articles[\s\S]*Life moments[\s\S]*My space/);
assert.match(premium, /<MindWeeklySummary\s*\/>/);
assert.match(premium, /router\.push\("\/notes"\)/);
assert.match(frame, /<GlobalBottomNavigation\s*\/>/);
assert.match(frame, /SafeAreaInsetsContext\.Provider/);
const tabLayout = fs.readFileSync(path.join(root, "app/(tabs)/_layout.tsx"), "utf8");
assert.match(tabLayout, /display:\s*"none"/);
assert.match(tabLayout, /height:\s*0/);
const home = fs.readFileSync(path.join(root, "app/(tabs)/home/index.tsx"), "utf8");
assert.match(home, /greetingPulse/);
assert.match(home, /duration:1200/);
assert.match(home, /<Animated\.View style=\{\[styles\.greetingPulse/);
assert.match(home, /style=\{\[styles\.pillarViewport,\{height:pillarCardHeight\}\]\}/);
assert.match(home, /if\(reducedMotion\)\{pulse\.setValue\(0\);return;\}/);
console.log("Mind weekly receipts, Home layout, pillar destinations, and global bottom navigation passed.");
