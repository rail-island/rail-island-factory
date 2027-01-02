// Remaining freight body families from the native XML profiles.
import { MeshBuilder } from './meshBuilder.ts';
import { WAGON_PALETTE, Wagon } from './wagonParts.ts';
import { drawGearLod, freightWagonLod, openBoxPart, roofBoxPart, wagonAxles, wagonBogies, wagonBox } from './lodSteam.ts';
import type { LodPart } from './lodKit.ts';
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from './loadKit.ts';
import { WAGON_CATALOG } from './wagons.ts';
import { numberLines } from './freightWagonParts.ts';
import type { ProceduralDesign } from './design.ts';
import { COVERED_WAGON_PARAMS, LEGACY_COVERED_WAGON_GAME, coveredWagon, coveredWagonLod } from './coveredWagon.ts';
/** The covered freight wagon has its own module. */
export { coveredWagon, coveredWagonLod };
import { heavyWagon, heavyWagonLod } from './uaaiLowLoader.ts';
/** The ten-axle low loader too. */
export { heavyWagon, heavyWagonLod };
const palette={body:{color:'#934b34'},rib:{color:'#ad6044'},roof:{color:'#665b53'},cream:{color:'#dddcc7'},frame:{color:'#292a29'},ink:{color:'#e4dec8'},glass:{color:'#647a81',glass:true}};
function chassis(c:Wagon,length:number,axles:number[],bogies=false):void {
 const m=c.m;
 m.scope('underframe',()=>{c.box('frame',.5,length-.5,.78,1.1,-1.3,1.3);for(const x of axles){if(bogies)c.freightBogie(x,1.9);else{c.wheelset(c.X(x),.46);m.axleAt(c.X(x),.46*Math.cos(Math.PI/24));}}});
 for(const s of [-1,1])m.scope(s>0?'front gear':'rear gear',()=>c.drawGear(s,s>0?length:0,s>0?length-.45:.45,s>0?length-.5:.5,.8,1.1,1.4,'frame'));
}
export function vteWagon():MeshBuilder {
 const c=new Wagon({...palette,...LOAD_PALETTE},4.9),m=c.m;chassis(c,9.8,[1.95,7.85]);
 m.scope('open body',()=>{
  c.box('body',.6,9.2,1.1,1.2,-1.4,1.4);
  for(const s of [-1,1]){
   c.sideBox('body',s,.6,9.2,1.2,2.7,1.35,1.45);c.sideBox('rib',s,.6,9.2,2.7,2.8,1.33,1.5);
   for(let x=.6;x<=9.2;x+=1.1)c.sideBox('rib',s,x,x+.07,1.2,2.7,1.451,1.5);
   c.sideBox('rib',s,3.8,6.1,1.2,2.6,1.5,1.52);
   c.letters(s,1.53,1.4,numberLines('21 54 1500 001-1','CD',1.5,.09),'ink');
  }
  for(const x of [.6,9.1])c.box('body',x,x+.1,1.2,2.79,-1.34,1.34);
 });
 // the loads on the floor at 1.2 m (docs/models/loads.md): coal, iron ore, grain, stone or sand heaped over the sides in two mounds
 bulkLoads(m,[c.X(4.9),1.2,0],(mat)=>m.scope('heap',()=>c.heap(mat,.72,9.08,1.33,16,6,(x,z)=>2.66+.38*(.55+.45*Math.cos((x-.72)/8.36*4*Math.PI)**2)*(1-(z/1.33)**2)*Math.max(0,Math.min(1,(x-.72)/.25,(9.08-x)/.25,(1.33-Math.abs(z))/.15)))));
 return m;
}
// --- the distant models (lodSteam.ts) -------------------------------------------------

/** The chassis from afar: two bogies or two wheelsets, and the beams at both ends. */
function chassisLod(length:number,axles:number[],bogies=false):LodPart[] {
 const C=length/2;
 return [bogies?wagonBogies(C,axles.map(x=>[x,1.9] as const),.78):wagonAxles(C,axles,.78),drawGearLod(C,[[.45,.5],[length-.5,length-.45]],.8,1.1,1.4,'frame')];
}
/** The Vte from afar: the floor on its frame and the open body, seen into from above. */
export function vteWagonLod():MeshBuilder {
 return freightWagonLod({
  shells:[wagonBox(4.9,.6,9.2,[[.78,1.45],[1.2,1.45]],[[.78,1.1,'frame'],[1.1,1.2,'body']],{roof:'body'})],
  palette:{...WAGON_PALETTE,...palette,...LOAD_PALETTE},
  parts:[openBoxPart(4.9,'body',.6,9.2,1.45,1.2,2.8,.1),...chassisLod(9.8,[1.95,7.85]),
   // the heaps over the sides, hidden load parts (docs/models/loads.md)
   ...BULK_LOOKS.map((look)=>loadLodPart(look.commodities,1.2,roofBoxPart(4.9,look.mat,.75,9.05,1.3,.6,2.7,3.0)))],
 });
}

export const WAGON_EXTRAS:ProceduralDesign[]=[
 {id:'veh-legacy-covered-wagon',game:LEGACY_COVERED_WAGON_GAME,title:'Covered Freight Wagon',build:coveredWagon,buildLod:coveredWagonLod,params:COVERED_WAGON_PARAMS,references:'legacy-covered-wagon'},
 {id:'veh-legacy-open-wagon',game:{ weight: 15, power: 0, maxspeed: 100, accel: null },title:'Vte Open Wagon',build:vteWagon,buildLod:vteWagonLod},
 {id:'veh-legacy-heavy-wagon',references:'legacy-heavy-wagon',game:{ weight: 49, power: 0, maxspeed: 90, accel: null },title:'Uaaikk Low Loader',build:heavyWagon,buildLod:heavyWagonLod},
].map(d=>({references:'remaining-wagons',...d,catalog:WAGON_CATALOG}));
