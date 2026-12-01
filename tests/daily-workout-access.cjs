const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const sourcePath = path.join(__dirname, "..", "lib", "daily-workout.ts");
const source = fs.readFileSync(sourcePath, "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const loaded = new Module(sourcePath, module);
loaded.filename = sourcePath;
loaded.paths = Module._nodeModulePaths(path.dirname(sourcePath));
loaded._compile(compiled, sourcePath);
const { dailyWorkoutStatus, hasCompletedWorkoutToday, localTrainingWeekKey, trainingDayIndex } = loaded.exports;

const monday = new Date(2026, 10, 23, 12);
const plan = days => ({ days, location: "Gym", savedAt: "2026-11-01T00:00:00.000Z" });
assert.equal(localTrainingWeekKey(monday), "2026-11-23");
assert.deepEqual([1, 2, 3, 4, 5].map(days => trainingDayIndex(days, monday)), [null, 0, 0, 0, 0]);
assert.equal(trainingDayIndex(2, new Date(2026, 10, 24, 12)), null, "Tuesday is a rest day in the two day plan");
assert.equal(trainingDayIndex(3, new Date(2026, 10, 25, 12)), 1, "Wednesday selects the second routine in a three day plan");
assert.equal(dailyWorkoutStatus(null, false, {}, monday), "setup");
assert.equal(dailyWorkoutStatus(plan(3), false, {}, monday), "scheduled");
assert.equal(dailyWorkoutStatus(plan(3), true, {}, monday), "active", "An active session takes priority so it can be resumed");
assert.equal(dailyWorkoutStatus(plan(2), false, {}, new Date(2026, 10, 24, 12)), "rest");
const completedAt = new Date(2026, 10, 23, 22).toISOString();
const checkIns = { [localTrainingWeekKey(monday)]: [completedAt] };
assert.equal(hasCompletedWorkoutToday(checkIns, monday), true);
assert.equal(dailyWorkoutStatus(plan(3), false, checkIns, monday), "completed");
assert.equal(hasCompletedWorkoutToday(checkIns, new Date(2026, 10, 24, 12)), false, "A UTC timestamp is compared in local calendar time");

const home = fs.readFileSync(path.join(__dirname, "..", "app", "(tabs)", "home", "index.tsx"), "utf8");
const body = fs.readFileSync(path.join(__dirname, "..", "app", "body", "index.tsx"), "utf8");
const progress = fs.readFileSync(path.join(__dirname, "..", "app", "(tabs)", "tracking", "index.tsx"), "utf8");
for (const [name, screen] of [["Home", home], ["Body", body], ["Progress", progress]]) {
  assert.match(screen, /DailyWorkoutAccess/, `${name} must use the shared workout access`);
}
assert.match(body, /assets\/images\/Body_2\.png/, "The original Body photo remains in place");
assert.match(body, /Daily walks/);
assert.match(body, /Nutrition/);
assert.match(body, /Workout plans/);
assert.match(body, /Gym progress/);
console.log("Daily workout access checks passed");
