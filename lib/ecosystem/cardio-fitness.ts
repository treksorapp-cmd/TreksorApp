export type CardioFitnessSample={id:string;sourceId:string;sourceName:string;date:string;value:number};
export function normalizeCardioFitness(raw:unknown,now=new Date()):CardioFitnessSample[]{
 if(!Array.isArray(raw))return [];
 const unique=new Map<string,CardioFitnessSample>();
 for(const row of raw){
  if(!row||typeof row!=="object")continue;
  const {id,sourceId,sourceName,date,value}=row;
  if(typeof id!=="string"||typeof sourceId!=="string"||!/^com\.(apple|garmin|ouraring|whoop)\./i.test(sourceId)||typeof value!=="number"||!Number.isFinite(value)||value<=0||value>150||typeof date!=="string")continue;
  const time=Date.parse(date);
  if(!Number.isFinite(time)||time>+now)continue;
  unique.set(id,{id,sourceId,sourceName:String(sourceName||"Apple Health").slice(0,100),date:new Date(time).toISOString(),value});
 }
 return [...unique.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
