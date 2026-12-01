import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";

const preferenceKey=(account?:string)=>`treksor.read-confirmation-sound.${account||"local"}`;
export async function getReadSoundPreference(account?:string) {
  try { const value=await AsyncStorage.getItem(preferenceKey(account)); return value===null?true:value==="true"; }
  catch { return true; }
}
export async function setReadSoundPreference(account:string|undefined,enabled:boolean) {
  await AsyncStorage.setItem(preferenceKey(account),String(enabled));
}
export async function playReadConfirmationSound(account?:string) {
  if(!await getReadSoundPreference(account))return;
  let sound:Audio.Sound|undefined;
  try {
    await Audio.setAudioModeAsync({allowsRecordingIOS:false,playsInSilentModeIOS:false,shouldDuckAndroid:true,staysActiveInBackground:false});
    const result=await Audio.Sound.createAsync(require("@/assets/audio/read-confirmation.wav"),{volume:0.3,shouldPlay:true},status=>{
      if(status.isLoaded&&status.didJustFinish)void sound?.unloadAsync().catch(()=>{});
    });
    sound=result.sound;
  } catch {
    void sound?.unloadAsync().catch(()=>{});
  }
}
