import Ionicons from "@/components/ui/BrandIcon";
import { cachedGymCatalogue, getGymCatalogue } from "@/lib/gym-catalogue";
import { dailyWorkoutStatus, trainingDayIndex } from "@/lib/daily-workout";
import { buildTrainingWeek, prescribeExercise } from "@/lib/training-program";
import type { GymExercise } from "@/lib/gym-library";
import { colors } from "@/theme/architect";
import { useWorkoutStore } from "@/store/workout-store";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, AppState, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = { variant?: "feature" | "compact" };
const GOLD = "#D7B877";

export default function DailyWorkoutAccess({ variant = "compact" }: Props) {
  const plan = useWorkoutStore(state => state.trainingPlan);
  const checkIns = useWorkoutStore(state => state.checkIns || {});
  const active = useWorkoutStore(state => state.activeGymWorkout);
  const [now, setNow] = useState(() => new Date());
  const [library, setLibrary] = useState<GymExercise[]>(cachedGymCatalogue);
  const [hydrated, setHydrated] = useState(() => useWorkoutStore.persist.hasHydrated());
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const store = useWorkoutStore;
    if (store.persist.hasHydrated()) setHydrated(true);
    else {
      const off = store.persist.onFinishHydration(() => setHydrated(true));
      if (store.persist.hasHydrated()) { off(); setHydrated(true); }
      return off;
    }
  }, []);
  useEffect(() => {
    let mounted = true;
    if (hydrated && plan) void getGymCatalogue().then(items => { if (mounted) setLibrary(items); }).catch(() => {});
    return () => { mounted = false; };
  }, [hydrated, plan]);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 60000);
    const sub = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);

  const status = hydrated ? dailyWorkoutStatus(plan, !!active, checkIns, now) : "setup";
  const slot = plan ? trainingDayIndex(plan.days, now) : null;
  const routines = useMemo(() => plan ? buildTrainingWeek(library, plan) : [], [library, plan]);
  const routine = slot === null ? null : routines[slot] || null;

  const label = status === "active" ? "Resume workout" : status === "completed" ? "View session" : status === "rest" ? "View training plan" : status === "setup" ? (hydrated ? "Set up workout" : "Loading workout plan") : "Start workout";
  const detail = status === "active" ? active?.dayName || "Your session is ready to continue"
    : status === "completed" ? "Today’s session is saved in Gym progress"
      : status === "rest" ? "Recovery day"
        : status === "setup" ? (hydrated ? "Create your personal training plan" : "Restoring your saved plan")
          : routine?.name || "Your planned session";

  async function openWorkout() {
    if (starting) return;
    const current = useWorkoutStore.getState();
    const currentNow = new Date();
    const currentStatus = dailyWorkoutStatus(current.trainingPlan, !!current.activeGymWorkout, current.checkIns || {}, currentNow);
    if (currentStatus === "active") { router.push("/body/workout/session"); return; }
    if (currentStatus === "completed") { router.push("/body/workout/progress"); return; }
    if (currentStatus === "rest") { router.push("/body/workout/my-plan"); return; }
    if (currentStatus === "setup" || !current.trainingPlan) { router.push("/body/workout/guide"); return; }
    setStarting(true);
    try {
      let availableLibrary = library;
      if (!availableLibrary.length) {
        availableLibrary = await getGymCatalogue();
        setLibrary(availableLibrary);
      }
      const day = trainingDayIndex(current.trainingPlan.days, currentNow);
      const planned = day === null ? null : buildTrainingWeek(availableLibrary, current.trainingPlan)[day];
      if (!planned || day === null) { router.push("/body/workout/my-plan"); return; }
      const available = availableLibrary.filter(item => (item.location === current.trainingPlan?.location || item.location === "Both") && !!(item.video_path || item.videoUrl));
      const chosen = current.exerciseOverrides[String(day + 1)];
      const selected = chosen
        ? chosen.map(id => available.find(item => item.id === id)).filter((item): item is GymExercise => Boolean(item)).map(item => prescribeExercise(item, current.trainingPlan!))
        : planned.exercises;
      if (!selected.length) {
        Alert.alert("Routine unavailable", "This day has no available exercises yet. Review your plan and choose its movements before starting.", [{ text: "CANCEL", style: "cancel" }, { text: "OPEN MY PLAN", onPress: () => router.push("/body/workout/my-plan") }]);
        return;
      }
      const sessionId = useWorkoutStore.getState().startGymWorkout(day + 1, planned.name, selected.map(item => item.id), Object.fromEntries(selected.map(item => [item.id, { sets: item.sets, reps: item.reps, rest_seconds: item.rest_seconds }])));
      if (sessionId) router.push("/body/workout/session");
    } catch {
      Alert.alert("Plan unavailable", "Your workout plan could not be loaded right now. Try again or open My Plan.", [{ text: "OK" }, { text: "OPEN MY PLAN", onPress: () => router.push("/body/workout/my-plan") }]);
    } finally { setStarting(false); }
  }

  const feature = variant === "feature";
  return <View style={[styles.card, feature && styles.feature, !feature && styles.compact]}>
    <View style={[styles.icon, feature && styles.featureIcon]}><Ionicons name="barbell-outline" size={feature ? 24 : 20} color={GOLD}/></View>
    <View style={styles.copy}>
      <Text style={styles.eyebrow}>{feature ? "YOUR TRAINING TODAY" : "TODAY’S WORKOUT"}</Text>
      <Text numberOfLines={1} style={[styles.title, feature && styles.featureTitle]}>{detail}</Text>
    {feature && <Text style={styles.caption}>{status === "rest" ? "Your saved plan has a recovery day today." : status === "setup" ? "Build a plan to get a routine matched to your training days." : "Open your assigned routine and keep your progress in one session."}</Text>}
    </View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} disabled={!hydrated || starting} onPress={openWorkout} style={[styles.action, feature && styles.featureAction, (!hydrated || starting) && styles.busy]}>
      {starting ? <ActivityIndicator size="small" color={feature ? "#17140F" : GOLD}/> : <Text numberOfLines={1} style={[styles.actionText, feature && styles.featureActionText]}>{label.toUpperCase()}</Text>}
      {!starting && <Ionicons name={status === "rest" ? "chevron-forward" : "arrow-forward"} size={16} color={feature ? "#17140F" : GOLD}/>}
    </TouchableOpacity>
  </View>;
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14 },
  feature: { flexWrap: "wrap", padding: 16, borderColor: "rgba(215,184,119,0.42)", backgroundColor: "rgba(15,17,19,0.88)" },
  compact: { minHeight: 70 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.goldSoft },
  featureIcon: { width: 46, height: 46 },
  copy: { flex: 1, minWidth: 0 },
  eyebrow: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 1.25 },
  title: { color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 4 },
  featureTitle: { fontSize: 19, marginTop: 6 },
  caption: { color: colors.secondary, fontSize: 11, lineHeight: 16, marginTop: 6 },
  action: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  featureAction: { width: "100%", minHeight: 50, marginTop: 3, backgroundColor: GOLD, borderColor: GOLD, borderRadius: 12 },
  busy: { opacity: 0.62 },
  actionText: { color: GOLD, fontSize: 9, fontWeight: "900", letterSpacing: 0.5 },
  featureActionText: { color: "#17140F", fontSize: 12, letterSpacing: 0.8 },
});
