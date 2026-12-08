/* Hostage Rescue, VIP Assassination and Escape objectives for local GoldSrc BSPs. */
const ObjectiveMode=(()=>{
 'use strict';
 // Tuning: CT pickup reach (game units), max hostages per CT (1-4), T hold time before flanking.
 const HOSTAGE_PICKUP_RADIUS=1.75,MAX_HOSTAGES_PER_CT=4,RUSH_AFTER_SECONDS=35;
 const FOLLOW_OFFSETS=[[-.42,-.82],[.42,-.82],[-.55,-1.55],[.55,-1.55]];
 const human={get team(){return playerTeam},get dead(){return P.hp<=0},get pos(){return P.pos}};
 let data=null,mode='elimination',hostages=[],vip=null,group=null,roundEnded=false,initialCT=0,lastUse=-10;
 const alive=a=>!!a&&(a===human?P.hp>0:!a.dead&&a.hp>0);
 const pos=a=>a===human?P.pos:a.g.position;
 const active=()=>['hostage','vip','escape'].includes(mode);
 const hammer=p=>BSP.toHammer(data.col.T,p.toArray());
 const inside=(zones,p)=>!!data&&zones.some(z=>LocalBSP.inSite(z,hammer(p)));
 const center=z=>V(...BSP.toGame(data.col.T,z.mins.map((n,i)=>(n+z.maxs[i])*.5+z.origin[i])));
 const zoneGoal=(zones,actor=null)=>{if(!zones.length)return null;const zone=actor?zones.slice().sort((a,b)=>pos(actor).distanceToSquared(center(a))-pos(actor).distanceToSquared(center(b)))[0]:zones[0];const mid=center(zone),nodes=data.graph?.nodes?.filter(n=>n.edges?.length&&LocalBSP.inSite(zone,n.h))||[];if(nodes.length){nodes.sort((a,b)=>V(...a.pos).distanceToSquared(mid)-V(...b.pos).distanceToSquared(mid));const slot=nodes[(actor?.teamIndex||0)%Math.min(6,nodes.length)];return V(...slot.pos)}return mid};
 // Snap hostage feet cleanly onto the BSP floor (hull center minus 36 Hammer units).
 function groundY(p){
  if(!data?.col)return p.y;
  const k=data.col.T.k||.02,footOffset=36*k;
  const h=BSP.toHammer(data.col.T,[p.x,p.y+footOffset,p.z]);
  const floor=typeof LocalBSPNav!=='undefined'&&LocalBSPNav.floorAt?LocalBSPNav.floorAt(data.col,[h[0],h[1],h[2]+18],140):null;
  if(floor)return BSP.toGame(data.col.T,floor)[1]-footOffset;
  return p.y-footOffset;
 }
 function followingList(actor){return hostages.filter(h=>!h.dead&&!h.rescued&&h.following===actor);}
 // Choose only collision-validated, team-usable GRAPH nodes for local patrols.
 function patrolNodes(team,anchor,minRange,maxRange){
  const nodes=data?.graph?.nodes||[];
  return nodes.filter(n=>{
   const flags=n.teamFlags??n.flags??0;
   if(n.valid===false||!n.edges?.length||n.ladder||n.water)return false;
   if(team==='CT'&&(flags&(1<<29))||team==='T'&&(flags&(1<<30)))return false;
   const p=V(...n.pos),d=p.distanceTo(anchor);
   return d>=minRange&&d<=maxRange;
  }).map(n=>({node:n,pos:V(...n.pos),angle:Math.atan2(n.pos[2]-anchor.z,n.pos[0]-anchor.x)})).sort((a,b)=>a.angle-b.angle);
 }
 // Patrol routes cycle through real waypoints. At each stop bots pause and scan
 // four directions before moving to the next point instead of camping forever.
 function patrolOrder(bot,key,anchor,team,minRange,maxRange,modeName){
  const now=performance.now()/1000,p=pos(bot);let state=bot[key];
  if(state?.pos&&p.distanceTo(state.pos)<=1.3){
   if(state.pauseUntil==null){state.pauseAt=now;state.pauseUntil=now+1.65+((bot.teamIndex||0)%4)*.12;state.scanYaw=bot.g.rotation.y||0;}
   if(now<state.pauseUntil){
    const sector=Math.floor((now-state.pauseAt)/.4)%4,target=state.scanYaw+[0,.95,-.95,Math.PI][sector];
    const delta=Math.atan2(Math.sin(target-bot.g.rotation.y),Math.cos(target-bot.g.rotation.y));
    bot.g.rotation.y+=Math.max(-.08,Math.min(.08,delta));
    return {pos:p.clone(),radius:.3,hold:true,mode:'defend'};
   }
   state=null;bot[key]=null;
  }
  if(state?.pos&&now<state.until)return {pos:state.pos,radius:1.05,force:true,mode:modeName};
  const candidates=patrolNodes(team,anchor,minRange,maxRange);
  if(candidates.length){
   const next=(bot[key+'Index']||0);bot[key+'Index']=next+1;
   const choice=candidates[(next+(bot.teamIndex||0)*2)%candidates.length];
   state=bot[key]={pos:choice.pos,until:now+14,pauseUntil:null};
   return {pos:state.pos,radius:1.05,force:true,mode:modeName};
  }
  // Keep a bounded fallback if a custom graph has no patrol node near the anchor.
  const index=(bot[key+'Index']||0);bot[key+'Index']=index+1;
  const angle=(bot.teamIndex||0)*1.7+index*1.9,rad=(minRange+maxRange)*.5;
  const target=anchor.clone().add(V(Math.cos(angle)*rad,0,Math.sin(angle)*rad));
  bot[key]={pos:target,until:now+10,pauseUntil:null};
  return {pos:target,radius:1.2,force:true,mode:modeName};
 }
 function dispose(){
  if(group){group.traverse(o=>{
   // MDL textures belong to the map decoder. Drop the reference before dispose.
   if(o.userData?.keepMap&&o.material&&!Array.isArray(o.material))o.material.map=null;
   if(o.geometry)o.geometry.dispose();
   if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}
  });group.parent?.remove(group);group=null;}
  hostages=[];vip=null;
 }
 // Yellow boxes only if the map did not ship the hostage mdl.
 function yawOf(angles){
  const parts=String(angles??'0').trim().split(/\s+/).map(Number);
  const deg=parts.length>1&&Number.isFinite(parts[1])?parts[1]:Number.isFinite(parts[0])?parts[0]:0;
  return deg*Math.PI/180;
 }
 function hostageParts(h){
  const models=data?.media?.models;if(!models)return null;
  const key=String(h.model||'models/scientist.mdl').replaceAll('\\','/').toLowerCase();
  const model=models.get(key);
  return Array.isArray(model)&&model.length&&model[0].positions?model:null;
 }
 function mdlHostage(parts){
  const g=new THREE.Group(),visual=new THREE.Group();
  g.userData.mdlHostage=true;g.userData.visual=visual;g.add(visual);
  for(const part of parts){
   const mesh=BSPVisuals.mesh(part);
   mesh.matrixAutoUpdate=true;mesh.frustumCulled=false;mesh.userData.keepMap=true;visual.add(mesh);
  }
  visual.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(visual);
  if(Number.isFinite(box.min.y))visual.position.y=-box.min.y;
  visual.userData.baseY=visual.position.y;
  return g;
 }
 function personMesh(color=0xd7b84a,variant=0){
  const g=new THREE.Group(),visual=new THREE.Group();
  g.userData.visual=visual;g.add(visual);
  const skin=new THREE.MeshStandardMaterial({color:0xc4a07a,roughness:.95});
  const shirt=new THREE.MeshStandardMaterial({color,roughness:.9});
  const pants=new THREE.MeshStandardMaterial({color:variant%2?0x3a4550:0x2e3842,roughness:.95});
  const shoes=new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:1});
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.36,.5,.22),shirt);torso.position.y=.78;visual.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),skin);head.position.y=1.14;visual.add(head);
  const limbs={legs:[],arms:[]};
  for(const x of [-.11,.11]){
   const legPivot=new THREE.Group();legPivot.position.set(x,.52,0);
   const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.44,.13),pants);leg.position.set(0,-.22,0);legPivot.add(leg);
   const foot=new THREE.Mesh(new THREE.BoxGeometry(.13,.08,.18),shoes);foot.position.set(0,-.48,.02);legPivot.add(foot);
   visual.add(legPivot);limbs.legs.push(legPivot);
   const armPivot=new THREE.Group();armPivot.position.set(x*2.05,.98,0);
   const arm=new THREE.Mesh(new THREE.BoxGeometry(.1,.4,.12),shirt);arm.position.set(0,-.18,0);armPivot.add(arm);
   visual.add(armPivot);limbs.arms.push(armPivot);
  }
  visual.userData.baseY=0;
  g.userData.limbs=limbs;g.userData.materials=[skin,shirt,pants,shoes];return g;
 }
 function addHostageHitbox(h){
  const box=new THREE.Mesh(new THREE.BoxGeometry(.48,1.52,.48),new THREE.MeshBasicMaterial({visible:false}));
  box.position.set(0,.76,0);box.visible=false;box.userData={hostage:h};
  h.mesh.add(box);h.hitbox=box;
 }
 function animateHostageWalk(h,speed,dt){
  const visual=h.mesh.userData.visual;if(!visual)return;
  if(h.dead)return;
  const moving=speed>.08;
  if(moving){
   h.walkPhase=(h.walkPhase||0)+Math.min(dt,.05)*Math.min(12,speed*3.2);
   const swing=Math.sin(h.walkPhase),bob=Math.abs(swing)*.032;
   visual.position.y=(visual.userData.baseY||0)+bob;
   if(h.mesh.userData.limbs){
    const {legs,arms}=h.mesh.userData.limbs;
    legs[0].rotation.x=swing*.58;legs[1].rotation.x=-swing*.58;
    arms[0].rotation.x=-swing*.42;arms[1].rotation.x=swing*.42;
   }else{
    visual.rotation.z=swing*.045;
   }
  }else{
   visual.position.y+=(visual.userData.baseY||0-visual.position.y)*Math.min(1,dt*10);
   visual.rotation.z*=(1-Math.min(1,dt*10));
   if(h.mesh.userData.limbs){
    const {legs,arms}=h.mesh.userData.limbs;
    for(const l of legs)l.rotation.x*=(1-Math.min(1,dt*10));
    for(const a of arms)a.rotation.x*=(1-Math.min(1,dt*10));
   }
  }
 }
 function prepare(mapData){
  dispose();data=mapData||null;mode=data?.mode||'elimination';roundEnded=false;
  if(!active()||!S)return;
  group=new THREE.Group();group.name='objective-actors';S.add(group);
  if(mode==='hostage'){
   // Box coats are only the fallback when scientist.mdl is not in the map.
   const coats=[0xd7b84a,0xe2c35a,0xc9a83e,0xf0d06a];
   hostages=(data.objectives?.hostages||[]).map((h,i)=>{
    const parts=hostageParts(h);
    const mesh=parts?mdlHostage(parts):personMesh(coats[i%coats.length],i);
    const spawnPos=V(...h.position);spawnPos.y=groundY(spawnPos);
    mesh.position.copy(spawnPos);mesh.rotation.y=yawOf(h.angles);group.add(mesh);
    const record={...h,spawnPos,mesh,following:null,rescued:false,dead:false,hp:100,walkPhase:0};
    addHostageHitbox(record);
    return record;
   });
   const mdlCount=hostages.filter(h=>h.mesh.userData.mdlHostage).length;
   console.info('[hostage] actors '+hostages.length+', mdl '+mdlCount+(mdlCount?'':' (yellow box fallback, scientist.mdl missing from the map)'));
  }
 }
 function roundStart(){
  roundEnded=false;lastUse=-10;
  if(!active())return;
  if(mode==='hostage'){
   for(const h of hostages){
    h.following=null;h.assignedTo=null;h.lockedOut=null;h.rescued=false;h.dead=false;h.touchedBonus=false;h.hp=100;h.walkPhase=0;
    h.mesh.visible=true;h.mesh.position.copy(h.spawnPos||V(...h.position));h.mesh.rotation.set(0,yawOf(h.angles),0);
    const visual=h.mesh.userData.visual;
    if(visual){visual.rotation.set(0,0,0);visual.position.y=visual.userData.baseY||0;}
    if(h.hitbox)h.hitbox.userData.hostage=h;
   }
  }
  P.isVIP=false;for(const b of bots){
   b.isVIP=false;b.hostageGuardPatrol=null;b.hostageAttackPatrol=null;
   b.hostageGuardPatrolIndex=0;b.hostageAttackPatrolIndex=0;
   b.laneBias=(((b.teamIndex||0)+round)%3)-1;
  }
  if(mode==='vip'){
   const start=data.objectives?.vipStart?.position;
   if(!start)return;
   const vipActor=playerTeam==='CT'?human:(bots.find(b=>b.team==='CT'&&!b.dead)||null);
   vip={actor:vipActor,position:V(...start),escaped:false,dead:!vipActor};
   if(vipActor===human){P.pos.copy(vip.position);if(window.bspCol)P.pos.y=BSP.snapSpawn(bspCol,P.pos.x,P.pos.z);P.vy=0;P.hp=100;}
   else if(vipActor?.g){vipActor.g.position.copy(vip.position);if(window.bspCol)vipActor.g.position.y=BSP.snapSpawn(bspCol,vipActor.g.position.x,vipActor.g.position.z);vipActor.g.rotation.y=0;}
   if(vipActor===human)P.isVIP=true;else if(vipActor)vipActor.isVIP=true;
  }else vip=null;
  initialCT=bots.filter(b=>b.team==='CT'&&!b.dead).length+(playerTeam==='CT'?1:0);
 }
 function nearestHostage(actor){
  if(followingList(actor).length>=MAX_HOSTAGES_PER_CT)return null;
  return hostages.filter(h=>!h.dead&&!h.rescued&&!h.following).map(h=>({h,d:Math.hypot(pos(actor).x-h.mesh.position.x,pos(actor).z-h.mesh.position.z)})).filter(x=>x.d<2.1).sort((a,b)=>a.d-b.d)[0]?.h||null;
 }
 function canUseNearby(){return active()&&mode==='hostage'&&playerTeam==='CT'&&P.hp>0&&!!nearestHostage(human);}
 function useNearby(){
  if(!active()||mode!=='hostage'||playerTeam!=='CT'||P.hp<=0||roundWait>0||typeof freezeLeft!=='undefined'&&freezeLeft>0)return false;
  const h=nearestHostage(human);if(!h)return false;
  h.following=human;h.assignedTo=null;
  let bonus='';
  if(!h.touchedBonus){h.touchedBonus=true;money=Math.min(16000,money+150);bonus=' (+$150)';if(typeof hud==='function')hud();}
  const count=followingList(human).length;
  say(`HOSTAGE FOLLOWING (${count}/${MAX_HOSTAGES_PER_CT})${bonus}`);return true;
 }
 function damageHostage(h,dmg,pt=null,byPlayer=true,attacker=null,weaponId='bullet'){
  if(!active()||mode!=='hostage'||!h||h.dead||h.rescued)return false;
  h.hp-=Math.max(1,dmg||0);
  if(byPlayer){hitT=.15;$('cross')?.classList.add('hit');}
  if(pt){
   const sprite=typeof GoldSrcSprites!=='undefined'&&GoldSrcSprites.play(S,'dead_blood',pt,{scale:.018,fps:24});
   if(!sprite&&typeof burst==='function')burst(pt,0x8d1215,3);
  }
  if(typeof snd==='function')snd(.2,.08,520);
  if(h.hp<=0&&!h.dead){
   h.dead=true;h.following=null;h.assignedTo=null;
   if(h.hitbox)h.hitbox.userData.hostage=null;
   const visual=h.mesh.userData.visual;
   if(visual){visual.rotation.set(-Math.PI*.5,0,0);visual.position.y=.14;}
   if(byPlayer){
    money=Math.max(0,money-1000);
    say('HOSTAGE KILLED! -$1000');
    if(typeof killFeed==='function')killFeed({team:'CT',name:'HOSTAGE'},false,null,weaponId||'bullet',true);
    if(typeof hud==='function')hud();
   }else if(attacker){
    if(typeof killFeed==='function')killFeed({team:'CT',name:'HOSTAGE'},false,attacker,weaponId||'bullet',false);
   }
  }
  return true;
 }
 function hitboxes(){
  if(!active()||mode!=='hostage')return [];
  return hostages.filter(h=>!h.dead&&!h.rescued&&h.hitbox).map(h=>h.hitbox);
 }
 function radar(){
  if(!active()||mode!=='hostage'||playerTeam!=='CT')return [];
  return hostages.filter(h=>!h.dead&&!h.rescued).map(h=>[h.mesh.position,h.following?'H*':'H']);
 }
 function followHostage(h,actor,slotIdx,dt){
  if(!h.following||!alive(h.following)||h.dead)return;
  const a=h.following,p=pos(a),angle=a===human?P.yaw:(a.g.rotation.y||0);
  const [sideOff,backOff]=FOLLOW_OFFSETS[slotIdx%FOLLOW_OFFSETS.length];
  const sinA=Math.sin(angle),cosA=Math.cos(angle);
  const tx=p.x+cosA*sideOff+sinA*backOff,tz=p.z-sinA*sideOff+cosA*backOff;
  const dx=tx-h.mesh.position.x,dz=tz-h.mesh.position.z,dist=Math.hypot(dx,dz);
  let speed=0;
  if(dist>.18){
   const maxStep=Math.min(dist,Math.max(2.6,dist*2.8)*Math.min(dt,.05));
   const ox=h.mesh.position.x,oz=h.mesh.position.z;
   const stepX=dx/dist*maxStep,stepZ=dz/dist*maxStep;
   if(data?.col&&typeof BSP!=='undefined'&&BSP.stepSlide){
    const k=data.col.T.k||.02,footOff=36*k;
    const fromH=BSP.toHammer(data.col.T,[ox,h.mesh.position.y+footOff,oz]);
    const toH=BSP.toHammer(data.col.T,[ox+stepX,h.mesh.position.y+footOff,oz+stepZ]);
    const slid=BSP.stepSlide(data.col,fromH,[toH[0]-fromH[0],toH[1]-fromH[1],0]);
    const nextG=BSP.toGame(data.col.T,slid);
    h.mesh.position.x=nextG[0];h.mesh.position.z=nextG[2];
   }else{
    h.mesh.position.x+=stepX;h.mesh.position.z+=stepZ;
   }
   speed=Math.hypot(h.mesh.position.x-ox,h.mesh.position.z-oz)/Math.max(dt,.001);
   if(speed>.05){
    const moveYaw=Math.atan2(h.mesh.position.x-ox,h.mesh.position.z-oz);
    const deltaYaw=Math.atan2(Math.sin(moveYaw-h.mesh.rotation.y),Math.cos(moveYaw-h.mesh.rotation.y));
    h.mesh.rotation.y+=deltaYaw*Math.min(1,dt*10);
   }
  }
  const targetY=groundY(V(h.mesh.position.x,p.y,h.mesh.position.z));
  h.mesh.position.y+=(targetY-h.mesh.position.y)*Math.min(1,dt*16);
  animateHostageWalk(h,speed,dt);
  const zones=data.objectives?.hostageRescueZones||[];
  const probePos=V(h.mesh.position.x,h.mesh.position.y+(data.col?36*(data.col.T.k||.02):0),h.mesh.position.z);
  if(inside(zones,probePos)){
   const rescuer=h.following;
   h.rescued=true;h.following=null;h.assignedTo=null;h.mesh.visible=false;
   if(h.hitbox)h.hitbox.userData.hostage=null;
   if(rescuer===human){money=Math.min(16000,money+1000);say('HOSTAGE RESCUED! +$1000');if(typeof hud==='function')hud();}
   else if(playerTeam==='CT'){say('HOSTAGE RESCUED BY TEAM');}
  }
 }
 function actorInZones(actor,zones){return alive(actor)&&inside(zones,pos(actor));}
 function update(dt){
  if(!active()||roundEnded||roundWait>0)return;
  if(mode==='hostage'){
   const slotMap=new Map();
   for(const h of hostages){
    if(h.dead||h.rescued)continue;
    if(h.following&&!alive(h.following))h.following=null;
    if(h.following){
     const slot=slotMap.get(h.following)||0;slotMap.set(h.following,slot+1);
     followHostage(h,h.following,slot,dt);
    }else if(h.mesh.visible){
     animateHostageWalk(h,0,dt);
     // A CT bot can collect 1-4 unclaimed hostages when it reaches them.
     const bot=bots.filter(b=>b.team==='CT'&&!b.dead&&followingList(b).length<MAX_HOSTAGES_PER_CT)
      .find(b=>Math.hypot(b.g.position.x-h.mesh.position.x,b.g.position.z-h.mesh.position.z)<HOSTAGE_PICKUP_RADIUS&&Math.abs(b.g.position.y-h.mesh.position.y)<1.8);
     if(bot){h.following=bot;h.assignedTo=null;}
    }
   }
   const aliveH=hostages.filter(h=>!h.dead),rescued=aliveH.filter(h=>h.rescued).length;
   if(rescued>0&&rescued===aliveH.length)finish('CT','HOSTAGES RESCUED');
  }else if(mode==='vip'&&vip){
   if(!alive(vip.actor)){vip.dead=true;finish('T','VIP ELIMINATED');return;}
   const zones=data.objectives?.vipSafetyZones||[];
   if(actorInZones(vip.actor,zones)){vip.escaped=true;finish('CT','VIP ESCAPED');return;}
  }else if(mode==='escape'){
   const zones=data.objectives?.escapeZones||[],living=bots.filter(b=>b.team==='CT'&&!b.dead);
   const escaped=living.filter(b=>actorInZones(b,zones)).length+(playerTeam==='CT'&&actorInZones(human,zones)?1:0);
   const total=living.length+(playerTeam==='CT'&&P.hp>0?1:0);
   if(total>0&&escaped>=Math.max(1,Math.ceil(initialCT*.5)))finish('CT','CT ESCAPED');
  }
 }
 function botGoal(bot){
  if(!active()||roundEnded||roundWait>0||!bot||bot.dead)return null;
  if(mode==='vip'&&vip){
   if(bot===vip.actor)return {pos:zoneGoal(data.objectives?.vipSafetyZones||[],bot)||vip.position,radius:1.25,force:true,urgent:true,mode:'vip-escape'};
   if(bot.team==='CT'&&vip.actor&&alive(vip.actor)&&vip.actor!==human)return {pos:pos(vip.actor),radius:3.5,mode:'vip-escort'};
  }
  if(mode==='hostage'){
   const free=hostages.filter(h=>!h.dead&&!h.rescued&&!h.following);
   const live=hostages.filter(h=>!h.dead&&!h.rescued);
   if(!live.length)return null;
   const hostageGoalPos=h=>V(h.mesh.position.x,h.mesh.position.y+(data.col?36*(data.col.T.k||.02):0),h.mesh.position.z);
   if(bot.team==='CT'){
    const tnow=performance.now()/1000;
    // Release hostages whose assigned CT cannot make route progress.
    for(const h of free){
     if(!h.assignedTo)continue;
     const who=h.assignedTo,stalled=tnow-(h.assignedAt||0)>7&&!(who.localRoute?.points?.length);
     if(!alive(who)||stalled){h.assignedTo=null;if(stalled&&alive(who))h.lockedOut=who;}
    }
    const carried=followingList(bot);
    if(carried.length){
     // If carrying <4 hostages and another free hostage is right nearby, grab it too!
     if(carried.length<MAX_HOSTAGES_PER_CT&&free.length){
      const nearby=free.map(h=>({h,p:hostageGoalPos(h),d:pos(bot).distanceTo(hostageGoalPos(h))})).filter(x=>x.d<5.5).sort((a,b)=>a.d-b.d)[0];
      if(nearby)return {pos:nearby.p,radius:.9,force:true,urgent:true,mode:'hostage-collect'};
     }
     return {pos:zoneGoal(data.objectives?.hostageRescueZones||[],bot)||hostageGoalPos(carried[0]),radius:1.2,force:true,urgent:true,mode:'hostage-rescue'};
    }
    const assigned=free.find(h=>h.assignedTo===bot);
    if(assigned)return {pos:hostageGoalPos(assigned),radius:.9,force:true,urgent:true,mode:'hostage-collect'};
    const available=free.filter(h=>!h.assignedTo&&h.lockedOut!==bot);
    if(available.length){
     available.sort((a,b)=>pos(bot).distanceToSquared(hostageGoalPos(a))-pos(bot).distanceToSquared(hostageGoalPos(b)));
     const pick=available[0];pick.assignedTo=bot;pick.assignedAt=tnow;
     return {pos:hostageGoalPos(pick),radius:.9,force:true,urgent:true,mode:'hostage-collect'};
    }
    // Unassigned CTs push toward hostages or escort teammates carrying hostages.
    if(free.length){
     const pick=free[(bot.teamIndex||0)%free.length];
     return {pos:hostageGoalPos(pick),radius:1.6,force:true,mode:'hostage-collect'};
    }
    const carrier=hostages.find(h=>!h.dead&&!h.rescued&&h.following);
    if(carrier)return {pos:pos(carrier.following),radius:2.8,mode:'hostage-support'};
    const zone=zoneGoal(data.objectives?.hostageRescueZones||[],bot);
    if(zone)return {pos:zone,radius:1.4,mode:'hostage-support'};
   }
   // CS 1.6 YaPB-style T split: ~20% guard hostages, ~40% contest mid-map/chokes, ~40% flank/roam.
   if(bot.team==='T'&&live.length){
    if(bot.visibleEnemy)return null; // combat AI handles visible enemies
    const idx=bot.teamIndex||0;
    if(bot.lastSeen?.pos&&performance.now()/1000-bot.lastSeen.t<4.0)
     return {pos:bot.lastSeen.pos,radius:1.8,force:true,mode:'hunt-last-seen'};
    const role=idx%5;
    if(role===0){
     const h=live[Math.floor(idx/5)%live.length];
     return patrolOrder(bot,'hostageGuardPatrol',hostageGoalPos(h),'T',2.0,5.5,'defend');
    }
    const ctSpawns=data.col?.spawnTeams?.CT||[];
    if((role===1||role===2)&&ctSpawns.length){
     const hPos=hostageGoalPos(live[idx%live.length]);
     const ctPos=V(...BSP.toGame(data.col.T,ctSpawns[idx%ctSpawns.length]));
     // Mid-map choke point between hostages and CT spawn, offset laterally by bot lane.
     const mid=hPos.clone().lerp(ctPos,.48);
     return patrolOrder(bot,'hostageAttackPatrol',mid,'T',3.5,10.5,'advance');
    }
    if(ctSpawns.length){
     const spawn=ctSpawns[(idx+Math.floor(idx/3))%ctSpawns.length];
     const anchor=V(...BSP.toGame(data.col.T,spawn));
     return patrolOrder(bot,'hostageAttackPatrol',anchor,'T',3.0,9.5,'advance');
    }
    const zones=data.objectives?.hostageRescueZones||[];
    const intercept=zoneGoal(zones,bot);
    if(intercept)return {pos:intercept,radius:2.2,force:true,mode:'deny-rescue'};
   }
  }
  if(mode==='escape'&&bot.team==='CT')return {pos:zoneGoal(data.objectives?.escapeZones||[],bot)||pos(bot),radius:1.2,force:true,urgent:true,mode:'escape-zone'};
  return null;
 }
 function finish(winner,reason){
  if(roundEnded||!['CT','T'].includes(winner))return false;
  roundEnded=true;Phase10.roundEnd(winner,null,false,reason);roundWait=3;return true;
 }
 function checkTimeout(){
  if(!active()||roundEnded||roundTime>0||roundWait>0)return false;
  if(mode==='vip'&&vip?.escaped)return finish('CT','VIP ESCAPED');
  return finish('T',mode==='hostage'?'HOSTAGE TIME EXPIRED':mode==='vip'?'VIP TIME EXPIRED':'ESCAPE TIME EXPIRED');
 }
 function hud(){
  if(!$('modeStatus')||!active())return;
  if(mode==='hostage'){
   const aliveH=hostages.filter(h=>!h.dead),rescued=aliveH.filter(h=>h.rescued).length,total=aliveH.length;
   $('modeStatus').textContent=total>0?`HOSTAGES RESCUED ${rescued}/${total} · ${playerTeam==='CT'?'E / TAKE HOSTAGE (MAX 4)':'PROTECT HOSTAGES'}`:'ALL HOSTAGES DEAD · ELIMINATE ENEMY';
  }else if(mode==='vip')$('modeStatus').textContent=vip?.escaped?'VIP ESCAPED':vip?.dead?'VIP ELIMINATED':vip?.actor===human?'YOU ARE THE VIP · REACH THE ESCAPE ZONE':'PROTECT THE VIP';
  else $('modeStatus').textContent='ESCAPE · CT REACH THE ESCAPE ZONE';
 }
 function state(){return {mode,active:active(),hostages:hostages.map(h=>({rescued:h.rescued,dead:!!h.dead,hp:h.hp,following:h.following===human?'player':h.following?.botId||null})),vip:vip?{actor:vip.actor===human?'player':vip.actor?.botId||null,escaped:vip.escaped,dead:vip.dead}:null,roundEnded};}
 return {active,prepare,roundStart,update,useNearby,canUseNearby,damageHostage,hitboxes,radar,botGoal,hud,checkTimeout,state,isVIP:a=>!!vip&&vip.actor===a};
})();

window.ObjectiveMode=ObjectiveMode;
