"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
   import Link from "next/link";
import {useParams,useRouter} from "next/navigation";
    import Map from "../../components/Map";
import {places,route,meters,ok,Place} from "../../lib/campus";

// Shortest way along the mapped roads inside campus (main highway left out)
let roadData:Promise<any>|undefined;
async function campusRoute(a:Place,b:Place){
 roadData??=fetch("https://api.openstreetmap.org/api/0.6/map.json?bbox=4.5415,7.7398,4.5505,7.7485").then(x=>{if(!x.ok)throw new Error();return x.json()}).catch(e=>{roadData=undefined;throw e});
 const els:any[]=(await roadData).elements;
 const ways=els.filter(e=>e.type==="way"&&e.tags?.highway&&!/motorway|trunk|primary|secondary/.test(e.tags.highway));
 const used=new Set(ways.flatMap(w=>w.nodes));
 const nodes=els.filter(e=>e.type==="node"&&used.has(e.id)).map(e=>({id:"o"+e.id,lat:e.lat as number,lng:e.lon as number,verified:true}));
 if(!nodes.length)return null;
 const links=ways.flatMap(w=>w.nodes.slice(1).map((n:number,i:number)=>({from:"o"+w.nodes[i],to:"o"+n,walkable:true})));
 const joins=[a,b].map(p=>({from:p.id,to:nodes.reduce((m,n)=>meters(p,n)<meters(p,m)?n:m).id,walkable:true}));
 return route(a.id,b.id,[a,b,...nodes],[...links,...joins]);
}

function useStored<T>(key:string,init:T){
     const [v,set]=useState(init);
 useEffect(()=>{try{const s=localStorage.getItem(key);if(s)set(JSON.parse(s))}catch{}},[key]);
 return [v,(n:T)=>{set(n);try{localStorage.setItem(key,JSON.stringify(n))}catch{}}] as const;
}
export default function Page(){
 const [view="home",id]=useParams<{slug:string[]}>().slug,router=useRouter();
       const [from,setFrom]=useStored("from",""),[to,setTo]=useStored("to","");
 const [saved,setSaved]=useStored<string[]>("saved",[]),[speed,setSpeed]=useStored("speed",4.5),[dark,setDark]=useStored("dark",false);
       const [q,setQ]=useState(""),[cat,setCat]=useState("All"),[me,setMe]=useState<[number,number]>(),[msg,setMsg]=useState("");
 useEffect(()=>{document.documentElement.classList.toggle("dark",dark)},[dark]);
      const [follow,setFollow]=useState(false);

 useEffect(()=>{if(!follow)return;
  if(!navigator.geolocation){setMsg("Location isn't available.");setFollow(false);return}
  const w=navigator.geolocation.watchPosition(g=>{setMe([g.coords.latitude,g.coords.longitude]);setMsg("Accuracy about "+Math.round(g.coords.accuracy)+" m")},
   e=>{setMsg("Couldn't get GPS. Check location permission.");if(e.code===1)setFollow(false)},{enableHighAccuracy:true,maximumAge:1000});
  return()=>navigator.geolocation.clearWatch(w)},[follow]);
       const followButton=<button className="btn" onClick={()=>setFollow(!follow)}>{follow?"Stop following":"Follow me"}</button>;
 const pick=useCallback((x:string)=>router.push("/locations/"+x),[router]);
         const own=useMemo(()=>view==="directions"?route(from,to):null,[view,from,to]);
 const [road,setRoad]=useState<{key:string;meters:number;path:{id:string;lat:number;lng:number;verified:boolean}[]}>(),[note,setNote]=useState("");
 const key=from+">"+to;
 useEffect(()=>{setNote("");if(view!=="directions"||own||!from||!to||from===to)return;
  const a=places.find(p=>p.id===from),b=places.find(p=>p.id===to);
  if(!a||!b||!ok(a)||!ok(b)){setNote("One of these places has no position yet.");return}
  let off=false;setNote("Finding route…");
  const outside=()=>fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`)
  .then(x=>x.json()).then(j=>{if(off)return;const g=j.routes[0];
   setRoad({key,meters:Math.round(g.distance),path:g.geometry.coordinates.map((c:number[],i:number)=>({id:"s"+i,lat:c[1],lng:c[0],verified:true}))});setNote("")})
  .catch(()=>{if(!off)setNote("Couldn't get a route. Check your internet and try again.")});
  campusRoute(a,b).then(x=>{if(off)return;if(x){setRoad({key,meters:x.meters,path:x.path as {id:string;lat:number;lng:number;verified:boolean}[]});setNote("")}else outside()}).catch(()=>{if(!off)outside()});
  return()=>{off=true}},[view,from,to,own,key]);
 const r=own??(view==="directions"&&road?.key===key?road:null);


 const name=(x:string)=>places.find(p=>p.id===x)?.name??"Path junction";
 const go=(x:string)=>{setTo(x);router.push("/directions")};
 const detect=()=>{if(!navigator.geolocation)return setMsg("Location isn't available. Choose a starting point.");
  setMsg("Finding you…");

   navigator.geolocation.getCurrentPosition(g=>{const here={id:"",lat:g.coords.latitude,lng:g.coords.longitude,verified:true};setMe([here.lat,here.lng]);
   const near=places.filter(ok).map(p=>({p,d:meters(here,p)})).sort((a,b)=>a.d-b.d)[0];
   if(near&&near.d<150){setFrom(near.p.id);setMsg("Starting near "+near.p.name)}else setMsg("You're not near a mapped campus point. Choose a starting point.")},
  ()=>setMsg("Couldn't get your location. Choose a starting point."),{timeout:10000,enableHighAccuracy:true})};
    const select=(label:string,v:string,set:(x:string)=>void)=><label className="block">{label}<select value={v} onChange={e=>set(e.target.value)}><option value="">Choose a location</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>;
 const card=(p:Place)=><div key={p.id} className="card"><Link href={"/locations/"+p.id} className="font-semibold">{p.name}</Link><p className="text-sm opacity-70">{p.category}</p>
     <div className="mt-2 flex flex-wrap gap-3 text-sm"><button className="btn" onClick={()=>go(p.id)}>Get directions</button><button onClick={()=>setFrom(p.id)}>{from===p.id?"Starting here":"Start here"}</button><button onClick={()=>setSaved(saved.includes(p.id)?saved.filter(x=>x!==p.id):[...saved,p.id])}>{saved.includes(p.id)?"Remove saved":"Save"}</button></div></div>;
 const hits=places.filter(p=>(cat==="All"||p.category===cat)&&[p.name,p.category,...p.aliases].join(" ").toLowerCase().includes(q.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));
    const search=<><input aria-label="Search" placeholder="Search for a campus location…" value={q} onChange={e=>setQ(e.target.value)}/>
  <select aria-label="Category" value={cat} onChange={e=>setCat(e.target.value)}>{["All",...new Set(places.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}</select></>;
      const list=(l:Place[])=><div className="grid gap-3 sm:grid-cols-2">{l.length?l.map(card):<p>Nothing here yet.</p>}</div>;
 const photo=(f:string,alt:string)=><figure><img src={"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(f)+"?width=800"} alt={alt} loading="lazy" className="w-full rounded-xl" onError={e=>{e.currentTarget.parentElement!.hidden=true}}/><figcaption className="text-xs opacity-70">{alt}. <a className="underline" href={"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(f)}></a></figcaption></figure>;
      const place=places.find(p=>p.id===id);


 return <main className="mx-auto max-w-3xl space-y-4 p-4 pb-24">
  <header className="rounded-xl bg-[#08783D] p-4 text-white"> 
 <p className="text-xl font-bold">FUO Navigator</p></header>

  {view==="home"&&<><h1 className="text-3xl font-bold text-[#08783D]">Hello, welcome to FUO Campus!</h1><p>Your guide to finding your way around Fountain University, Osogbo.</p>{photo("Evening View from Fountain University, Osogbo.jpg","Evening view of campus")}{search}
   {q?list(hits):<><h2 className="font-semibold">Where are you?</h2><button className="btn" onClick={detect}>Detect my location</button><p>{msg}</p>{select("Starting point",from,setFrom)}
   <h2 className="font-semibold">Popular locations</h2>{list(places.filter(p=>["library","admission-office","adegunwa-hostel","mosque","old-gate","new-gate","sambo"].includes(p.id)))}
   <h2 className="font-semibold">Around campus</h2>{[["Buildings on Fountain University.jpg","Multipurpose hall"],["Locations on Fountain University 01.jpg","NASFAT Eti-Osa lecture hall"],["Locations on Fountain University 02.jpg","School of Postgraduate Studies"],["Facility on Fountain University.jpg","Digital Economy Centre"]].map(([f,a])=><div key={f}>{photo(f,a)}</div>)}</>}</>}
  {view==="map"&&<>{search}{followButton}<Map follow={follow} me={me} onPick={pick}/>
  <button className="btn" onClick={detect}>Show my location</button><p>{msg}</p>{!places.some(ok)&&<p>Campus pins appear once positions are surveyed and verified.</p>}{list(hits)}</>}
  {view==="directions"&&<>{select("From",from,setFrom)}{select("To",to,setTo)}<div className="flex gap-3"><button className="btn" onClick={()=>{setFrom(to);setTo(from)}}>Swap</button><button onClick={detect}>Detect my location</button><button onClick={()=>{setFrom("");setTo("")}}>Clear route</button></div><p>{msg}</p>
   {followButton}<Map follow={follow} me={me} path={r?.path} onPick={pick}/>
   {r?<div className="card"><b>{r.meters} m, about {Math.max(1,Math.ceil(r.meters/(speed*1000/60)))} min</b></div>:<p>{from&&to?note:"Choose a start and a destination."}</p>}</>}
  {view==="locations"&&(place?<>{(place as Place&{image?:string}).image&&photo((place as Place&{image?:string}).image!,place.name)}{card(place)}{!ok(place)&&<p>Map position not yet verified.</p>}</>:<>{search}{list(hits)}</>)}
  {view==="saved"&&list(places.filter(p=>saved.includes(p.id)))}
  {view==="settings"&&<><button className="btn" onClick={()=>setDark(!dark)}>{dark?"Light":"Dark"} mode</button><label className="block">Walking speed (km/h)<input type="number" min="2" max="7" step="0.5" value={speed} onChange={e=>setSpeed(Number(e.target.value)||4.5)}/></label><button onClick={()=>setSaved([])}>Clear saved places</button><p>Your location is used only when you ask. FUO Navigator 1.0.</p></>}
  <nav className="fixed inset-x-0 bottom-0 z-[1000] flex justify-around border-t bg-white py-4 text-xs text-stone-900">{["home","map","directions","locations","saved","settings"].map(v=><Link key={v} href={"/"+v} className={"capitalize "+(v===view?"font-bold text-[#08783D]":"")}>{v}</Link>)}</nav>
 </main>;
}





