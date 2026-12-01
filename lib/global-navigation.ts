import { normalizeRoutePath } from "@/lib/route-trail";

export type GlobalTab = "home" | "guide" | "progress" | "community";

export function selectedGlobalTab(pathname: string): GlobalTab | null {
  const route = normalizeRoutePath(pathname);
  if (route === "/home") return "home";
  if (route === "/chat" || route.startsWith("/chat/")) return "guide";
  if (["/tracking", "/progress", "/today"].some(root => route === root || route.startsWith(`${root}/`))) return "progress";
  if (route === "/community" || route.startsWith("/community/")) return "community";
  return null;
}

export function hideGlobalNavigation(pathname: string, keyboardVisible: boolean, workoutActive: boolean): boolean {
  if (keyboardVisible) return true;
  const route = normalizeRoutePath(pathname);
  if (route === "/spiritual/practice" || route === "/spiritual/wake" || route.startsWith("/spiritual/mediation/")) return true;
  return workoutActive && route === "/body/workout/session";
}
