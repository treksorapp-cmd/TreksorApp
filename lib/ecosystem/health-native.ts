import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
interface HealthModule {
 isAvailable(): boolean;
 supportsExpandedSources?(): boolean;
 requestReadAccess(): Promise<boolean>;
 readWorkouts(): Promise<unknown[]>;
 requestSleepAccess?():Promise<boolean>;
 readSleep?():Promise<unknown[]>;
}
// Existing installs and Android remain usable without the native module.
const native = Platform.OS === "ios" ? requireOptionalNativeModule<HealthModule>("TreksorHealth") : null;
export function healthAvailability(): "ready" | "update" | "unsupported" {
 if (Platform.OS !== "ios") return "unsupported";
 if (!native) return "update";
 return native.isAvailable() ? "ready" : "unsupported";
}
export function expandedHealthSourcesAvailable(){return healthAvailability()==="ready" && native?.supportsExpandedSources?.()===true;}
export async function previewHealthWorkouts() {
 if (!native || healthAvailability() !== "ready") throw Error("Install the Health-enabled iPhone build first.");
 await native.requestReadAccess();
 return native.readWorkouts();
}

export async function previewHealthSleep(){
 if(!native?.requestSleepAccess||!native.readSleep||healthAvailability()!=="ready")throw Error("Install the Sleep-enabled iPhone build first.");
 const granted=await native.requestSleepAccess();if(!granted)throw Error("Sleep access was not granted. Check Apple Health permissions for Treksor.");return native.readSleep();
}
