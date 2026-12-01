import { publicationDay } from "@/lib/content-publication";
import axios from "axios";
const CONTENT_FEED = "https://treksor-admin-production.up.railway.app/api/public/content";
import { PowerThought } from "@/types/powerThought";
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadContentNotificationState } from "@/api/content-notification-state";

interface PowerThoughtState {
  powerThoughts: PowerThought[]
  loading: boolean;
  error: string | null;
  fetchPowerThoughts: (owner?:string) => Promise<void>;
  markPowerThoughtAsRead: (id: string,owner?:string) => Promise<boolean>;
  clearData: () => void;
}

export const usePowerThoughtStore = create<PowerThoughtState>()(
  // persist(
    (set, get) => ({
      powerThoughts:[],
      loading: false,
      error: null,

      fetchPowerThoughts: async (owner) => {
        if (get().loading) return;
        set({ loading: true, error: null });
        try {
          const response = await axios.get(`${CONTENT_FEED}?type=thoughts`, { timeout: 12000 });
          const payload = response.data;
          if (!Array.isArray(payload?.data) && !Array.isArray(payload)) throw new Error("Invalid content feed");
          const records: any[] = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
          const today = new Date();
          const localDay = publicationDay(today);
          const current = records.filter(item => item && typeof item.thought === "string" && item.thought.trim()).map(item => {
            const id = String(item._id ?? item.id ?? item.date ?? item.thought);
            const raw = String(item.date ?? item.publish_date ?? item.scheduled_at ?? "");
            const dateKey = raw.slice(0,10);
            return { ...item, _id: id, date: raw, isToday: dateKey === (payload.publicationDate || localDay) };
          });
          const key=`treksor.thoughts.read.${owner||"local"}.v2`;
          let stored=await AsyncStorage.getItem(key);
          if(stored===null&&owner){const legacy=await AsyncStorage.getItem("treksor.thoughts.read.v1");if(legacy){stored=legacy;void AsyncStorage.setItem(key,legacy).catch(()=>{})}}
          const readMap=stored?JSON.parse(stored):{};
          const remoteReads=owner?await loadContentNotificationState(owner).then(value=>value.reads).catch(()=>[]):[];
          const unique = Array.from(new Map(current.map(item=>[item._id,item])).values());
          unique.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
          const remotelyRead=new Set(remoteReads.filter(receipt=>receipt.content_kind==="thought").map(receipt=>receipt.content_id));
          set({ loading:false, powerThoughts:unique.map(item=>({...item,isRead:Boolean(readMap[item._id])||remotelyRead.has(item._id)})) });
        } catch (error) {
          console.error("Thought sync failed",error);
          set({ loading:false, error:"Unable to load today's thought" });
        }
      },
      markPowerThoughtAsRead: async (id,owner) => {
        const thought=get().powerThoughts.find(item=>item._id===id);
        if(!thought)return false;
        if(thought.isRead)return true;
        const key=`treksor.thoughts.read.${owner||"local"}.v2`;
        try{
          const map=await AsyncStorage.getItem(key).then(value=>value?JSON.parse(value):{}).catch(()=>({}));
          await AsyncStorage.setItem(key,JSON.stringify({...map,[id]:true}));
          set(state=>({powerThoughts:state.powerThoughts.map(item=>item._id===id?{...item,isRead:true}:item)}));
          return true;
        }catch{return false}
      },

      clearData: () => {
        set({
          powerThoughts:[],
          loading: false,
          error: null,
        })
      }

    }),
  //   {
  //     name: "thought-storage2",
  //     storage: createJSONStorage(() => AsyncStorage),
  //   }
  // )
);
