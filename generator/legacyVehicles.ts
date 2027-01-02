import { lodBox, lodLoft, lodCylinder } from './lodPrimitives.ts';
// Metre-scale replacements for the remaining hand-authored transport models.
import { MeshBuilder, ngon, type Ring } from './meshBuilder.ts';
import { beam, panel } from './towerParts.ts';
import type { ProceduralDesign } from './design.ts';
import { classicCabin, classicCabinLod } from './classicCabin.ts';
export { classicCabin, classicCabinLod };
const palette={ivory:{color:'#e5dfcc'},red:{color:'#ad4536'},glass:{color:'#283f4b',roughness:.15,glass:true},steel:{color:'#737e80',metallic:.6},dark:{color:'#22292d'},white:{color:'#eeeeea'},blue:{color:'#163858'},deck:{color:'#bd9a55'},hull:{color:'#183d36'},brass:{color:'#bca45c',metallic:.4}};
export function oceanLiner():MeshBuilder {
  const m=new MeshBuilder(palette);
  const plan=(length:number,width:number):Ring=>[[-length/2,0],[-length*.43,width*.42],[-length*.30,width/2],[length*.34,width/2],[length*.47,width*.24],[length/2,0],[length*.47,-width*.24],[length*.34,-width/2],[-length*.30,-width/2],[-length*.43,-width*.42]];
  m.scope('hull',()=>{m.loft('hull',plan(260,24),0,plan(269,28),15);m.prism('ivory',plan(269,28),15,16);m.cap('deck',plan(268,27),16.05);});
  m.scope('decks',()=>{for(let i=0;i<3;i++){
    const len=200-i*24,w=24-i*2,y=16.1+i*3.4;m.prism('white',plan(len,w),y,y+3);m.prism('deck',plan(len+1,w+1),y+3,y+3.2);
    for(const s of [-1,1])for(let x=-len*.30;x<len*.30;x+=3)m.box('glass',x,s*(w/2+.02),1.1,.03,y+.9,y+2);
  }});
  m.scope('funnels',()=>{for(const x of [-55,-18,19,56]){m.emit('smoke',[x,44,0],4);m.prism('red',ngon(20,4,0,x,0),26.1,41);m.prism('dark',ngon(20,4.1,0,x,0),41,44);for(const s of [-1,1])beam(m,'steel',[x,38,s*3.6],[x+8,26,s*10],.12);}});
  m.scope('fittings',()=>{
    for(const x of [-99,99]){beam(m,'brass',[x,16.1,0],[x,45,0],.45);beam(m,'brass',[x,38,-8],[x,38,8],.25);for(const s of [-1,1])beam(m,'steel',[x,43,0],[x-s*15,16,s*7],.09);}
    for(const s of [-1,1])for(let x=-65;x<=65;x+=13){m.loft('ivory',plan(9,2).map(([u,v])=>[u+x,v+s*10]),26.5,plan(10,2.4).map(([u,v])=>[u+x,v+s*10]),27.5);}
    for(const side of [0,2])for(let x=-98;x<99;x+=2)panel(m,'glass',side,x,11,.55,.55,13.9);
  });return m;
}
export const LEGACY_VEHICLES:ProceduralDesign[]=[
  {id:'veh-cabin-classic',game:{ weight: null, power: null, maxspeed: 22, accel: null, scale: 1.0582, ropeFrac: 0.8683, boardFrac: 0.0629, ropes: [{ kind: 'haul', zFrac: 0, dyFrac: 0 }], ropeway: 'circulating' },title:'Classic Cable Car Cabin',build:classicCabin,buildLod:classicCabinLod,references:'cabin-classic',catalog:{category:'Cable car',group:'cablecar',defaultScale:1,license:'CC0',author:'Rail Island',source:'Rail Island'}},
  {id:'veh-ocean-liner',game:{ weight: 400, power: 2400, maxspeed: 45, accel: 0.35, draftFrac: 0.16 },title:'Ocean Liner',build:oceanLiner,buildLod:oceanLinerLod,catalog:{category:'Ships',yaw:0,group:'ships',defaultScale:1,license:'CC0',author:'Rail Island',source:'Rail Island'}},
];

export function oceanLinerLod(): MeshBuilder {
  const m=new MeshBuilder(palette);
  const plan=(length:number,width:number):Ring=>[[-length/2,0],[-length*.35,width/2],[length*.35,width/2],[length/2,0],[length*.35,-width/2],[-length*.35,-width/2]];
  lodLoft(m,'hull',plan(260,24),0,plan(269,28),16);
  lodBox(m,'white',0,0,200,24,16,20);lodBox(m,'white',0,0,152,20,20,26.1);
  for(const x of [-55,-18,19,56])lodCylinder(m,'red',x,0,4,26.1,44,4);
  return m;
}
