"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import Map from "../../components/Map";
import data from "../../data/campus.json";
import {places,ok} from "../../lib/campus";
type T={id:string;lat:number;lng:number;verified:boolean};
type Saved={from:string;to:string;turns:T[]};
export default function Admin(){
 const [from,setFrom]=useState(""),[to,setTo]=useState(""),[turns,setTurns]=useState<T[]>([]),[paths,setPaths]=useState<Saved[]>([]),[msg,setMsg]=useState("");
 useEffect(()=>{try{setPaths(JSON.parse(localStorage.getItem("paths")??"[]"))}catch{}},[]);
 const keep=(p:Saved[])=>{setPaths(p);try{localStorage.setItem("paths",JSON.stringify(p))}catch{}};
 const tap=useCallback((lat:number,lng:number)=>setTurns(t=>[...t,{id:"t"+Date.now(),lat,lng,verified:true}]),[]);
 const none=useCallback(()=>{},[]);
 const a=places.find(p=>p.id===from),b=places.find(p=>p.id===to);
 const line=useMemo(()=>{const l=[a,...turns,b].filter(p=>p&&ok(p)) as T[];return l.length>1&&turns.length?l:undefined},[a,b,turns]);
 const save=()=>{if(!a||!b||a===b||!ok(a)||!ok(b))return setMsg("Choose two different places that have pins.");
  keep([...paths,{from,to,turns}]);setTurns([]);setMsg("Path saved. Draw another, or export.")};
 const file=()=>{const j=[...(data.junctions as T[])],e=[...(data.edges as {from:string;to:string;walkable:boolean}[])];
  paths.forEach(p=>{const ids=[p.from,...p.turns.map(t=>t.id),p.to];

   p.turns.forEach(t=>{if(!j.some(x=>x.id===t.id))j.push(t)});
   ids.slice(1).forEach((id,i)=>{if(!e.some(x=>x.from===ids[i]&&x.to===id))e.push({from:ids[i],to:id,walkable:true})})});
  return JSON.stringify({...data,junctions:j,edges:e},null,1)};
 const pick=(label:string,v:string,set:(x:string)=>void)=><label className="block">{label}<select value={v} onChange={x=>{set(x.target.value);setTurns([])}}><option value="">Choose a place</option>{places.filter(ok).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>;
 const name=(id:string)=>places.find(p=>p.id===id)?.name??id;
 return <main className="mx-auto max-w-3xl space-y-4 p-4 pb-24">
  <header className="rounded-xl bg-[#08783D] p-4 text-white"><p className="text-xl font-bold">FUO Navigatator</p></header>
  <h1 className="text-xl font-bold">Draw a path</h1>
  
  {pick("1. Start",from,setFrom)}{pick("2. End",to,setTo)}
  <p>3. Tap each turning on the map, in walking order. Turnings: {turns.length}</p>
  <Map path={line} onTap={tap} onPick={none}/>
  <div className="flex gap-3"><button className="btn" onClick={save}>4. Save path</button><button onClick={()=>setTurns(turns.slice(0,-1))}>Undo last turning</button></div>
  <p>{msg}</p>
  {paths.map((p,i)=><p key={i}>{name(p.from)} to {name(p.to)} <button className="underline" onClick={()=>keep(paths.filter((_,n)=>n!==i))}>Remove</button></p>)}
  <a className="btn" download="campus.json" href={"data:application/json,"+encodeURIComponent(file())}>5. Export campus.json</a>
  <button className="btn" onClick={()=>navigator.clipboard.writeText(file()).then(()=>setMsg("Copied"))}>Copy data</button>
 </main>;
}






