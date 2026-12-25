import test from "node:test";import assert from "node:assert";
import {route} from "../lib/campus";
const p=(id:string)=>({id,lat:0,lng:0,verified:true});
test("shortest walkable path",()=>{const es=[{from:"a",to:"b",meters:5,walkable:true},{from:"b",to:"c",meters:5,walkable:true},{from:"a",to:"c",meters:1,walkable:false}];
 assert.equal(route("a","c",[p("a"),p("b"),p("c")],es)?.meters,10);assert.equal(route("a","c",[p("a"),p("c")],[]),null)});
