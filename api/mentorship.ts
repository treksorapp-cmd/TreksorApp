import { useAuthStore } from "@/store/auth-store";

const base = "https://niakfwerfqmrmhuypkpd.supabase.co/rest/v1";
const key = "sb_publishable_WxFupUF8wM6SuEcTXYuqHw_dRoSpLs8";
export const specialties = ["Body", "Mind", "Balance", "Purpose"] as const;
export type Application = { headline: string; specialty: typeof specialties[number]; description: string; experience: string };
type Mentor = Application & { user_id: string; profile: { display_name: string; city: string } | null };
type Invitation = { id: string; from_user: string; to_user: string; introduction: string; status: string };

async function request<T>(owner: string, path: string, init: RequestInit = {}): Promise<T> {
  const send = async () => {
    const { token, user } = useAuthStore.getState();
    if (!token || user?.id !== owner) throw Error("Please sign in again.");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      return await fetch(base + path, {
        ...init, signal: controller.signal,
        headers: { apikey: key, Authorization: "Bearer " + token, "Content-Type": "application/json", ...init.headers },
      });
    } finally { clearTimeout(timer); }
  };
  let response = await send();
  if (response.status === 401 && useAuthStore.getState().user?.id === owner) {
    await useAuthStore.getState().getCurrentUser();
    response = await send();
  }
  if (useAuthStore.getState().user?.id !== owner) throw Error("Your account changed.");
  if (!response.ok) {
    if (response.status === 409) throw Error("This application or request already exists. Refresh to see its status.");
    throw Error("Mentorship is unavailable or this action is no longer permitted. Please try again.");
  }
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

export async function getMentorship(owner: string) {
  const [mentors, applications, invitations, profiles] = await Promise.all([
    request<Mentor[]>(owner, "/web_mentors?approved=eq.true&order=created_at.desc&limit=100&select=user_id,headline,specialty,description,experience,profile:web_profiles(display_name,city)"),
    request<{approved:boolean}[]>(owner, "/web_mentors?select=approved&user_id=eq." + encodeURIComponent(owner)),
    request<Invitation[]>(owner, "/web_connections?kind=eq.mentor&order=created_at.desc&select=id,from_user,to_user,introduction,status"),
    request<{user_id:string}[]>(owner, "/web_profiles?select=user_id&user_id=eq." + encodeURIComponent(owner)),
  ]);
  return { mentors: mentors.filter(m => m.profile && m.user_id !== owner), application: applications[0], invitations, hasProfile: profiles.length > 0 };
}

async function ensureProfile(owner: string, name: string) {
  const existing = await request<{user_id:string}[]>(owner, "/web_profiles?select=user_id&user_id=eq." + encodeURIComponent(owner));
  if (existing.length) return;
  if (name.trim().length < 2) throw Error("Enter a Community display name.");
  await request(owner, "/web_profiles?on_conflict=user_id", {
    method: "POST", headers: { Prefer: "resolution=ignore-duplicates" },
    body: JSON.stringify({ user_id: owner, display_name: name.trim() }),
  });
}

export async function submitMentorship(owner: string, name: string, application: Application) {
  await ensureProfile(owner, name);
  await request(owner, "/web_mentors", {
    method: "POST", body: JSON.stringify({ ...application, user_id: owner }),
  });
}

export async function inviteMentor(owner: string, name: string, mentorId: string, introduction: string) {
  await ensureProfile(owner, name);
  await request(owner, "/web_connections", {
    method: "POST", body: JSON.stringify({ from_user: owner, to_user: mentorId, kind: "mentor", introduction }),
  });
}

export function respondToMentorship(owner: string, id: string, status: "accepted" | "declined") {
  return request<Invitation[]>(owner, "/web_connections?id=eq." + encodeURIComponent(id) + "&to_user=eq." + encodeURIComponent(owner) + "&status=eq.pending&kind=eq.mentor", {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status }),
  }).then(rows => { if (!rows.length) throw Error("This request is no longer pending."); });
}
