export const metrics=["steps","heartRate","activeCalories"] as const;
export type Metric=typeof metrics[number];
export type MetricValue={value:number;date:string;source:string};
export type DailyHealth=Partial<Record<Metric,MetricValue>>;
export const metricLabels:Record<Metric,string>={steps:"Steps",heartRate:"Latest heart rate",activeCalories:"Active calories"};
export const metricUnits:Record<Metric,string>={steps:"steps",heartRate:"bpm",activeCalories:"kcal"};
export function normalizeDailyHealth(raw:unknown,now=new Date()):DailyHealth{
 const out:DailyHealth={};
 if(!raw||typeof raw!=="object")return out;
 const input=raw as Record<string,unknown>;
 for(const key of metrics){
  const row=input[key];if(!row||typeof row!=="object")continue;
  const {value,date,source}=row as Record<string,unknown>;
  if(typeof value!=="number"||!Number.isFinite(value)||value<0||value>({steps:200000,heartRate:300,activeCalories:20000}[key])||(key==="heartRate"&&value===0)||typeof date!=="string")continue;
  const d=new Date(date);
  if(!Number.isFinite(+d)||+d>+now||d.toDateString()!==now.toDateString())continue;
  out[key]={value:Math.round(value),date:d.toISOString(),source:String(source||"Health data").slice(0,100)};
 }
 return out;
}
