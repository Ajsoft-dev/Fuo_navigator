import {places} from "../../../lib/campus";export const GET=()=>Response.json([...new Set(places.map(p=>p.category))]);
