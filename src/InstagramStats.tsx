import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {classifyPartnership,cumulativePosts,monthlyPosts,isFollowerRating,readFollowerRatingsPreference,followerRatingsPreferenceEvent,type LedgerPoint} from './instagramLedger';
import './instagramStats.css';
import savedArchive from '../public/instagram/stats.json';
import ExitSign from './ExitSign';
import historicalFollowers from '../public/instagram/follower-history.json';
import exportFollowers from '../public/instagram/export-follower-history.json';
import {mergeFollowerHistory,combinedFollowerHistory,followerCurve,type FollowerChartPoint} from './followerHistory';
import {liveUrl,assertFresh,liveHeaders} from './liveStatistics';
type TrackedPost={id:string;caption:string;timestamp:string;permalink:string};
export type Stats={version:2;account:string;checkedAt:string;followers:number;posts:number;followerHistory:LedgerPoint[];trackedPosts:TrackedPost[];archiveCurrent?:boolean;archiveCheckedAt?:string|null};
export async function loadStats(signal?:AbortSignal):Promise<Stats>{
 const r=await fetch(liveUrl('/stats'),{cache:'no-store',headers:liveHeaders(),signal:signal??AbortSignal.timeout(20000)});if(!r.ok)throw Error('Unavailable');const s=await r.json();
 const valid=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>=0;
 if((s.archiveCurrent!==undefined&&typeof s.archiveCurrent!=='boolean')||(s.archiveCheckedAt!==undefined&&s.archiveCheckedAt!==null&&!Number.isFinite(Date.parse(s.archiveCheckedAt))))throw Error('Invalid archive metadata');
 if(s.version!==2||s.account!=='mcgowen_media'||!Number.isFinite(Date.parse(s.checkedAt))||![s.followers,s.posts].every(valid)||!Array.isArray(s.followerHistory)||s.followerHistory.some((p:LedgerPoint)=>!Number.isFinite(Date.parse(p.date))||!valid(p.count))||!Array.isArray(s.trackedPosts)||s.trackedPosts.some((p:TrackedPost)=>typeof p.id!=='string'||typeof p.caption!=='string'||!Number.isFinite(Date.parse(p.timestamp))||!/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/$/.test(p.permalink)))throw Error('Invalid stats');
 assertFresh(s.checkedAt);
 if(s.archiveCurrent===true){try{assertFresh(s.archiveCheckedAt);}catch{s.archiveCurrent=false;}}
 s.followerHistory=mergeFollowerHistory(s.checkedAt,historicalFollowers.points,savedArchive.followerHistory,s.followerHistory,[{date:s.checkedAt,count:s.followers}]);
 return s;
}
function formatChartDate(date:string){
 return new Date(date.length===10?date+'T12:00:00':date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
}

export function LineChart({points,label}:{points:FollowerChartPoint[];label:string}){
 const [selected,setSelected]=useState<number|null>(null);
 if(!points.length)return <p>No dated records yet.</p>;
 if(points.length===1)return <div className="ledger-single"><output aria-live="polite"><strong>{points[0].count.toLocaleString()}</strong>{' '}<span>{label.toLowerCase()} recorded {formatChartDate(points[0].date)}</span></output><p>A trend appears after the next recorded total.</p></div>;

 const followers=label==='Followers';
 const left=50,right=585,top=30,bottom=150,width=610;
 const start=Date.parse(points[0].date);
 const end=Date.parse(points.at(-1)!.date);
 const span=Math.max(1,end-start);
 const low=followers?0:Math.min(...points.map(point=>point.count));
 const peak=Math.max(low+1,...points.map(point=>point.count));
 const high=followers?Math.ceil(peak/500)*500:peak;
 const x=(time:number)=>left+(time-start)/span*(right-left);
 const y=(count:number)=>bottom-(count-low)/(high-low)*(bottom-top);
 const index=Math.min(selected??points.length-1,points.length-1);
 const time=followers?Math.max(start,Math.min(selected??end,end)):Date.parse(points[index].date);
 const curve=followers?followerCurve(points):[];
 const curvePath=(segments:typeof curve)=>segments.map((part,i)=>{
  const step=(part.end-part.start)/3;
  const origin=i===0?`M${x(part.start)},${y(part.from.count)} `:'';
  return `${origin}C${x(part.start+step)},${y(part.control1)} ${x(part.end-step)},${y(part.control2)} ${x(part.end)},${y(part.point.count)}`;
 }).join(' ');
 const segment=curve.find(part=>time<=part.end);
 const observed=followers?(time===start?points[0]:time===segment?.end?segment.point:undefined):points[index];
 const estimate=segment?segment.countAt((time-segment.start)/(segment.end-segment.start)):0;
 const count=observed?.count??estimate;
 const approximate=followers&&(!observed||observed.source==='export');
 const value=`${approximate?'≈':''}${(approximate?Math.round(count/10)*10:count).toLocaleString()} ${label.toLowerCase()}`;
 const source=observed?.source==='live'?' (live total)':observed?.source==='total'?' (recorded total)':'';
 const date=formatChartDate(observed?.date??new Date(time).toISOString().slice(0,10));
 const readout=`${value}${source} · ${date}`;

 function selectPointer(event:PointerEvent<SVGSVGElement>){
  const matrix=event.currentTarget.getScreenCTM();
  if(!matrix)return;
  const position=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  const fraction=Math.min(1,Math.max(0,(position.x-left)/(right-left)));
  setSelected(Math.round(start+span*fraction));
 }

 return <div className={`ledger-chart${followers?' ledger-follower-chart':''}`}>
  <output aria-live={followers?'off':'polite'}>{readout}</output>
  <svg viewBox={`0 0 ${width} 180`} role="img" aria-label={`${label} over time line graph. ${points.length} recorded dates.`}
   onPointerDown={followers?selectPointer:undefined}
   onPointerMove={followers?event=>{if(event.pointerType!=='touch'||event.buttons===1)selectPointer(event);}:undefined}>
   {[0,.5,1].map(fraction=><g key={fraction}>
    <path d={`M${left} ${y(low+(high-low)*fraction)}H${right}`} stroke="currentColor" opacity=".15"/>
    <text x="2" y={y(low+(high-low)*fraction)+4} fontSize="11" fill="currentColor">{Math.round(low+(high-low)*fraction).toLocaleString()}</text>
   </g>)}
   {followers?<>
    <path className="ledger-estimate-line" d={curvePath(curve.filter(part=>part.from.source==='export'))}
     fill="none" stroke="currentColor" strokeWidth="2.5"/>
    <path d={curvePath(curve.filter(part=>part.from.source!=='export'))}
     fill="none" stroke="currentColor" strokeWidth="2.5"/>
   </>:<path d={points.map((point,i)=>`${i===0?'M':'L'}${x(Date.parse(point.date))},${y(point.count)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5"/>}
   {followers?<line x1={x(time)} x2={x(time)} y1={top} y2={bottom} className="ledger-date-guide"/>:
    [points[0],points.at(-1)!].map(point=><circle key={point.date} cx={x(Date.parse(point.date))} cy={y(point.count)} r="3" fill="currentColor"/>)}
   <circle cx={x(time)} cy={y(count)} r="5" fill="currentColor"/>
  </svg>
  <div className={followers?'ledger-date-range':undefined} style={followers?{marginInlineStart:`${left/width*100}%`,marginInlineEnd:`${(width-right)/width*100}%`}:undefined}>
   <div className="stats-dates">
    <span>{points[0].date.slice(0,10)}</span><span>{points.at(-1)!.date.slice(0,10)}</span>
   </div>
   <input className="ledger-scrubber" type="range" min="0" max={followers?span:points.length-1}
    value={followers?time-start:index}
    onChange={event=>setSelected(Number(event.target.value)+(followers?start:0))}
    onKeyDown={followers?event=>{
     const direction=event.key==='ArrowLeft'||event.key==='ArrowDown'?-1:event.key==='ArrowRight'||event.key==='ArrowUp'?1:0;
     if(direction){event.preventDefault();setSelected(Math.max(start,Math.min(end,time+direction*86_400_000)));}
    }:undefined}
    aria-label={`Explore ${label.toLowerCase()} by date`} aria-valuetext={followers?readout:undefined}/>
  </div>
  <details>
   <summary>View dated totals</summary>
   <table><thead><tr><th>Date</th><th>{label}</th>{followers&&<th>Source</th>}</tr></thead>
    <tbody>{points.map(point=><tr key={point.date}>
     <td>{point.source==='export'?formatChartDate(point.date):new Date(point.date.length===10?point.date+'T12:00:00':point.date).toLocaleString()}</td>
     <td>{point.source==='export'?'≈':''}{point.count.toLocaleString()}</td>
     {followers&&<td>{point.source==='export'?'Export estimate':point.source==='live'?'Live profile total':'Recorded profile total'}</td>}
    </tr>)}</tbody>
   </table>
  </details>
 </div>;
}
export default function InstagramStats({open,onClose}:{open:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);const [stats,setStats]=useState<Stats>(()=>({...savedArchive,version:2,followerHistory:mergeFollowerHistory(new Date().toISOString(),historicalFollowers.points,savedArchive.followerHistory)})),[error,setError]=useState(false),[live,setLive]=useState(false);
 const [monthly,setMonthly]=useState(false);
 const [includeFollowerRatings,setIncludeFollowerRatings]=useState(readFollowerRatingsPreference);
 useEffect(()=>{try{localStorage.setItem('instagram-include-follower-ratings',String(includeFollowerRatings));}catch{/* Keep the switch usable when storage is unavailable. */}window.dispatchEvent(new Event(followerRatingsPreferenceEvent));},[includeFollowerRatings]);
 const [metric,setMetric]=useState<'followers'|'posts'|'partnerships'>('posts');
 useEffect(()=>{if(!open)return;const c=new AbortController();let busy=false;async function refresh(){if(document.hidden||busy)return;busy=true;try{const next=await loadStats(AbortSignal.any([c.signal,AbortSignal.timeout(20000)]));if(!c.signal.aborted){setStats(next);setError(false);setLive(true);}}catch{if(!c.signal.aborted){setError(true);setLive(false);}}finally{busy=false;}}void refresh();const timer=setInterval(()=>void refresh(),60000);const visible=()=>{if(!document.hidden)void refresh();};document.addEventListener('visibilitychange',visible);window.addEventListener('focus',visible);return()=>{c.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('focus',visible);};},[open]);
 useEffect(()=>{if(open){setMetric('posts');setMonthly(false);dialog.current?.showModal();}else dialog.current?.close();},[open]);
 const archiveCurrent=stats?.archiveCurrent===true&&!!stats.archiveCheckedAt&&stats.trackedPosts.length>0;
 const archivePosts=archiveCurrent?stats!.trackedPosts:savedArchive.trackedPosts;
 const archiveCheckedAt=archiveCurrent?stats!.archiveCheckedAt!:savedArchive.checkedAt;
 const archiveAvailable=archivePosts.length>0;
 const classified=archivePosts.map(post=>({...post,...classifyPartnership(post)}));const partnerships=classified.filter(p=>p.kind==='partnership'&&(includeFollowerRatings||!isFollowerRating(p)));
 return <dialog ref={dialog} className="instagram-stats" onCancel={onClose} onClose={onClose} aria-labelledby="stats-title">
 <header className="ledger-top"><div><p className="eyebrow">@MCGOWEN_MEDIA</p><h2 id="stats-title">Instagram activity</h2></div><ExitSign onExit={onClose} label="Close Instagram statistics"/></header>
 <div className="ledger-body">
 {stats?<><div className="ledger-metrics" role="group" aria-label="Choose a statistic">{([{id:'followers',label:'Follows',value:stats.followers},{id:'posts',label:'Posts',value:stats.posts},{id:'partnerships',label:archiveCurrent?'Collaborations':'Archived collaborations',value:archiveAvailable?partnerships.length:null}] as const).map(item=><button key={item.id} aria-pressed={metric===item.id} onClick={()=>{setMetric(item.id);setMonthly(false);}}><span>{item.label}</span><strong>{item.value===null?'Unavailable':item.value.toLocaleString()}</strong></button>)}</div>
 {metric==='partnerships'&&<label className="ledger-rating-setting"><span>Include follower photography rating reels</span><input type="checkbox" role="switch" checked={includeFollowerRatings} onChange={e=>setIncludeFollowerRatings(e.target.checked)}/></label>}
 <section className="ledger-active-chart" aria-label={`${metric} history`}><h3>{metric==='followers'?'Follows over time':metric==='posts'?'Posts over time':'Collaboration posts over time'}</h3><p>{metric==='followers'?'Early totals are approximate, based on monthly export counts scaled to the first recorded profile total. Hover, swipe or use the slider to explore a date.':`${metric==='posts'?'Dated posts':'Counted collaboration posts'} · ${archivePosts.length.toLocaleString()} archived posts since ${archivePosts[0]?.timestamp.slice(0,7)}. ${archiveCurrent?'Current archive.':'Dated archive; newer posts and later edits are not included.'} Archived posts may differ from the live profile total.`}</p>{metric!=='followers'&&archiveAvailable&&<div role="group" aria-label="Chart period"><button aria-pressed={monthly} onClick={()=>setMonthly(true)}>Posts per month</button><button aria-pressed={!monthly} onClick={()=>setMonthly(false)}>Cumulative</button></div>}{metric!=='followers'&&!archiveAvailable?<p role="status">Current archive statistics unavailable.</p>:<LineChart key={metric+String(monthly)} points={metric==='followers'?combinedFollowerHistory(new Date().toISOString(),exportFollowers,stats.followerHistory,live?stats.checkedAt:undefined):(monthly?monthlyPosts(metric==='posts'?archivePosts:partnerships,archiveCheckedAt):cumulativePosts(metric==='posts'?archivePosts:partnerships))} label={metric==='followers'?'Followers':metric==='posts'?'Posts':'Collaboration posts'}/>} {metric!=='followers'&&archiveAvailable&&<p className="stats-note">Archive checked <time dateTime={archiveCheckedAt}>{new Date(archiveCheckedAt).toLocaleString()}</time>.</p>}</section>
 {metric==='followers'&&<p className="stats-note">Instagram export, Jul 19–Oct 16: {exportFollowers.audiencePeriod.follows.toLocaleString()} follows, {exportFollowers.audiencePeriod.unfollows} unfollows, +{exportFollowers.audiencePeriod.netChange} net. Export generated Oct 17, 2026.{' '}<a href="/instagram/follower-history.json" target="_blank" rel="noreferrer">View historical snapshot sources</a></p>}
 {metric==='partnerships'&&<details><summary>Counted posts and why</summary><p>Artist, concert, product, organization and editorial work count, along with external coauthors. Personal posts and collaborations only with known friends are excluded. Uncertain cases count by owner preference and can be removed on request. This count does not imply payment or a formal partnership.</p><table aria-label="Counted collaboration posts"><thead><tr><th>Post</th><th>Why it counts</th></tr></thead><tbody>{partnerships.slice().reverse().map(p=><tr key={p.id}><td><a href={p.permalink} target="_blank" rel="noreferrer">{p.timestamp.slice(0,10)} · {p.caption.slice(0,65)||'Untitled post'}</a></td><td>{p.reason}</td></tr>)}</tbody></table></details>}
 <p className="stats-note">{!live?<span role="status">{error?'Live refresh unavailable. Showing dated data. ':'Showing dated data while checking for updates. '}</span>:null}Source checked <time dateTime={stats.checkedAt}>{new Date(stats.checkedAt).toLocaleString()}</time>. Refresh checks every minute while viewing. Dated counts may differ from current profile totals. Archive history is dated separately.</p></>:<p role="status">{error?'Current Instagram statistics are unavailable.':'Opening the ledger…'}</p>}
 </div></dialog>;
}

