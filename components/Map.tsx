"use client";
import {useEffect,useRef,useState} from "react";
    import "leaflet/dist/leaflet.css";
import {places,ok,Point} from "../lib/campus";

    export default function Map({path,me,onPick,onTap,extra,follow}:{follow?:boolean;onTap?:(a:number,b:number)=>void;extra?:{lat:number;lng:number;label:string}[];path?:Point[];me?:[number,number];onPick:(id:string)=>void}){
 const live=useRef<{map:import("leaflet").Map;L:typeof import("leaflet");dot?:import("leaflet").CircleMarker}|null>(null),[ready,setReady]=useState(0);
 const el=useRef<HTMLDivElement>(null),view=useRef<[number,number,number]>([7.743665,4.545993,17]);
 useEffect(()=>{let map:import("leaflet").Map|undefined,dead=false;

  import("leaflet").then(L=>{if(dead||!el.current)return;
   map=L.map(el.current,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView([view.current[0],view.current[1]],view.current[2]);
   map.on("moveend",()=>{const c=map!.getCenter();view.current=[c.lat,c.lng,map!.getZoom()]});
   extra?.forEach(x=>L.circleMarker([x.lat,x.lng],{radius:6,color:"#d97706"}).bindTooltip(x.label).addTo(map!));
   L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(map);
   live.current={map,L};setReady(n=>n+1);

   const all:[number,number][]=[];
   places.filter(ok).forEach(p=>{all.push([p.lat!,p.lng!]);L.circleMarker([p.lat!,p.lng!],{radius:9,color:"#08783D"}).bindTooltip(p.name).on("click",()=>onPick(p.id)).addTo(map!)});
   if(path){const line=L.polyline(path.map(p=>[p.lat!,p.lng!] as [number,number]),{color:"#d97706",weight:6}).addTo(map);if(!onTap)map!.fitBounds(line.getBounds(),{animate:false})}
   else if(all.length&&!onTap)map.fitBounds(all,{maxZoom:18,animate:false});

   // For Survey: tap the map to read coordinates

   map.on("click",e=>onTap?onTap(e.latlng.lat,e.latlng.lng):L.popup().setLatLng(e.latlng).setContent(e.latlng.lat.toFixed(6)+", "+e.latlng.lng.toFixed(6)).openOn(map!));
  });
  return()=>{dead=true;live.current=null;map?.stop();map?.remove()}},[path,onPick,onTap,extra]);

 // Move the dot without rebuilding the map
 
 useEffect(()=>{const c=live.current;if(!c||!me)return;
  if(c.dot)c.dot.setLatLng(me);else c.dot=c.L.circleMarker(me,{radius:8,color:"#1d4ed8",fillOpacity:.8}).bindTooltip("You").addTo(c.map);
  if(follow)c.map.panTo(me,{animate:false});
 },[me,follow,ready]);
 return <div ref={el} className="h-[55vh] w-full rounded-xl z-0"/>;
}



