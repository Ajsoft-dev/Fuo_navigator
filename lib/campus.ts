import data from "../data/campus.json";
 export type Point={id:string;lat:number|null;lng:number|null;verified:boolean};
export type Place=Point&{name:string;category:string;aliases:string[]};

export type Edge={from:string;to:string;meters?:number;walkable:boolean};
export const places=data.locations as Place[];
export const points:Point[]=[...places,...(data.junctions as Point[])];
export const edges=data.edges as Edge[];
export const ok=(p?:Point)=>!!p&&p.verified&&p.lat!==null&&p.lng!==null;
export function meters(a:Point,b:Point){const r=Math.PI/180,x=Math.sin((b.lat!-a.lat!)*r/2)**2+Math.cos(a.lat!*r)*Math.cos(b.lat!*r)*Math.sin((b.lng!-a.lng!)*r/2)**2;return 12742000*Math.asin(Math.sqrt(x))}

/** Dijkstra over verified points and walkable edges.*/

export function route(from:string,to:string,ps=points,es=edges){
 const m=new Map(ps.filter(ok).map(p=>[p.id,p]));
 if(!m.has(from)||!m.has(to))return null;

 const dist=new Map([[from,0]]),prev=new Map<string,string>(),todo=new Set(m.keys());
 while(todo.size){
  let u="",best=Infinity;
  for(const k of todo){const d=dist.get(k)??Infinity;if(d<best){u=k;best=d}}
  if(!u||u===to)break;todo.delete(u);

  for(const e of es){if(!e.walkable)continue;
   const v=e.from===u?e.to:e.to===u?e.from:"";if(!todo.has(v))continue;
   const d=best+(e.meters??meters(m.get(u)!,m.get(v)!));
   if(d<(dist.get(v)??Infinity)){dist.set(v,d);prev.set(v,u)}}
 }

 if(!dist.has(to))return null;
 const path=[to];while(path[0]!==from)path.unshift(prev.get(path[0])!);
 return{meters:Math.round(dist.get(to)!),path:path.map(id=>m.get(id)!)};
}




