import {places,route} from "../../../lib/campus";
export function GET(req:Request){
   const q=new URL(req.url).searchParams,a=q.get("from")??"",b=q.get("to")??"";
 const known=(id:string)=>places.some(p=>p.id===id);
 
 if(!known(a)||!known(b))return Response.json({error:"Unknown location"},{status:400});
 const r=route(a,b);
 return r?Response.json(r):Response.json({error:"No verified walking route yet"},{status:404});
}
