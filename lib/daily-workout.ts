import type { TrainingPlan } from "@/store/workout-store";

const trainingWeekdays: Record<number, number[]> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 6],
  5: [1, 2, 3, 5, 6],
};

export type DailyWorkoutStatus = "setup" | "scheduled" | "rest" | "completed" | "active";

export function localTrainingWeekKey(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return [monday.getFullYear(), String(monday.getMonth() + 1).padStart(2, "0"), String(monday.getDate()).padStart(2, "0")].join("-");
}

export function trainingDayIndex(days: number, date: Date): number | null {
  const schedule = trainingWeekdays[days];
  if (!schedule) return null;
  const slot = schedule.indexOf(date.getDay());
  return slot < 0 ? null : slot;
}

export function hasCompletedWorkoutToday(checkIns: Record<string, string[]>, now: Date) {
  const key = localTrainingWeekKey(now);
  return (checkIns[key] || []).some(value => {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) &&
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
  });
}

export function dailyWorkoutStatus(plan: TrainingPlan | null, active: boolean, checkIns: Record<string, string[]>, now: Date): DailyWorkoutStatus {
  if (active) return "active";
  if (!plan) return "setup";
  if (hasCompletedWorkoutToday(checkIns, now)) return "completed";
  return trainingDayIndex(plan.days, now) === null ? "rest" : "scheduled";
}
