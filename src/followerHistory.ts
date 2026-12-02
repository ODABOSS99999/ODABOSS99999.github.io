import type {LedgerPoint} from './instagramLedger';

// Preserve observations, never infer totals from gross follows or fill missing dates.
export function mergeFollowerHistory(through:string,...sources:LedgerPoint[][]):LedgerPoint[]{
 const points=new Map<number,LedgerPoint>();
 const end=Date.parse(through);
 for(const source of sources)for(const point of source){
  const time=Date.parse(point.date);
  if(Number.isFinite(time)&&time<=end&&Number.isSafeInteger(point.count)&&point.count>=0)
   points.set(time,{date:new Date(time).toISOString(),count:point.count});
 }
 return [...points.entries()].sort(([a],[b])=>a-b).map(([,point])=>point);
}

export type FollowerChartPoint=LedgerPoint&{source?:'export'|'total'|'live'};

export function combinedFollowerHistory(
 through:string, exported:{exportedAt:string;points:LedgerPoint[]}, totals:LedgerPoint[], liveAt?:string,
):FollowerChartPoint[]{
 const recorded=mergeFollowerHistory(through,totals);
 const first=recorded.length?Date.parse(recorded[0].date):Infinity;
 const exportEnd=Date.parse(exported.exportedAt);
 const buckets=mergeFollowerHistory(exported.exportedAt,exported.points);
 const cohort=buckets.at(-1)?.count;
 // Use the retained cohort's share of the first nearby profile total as an estimate.
 // Each cumulative bucket represents the end of its month, or the partial export month.
 const scale=cohort&&recorded.length?recorded[0].count/cohort:1;
 const history:FollowerChartPoint[]=buckets.flatMap(point=>{
  const month=new Date(point.date);
  const time=Math.min(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0),exportEnd);
  if(time>=first||time>Date.parse(through))return [];
  return [{date:new Date(time).toISOString().slice(0,10),count:Math.round(point.count*scale/10)*10,source:'export'}];
 });
 return [...history,...recorded.map(point=>({...point,source:liveAt&&Date.parse(point.date)===Date.parse(liveAt)?'live' as const:'total' as const}))];
}

export function followerCurve(points:FollowerChartPoint[]){
 const times=points.map(point=>Date.parse(point.date));
 const slopes=points.slice(1).map((point,i)=>(point.count-points[i].count)/(times[i+1]-times[i]));
 // Flatten at peaks and troughs so the curve stays inside the observed range.
 const tangents=points.map((_,i)=>{
  const before=slopes[i-1]??slopes[i];
  const after=slopes[i]??slopes[i-1];
  return before*after>0?2/(1/before+1/after):0;
 });
 return points.slice(1).map((point,i)=>{
  const from=points[i];
  const width=times[i+1]-times[i];
  const control1=from.count+tangents[i]*width/3;
  const control2=point.count-tangents[i+1]*width/3;
  return {
   start:times[i],end:times[i+1],from,point,control1,control2,
   countAt(fraction:number){
    const rest=1-fraction;
    return rest**3*from.count+3*rest**2*fraction*control1+3*rest*fraction**2*control2+fraction**3*point.count;
   },
  };
 });
}
