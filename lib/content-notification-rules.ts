export const MAX_NEW_CONTENT_AGE_MS=14*24*60*60*1000;

export function isEligibleNovelty(publishedAt:string|number,now:number,trackingStartedAt:number){
  const published=typeof publishedAt==="number"?publishedAt:Date.parse(publishedAt);
  return Number.isFinite(published)&&Number.isFinite(trackingStartedAt)&&published>trackingStartedAt&&published<=now&&now-published<=MAX_NEW_CONTENT_AGE_MS;
}
