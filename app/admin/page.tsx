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
 const all=[...d.locations,...d.junctions],cur=all.find(p=>p.id===sel);
 
 const extra=useMemo(()=>[...d.locations,...d.junctions].filter(p=>p.lat!==null).map(p=>({lat:p.lat!,lng:p.lng!,label:p.name??p.id})),[d]);
 
 const patch=(c:object)=>{const up=(p:P)=>p.id===sel?{...p,...c}:p;save(x=>({...x,locations:x.locations.map(up),junctions:x.junctions.map(up)}))};
 const opts=all.map(p=><option key={p.id} value={p.id}>{p.name??p.id}</option>);
 
 const add=(junction:boolean)=>{const id=(junction?"j":"loc")+Date.now();const p={id,lat:null,lng:null,verified:false};
  if(junction)save(x=>({...x,junctions:[...x.junctions,p]}));else if(name)save(x=>({...x,locations:[...x.locations,{...p,name,category:"Academic",aliases:[]}]}));else return;setSel(id)};
 return <main className="mx-auto max-w-3xl space-y-3 p-4"><h1 className="text-2xl font-bold">Campus survey</h1>
  <select value={sel} onChange={e=>setSel(e.target.value)}>{opts}</select>

  <p>{cur?.lat??"No position"} {cur?.lng} {cur?.verified?"(verified)":"(unverified)"}</p>
      <button className="btn" onClick={()=>navigator.geolocation.getCurrentPosition(g=>{place(g.coords.latitude,g.coords.longitude);setM("Accuracy "+Math.round(g.coords.accuracy)+" m")},()=>setM("Couldn't get GPS"),{enableHighAccuracy:true})}>Use my GPS here</button> <button className="btn" disabled={cur?.lat==null} onClick={()=>patch({verified:!cur?.verified})}>Toggle verified</button><p>{m}</p>
  <Map extra={extra} onTap={place} onPick={setSel}/>

  <button className="btn" onClick={()=>add(true)}>Add path point</button>
  <input placeholder="New location name" value={name} onChange={e=>setName(e.target.value)}/><button className="btn" onClick={()=>add(false)}>Add location</button>
  <label className="block">Connect selected to<select value={b} onChange={e=>setB(e.target.value)}><option value="">Choose a point</option>{opts}</select></label>
  <button className="btn" onClick={()=>b&&b!==sel&&save(x=>({...x,edges:[...x.edges,{from:sel,to:b,walkable:true}]}))}>Connect</button>
  {d.edges.map((e,i)=><p key={i}>{e.from} to {e.to} <button className="underline" onClick={()=>save(x=>({...x,edges:x.edges.filter((_,j)=>j!==i)}))}>Remove</button></p>)}
  <a className="btn" download="campus.json" href={"data:application/json,"+encodeURIComponent(JSON.stringify(d,null,1))}>Export campus.json</a>
  <label className="block">Import<input type="file" accept=".json" onChange={async e=>{try{const n=JSON.parse(await e.target.files![0].text());if(!Array.isArray(n.locations)||!Array.isArray(n.junctions)||!Array.isArray(n.edges))throw 0;save(()=>n)}catch{setM("Not a valid campus file")}}}/></label>
 </main>;
}
