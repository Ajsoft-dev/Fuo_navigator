"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import Map from "../../components/Map";
import data from "../../data/campus.json";
type P={id:string;name?:string;lat:number|null;lng:number|null;verified:boolean;[k:string]:unknown};
type D={locations:P[];junctions:P[];edges:{from:string;to:string;walkable:boolean;meters?:number}[]};
export default function Admin(){
 const [d,setD]=useState<D>(data as unknown as D),[sel,setSel]=useState(d.locations[0].id),[b,setB]=useState(""),[name,setName]=useState(""),[m,setM]=useState("");
 useEffect(()=>{try{const s=localStorage.getItem("draft");if(s)setD(JSON.parse(s))}catch{}},[]);
 const save=useCallback((f:(x:D)=>D)=>setD(o=>{const n=f(o);try{localStorage.setItem("draft",JSON.stringify(n))}catch{}return n}),[]);
 const place=useCallback((lat:number,lng:number)=>{const up=(p:P)=>p.id===sel?{...p,lat,lng,verified:false}:p;save(x=>({...x,locations:x.locations.map(up),junctions:x.junctions.map(up)}))},[sel,save]);
 const roads=async()=>{setM("Importing roads…");try{
  const res=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",body:new URLSearchParams({data:'[out:json][timeout:25];way["highway"]["highway"!~"trunk|primary|motorway"](around:450,7.743665,4.545993);(._;>;);out;'})});
  const j=await res.json() as {elements:{type:string;id:number;lat:number;lon:number;nodes:number[]}[]};
  const nodes=j.elements.filter(e=>e.type==="node").map(e=>({id:"o"+e.id,lat:e.lat,lng:e.lon,verified:true}));
  if(!nodes.length)throw 0;
  const links=j.elements.filter(e=>e.type==="way").flatMap(w=>w.nodes.slice(1).map((n,i)=>({from:"o"+w.nodes[i],to:"o"+n,walkable:true})));
  save(x=>({...x,junctions:[...x.junctions.filter(q=>!q.id.startsWith("o")),...nodes],edges:[...x.edges.filter(e=>!e.from.startsWith("o")&&!e.to.startsWith("o")),...links]}));
  setM("Roads imported. Now choose a place and tap it on the map.")}catch{setM("Import failed. Try again in a minute.")}};
 const pin=useCallback((lat:number,lng:number)=>{save(x=>{
  if(!x.locations.some(q=>q.id===sel))return x;
  const gap=(q:P)=>(q.lat!-lat)**2+(q.lng!-lng)**2;
  const near=x.junctions.filter(q=>q.id.startsWith("o")).sort((a,b)=>gap(a)-gap(b))[0];
  if(!near){setM("Import the roads first.");return x}
  setM("Saved and joined to the nearest road.");
  return {...x,locations:x.locations.map(q=>q.id===sel?{...q,lat,lng,verified:true}:q),edges:[...x.edges.filter(e=>!(e.from===sel&&e.to.startsWith("o"))),{from:sel,to:near.id,walkable:true}]}})},[sel,save]);
 const all=[...d.locations,...d.junctions],cur=all.find(p=>p.id===sel);
 const extra=useMemo(()=>[...d.locations,...d.junctions].filter(p=>p.lat!==null&&!p.id.startsWith("o")).map(p=>({lat:p.lat!,lng:p.lng!,label:p.name??p.id})),[d]);
 const patch=(c:object)=>{const up=(p:P)=>p.id===sel?{...p,...c}:p;save(x=>({...x,locations:x.locations.map(up),junctions:x.junctions.map(up)}))};
const [last,setLast]=useState("");
 useEffect(()=>{try{setLast(localStorage.getItem("last")??"")}catch{}},[]);
 const mark=(id:string)=>{setLast(id);try{localStorage.setItem("last",id)}catch{}};
 const walk=(isPlace:boolean)=>{setM("Getting GPS…");navigator.geolocation.getCurrentPosition(g=>{
  const acc=Math.round(g.coords.accuracy);if(acc>20)return setM("Not saved: accuracy is "+acc+" m. Wait and tap again.");
  const id=isPlace?sel:"j"+Date.now(),pos={lat:g.coords.latitude,lng:g.coords.longitude,verified:true};
  const up=(q:P)=>q.id===id?{...q,...pos}:q;
  save(x=>({locations:x.locations.map(up),junctions:isPlace?x.junctions.map(up):[...x.junctions,{id,...pos}],edges:last&&last!==id?[...x.edges,{from:last,to:id,walkable:true}]:x.edges}));
  mark(id);setM("Saved and joined. Accuracy "+acc+" m");
 },()=>setM("Couldn't get GPS"),{enableHighAccuracy:true,maximumAge:0,timeout:15000})};
 const opts=all.filter(p=>!p.id.startsWith("o")).map(p=><option key={p.id} value={p.id}>{p.name??p.id}</option>);
 const add=(junction:boolean)=>{const id=(junction?"j":"loc")+Date.now();const p={id,lat:null,lng:null,verified:false};
  if(junction)save(x=>({...x,junctions:[...x.junctions,p]}));else if(name)save(x=>({...x,locations:[...x.locations,{...p,name,category:"Academic",aliases:[]}]}));else return;setSel(id)};
 return <main className="mx-auto max-w-3xl space-y-3 p-4"><h1 className="text-2xl font-bold">Campus survey</h1>
  <select value={sel} onChange={e=>setSel(e.target.value)}>{opts}</select>
  <button className="btn" onClick={roads}>1. Import campus roads</button><p>2. Choose a place above, then tap it on the map.</p>
  <div className="card space-y-2"><p className="font-semibold">Quick walk</p>
   <button className="btn" onClick={()=>walk(false)}>Bend: save and join</button> <button className="btn" onClick={()=>walk(true)}>Selected place: save and join</button>
   <p>{last?"Next point joins to: "+(d.locations.find(q=>q.id===last)?.name??"last bend"):"Next point starts a new path"}</p>
   <button className="underline" onClick={()=>mark("")}>Start a new path</button> <button className="underline" onClick={()=>mark(sel)}>Continue from selected</button></div>
  <p>{cur?.lat??"No position"} {cur?.lng} {cur?.verified?"(verified)":"(unverified)"}</p>
  <button className="btn" onClick={()=>navigator.geolocation.getCurrentPosition(g=>{place(g.coords.latitude,g.coords.longitude);setM("Accuracy "+Math.round(g.coords.accuracy)+" m")},()=>setM("Couldn't get GPS"),{enableHighAccuracy:true})}>Use my GPS here</button> <button className="btn" disabled={cur?.lat==null} onClick={()=>patch({verified:!cur?.verified})}>Toggle verified</button><p>{m}</p>
  <Map extra={extra} onTap={pin} onPick={setSel}/>
  <button className="btn" onClick={()=>add(true)}>Add path point</button>
  <input placeholder="New location name" value={name} onChange={e=>setName(e.target.value)}/><button className="btn" onClick={()=>add(false)}>Add location</button>
  <label className="block">Connect selected to<select value={b} onChange={e=>setB(e.target.value)}><option value="">Choose a point</option>{opts}</select></label>
  <button className="btn" onClick={()=>b&&b!==sel&&save(x=>({...x,edges:[...x.edges,{from:sel,to:b,walkable:true}]}))}>Connect</button>
  {d.edges.filter(e=>!e.from.startsWith("o")&&!e.to.startsWith("o")).map((e,i)=><p key={i}>{e.from} to {e.to} <button className="underline" onClick={()=>save(x=>({...x,edges:x.edges.filter(q=>q!==e)}))}>Remove</button></p>)}
  <button className="btn" onClick={()=>navigator.clipboard.writeText(JSON.stringify(d,null,1)).then(()=>setM("Copied"))}>Copy data</button> <a className="btn" download="campus.json" href={"data:application/json,"+encodeURIComponent(JSON.stringify(d,null,1))}>Export campus.json</a>
  <label className="block">Import<input type="file" accept=".json" onChange={async e=>{try{const n=JSON.parse(await e.target.files![0].text());if(!Array.isArray(n.locations)||!Array.isArray(n.junctions)||!Array.isArray(n.edges))throw 0;save(()=>n)}catch{setM("Not a valid campus file")}}}/></label>
 </main>;
}
