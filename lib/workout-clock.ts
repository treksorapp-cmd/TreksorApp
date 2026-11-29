export function clockText(seconds:number){const value=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0));return `${Math.floor(value/60).toString().padStart(2,"0")}:${(value%60).toString().padStart(2,"0")}`}
export function workoutClock(active:{startedAt:string;restEndsAt?:string|null;restDuration?:number;workoutPausedAt?:string|null;workoutPausedMs?:number;workoutResetAt?:string|null;restPausedSeconds?:number|null},now:number){
 const started=Date.parse(active.workoutResetAt||active.startedAt),end=Date.parse(active.restEndsAt||""),remaining=active.restPausedSeconds!=null?active.restPausedSeconds:Number.isFinite(end)?Math.max(0,Math.ceil((end-now)/1000)):0;
 const paused=Date.parse(active.workoutPausedAt||"");const effectiveNow=Number.isFinite(paused)?paused:now;
 return {elapsed:Number.isFinite(started)?Math.max(0,Math.floor((effectiveNow-started-(active.workoutPausedMs||0))/1000)):0,remaining,resting:remaining>0,fraction:remaining?Math.min(1,remaining/Math.max(1,active.restDuration||remaining)):0};
}
