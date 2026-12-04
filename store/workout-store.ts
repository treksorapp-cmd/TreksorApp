import { workoutContent, WorkoutsData } from "@/mock/workouts";
import { Exercise, Workout, WorkoutContent } from "@/types/workout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type GymSet = { id:string; exerciseId:string; exerciseName:string; day:number; kg:number; reps:number; recordedAt:string; sessionId?:string; setNumber?:number; setType?:string; metric?:"reps"|"seconds" };
export type ActiveGymWorkout = { id:string; day:number; dayName:string; exerciseIds:string[]; completedSetIds:string[]; startedAt:string; restEndsAt?:string|null; restDuration?:number; workoutPausedAt?:string|null; workoutPausedMs?:number; workoutResetAt?:string|null; restPausedSeconds?:number|null; prescriptions?: Record<string,{sets:number;reps:string;rest_seconds:number}> };
export type CompletedGymSession = {id:string;date:string;durationSeconds:number;setCount:number;day?:number;dayName?:string};
export type TrainingPlan = { days:number; location:"Gym"|"Home"; savedAt:string; age?:number; heightCm?:number; weightKg?:number; goal?:"strength"|"muscle"|"definition"; experience?:"beginner"|"intermediate"|"advanced" };
interface WorkoutState {
    trainingPlan: TrainingPlan | null;
    gymSets: GymSet[];
    completedGymSessions: CompletedGymSession[];
    activeGymWorkout: ActiveGymWorkout | null;
    startGymWorkout: (day:number, dayName:string, exerciseIds:string[],prescriptions?:Record<string,{sets:number;reps:string;rest_seconds:number}>)=>string;
    completeGymSet: (entry:GymSet)=>void;
    replaceSessionExercise: (oldId:string,newId:string)=>void;
    setGymRestEnd: (value:string|null)=>void;
    extendGymRest: (seconds:number)=>void;
    toggleGymWorkoutPause: ()=>void;
    resetGymWorkoutClock: ()=>void;
    toggleGymRestPause: ()=>void;
    finishGymWorkout: (week:string)=>void;
    discardGymWorkout: ()=>void;
    addGymSet: (entry:GymSet)=>void;
    removeGymSet: (id:string)=>void;
    checkIns: Record<string,string[]>;
    exerciseOverrides: Record<string,string[]>;
    setDayExercises: (day:number,exerciseIds:string[])=>void;
    saveTrainingPlan: (plan:TrainingPlan)=>void;
    resetTrainingPlan: ()=>void;
    checkIn: (week:string)=>void;
    undoCheckIn: (week:string)=>void;
    workouts: Workout[];
    workoutContent: WorkoutContent;
    getWorkoutExercies:(id:string)=>Exercise[] | undefined;
    markExerciseAsRead:(workoutId: string, exerciseId: string) => void;
    resetProgress: (workoutId: string) => void;
    clearData: () => void;
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set,get) => ({
        trainingPlan: null,
        gymSets: [],
        completedGymSessions: [],
        activeGymWorkout: null,
        startGymWorkout: (day,dayName,exerciseIds,prescriptions) => {
          const existing = get().activeGymWorkout;
          if (existing) return existing.id;
          const workout = { id:Date.now().toString()+"-"+Math.random().toString(36).slice(2), day, dayName, exerciseIds, prescriptions, completedSetIds:[], startedAt:new Date().toISOString(), restEndsAt:null };
          set({activeGymWorkout:workout});
          return workout.id;
        },
        replaceSessionExercise: (oldId,newId)=>set(state=>{const active=state.activeGymWorkout;if(!active||!active.exerciseIds.includes(oldId)||active.exerciseIds.includes(newId)||state.gymSets.some(item=>item.sessionId===active.id&&item.exerciseId===oldId))return {};const prescriptions={...active.prescriptions};delete prescriptions[oldId];return {activeGymWorkout:{...active,exerciseIds:active.exerciseIds.map(id=>id===oldId?newId:id),prescriptions}}}),
        completeGymSet: entry => set(state => {
          const existing = state.gymSets.some(item=>item.id===entry.id);
          const key = entry.exerciseId+":"+entry.setNumber;
          const active = state.activeGymWorkout;
          return {
            gymSets: existing ? state.gymSets : [...(state.gymSets||[]),entry],
            activeGymWorkout: active ? {...active,completedSetIds:active.completedSetIds.includes(key)?active.completedSetIds:[...active.completedSetIds,key]} : active,
          };
        }),
        setGymRestEnd: restEndsAt => set(state=>({activeGymWorkout:state.activeGymWorkout?{...state.activeGymWorkout,restEndsAt,restPausedSeconds:null,restDuration:restEndsAt?Math.max(0,Math.ceil((Date.parse(restEndsAt)-Date.now())/1000)):0}:null})),
        extendGymRest: seconds => set(state=>{const active=state.activeGymWorkout,end=Date.parse(active?.restEndsAt||"");if(!active||!Number.isFinite(end)||end<=Date.now()||seconds<=0||seconds>60)return {};return {activeGymWorkout:{...active,restEndsAt:new Date(end+seconds*1000).toISOString(),restDuration:(active.restDuration||Math.ceil((end-Date.now())/1000))+seconds}}}),
        resetGymWorkoutClock: ()=>set(state=>state.activeGymWorkout?{activeGymWorkout:{...state.activeGymWorkout,workoutResetAt:new Date().toISOString(),workoutPausedAt:null,workoutPausedMs:0}}:{}),
        toggleGymWorkoutPause: ()=>set(state=>{const a=state.activeGymWorkout;if(!a)return {};const now=Date.now();if(a.workoutPausedAt){const start=Date.parse(a.workoutPausedAt);return {activeGymWorkout:{...a,workoutPausedAt:null,workoutPausedMs:(a.workoutPausedMs||0)+(Number.isFinite(start)?Math.max(0,now-start):0)}}}return {activeGymWorkout:{...a,workoutPausedAt:new Date(now).toISOString()}}}),
        toggleGymRestPause: ()=>set(state=>{const a=state.activeGymWorkout;if(!a)return {};if(a.restPausedSeconds!=null){const remaining=a.restPausedSeconds;return {activeGymWorkout:{...a,restPausedSeconds:null,restEndsAt:remaining>0?new Date(Date.now()+remaining*1000).toISOString():null}}}const end=Date.parse(a.restEndsAt||"");if(!Number.isFinite(end)||end<=Date.now())return {};return {activeGymWorkout:{...a,restPausedSeconds:Math.ceil((end-Date.now())/1000),restEndsAt:null}}}),
        finishGymWorkout: week => set(state=>{const a=state.activeGymWorkout;if(!a)return {};const end=Date.now(),start=Date.parse(a.workoutResetAt||a.startedAt),pause=Date.parse(a.workoutPausedAt||"");const seconds=Number.isFinite(start)?Math.max(0,Math.floor(((Number.isFinite(pause)?pause:end)-start-(a.workoutPausedMs||0))/1000)):0;const setCount=(state.gymSets||[]).filter(x=>x.sessionId===a.id).length;return {checkIns:{...state.checkIns,[week]:[...(state.checkIns[week]||[]),new Date(end).toISOString()]},completedGymSessions:[...(state.completedGymSessions||[]),{id:a.id,date:new Date(end).toISOString(),durationSeconds:seconds,setCount,day:a.day,dayName:a.dayName}],activeGymWorkout:null}}),
        discardGymWorkout: ()=>set({activeGymWorkout:null}),
        addGymSet: entry=>set(state=>({gymSets:[...(state.gymSets||[]),entry]})),
        removeGymSet: id=>set(state=>{
          const removed=(state.gymSets||[]).find(e=>e.id===id);
          const key=removed?.exerciseId+":"+removed?.setNumber;
          return {gymSets:(state.gymSets||[]).filter(e=>e.id!==id),activeGymWorkout:removed?.sessionId&&state.activeGymWorkout?{...state.activeGymWorkout,completedSetIds:state.activeGymWorkout.completedSetIds.filter(value=>value!==key)}:state.activeGymWorkout};
        }),
        checkIns: {},
        exerciseOverrides: {},
        setDayExercises: (day,exerciseIds)=>set(state=>({exerciseOverrides:{...state.exerciseOverrides,[String(day)]:exerciseIds}})),
        saveTrainingPlan: plan=>set({trainingPlan:plan}),
        resetTrainingPlan: ()=>set({trainingPlan:null,exerciseOverrides:{}}),
        checkIn: week=>set(state=>({checkIns:{...state.checkIns,[week]:[...(state.checkIns[week]||[]),new Date().toISOString()]}})),
        undoCheckIn: week=>set(state=>({checkIns:{...state.checkIns,[week]:(state.checkIns[week]||[]).slice(0,-1)}})),
        workouts: WorkoutsData,
        workoutContent: workoutContent,

        getWorkoutExercies: (id) => {
          const workout = get().workouts.find(workout => workout.id === id);
          return workout?.exercises;
        },

        markExerciseAsRead: (workoutId: string, exerciseId: string) => {
          set(state => ({
            workouts: state.workouts.map(workout =>
              workout.id !== workoutId ? workout : {
                ...workout,
                exercises: workout.exercises.map(exercise =>
                  exercise.id === exerciseId ? {...exercise,completed:true} : exercise
                )
              }
            )
          }));
        },
        
        clearData: () => {
          set({
            trainingPlan: null, gymSets: [], completedGymSessions: [], activeGymWorkout:null, checkIns: {}, exerciseOverrides: {},
            workouts: WorkoutsData,
            workoutContent: workoutContent,
          })
        },

        resetProgress: (workoutId: string) => {
            const updatedWorkouts = get().workouts.map(workout => {
              if(workout.id !== workoutId) return workout;
              return {
                ...workout,
                exercises: workout.exercises.map(exercise => ({
                  ...exercise,
                  completed: false,
                })),
              };
            });
            set({ workouts: updatedWorkouts });
        },
    }),
    {
      name: "workout-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
