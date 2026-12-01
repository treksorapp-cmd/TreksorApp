import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { getMentorship, inviteMentor, respondToMentorship, specialties, submitMentorship, type Application } from "@/api/mentorship";
import { openTreksorWeb } from "@/lib/treksor-links";
import { useAuthStore } from "@/store/auth-store";
import { colors, surface, type } from "@/theme/architect";

type Data = Awaited<ReturnType<typeof getMentorship>>;
type Tab = "find" | "apply" | "requests";
const blank: Application = { headline: "", specialty: "Purpose", description: "", experience: "" };

function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={{ backgroundColor: colors.gold, borderRadius: 12, padding: 13, opacity: disabled ? 0.55 : 1 }}>
    <Text style={{ color: colors.background, fontWeight: "700" }}>{label}</Text>
  </Pressable>;
}

function Field({ label, value, onChangeText, maxLength, multiline }: {
  label: string; value: string; onChangeText: (value: string) => void; maxLength: number; multiline?: boolean;
}) {
  return <View style={{ gap: 6 }}>
    <Text style={type.caption}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} maxLength={maxLength} multiline={multiline}
      style={{ color: colors.text, padding: 12, minHeight: multiline ? 84 : 44, backgroundColor: colors.surfaceRaised, borderRadius: 10 }} />
  </View>;
}

export default function MentorshipScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const user = useAuthStore(state => state.isAuthenticated ? state.user : null);
  if (!user?.id) return <Text style={type.body}>Sign in to use Mentorship.</Text>;
  return <Mentorship key={user.id + ":" + mode} owner={user.id} initialTab={mode === "apply" ? "apply" : "find"} />;
}

function Mentorship({ owner, initialTab }: { owner: string; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [application, setApplication] = useState(blank);
  const [selected, setSelected] = useState("");
  const [intro, setIntro] = useState("");
  const pending = useRef(false);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setError("");
    try {
      const next = await getMentorship(owner);
      if (version === loadVersion.current) setData(next);
    } catch (e) { if (version === loadVersion.current) setError(e instanceof Error ? e.message : "Could not load mentorship."); }
  }, [owner]);

  useFocusEffect(useCallback(() => { void load(); return () => { loadVersion.current++; }; }, [load]));

  async function save(work: () => Promise<unknown>, message: string, after?: () => void) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
      after?.();
      setNotice(message);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Try again."); }
    finally { pending.current = false; setBusy(false); }
  }

  const query = search.trim().toLowerCase();
  const results = data?.mentors.filter(m => [m.profile?.display_name, m.headline, m.specialty, m.description].some(value => value?.toLowerCase().includes(query)));
  const profileName = <Field label="Community display name" value={name} onChangeText={setName} maxLength={60} />;
  const missingName = !data?.hasProfile && name.trim().length < 2;

  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 64, gap: 16 }} style={{ backgroundColor: colors.background }}>
    <Text style={type.eyebrow}>PURPOSE</Text>
    <Text accessibilityRole="header" style={type.page}>Mentorship</Text>
    <Text style={type.body}>Learn a skill from someone with experience, or share what you know.</Text>
    <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
      {([["find", "Find a mentor"], ["apply", "Become a mentor"], ["requests", "Requests"]] as const).map(([id, label]) =>
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)} style={{ paddingVertical: 10 }}>
          <Text style={{ color: tab === id ? colors.gold : colors.secondary, fontWeight: "700" }}>{label}</Text>
        </Pressable>)}
    </View>
    {!!notice && <Text accessibilityRole="alert" style={type.body}>{notice}</Text>}
    {!!error && <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text><Action label="Refresh" onPress={() => void load()} /></View>}
    {!data && !error && <Text style={type.body}>Loading mentorship…</Text>}
    {data && tab === "find" && <>
      <Field label="Search by name or skill" value={search} onChangeText={setSearch} maxLength={80} />
      {!results?.length && <Text style={type.body}>{query ? "No mentors match this search." : "No approved mentors are listed yet."}</Text>}
      {results?.map(m => {
        const connection = data.invitations.find(i => i.from_user === m.user_id || i.to_user === m.user_id);
        return <View key={m.user_id} style={{ ...surface.card, gap: 10 }}>
          <Text style={type.eyebrow}>{m.specialty}</Text><Text style={type.card}>{m.headline}</Text>
          <Text style={type.caption}>{m.profile?.display_name}{m.profile?.city ? " · " + m.profile.city : ""}</Text>
          <Text style={type.body}>{m.description}</Text><Text style={type.caption}>{m.experience}</Text>
          {connection ? <Text style={type.caption}>Request {connection.status}. See Requests.</Text> : selected === m.user_id ? <>
            {!data.hasProfile && profileName}
            <Field label="What would you like help with?" value={intro} onChangeText={setIntro} maxLength={1000} multiline />
            <Text style={type.caption}>Keep personal contact details out of your introduction.</Text>
            <Action label="Send mentorship request" disabled={busy || missingName || intro.trim().length < 10}
              onPress={() => void save(() => inviteMentor(owner, name, m.user_id, intro.trim()), "Mentorship request sent.", () => { setSelected(""); setIntro(""); setTab("requests"); })} />
          </> : <Action label="Contact mentor" onPress={() => { setSelected(m.user_id); setIntro(""); }} />}
        </View>;
      })}
    </>}
    {data && tab === "apply" && (data.application
      ? <Text style={type.body}>{data.application.approved ? "Your mentor profile is live." : "Your application is awaiting review."}</Text>
      : <>
        <Text style={type.body}>Tell us what you teach. Treksor reviews your profile before it appears in the directory.</Text>
        {!data.hasProfile && profileName}
        <Field label="Skill you teach" value={application.headline} maxLength={100} onChangeText={headline => setApplication(a => ({ ...a, headline }))} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {specialties.map(specialty => <Pressable key={specialty} accessibilityRole="button" accessibilityState={{ selected: application.specialty === specialty }} onPress={() => setApplication(a => ({ ...a, specialty }))} style={{ paddingVertical: 10 }}>
            <Text style={{ color: application.specialty === specialty ? colors.gold : colors.secondary }}>{specialty}</Text>
          </Pressable>)}
        </View>
        <Field label="How you can help (at least 20 characters)" value={application.description} maxLength={1200} multiline onChangeText={description => setApplication(a => ({ ...a, description }))} />
        <Field label="Your experience (at least 10 characters)" value={application.experience} maxLength={1200} multiline onChangeText={experience => setApplication(a => ({ ...a, experience }))} />
        <Action label="Submit application" disabled={busy || missingName || application.headline.trim().length < 5 || application.description.trim().length < 20 || application.experience.trim().length < 10}
          onPress={() => void save(() => submitMentorship(owner, name, { ...application, headline: application.headline.trim(), description: application.description.trim(), experience: application.experience.trim() }), "Application submitted for review.", () => setApplication(blank))} />
      </>)}
    {data && tab === "requests" && <>
      {!data.invitations.length && <Text style={type.body}>No mentorship requests yet.</Text>}
      {data.invitations.map(i => <View key={i.id} style={{ ...surface.card, gap: 10 }}>
        <Text style={type.eyebrow}>{i.to_user === owner ? "Received" : "Sent"} · {i.status}</Text>
        <Text style={type.body}>{i.introduction}</Text>
        {i.to_user === owner && i.status === "pending" && <>
          <Action label="Accept request" disabled={busy} onPress={() => void save(() => respondToMentorship(owner, i.id, "accepted"), "Request accepted.")} />
          <Action label="Decline request" disabled={busy} onPress={() => Alert.alert("Decline this request?", "The sender will see that it was declined.", [{ text: "Cancel" }, { text: "Decline", onPress: () => void save(() => respondToMentorship(owner, i.id, "declined"), "Request declined.") }])} />
        </>}
        {i.status === "accepted" && <Action label="Open conversation on Treksor web" onPress={() => void openTreksorWeb("connection/" + encodeURIComponent(i.id))} />}
      </View>)}
    </>}
  </ScrollView>;
}
