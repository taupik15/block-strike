/* BLOCK STRIKE Tahap 9: real grenade physics/effects, crouch, weapon pickup,
 * shield, suppressors, night vision and adjustable touch controls.
 * Loaded after game-core and game-systems8 and before classic-ui.
 */
const Phase9=(()=>{
 'use strict';
 const silenced={usp:true,m4a1:true};
 const dropped=[],kitDrops=[],projectiles=[],smokeClouds=[],worldLoads={};
 let kitScan=0,weaponScan=0;
 const SIGHT_RADIUS=Grenade14D.TYPES.smoke.radius;
 const STORAGE='block-strike-tahap9-controls-v1';
 const PROFILE_KEY='block-strike-tahap9-profile-v1';
 const HUD_WIDGET_IDS=['chips','radar','hp','armor','ammo','economy','cross'];
 const controls=['fire','ads','jump','rel','swap','buybtn','grenadeBtn','grenadeTypeBtn','crouchBtn','walkBtn','pickupBtn','nvgBtn','radioBtn','scoreBtn','dropBtn','flashBtn','sprayBtn','teamBtn','settingsGameBtn','chips','radar','hp','armor','ammo','economy','cross'];
 const adsIcons={
  default:'<circle cx="12" cy="12" r="7.5"/><path d="M12 2.2v3.8m0 12v3.8M2.2 12H6m12 0h3.8"/><path d="M6.8 6.8l10.4 10.4" stroke-dasharray="2.2 2"/>',
  scope:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
  silencer:'<rect x="3" y="9.5" width="11.5" height="5" rx="1"/><path d="M14.5 10.5h6.5v3h-6.5"/><path d="M6 14.5l-1 4.5h3l1-4.5"/><path d="M17.5 7l2-2m-2 12l2 2"/>',
  burst:'<path d="M5 7h8l3 1.5L13 10H5zM5 11.5h10l3 1.5-3 1.5H5zM5 16h8l3 1.5L13 19H5z" fill="currentColor" fill-opacity="0.28"/><path d="M5 7h8l3 1.5L13 10H5zM5 11.5h10l3 1.5-3 1.5H5zM5 16h8l3 1.5L13 19H5z"/>',
  stab:'<path d="M4 20l5-5m0 0 9.5-9.5L20 4l-1.5 1.5L15 11l-3.5 1.5L9 15z" fill="currentColor" fill-opacity="0.25"/><path d="M4 20l5-5m0 0 9.5-9.5L20 4l-1.5 1.5L15 11l-3.5 1.5L9 15z"/><path d="M14 15.5l4.5 3.5M16.5 13l3.5 2.5"/>',
  shield:'<path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6l7-3z" fill="currentColor" fill-opacity="0.22"/><path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6l7-3z"/><rect x="8.5" y="7.5" width="7" height="2.4" rx="0.5"/>'
 };
 const icons={
  fire:'<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/><path d="M12 1.2v4.8m0 12v4.8M1.2 12H6m12 0h4.8"/>',
  ads:adsIcons.default,
  jump:'<circle cx="13.5" cy="4.2" r="2" fill="currentColor"/><path d="M6.5 9.2l4.2-2.2 3.8 2.2 3.6-1.2M11 7l-1 5 4.4 1.6-1 3.2M10 12l-3.5 2.5"/><ellipse cx="12" cy="20" rx="6.5" ry="1.6"/>',
  rel:'<path d="M19.5 11a7.6 7.6 0 1 0-2.1 6.3"/><path d="M19.8 5.2v5.8h-5.8"/><path d="M9.5 15.8V8.4h3.2a2.1 2.1 0 0 1 0 4.2H9.5m2.7 0 2.4 3.2" stroke-width="1.9"/>',
  swap:'<path d="M4 8h15l-3.8-3.8M19 8l-3.8 3.8M20 16H5l3.8-3.8M5 16l3.8 3.8"/>',
  buybtn:'<path d="M3 5.5h3l2.5 9.5h10l2.2-6.5H6.8"/><circle cx="9.5" cy="18.8" r="1.4" fill="currentColor"/><circle cx="17.2" cy="18.8" r="1.4" fill="currentColor"/><path d="M10.5 11h6.2M13.6 8.5v5"/>',
  grenadeBtn:'<rect x="7.5" y="7.5" width="9" height="12.5" rx="3.2" fill="currentColor" fill-opacity="0.22"/><rect x="7.5" y="7.5" width="9" height="12.5" rx="3.2"/><path d="M10 7.5V4h4.5l3.5 3.5M8 12h8M8 16h8"/>',
  grenadeTypeBtn:'<circle cx="9.5" cy="10" r="4.8" fill="currentColor" fill-opacity="0.18"/><circle cx="9.5" cy="10" r="4.8"/><circle cx="16.5" cy="15.5" r="3.8"/><path d="M7.5 3.5h4.5M17.5 10h2.8"/>',
  walkBtn:'<path d="M7.5 4.5h4.2l1.1 5.8 4.4 2.1c1 .5 1.8 1.5 1.8 2.6v1.8H5.5v-3.2c0-1 .5-1.9 1.2-2.5l.8-6.6z" fill="currentColor" fill-opacity="0.22"/><path d="M7.5 4.5h4.2l1.1 5.8 4.4 2.1c1 .5 1.8 1.5 1.8 2.6v1.8H5.5v-3.2c0-1 .5-1.9 1.2-2.5l.8-6.6z"/><path d="M4 20h16"/>',
  crouchBtn:'<circle cx="14.5" cy="5.5" r="2" fill="currentColor"/><path d="M12.5 9.2l3.2 1.6 4.3-.4M12.5 9.2l-2.8 4.4 4.5 1.4 1.4 3.8M9.7 13.6l-3.7 3.6h4.2"/><path d="M4.5 20h14"/>',
  pickupBtn:'<path d="M6.5 15.5V9.2a1.4 1.4 0 0 1 2.8 0v2.6V6.2a1.4 1.4 0 0 1 2.8 0v5.3V7a1.4 1.4 0 0 1 2.8 0v4.8V9.4a1.4 1.4 0 0 1 2.8 0v5.8c0 3.6-2.5 6.3-6.2 6.3H10c-2.2 0-3.5-1.5-3.5-6z" fill="currentColor" fill-opacity="0.18"/><path d="M6.5 15.5V9.2a1.4 1.4 0 0 1 2.8 0v2.6V6.2a1.4 1.4 0 0 1 2.8 0v5.3V7a1.4 1.4 0 0 1 2.8 0v4.8V9.4a1.4 1.4 0 0 1 2.8 0v5.8c0 3.6-2.5 6.3-6.2 6.3H10c-2.2 0-3.5-1.5-3.5-6z"/>',
  nvgBtn:'<rect x="2.8" y="9.5" width="7.2" height="8" rx="2" fill="currentColor" fill-opacity="0.22"/><rect x="14" y="9.5" width="7.2" height="8" rx="2" fill="currentColor" fill-opacity="0.22"/><rect x="2.8" y="9.5" width="7.2" height="8" rx="2"/><rect x="14" y="9.5" width="7.2" height="8" rx="2"/><path d="M10 12.8h4M5.5 9.5V6.8l3-1.8M18.5 9.5V6.8l-3-1.8"/>',
  radioBtn:'<rect x="7" y="8" width="10" height="12.5" rx="2" fill="currentColor" fill-opacity="0.22"/><rect x="7" y="8" width="10" height="12.5" rx="2"/><path d="M10 8V3.2M9.5 11.5h5M9.5 14.5h5M10.5 17.5h3"/>',
  scoreBtn:'<rect x="3.5" y="4.5" width="17" height="15" rx="1.5" fill="currentColor" fill-opacity="0.14"/><rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M7.5 16.5v-4.5M12 16.5v-8M16.5 16.5v-6" stroke-width="2.2"/>',
  dropBtn:'<path d="M4.5 7h15M9.5 4h5v3h-5zM6.5 7l1 13h9l1-13M10 10.5v6M14 10.5v6"/>',
  flashBtn:'<path d="M9 15.5c-1.8-1.1-3-3-3-5.2a6 6 0 1 1 12 0c0 2.2-1.2 4.1-3 5.2v2.2H9v-2.2z" fill="currentColor" fill-opacity="0.22"/><path d="M9 15.5c-1.8-1.1-3-3-3-5.2a6 6 0 1 1 12 0c0 2.2-1.2 4.1-3 5.2v2.2H9v-2.2z"/><path d="M9.5 20.5h5M12 1.8v1.8M4.2 5l1.3 1.3M19.8 5l-1.3 1.3"/>',
  sprayBtn:'<rect x="6.5" y="9" width="8" height="11.5" rx="1.5" fill="currentColor" fill-opacity="0.22"/><rect x="6.5" y="9" width="8" height="11.5" rx="1.5"/><path d="M8.5 9V6.2h4V9M10.5 6.2V4.5h2M15.5 5.2l3.8-1.6M16 7.8l4.2 0M15.5 10.4l3.8 1.6"/>',
  teamBtn:'<path d="M4.8 9.2A7.8 7.8 0 0 1 18.6 6.8"/><path d="M19.2 4.2v3.6h-3.6"/><path d="M19.2 14.8A7.8 7.8 0 0 1 5.4 17.2"/><path d="M4.8 19.8v-3.6h3.6"/><circle cx="12" cy="10.2" r="1.8" fill="currentColor"/><path d="M8.8 15.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4"/>',
  settingsGameBtn:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6m0 13.8v2.6M2.5 12h2.6m13.8 0h2.6M5.2 5.2l1.9 1.9m9.8 9.8 1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9"/>',
  pauseBtn:'<path d="M7 5v14M17 5v14" stroke-width="2.4"/>'
 };
 let crouchRequested=false,mobileCrouch=false,crouching=false,crouchBlend=0;
 let nightVisionActive=false,shieldRaised=false,activeFlash=0,flashStart=0;
 let pickupCandidate=null,dismissedDrop=null,editor=false,crouchMode='toggle',selectedControl='fire',dragging=null,config={};
 const flashLayers=[];
 let grenadeView=null,grenadeViewToken=0,pendingThrow=null,famasBurst=false,glockBurst=false;
 const thrownNames={he:'hegrenade',flash:'flashbang',smoke:'smokegrenade'};
 const gspec=Grenade14D.TYPES;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function sound(name,vol=.35,position=null){if(position&&typeof playWorldSound==='function')playWorldSound(name,position,vol,.2,1350);else playOriginalSound(name,vol,.2,1350)}
 function blocked(){return inputBlocked()||over}
 function unsilenced(k){return Object.prototype.hasOwnProperty.call(silenced,k)&&!silenced[k]}
 function firingSound(k,{burst=true,shield=false}={}){if(k==='usp')return !shield&&silenced.usp?'usp1.wav':'usp_unsil-1.wav';if(k==='m4a1')return silenced.m4a1?'m4a1-1.wav':'m4a1_unsil-1.wav';if(k==='glock18'&&burst&&glockBurst)return 'glock18-2.wav';if(k==='famas'&&burst&&famasBurst)return 'famas-2.wav';return W[k].sound}
 function shieldActiveWeapon(){return cur()==='shield'||cur()==='knife'&&inventory.includes('shield')}
 function shieldPistol(){return Phase14C.pistol(inventory)}
 function lowerShield(){
  if(!shieldRaised)return false;
  shieldRaised=false;
  if(vm?.userData.viewAsset?.startsWith('shield_')&&vm?.userData.weaponAnimation){const a=vm.userData.weaponAnimation;a.currentKind='shield';playWeaponClip(a,'shield_down',false)}
  if(typeof Phase14B!=='undefined')Phase14B.setRaised(vm,false);
  updateHud();return true;
 }
 function secondaryAction(){
  if(blocked()||(typeof freezeLeft!=='undefined'&&freezeLeft>0)||roundWait||BombMode.locked()||pendingThrow||WeaponModes15C.active()||reloading>0||swapT>0)return false;
  const k=cur();
  // A right click with a knife is the slower, stronger stab attack.
  if(BombMode.selected?.())return false;
  if(k==='knife'&&!shieldActiveWeapon()){shoot('stab');return true}
  if(k==='famas'){famasBurst=!famasBurst;WeaponModes15C.cancel();say(famasBurst?'FAMAS: BURST FIRE':'FAMAS: FULL AUTO');updateHud();return true}
  if(k==='glock18'){glockBurst=!glockBurst;WeaponModes15C.cancel();say(glockBurst?'GLOCK: BURST FIRE':'GLOCK: SEMI AUTO');updateHud();return true}
  if(shieldActiveWeapon()){
   shieldRaised=!shieldRaised;
   const a=vm?.userData.weaponAnimation;
   if(a){a.currentKind='shield';if(playWeaponClip(a,shieldRaised?'shield_up':'shield_down',false))swapT=Math.max(swapT,Math.min(1,a.activeAction?.getClip().duration||.4));}
   if(typeof Phase14B!=='undefined')Phase14B.setRaised(vm,shieldRaised);
   sound('grenade_hit1.wav',.14);updateHud();return true;
  }
  if(k==='usp'||k==='m4a1'){
   if(secondaryAction.lock&&performance.now()<secondaryAction.lock)return false;
   const attach=!silenced[k],a=vm?.userData.weaponAnimation;
   silenced[k]=attach;
   const name=attach?'add_silencer':'detach_silencer';
   if(a){a.currentKind='silencer';a.queue=[];playWeaponClip(a,name,false)}
   const duration=a?.actions?.[name]?.getClip()?.duration||1;
   secondaryAction.lock=performance.now()+duration*1000;
   cool=Math.max(cool,duration);
   if(!a?.soundCues?.length)sound(k+'_silencer_'+(attach?'on':'off')+'.wav',.35);
   say(attach?'SILENCER ON':'SILENCER OFF');updateHud();return true;
  }
  if(scopeLevels(k)){toggleAim();syncAim();return true}
  return false;
 }
 function toggleNightVision(){
  if(blocked())return false;
  if(!nightVision){say('BUY NIGHT VISION FIRST');return false}
  nightVisionActive=!nightVisionActive;
  document.body.classList.toggle('night-vision',nightVisionActive);
  CS16SFX.nightVision(nightVisionActive);say(nightVisionActive?'NIGHT VISION ON':'NIGHT VISION OFF');updateHud();return true;
 }
 function updateHud(){
  if(!pendingThrow&&grenades[selectedGrenade]<=0){const owned=['he','flash','smoke'].find(x=>grenades[x]>0);if(owned)selectedGrenade=owned}
  const action=$('ads'),k=cur(),supported=scopeLevels(k)>0||k==='usp'||k==='m4a1'||k==='shield'||k==='knife'||k==='famas'||k==='glock18';
  document.body.classList.toggle('has-action',supported);
  if(action){const on=shieldActiveWeapon()?shieldRaised:k==='usp'||k==='m4a1'?silenced[k]:k==='famas'?famasBurst:k==='glock18'?glockBurst:aiming;action.classList.toggle('active',!!on);
    const label=k==='usp'||k==='m4a1'?'PEREDAM':shieldActiveWeapon()?'TAMENG':k==='knife'?'TAHAN STAB':k==='famas'||k==='glock18'?'FIRE MODE':'BIDIK';action.setAttribute('aria-label',label);
    const adsMode=scopeLevels(k)>0?'scope':(k==='usp'||k==='m4a1')?'silencer':(k==='famas'||k==='glock18')?'burst':shieldActiveWeapon()?'shield':k==='knife'?'stab':'default';
    if(action.dataset.adsMode!==adsMode){
      action.dataset.adsMode=adsMode;
      action.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(adsIcons[adsMode]||adsIcons.default)+'</svg>';
    }}
  const nv=$('nvgBtn');if(nv){nv.classList.toggle('active',nightVisionActive);nv.classList.toggle('unavailable',!nightVision);nv.title=nightVision?'Night vision (N)':'Beli night vision dahulu'}
  const cr=$('crouchBtn');if(cr)cr.classList.toggle('active',crouching);
  const gd=$('grenadeTypeBtn');if(gd){gd.dataset.grenade=selectedGrenade;gd.title='Pilih '+selectedGrenade.toUpperCase()+' (tap untuk ganti)'}
  const gChip=$('grenadeChip');if(gChip){const tg=(grenades.he||0)+(grenades.flash||0)+(grenades.smoke||0);gChip.classList.toggle('hidden',tg<=0);const gn=gChip.querySelector('.slot-name');if(gn)gn.textContent='×'+tg;}
  const mode=$('modeStatus');if(mode){let bits=[];if(nightVisionActive)bits.push('NVG ON');if(shieldActiveWeapon()){bits.push(shieldRaised?'SHIELD UP':'SHIELD DOWN');if(shieldRaised&&A[shieldPistol()]?.mag===0)bits.push('LOWER SHIELD TO RELOAD');}if(k==='usp'||k==='m4a1')bits.push(silenced[k]?'SILENCER ON':'SILENCER OFF');if(k==='famas')bits.push(famasBurst?'BURST':'AUTO');if(k==='glock18')bits.push(glockBurst?'BURST':'SEMI');if(aiming&&scopeLevels(k))bits.push('ZOOM '+(zoomIdx+1)+'/'+scopeLevels(k));if(crouching)bits.push('CROUCH');if(typeof isWalking==='function'&&isWalking())bits.push('WALK');mode.textContent=bits.join(' · ')}
 }
 function setCrouchInput(on){crouchRequested=!!on}
 function updateCrouch(dt=.016){
  const desired=crouchRequested||mobileCrouch;
  if(desired!==crouching){
   if(window.bspCol){if(BSP.changeStance(bspCol,P.pos,crouching,desired,P.on,movementActors(P,P.pos)))crouching=desired}
   else if(desired||LayoutNav.canExpand(P.pos,movementActors(P,P.pos))&&!obs.some(o=>{
    const cx=Math.max(o.x1,Math.min(P.pos.x,o.x2)),cz=Math.max(o.z1,Math.min(P.pos.z,o.z2));
    return Math.hypot(P.pos.x-cx,P.pos.z-cz)<.38&&P.pos.y+1.7>o.y1&&P.pos.y+1.05<o.y2;
   }))crouching=desired;
  }
  crouchBlend+=(Number(crouching)-crouchBlend)*(1-Math.exp(-18*Math.max(0,dt)));
 }
 function releaseControls(){crouchRequested=false;mobileCrouch=false}
 function blockShieldHit(source){
  if(!shieldActiveWeapon()||!shieldRaised||!source)return false;
  const dx=source.x-P.pos.x,dz=source.z-P.pos.z,dist=Math.hypot(dx,dz)||1;
  return (dx*(-Math.sin(P.yaw))+dz*(-Math.cos(P.yaw)))/dist>.48;
 }
 function shieldImpact(){if(S&&cam){const dir=cam.getWorldDirection(V());GoldSrcSprites.play(S,'xspark1',cam.position.clone().addScaledVector(dir,1.1),{scale:.015,fps:35})}sound('ric_metal-1.wav',.22);const m=$('modeStatus');if(m){m.classList.add('shield-impact');setTimeout(()=>m.classList.remove('shield-impact'),150)}}
 function orientGoldSrcWorld(model){
  // The Tahap-8 w_ GLBs contain raw GoldSrc coordinates without the root
  // transform used for v_ models. Convert model units and Z-up to Y-up here.
  const zup=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
  const forward=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
  model.quaternion.copy(forward.multiply(zup));model.scale.setScalar(.025);
 }
 function loadWorldModel(k){
  if(!worldLoads[k]){const task=(async()=>{
   const custom=await AssetMemory.build(()=>WeaponImport.modelFor(k,THREE,'world'));
   if(custom)return {scene:custom.scene,native:true};
   const source=(await loadMatchModel('assets/models/world/'+k+'.glb')).scene;
   return {scene:source,native:false};
  })().catch(e=>{if(worldLoads[k]===task)delete worldLoads[k];console.warn('Dropped model',k,e);return null});worldLoads[k]=task;}
  return worldLoads[k];
 }
 // Wait for in-flight loads without detaching or disposing their consumers.
 function settleWorldModels(){return Promise.allSettled(Object.values(worldLoads));}
 async function releaseWorldModels(){const pending=Object.values(worldLoads);for(const key of Object.keys(worldLoads))delete worldLoads[key];const models=await Promise.allSettled(pending);AssetMemory.releaseSources(models.filter(r=>r.status==='fulfilled').map(r=>r.value));}
 // Anchor to the local floor, not the nearest spawn's elevation (wrong on
 // Aztec bridges and other multi-level BSP maps). The player position in BSP
 // is hull-center, while an item uses physical floor height.
 // Legacy projectile ground query retained (grenade physics is outside F–H).
 function floorY(x,z,fallback){
  if(window.bspCol){const h=BSP.snapSpawn(bspCol,x,z);if(Number.isFinite(h)&&Math.abs(h-fallback)<4)return h}
  return Math.max(0,fallback);
 }
 function itemFloor(pos,crouch=false){
  if(window.bspCol){
   const col=bspCol,h=BSP.toHammer(col.T,pos.toArray());if(crouch&&Number.isInteger(col.crouchHead))h[2]+=18;
   const floor=LocalBSPNav.floorAt(col,h,300);
   const estimate=(floor?BSP.toGame(col.T,floor)[1]:pos.y+(crouch?18*col.T.k:0))-36*col.T.k;
   // On sloped surfaces the expanded hull is not an exact visual floor.
   // Refine with the closest supporting render triangle near the estimate.
   const probe=V(pos.x,estimate+.65,pos.z),down=new THREE.Raycaster(probe,V(0,-1,0),0,1.25);
   const hit=down.intersectObjects(obsM.filter(m=>m.visible!==false),true).find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.35);
   return hit?hit.point.y:estimate;
  }
  return ground(pos,.1);
 }
 function mountWorldItem(holder,id,floor,alive,fallback){
  loadWorldModel(id).then(source=>{
   if(!source||!alive())return;
   const gl=source.native?THREE.SkeletonUtils.clone(source.scene):source.scene.clone(true);
   if(!source.native)orientGoldSrcWorld(gl);gl.userData.ownedWorldClone=source.native;holder.add(gl);holder.updateWorldMatrix(true,true);
   const bounds=new THREE.Box3().setFromObject(gl);
   if(Number.isFinite(bounds.min.y))gl.position.y+=holder.position.y-bounds.min.y;
   fallback.visible=false;
  });
 }
 document.addEventListener('blockstrike:weapon-skin-change',event=>{const id=event.detail?.id;const prev=worldLoads[id];delete worldLoads[id];if(prev&&typeof AssetMemory!=='undefined')Promise.resolve(prev).then(src=>{if(src)AssetMemory.releaseSources([src])}).catch(()=>{});});
 function makeDrop(k,pos,ammo,reserve,crouch=false,replacing=null){
  if(!W[k]||k==='knife'||(dropped.length>=40&&!(replacing?.alive&&dropped.includes(replacing))))return null;
  const holder=new THREE.Group();holder.position.copy(pos);
  const floor=itemFloor(pos,crouch);holder.position.y=floor+.015;
  holder.rotation.y=Math.random()*Math.PI*2;S.add(holder);
  const marker=new THREE.Mesh(new THREE.BoxGeometry(.22,.075,.40),new THREE.MeshStandardMaterial({color:0x666d65,metalness:.15,roughness:.7}));holder.add(marker);
  const drop={id:k,mesh:holder,marker,mag:ammo??W[k].mag,res:reserve??Math.floor(W[k].res*.5),alive:true,age:0};dropped.push(drop);
  mountWorldItem(holder,k,floor,()=>drop.alive,marker);return drop;
 }
 function dropBotWeapon(b){if(!b||!b.weaponId)return null;if(b.hasBotShield){b.hasBotShield=false;b.shieldRaised=false;const item=makeDrop('shield',b.g.position.clone(),0,0,b.crouching);if(item)return item;}const stored=b.emptyPrimary|| (b.weaponId==='knife'?b.pistolState:null);const id=stored?.id||b.weaponId;if(id==='knife')return null;return makeDrop(id,b.g.position.clone(),Math.max(0,stored?.mag??b.ammo??0),Math.max(0,stored?.res??b.reserve??0),b.crouching)}
 function dropDefuseKit(pos,crouch=false){
  if(!S||kitDrops.length>=32)return false;
  const mesh=new THREE.Group(),floor=itemFloor(pos,crouch);mesh.position.set(pos.x,floor+.015,pos.z);S.add(mesh);
  const marker=new THREE.Mesh(new THREE.BoxGeometry(.20,.055,.15),new THREE.MeshStandardMaterial({color:0x685d3f}));mesh.add(marker);
  const item={mesh,marker,alive:true};kitDrops.push(item);mountWorldItem(mesh,'thighpack',floor,()=>item.alive,marker);return true;
 }
 function releaseWorldClones(holder){for(const child of holder.children)if(child.userData.ownedWorldClone)AssetMemory.skeletons(child)}
 function removeKit(item){if(!item.alive)return;item.alive=false;releaseWorldClones(item.mesh);item.mesh.parent?.remove(item.mesh);kitDrops.splice(kitDrops.indexOf(item),1);item.marker.geometry.dispose();item.marker.material.dispose()}
 function scanKits(dt){
  if(!kitDrops.length||roundWait)return;
  kitScan-=dt;if(kitScan>0)return;kitScan=.18;
  const candidates=[];
  if(playerTeam==='CT'&&P.hp>0&&!defuseKit)candidates.push({pos:P.pos,crouch:crouching,player:true});
  for(const b of bots)if(b.team==='CT'&&!b.dead&&!b.defuseKit)candidates.push({pos:b.g.position,crouch:b.crouching,bot:b});
  for(const item of kitDrops.slice()){
   const at=item.mesh.position;
   const next=candidates.filter(a=>a.player?!defuseKit:!a.bot.defuseKit).filter(a=>Math.hypot(a.pos.x-at.x,a.pos.z-at.z)<1.05&&Math.abs(a.pos.y-at.y)<1.45).sort((a,b)=>a.pos.distanceToSquared(at)-b.pos.distanceToSquared(at)).find(a=>canSeeItem(a.pos,at,a.crouch,true));
   if(!next)continue;
   if(next.player){defuseKit=true;say('DEFUSE KIT PICKED UP');hud()}
   else {next.bot.defuseKit=true;Phase10.recordDefuseKit?.(next.bot)}
   removeKit(item);
  }
 }
 function canSeeItem(from,to,crouch=false,physicalFloor=false){
  const eye=from.clone(),target=to.clone();eye.y+=window.bspCol?.56:1.5;
  if(crouch)eye.y-=.18;
  if(physicalFloor)target.y+=.10;else if(window.bspCol)target.y-=36*bspCol.T.k-.12;
  return (physicalFloor?itemSightClear(eye,target):sightClear(eye,target));
 }
 function itemSightClear(a,b){return sightClear(a,b)&&(!window.bspCol?.pointClip||!BSP.pointLineBlocked(bspCol,a,b));}
 function dropPlayerWeapon(){
  if(blocked()||P.hp<=0||roundWait||BombMode.locked())return false;
  if(BombMode.selected?.())return BombMode.dropHuman();
  const k=cur();if(k==='knife'||!W[k]||!inventory.includes(k)){say('KNIFE CANNOT BE DROPPED');return false}
  const flight=tossItem(P.pos,P.yaw,crouching),front=flight.landing;
  const dropped=makeDrop(k,front,A[k]?.mag||0,0,false);
  if(dropped){dropped.flight=flight;dropped.mesh.position.copy(flight.points[0]);}
  if(!dropped)return false;
  dropped.res=takePlayerReserve(k);
  inventory=inventory.filter(id=>id!==k);if(k==='shield'){shieldRaised=false;if(typeof Phase14B!=='undefined'&&weaponInstances.shield)Phase14B.setRaised(weaponInstances.shield,false)}
  if(!inventory.length)inventory=['knife'];wi=0;setW(wi);say('DROPPED '+W[k].n);return true;
 }
 function dropForPurchase(k){const d=makeDrop(k,P.pos.clone(),A[k]?.mag||0,0,crouching);if(!d)return false;/* Preserve personal reserve on purchase, even when changing caliber. */return true}
 function dropPlayerOnDeath(){const k=inventory.find(id=>W[id].slot==='primary')||inventory.find(id=>W[id].slot==='pistol');if(k){const d=makeDrop(k,P.pos.clone(),A[k]?.mag||0,0,crouching);if(d)d.res=takePlayerReserve(k)}}
 function removeDrop(d){if(!d||!d.alive)return;d.alive=false;releaseWorldClones(d.mesh);S?.remove(d.mesh);dropped.splice(dropped.indexOf(d),1);d.marker.geometry.dispose();d.marker.material.dispose();if(pickupCandidate===d){pickupCandidate=null;$('pickupPrompt').classList.add('hidden')}}
 function nearestDrop(){
  let closest=null,best=2.4;
  for(const d of dropped){if(d.flight)continue;const dist=Math.hypot(P.pos.x-d.mesh.position.x,P.pos.z-d.mesh.position.z);if(dist<best&&Math.abs(P.pos.y-d.mesh.position.y)<2.6&&itemSightClear(cam.position,d.mesh.position.clone().add(new THREE.Vector3(0,.25,0)))){best=dist;closest=d}}
  return closest;
 }
 function syncPickup(){
  if(Phase13.isSpectating()){
   $('pickupPrompt').classList.add('hidden');pickupCandidate=null;return;
  }
  const visibleDrop=nearestDrop(),d=visibleDrop===dismissedDrop?null:visibleDrop;if(visibleDrop!==dismissedDrop)dismissedDrop=null;if(d!==pickupCandidate){pickupCandidate=d;
   const panel=$('pickupPrompt');panel.classList.toggle('hidden',!d);
   if(d)$('pickupName').textContent=W[d.id].n;
  }
  if(d){const rule=Phase14C.guardPickup(d.id,inventory,W,playerTeam);$('pickupDesc').textContent=rule||'E / AMBIL';$('pickupAccept').disabled=!!rule}
  const doorUse=P.hp>0&&!roundWait&&((window.bspCol&&BSPDoors.useButton(bspCol,BSP.toHammer(bspCol.T,P.pos.toArray()),false))||window.ObjectiveMode?.canUseNearby?.());
  $('pickupBtn').classList.toggle('unavailable',!d&&!doorUse);
 }
 function useNearby(){
  if(blocked()||P.hp<=0||roundWait||BombMode.locked())return false;
  if(window.bspCol&&BSPDoors.useButton(bspCol,BSP.toHammer(bspCol.T,P.pos.toArray())))return true;
  if(window.ObjectiveMode?.useNearby?.())return true;
  return pickupNearest();
 }
 function pickupNearest(){
  if(blocked()||P.hp<=0||roundWait||BombMode.locked())return false;
  const d=nearestDrop();if(!d)return false;
  const rule=Phase14C.guardPickup(d.id,inventory,W,playerTeam);if(rule){say(rule);return false}
  const slot=W[d.id].slot,old=inventory.find(k=>W[k].slot===slot);
  if(old){const state=A[old];const swapDrop=makeDrop(old,P.pos.clone(),state?.mag,0,crouching,d);if(!swapDrop){say('TOO MANY DROPPED WEAPONS');return false}swapDrop.res=Economy45.spec(old)?.cal===Economy45.spec(d.id)?.cal?0:takePlayerReserve(old);inventory=inventory.filter(k=>k!==old)}
  inventory.splice(slot==='pistol'?0:Math.min(1,inventory.length),0,d.id);
  playerAmmo(d.id,d.mag);Economy45.grant(ammoPool,d.id,d.res||0);removeDrop(d);setW(inventory.indexOf(d.id));say('PICKED UP '+W[d.id].n);syncPickup();return true;
 }
 // Opportunistic scavenging, no extra path search and no economy bonus.
 function scanBotWeapons(dt){
  weaponScan-=dt;if(weaponScan>0)return;weaponScan=.25;
  if(!running||over||roundWait||(typeof freezeLeft!=='undefined'&&freezeLeft>0)||!dropped.length||BombMode.planted?.()||typeof botSwitchCarried!=='function')return;
  for(const b of bots){
   if(!b.botId||b.dead||b.hp<=0||!b.ammoPool||b.hasBotShield||b.emptyPrimary||W[b.weaponId]?.slot==='primary'||b.visibleEnemy||b.blinded>0||b.reloadLeft>0||b.cd>0||b.pendingBotThrow||BombMode.isCarrier?.(b)||BombMode.isDefusing?.(b)||BombMode.isPlanting?.(b))continue;
   const pos=b.g.position;
   const next=dropped.filter(d=>d.alive&&!d.flight&&W[d.id]?.slot==='primary'&&Economy45.spec(d.id)&&(d.mag>0||d.res>0||(b.ammoPool[Economy45.spec(d.id).cal]||0)>0)&&Math.hypot(pos.x-d.mesh.position.x,pos.z-d.mesh.position.z)<1.05&&Math.abs(pos.y-d.mesh.position.y)<1.45).sort((a,c)=>pos.distanceToSquared(a.mesh.position)-pos.distanceToSquared(c.mesh.position)).find(d=>canSeeItem(pos,d.mesh.position,b.crouching,true));
   if(!next||!botSwitchCarried(b,{id:next.id,mag:next.mag,res:next.res,silenced:false}))continue;
   Economy45.grant(b.ammoPool,next.id,next.res||0);removeDrop(next);
  }
 }
 function closePickup(){dismissedDrop=pickupCandidate;pickupCandidate=null;$('pickupPrompt').classList.add('hidden')}
 // A voluntary drop travels along a sampled ballistic arc; death/purchase drops stay local.
 // Stop at the first map contact and keep the final pickup origin on a valid hull.
 function tossItem(origin,yaw,crouch=false){
  const scale=window.bspCol?.T.k||.02,step=.025,points=[];
  const initial=origin.clone(),start=origin.clone();start.y+=window.bspCol?12*scale:(crouch?.75:1.15);
  let p=start.clone(),v=V(-Math.sin(yaw)*400*scale,115*scale,-Math.cos(yaw)*400*scale);
  points.push(p.clone());
  for(let i=0;i<32;i++){
   v.y-=800*scale*step;const next=p.clone().addScaledVector(v,step),hit=worldSegment(p,next);
   if(hit.hit){p.lerp(next,Math.max(0,(hit.frac??0)-.025));points.push(p.clone());break;}
   p=next;points.push(p.clone());
   if(!window.bspCol&&p.y<=ground(p,.1)+.035){p.y=ground(p,.1)+.035;break;}
  }
  let landing=initial;
  if(window.bspCol){
   const col=window.bspCol,T=col.T;
   // Walk backward along the actual arc until a standing pickup origin is safe.
   for(let i=points.length-1;i>=0;i--){const q=points[i],h=BSP.toHammer(T,q.toArray());h[2]+=36;
    const floor=LocalBSPNav.floorAt(col,h,300);if(!floor||BSP.traceAll(col,floor,floor).startsolid)continue;
    const candidate=V(...BSP.toGame(T,floor));
    if(Math.abs(candidate.y-q.y)>100*scale)continue;landing=candidate;points.length=i+1;break;}
   if(landing===initial){landing=initial.clone();if(crouch)landing.y+=18*scale;points.length=1;}
  }else{landing=p.clone();landing.y=ground(p,.1);}
  const end=landing.clone();end.y=itemFloor(landing,false)+.015;points.push(end);
  return {points,landing,age:0,step};
 }
 function advanceDropFlight(mesh,flight,dt){flight.age+=Math.max(0,dt);const index=flight.age/flight.step,last=flight.points.length-1;
  if(index>=last){mesh.position.copy(flight.points[last]);return false;}
  const i=Math.floor(index);mesh.position.copy(flight.points[i]).lerp(flight.points[i+1],index-i);return true;
 }
 function segmentSphere(start,end,center,radius){
  const ab=end.clone().sub(start),den=ab.lengthSq()||1;
  const t=clamp(center.clone().sub(start).dot(ab)/den,0,1);
  return start.clone().addScaledVector(ab,t).distanceTo(center)<radius;
 }
 function blocksSight(start,end,{startCrouch=false,endCrouch=false,exactStart=false,exactEnd=false,endItem=false}={}){
  if(!smokeClouds.length)return false;
  const col=window.bspCol,a=start.clone(),b=end.clone();
  if(!exactStart)a.y+=Grenade14D.smokeEyeOffset(col,startCrouch);
  if(endItem){if(col)b.y-=36*col.T.k-.12;}
  else if(!exactEnd)b.y+=Grenade14D.smokeEyeOffset(col,endCrouch);
  // A ray has to cross the dense core of an active smoke cloud; skimming a
  // fading edge does not incorrectly blind the AI.
  let transmission=1;
  for(const c of smokeClouds){
   const center=c.mesh.position.clone();center.y+=.92*Grenade14D.worldScale(c.scale);
   transmission*=1-Grenade14D.segmentSmokeOpacity(a,b,center,c.radius,c.age,c.duration,c.scale);
  }
  return transmission<.63;
 }
 const _segRay=new THREE.Raycaster(),_segDiff=new THREE.Vector3(),_segStart=new THREE.Vector3(),_segEnd=new THREE.Vector3(),_segTargets=[];
 const _grenadeOffsets=[[0.09,0,0],[-0.09,0,0],[0,0.09,0],[0,-0.09,0],[0,0,0.09],[0,0,-0.09]];
 function worldSegment(a,b){
  _segDiff.subVectors(b,a);const length=_segDiff.length();if(length<1e-5)return {hit:false};
  _segTargets.length=0;for(let i=0;i<obsM.length;i++)if(obsM[i].visible!==false)_segTargets.push(obsM[i]);
  _segDiff.multiplyScalar(1/length);
  _segRay.set(a,_segDiff);_segRay.near=0;_segRay.far=length;
  const hits=_segTargets.length?_segRay.intersectObjects(_segTargets,true):[];
  // Combine point BSP and rendered dynamic obstacles, taking the earliest contact.
  let result=window.bspCol&&typeof BSP!=='undefined'?BSP.tracePointSegment?.(bspCol,a,b):null;
  if(hits.length){
   const h=hits[0],normal=h.face?.normal?.clone().transformDirection(h.object.matrixWorld)||new THREE.Vector3(0,1,0),frac=h.distance/length;
   if(normal.dot(_segDiff)>0)normal.negate();
   if(!result?.hit||frac<result.frac)result={hit:true,frac,normal};
  }
  if(!result&&window.bspCol&&!_segTargets.length&&typeof BSP!=='undefined')return BSP.traceSegment(bspCol,a,b);
  return result||{hit:false};
 }
 // Seven sampled rays approximate a finite grenade; blast/visibility stay point-sized.
 function grenadeSegment(a,b){
  let best=worldSegment(a,b);
  for(let i=0;i<_grenadeOffsets.length;i++){
   const o=_grenadeOffsets[i];
   _segStart.set(a.x+o[0],a.y+o[1],a.z+o[2]);_segEnd.set(b.x+o[0],b.y+o[1],b.z+o[2]);
   const h=worldSegment(_segStart,_segEnd);
   if(h.startsolid&&window.bspCol?.pointClip&&BSP.pointSolid(window.bspCol,_segEnd)===false)continue;
   if(h.hit&&(!best.hit||h.frac<best.frac))best=h;
  }
  return best;
 }
 function sightClear(a,b){const test=worldSegment(a,b);return !test.hit||test.frac>.95}
 function thrownModel(type,container){
  const names={he:'hegrenade',flash:'flashbang',smoke:'smokegrenade'};
  loadWorldModel(names[type]).then(source=>{if(!source||!container.userData.active)return;
   const clone=THREE.SkeletonUtils?.clone?THREE.SkeletonUtils.clone(source.scene):source.scene.clone(true);
   if(!source.native)orientGoldSrcWorld(clone);clone.userData.ownedWorldClone=!!THREE.SkeletonUtils?.clone;container.add(clone);
   const fallback=container.userData.fallback;if(fallback)fallback.visible=false;
  });
 }

 function playGrenadeClip(name){
  const g=grenadeView;if(!g)return .25;
  const clip=g.clips.find(c=>c.name.replace(/__\d+$/,'')===name)
   ||(name==='deploy'?g.clips.find(c=>c.name==='draw'):null);
  if(!clip)return .25;
  if(g.action)g.action.fadeOut(.035);
  const action=g.mixer.clipAction(clip);action.reset();action.setLoop(THREE.LoopOnce,1);
  action.clampWhenFinished=true;action.play();if(g.action)action.fadeIn(.035);g.action=action;
  return Math.max(.08,clip.duration);
 }
 // Keep visual release at the authored 40% marker used by the existing
 // gameplay timing. Do not move the projectile, fuse or ammo deadline.
 function syncGrenadeThrow(action,pending){
  if(!action||!pending||pending.duration<=0)return;
  const rate=action.getClip().duration*.4/pending.duration;
  action.setEffectiveTimeScale(rate);
  action.time=Math.min(action.getClip().duration,pending.age*rate);
 }
 // The three original, non-shield grenade GLBs move their grenade prop
 // meshes behind the view camera right after the authored 40% release frame.
 // Keep the hand meshes/return animation, but never draw a grenade that is
 // already represented by its live world projectile. Shield rigs differ.
 function hideReleasedGrenadeProp(){
  const view=grenadeView;
  if(!view||!['hegrenade','flashbang','smokegrenade'].includes(view.asset)||view.propHidden)return false;
  if(view.group.children[0]?.userData.nativeMdl){
   const props=[];view.group.traverse(o=>{if(o.isSkinnedMesh&&o.userData.mdlPart!=='rhand'&&o.userData.mdlPart!=='lhand')props.push(o)});
   if(!props.length)return false;props.forEach(o=>o.visible=false);view.propHidden=true;return true;
  }
  const meshes=[];
  view.group.traverse(o=>{if(o.isMesh&&/^GoldSrcViewmodel_[678]$/.test(o.name))meshes.push(o)});
  if(meshes.length!==3)return false;
  meshes.forEach(o=>{o.visible=false});view.propHidden=true;
  return true;
 }
 function showGrenadeView(type){
  const name=thrownNames[type];if(!name||!viewScene||!vm)return;
  const asset=Phase14C.hasShield(inventory)?'shield_'+name:name;
  clearGrenadeView();const token=++grenadeViewToken;
  // Keep the normal gun hidden only while grenade handling is active.
  vm.visible=false;
  ensureWeaponModel(asset).catch(e=>asset===name?Promise.reject(e):ensureWeaponModel(name)).then(g=>{
   if(token!==grenadeViewToken||!running)return;
   const resolved=weaponModels[asset]===g?asset:name;
   const model=cloneViewmodel(g,resolved);
   const group=new THREE.Group();group.userData.viewAsset=resolved;group.add(model);Phase13.applyHand(group);
   grenadeView={group,mixer:new THREE.AnimationMixer(model),clips:g.animations,asset:resolved,age:0,token,action:null,propHidden:false};
   const pending=pendingThrow;
   const stage=pending?.stage;
   const duration=playGrenadeClip(stage==='pin'?'pullpin':stage==='throw'||stage==='released'?'throw':'deploy');
   if(pending?.type===type&&stage==='loading'){
    pending.stage='deploy';pending.age=0;pending.duration=Math.min(.30,duration*.62);
   }else if(stage==='throw')syncGrenadeThrow(grenadeView.action,pending);
   else if(stage==='released'){
    const a=grenadeView.action;if(a)a.time=Math.min(a.getClip().duration,a.getClip().duration*.4+pending.age);
   }else if(grenadeView.action)grenadeView.action.time=Math.min(duration,pending?.age||0);
   grenadeView.mixer.update(0);
   if(stage==='released')hideReleasedGrenadeProp();
   viewScene.add(group);
  }).catch(e=>{
   console.warn('Grenade viewmodel unavailable',name,e);
   if(pendingThrow?.type===type&&pendingThrow.stage==='loading'){
    pendingThrow.stage='deploy';pendingThrow.age=0;pendingThrow.duration=.16;
   }
  });
 }
 function clearGrenadeView(){
  grenadeViewToken++;
  if(grenadeView){const {group,mixer}=grenadeView;viewScene?.remove(group);mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());const skeletons=new Set();group.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});skeletons.forEach(s=>s.dispose());grenadeView=null}
  if(vm&&!aiming&&!(typeof Phase13!=='undefined'&&Phase13.isSpectating?.()))vm.visible=true;
 }
 function makeGrenadeProjectile(type,origin,velocity,owner='player'){
  const group=new THREE.Group();group.position.copy(origin);group.userData.active=true;
  const fallback=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.26,10),new THREE.MeshStandardMaterial({color:type==='he'?0x4e6847:type==='flash'?0xc3c7c2:0x738a79,roughness:.7}));
  group.userData.fallback=fallback;group.add(fallback);S.add(group);thrownModel(type,group);
  const cfg=gspec[type];const p={type,mesh:group,v:velocity,age:0,bounces:0,fuse:cfg.fuse,owner,team:owner==='player'?playerTeam:owner.team,settled:false,releaseTime:performance.now()};
  projectiles.push(p);Phase10.grenadeThrown?.(owner,p.team);return p;
 }
 function releaseGrenade(type){
  if(!running||!pendingThrow||pendingThrow.type!==type)return false;
  const direction=cam.getWorldDirection(new THREE.Vector3());
  // The grenade leaves in front of the camera rather than inside the player.
  const eye=cam.position.clone(),origin=eye.clone().addScaledVector(direction,.35);
  const wall=grenadeSegment(eye,origin);
  if(wall.hit)origin.lerp(eye,1-Math.max(0,wall.frac-.05));
  const velocity=Grenade14D.throwVelocity(direction,{playerVertical:P.vy});
  makeGrenadeProjectile(type,origin,new THREE.Vector3(velocity.x,velocity.y,velocity.z));
  grenades[type]--;selectedGrenade=type;pendingThrow.stage='released';pendingThrow.age=0;
  hideReleasedGrenadeProp();
  say(type.toUpperCase()+' THROWN');hud();return true;
 }
 function throwGrenade(hold=false){
  if(blocked()||(typeof freezeLeft!=='undefined'&&freezeLeft>0)||roundWait||BombMode.locked()||pendingThrow||reloading>0||WeaponModes15C.active())return false;
  const type=grenades[selectedGrenade]>0?selectedGrenade:['he','flash','smoke'].find(x=>grenades[x]>0);
  if(!type){say('NO GRENADES · BUY EQUIPMENT');return false}
  // A grenade replaces the shielded pistol view; lower the shield first so
  // shield collision/damage protection cannot persist while throwing.
  if(shieldRaised)lowerShield();
  BombMode.deselect?.();aiming=false;zoomIdx=0;syncAim();
  pendingThrow={type,age:0,stage:'loading',duration:.16,committed:!hold};
  showGrenadeView(type);return true;
 }
 function commitGrenade(){if(pendingThrow)pendingThrow.committed=true}
 function cancelGrenade(){
  if(!pendingThrow)return;
  pendingThrow=null;clearGrenadeView();updateHud();
 }
 function cycleGrenade(){
  if(blocked()||pendingThrow)return;
  const types=Object.keys(thrownNames).filter(type=>grenades[type]>0);
  if(!types.length){say('NO GRENADES · BUY EQUIPMENT');return}
  selectedGrenade=types[(types.indexOf(selectedGrenade)+1)%types.length];
  say('SELECT '+selectedGrenade.toUpperCase());updateHud();
 }
 function planBotGrenade(b,target,type='he'){
  if(!running||!b||b.dead||!target||!S||!Object.hasOwn(gspec,type))return false;
  const local=!!window.bspCol,eye=b.g.position.clone().add(new THREE.Vector3(0,local?(b.crouching?.38:.56):(b.crouching?.95:1.35),0));
  const aimPoint=target.clone();aimPoint.y+=local?-.55:.15;
  const delta=aimPoint.clone().sub(eye),ground=new THREE.Vector3(delta.x,0,delta.z);
  const dist=ground.length();if(dist<5||dist>22)return false;
  // Aim to reach the observed target shortly before the fixed fuse. Reject arcs
  // that strike a surface far from the intended landing; do not guess bounces.
  const time=gspec[type].fuse-.035,vel=ground.multiplyScalar(1/time);
  vel.y=(delta.y+.5*Grenade14D.GRAVITY*time*time)/time;
  if(vel.length()>22||vel.y<2||vel.y>14)return false;
  const riskRadius=(type==='flash'?30:type==='he'?7:0)*Grenade14D.worldScale(window.bspCol?.T.k);
  let previous=eye,landing=aimPoint;
  const steps=Math.ceil(time/.08);
  for(let i=1;i<=steps;i++){
   const t=time*i/steps,next=eye.clone().addScaledVector(vel,t);next.y-=.5*Grenade14D.GRAVITY*t*t;
   const hit=grenadeSegment(previous,next);
   if(hit.hit){landing=previous.clone().lerp(next,Math.max(0,hit.frac??0));if(t<time-.12||landing.distanceTo(aimPoint)>1.1||hit.normal?.y<.6)return false;break;}
   previous=next;
  }
  if(riskRadius){
   const unsafe=p=>p.distanceTo(landing)<riskRadius&&sightClear(p,landing);
   if(type==='he'&&unsafe(eye))return false;
   if(bots.some(a=>a!==b&&!a.dead&&a.team===b.team&&unsafe(a.g.position.clone().add(V(0,local?.56:1.35,0))))||b.team===playerTeam&&P.hp>0&&unsafe(cam.position))return false;
  }
  return {origin:eye,vel};
 }
 function throwBotGrenade(b,target,type='he'){
  if(b?.pendingBotThrow)return false;
  const plan=planBotGrenade(b,target,type);if(!plan)return false;
  // Native sequences contain no release event. Use the middle of the
  // authored 31-frame throw, and revalidate from the current eye at release.
  if(b.mixer){const id={he:'hegrenade',flash:'flashbang',smoke:'smokegrenade'}[type];
   if(playBotAction(b,'shoot',id,.65)){
    b.pendingBotThrow={type,target:target.clone(),left:.325};
    b.grenadeVisual={id,pending:true};return true;
   }
  }
  makeGrenadeProjectile(type,plan.origin,plan.vel,b);return true;
 }
 function updateBotThrows(dt){
  for(const b of bots){const pending=b.pendingBotThrow;if(!pending)continue;
   const cancelled=b.dead||b.blinded>0||!running||roundWait||BombMode.isPlanting?.(b)||BombMode.isDefusing?.(b);
   if(!cancelled){pending.left-=dt;if(pending.left>1e-6)continue;}
   b.pendingBotThrow=null;b.grenadeVisual=null;
   const plan=cancelled?null:planBotGrenade(b,pending.target,pending.type);
   if(plan)makeGrenadeProjectile(pending.type,plan.origin,plan.vel,b);
   else if(!b.dead&&!roundWait&&running){const key=pending.type+'Count';b[key]=(b[key]||0)+1;}
  }
 }
 function grenadeThreat(b){
  if(b.blinded>0||!projectiles.length){b.grenadeAvoid=null;b.flashAvoid=null;return null;}
  const p=b.g.position,col=window.bspCol,factor=Grenade14D.worldScale(col?.T.k),eye=p.clone().add(new THREE.Vector3(0,Grenade14D.smokeEyeOffset(col,!!b.crouching),0)),t=performance.now()/1000;
  let flash=b.flashAvoid;
  if(flash&&(!projectiles.includes(flash.projectile)||t>flash.until))flash=null;
  if(!flash){for(const g of projectiles){
   if(g.type!=='flash'||g.age<.2||g.fuse-g.age>.65)continue;
   const point=g.mesh.position,d=eye.distanceTo(point),bearing=point.clone().sub(eye).setY(0).normalize();
   const facing=V(-Math.sin(b.g.rotation.y),0,-Math.cos(b.g.rotation.y));
   if(d>Grenade14D.TYPES.flash.flashRadius*factor||!sightClear(eye,point)||d>3&&facing.dot(bearing)<0)continue;
   flash={projectile:g,point:point.clone(),until:t+Math.max(0,g.fuse-g.age)+.12};break;
  }}
  b.flashAvoid=flash;
  // HE escape remains higher priority than a flash turn when both are known.
  const flashOrder=()=>flash?{mode:'avoid-flash',pos:p.clone(),look:flash.point,radius:1,hold:true,force:true}:null;
  let known=b.grenadeAvoid;
  if(known&&(!projectiles.includes(known.projectile)||t>known.until))known=null;
  for(const g of projectiles){
   if(g.type!=='he'||g.age<.35||g.fuse-g.age>.95)continue;
   const point=g.mesh.position,d=p.distanceTo(point);
   if(d>gspec.he.blastRadius*factor||!sightClear(eye,point))continue;
   const bearing=point.clone().sub(p).setY(0).normalize(),facing=new THREE.Vector3(-Math.sin(b.g.rotation.y),0,-Math.cos(b.g.rotation.y));
   if(d>2.5&&facing.dot(bearing)<0)continue;
   known={projectile:g,point:point.clone(),until:t+Math.min(.95,g.fuse-g.age)};break;
  }
  b.grenadeAvoid=known;
  if(!known||p.distanceTo(known.point)>=gspec.he.blastRadius*factor)return flashOrder();
  // Retain the last visible position while turning away; no tracking through walls.
  const away=p.clone().sub(known.point).setY(0);if(away.lengthSq()<.01)away.set(1,0,0);away.normalize();
  for(const angle of [0,.65,-.65,1.2,-1.2]){
   const dir=away.clone().applyAxisAngle(new THREE.Vector3(0,1,0),angle),dest=p.clone().addScaledVector(dir,3);
   if(sightClear(eye,eye.clone().addScaledVector(dir,1.2)))return {mode:'avoid-grenade',pos:dest,radius:.3,force:true};
  }
  return flashOrder();
 }
 function removeProjectile(p){p.mesh.userData.active=false;releaseWorldClones(p.mesh);S.remove(p.mesh);const i=projectiles.indexOf(p);if(i>=0)projectiles.splice(i,1);
  p.mesh.userData.fallback.geometry.dispose();p.mesh.userData.fallback.material.dispose();}
 function effectHE(pos,owner='player',team=owner==='player'?playerTeam:owner.team){
  sound(rnd()<.5?'hegrenade-1.wav':'hegrenade-2.wav',.72,pos);
  GrenadeFX15B.init(S);GrenadeFX15B.burst('he',pos);
  const col=window.bspCol,scale=col?.T.k||.02,wet=!!(col&&typeof BSP!=='undefined'&&BSP.pointWater?.(col,pos));
  const source=pos.clone();source.y+=col?scale:.02;
  // ReGameDLL CS 1.6 default mp_hegrenade_penetration=0: HE radius
  // damage is distance-based and reaches through walls. The visibility-
  // weighted blast used for Condition Zero is not the vanilla CS default.
  const contact=(origin,crouch,waterLevel)=>{
   const center=origin.clone();if(!col)center.y+=crouch?.55:.8;
   const distance=center.distanceTo(pos);
   return {damage:Grenade14D.waterSeparates(wet,waterLevel)?0:Grenade14D.heDamage(distance,false,scale),center};
  };
  for(const b of bots){if(b.dead)continue;
   const {damage,center}=contact(b.g.position,!!b.crouching,b.waterLevel||0);
   if(damage>1&&b!==owner&&b.team===team&&!window.GAME_FRIENDLY_FIRE)Phase10.friendlyHit?.(b,pos,team);
   if(damage>1&&(b===owner||b.team!==team||window.GAME_FRIENDLY_FIRE))damageBot(b,damage,'chest',center,owner==='player',owner==='player'?null:owner,'hegrenade',0,'explosion');
  }
  if(P.hp>0&&(owner==='player'||team!==playerTeam||window.GAME_FRIENDLY_FIRE)){
   const {damage}=contact(P.pos,crouching,P.waterLevel||0);
   if(damage>1)hurt(damage,pos,'explosion',owner==='player'?null:owner,'chest','hegrenade');
  }
  // Resolve actor exposure before breaking cover.
  if(col?.local)BSPBreakables.blast(pos,source,col);
 }
 function effectFlash(pos,team){
  sound(rnd()<.5?'flashbang-1.wav':'flashbang-2.wav',.85,pos);GrenadeFX15B.init(S);GrenadeFX15B.burst('flash',pos);
  const col=window.bspCol,scale=col?.T.k||.02,wet=!!(col&&typeof BSP!=='undefined'&&BSP.pointWater?.(col,pos));
  const waterBlocked=level=>Grenade14D.waterSeparates(wet,level);
  for(const b of bots){if(b.dead||waterBlocked(b.waterLevel||0))continue;
   const eye=b.g.position.clone().add(new THREE.Vector3(0,col?(28-(b.crouching?(Number.isInteger(col.crouchHead)?16:9):0))*scale:(b.crouching?1.05:1.56),0));
   const facing=new THREE.Vector3(-Math.sin(b.g.rotation.y),0,-Math.cos(b.g.rotation.y));
   const to=pos.clone().sub(eye).normalize();
   const data=Grenade14D.flashExposure(eye.distanceTo(pos),facing.dot(to),!sightClear(pos,eye),scale);
   if(data.duration>.25){
    b.blinded=Math.max(b.blinded||0,data.hold+data.fade*.35);if(data.duration>1)Phase10.friendlyFlash?.(b,team);b.visibleEnemy=null;b.los=false;b.memory=null;b.cd=Math.max(b.cd,.4)}
  }
  if(waterBlocked(P.waterLevel||0))return;
  const eye=cam.position,dist=eye.distanceTo(pos);
  const facing=cam.getWorldDirection(new THREE.Vector3());
  const data=Grenade14D.flashExposure(dist,facing.dot(pos.clone().sub(eye).normalize()),!sightClear(pos,eye),scale);
  if(data.duration>0){flashLayers.push({data,age:0});updateFlash(0);}
 }
 function effectSmoke(pos){
  sound('sg_explode.wav',.58,pos);
  GrenadeFX15B.init(S);
  const cloud=GrenadeFX15B.smoke(pos,gspec.smoke.duration,window.bspCol?.T.k||.02);if(cloud)smokeClouds.push(cloud);

 }
 function explode(p){
  const type=p.type,point=p.mesh.position.clone();removeProjectile(p);
  if(type==='he')effectHE(point,p.owner||'player',p.team);else if(type==='flash')effectFlash(point,p.team);else effectSmoke(point);
 }
 function updateProjectile(p,dt){
  const steps=Math.max(1,Math.ceil(dt/.012)),nominal=dt/steps;
  for(let i=0;i<steps;i++){
   if(!projectiles.includes(p))break;
   const deadline=p.type==='smoke'?gspec.smoke.maxWait:p.fuse;
   const step=Math.min(nominal,Math.max(0,deadline-p.age));
   p.age=Math.min(deadline,p.age+step);
   const old=p.mesh.position.clone();p.v.y-=Grenade14D.GRAVITY*step;
   const next=old.clone().addScaledVector(p.v,step);
   const hit=grenadeSegment(old,next);
   let collision=hit.hit,normal=hit.normal||new THREE.Vector3(0,1,0);
   if(collision)p.mesh.position.copy(old.clone().lerp(next,Math.max(0,(hit.frac??0)-.008)));
   else p.mesh.position.copy(next);
   LocalMapMedia.splash(window.bspCol,old,p.mesh.position);
   // Floor and elevated crates use the engine's existing collision primitives.
   // Never repeatedly bounce a resting grenade or fall through Dust Block.
   const floor=activeMapData?.local?(collision&&normal.y>.6?p.mesh.position.y-.11:-Infinity):window.bspCol?floorY(p.mesh.position.x,p.mesh.position.z,0):ground(p.mesh.position,.1);
   if(p.mesh.position.y<floor+.11){p.mesh.position.y=floor+.11;normal=new THREE.Vector3(0,1,0);collision=true}
   if(collision){
    const velocity=Grenade14D.bounce(p.v,normal,normal.y>.6?'ground':'hard');
    const speed=p.v.length();p.v.set(velocity.x,velocity.y,velocity.z);
    if(speed>1.1){p.bounces++;if(p.bounces<=5)sound('grenade_hit'+(p.bounces%3+1)+'.wav',.09,p.mesh.position)}
   }
   if(p.mesh.position.y<=floor+.115){const drag=Math.pow(.991,step/.012);p.v.x*=drag;p.v.z*=drag;
    if(Math.hypot(p.v.x,p.v.z)<.28&&Math.abs(p.v.y)<.3)p.v.set(0,0,0);
   }
   // HE and flash have a fixed fuse; smoke starts to emit after coming to rest.
   if(p.age>=p.fuse&&(p.type!=='smoke'||p.v.length()<1.3||p.age>=gspec.smoke.maxWait)){
    explode(p);break;
   }
  }
  if(projectiles.includes(p)){
   p.mesh.rotation.x+=dt*Math.min(12,p.v.length()*.55);
   p.mesh.rotation.z+=dt*Math.min(8,p.v.length()*.42);
  }
 }
 function update(dt){
  if(pendingThrow&&(!running||P.hp<=0)){
   // Death during pin-pull cancels the throw without consuming ammunition.
   pendingThrow=null;clearGrenadeView();
  }
  if(pendingThrow){
   pendingThrow.age+=dt;
   if(pendingThrow.stage==='loading'&&pendingThrow.age>.9){
    // If an asset cannot load, gameplay remains functional without a viewmodel.
    pendingThrow.stage='deploy';pendingThrow.age=0;pendingThrow.duration=.18;
   }
   else if(pendingThrow.stage==='deploy'&&pendingThrow.age>=pendingThrow.duration){
    pendingThrow.stage='pin';pendingThrow.age=0;
    pendingThrow.duration=Grenade14D.clamp(playGrenadeClip('pullpin')*.65,.22,.37);
    sound('pinpull.wav',.35);
   }else if(pendingThrow.stage==='pin'&&pendingThrow.committed&&pendingThrow.age>=pendingThrow.duration){
    pendingThrow.stage='throw';pendingThrow.age=0;
    pendingThrow.duration=Grenade14D.clamp(playGrenadeClip('throw')*.40,.15,.32);
    syncGrenadeThrow(grenadeView?.action,pendingThrow);
   }else if(pendingThrow.stage==='throw'&&pendingThrow.age>=pendingThrow.duration){
    const action=grenadeView?.action;
    if(action){syncGrenadeThrow(action,{age:pendingThrow.duration,duration:pendingThrow.duration});action.setEffectiveTimeScale(1);}
    releaseGrenade(pendingThrow.type);
   }else if(pendingThrow.stage==='released'&&pendingThrow.age>.55){
    pendingThrow=null;clearGrenadeView();updateHud();
   }
  }
  if(grenadeView){grenadeView.mixer.update(dt);grenadeView.age+=dt}
  // syncAim() runs each frame and otherwise unhides the gun over the grenade.
  if(vm&&(pendingThrow||grenadeView))vm.visible=false;
  for(const p of projectiles.slice())updateProjectile(p,dt);
  updateBotThrows(dt);
  for(const c of smokeClouds.slice()){
   if(!GrenadeFX15B.updateSmoke(c,dt)){
    GrenadeFX15B.removeSmoke(c);smokeClouds.splice(smokeClouds.indexOf(c),1);
   }
  }
  GrenadeFX15B.update(dt);
  if(flashLayers.length)updateFlash(dt);

  for(const d of dropped)if(d.flight&&!advanceDropFlight(d.mesh,d.flight,dt))d.flight=null;
  scanKits(dt);scanBotWeapons(dt);
  pickupScan-=dt;if(pickupScan<=0){pickupScan=.1;syncPickup();}
 }
 let pickupScan=0;
 function clearItemDrops(){for(const d of dropped.slice())removeDrop(d);for(const d of kitDrops.slice())removeKit(d);kitScan=weaponScan=pickupScan=0;}
 function updateFlash(dt){
  activeFlash=flashStart=0;
  for(let i=flashLayers.length-1;i>=0;i--){
   const layer=flashLayers[i];layer.age+=dt;
   if(layer.age>=layer.data.duration){flashLayers.splice(i,1);continue;}
   activeFlash=Math.max(activeFlash,Grenade14D.flashOpacity(layer.age,layer.data));
   flashStart=Math.max(flashStart,layer.data.duration-layer.age);
  }
  $('flashEffect').style.opacity=String(activeFlash);
 }
 function resetRound(){
  pendingThrow=null;clearGrenadeView();clearItemDrops();
  for(const b of bots){b.pendingBotThrow=null;b.grenadeVisual=null;}
  for(const p of projectiles.slice())removeProjectile(p);
  for(const c of smokeClouds.slice())GrenadeFX15B.removeSmoke(c);
  smokeClouds.length=0;GrenadeFX15B.reset();shieldRaised=false;if(typeof Phase14B!=='undefined'&&weaponInstances.shield)Phase14B.setRaised(weaponInstances.shield,false);crouchRequested=mobileCrouch=crouching=false;crouchBlend=0;
  activeFlash=flashStart=0;flashLayers.length=0;$('flashEffect').style.opacity=0;closePickup();dismissedDrop=null;
 }
 function resetMatch(){resetRound();nightVisionActive=false;silenced.usp=true;silenced.m4a1=true;famasBurst=glockBurst=false;WeaponModes15C.cancel();document.body.classList.remove('night-vision')}
 function releaseLayoutDrag(){const old=dragging;dragging=null;if(old){const btn=$(old.id);if(btn?.hasPointerCapture?.(old.pointer))try{btn.releasePointerCapture(old.pointer)}catch(_){}}}
 let editorReturnMenu=false,editorReturnSettings=false,activeProfile='1',snapGrid=false;
 function profileStorageKey(p=activeProfile){return p==='1'?STORAGE:STORAGE+'-p'+p}
 function loadProfile(p=activeProfile){
  activeProfile=['1','2','3'].includes(String(p))?String(p):'1';
  try{localStorage.setItem(PROFILE_KEY,activeProfile)}catch(_){}
  try{const saved=JSON.parse(localStorage.getItem(profileStorageKey(activeProfile))||'{}');config=(saved&&typeof saved==='object')?saved:{}}catch(e){config={}}
  const sel=$('layoutProfile');if(sel&&sel.value!==activeProfile)sel.value=activeProfile;
  applyControls();
 }
 function cancelEdit(){
  releaseLayoutDrag();editor=false;document.body.classList.remove('layout-edit','layout-grid-snap');$('controlEditor').classList.add('hidden');
  if(editorReturnMenu&&!(typeof running!=='undefined'&&running))$('menu')?.classList.remove('hidden');
  if(editorReturnSettings)$('settingsScreen')?.classList.remove('hidden');
  editorReturnMenu=false;editorReturnSettings=false;
 }
 function saveControls(){try{localStorage.setItem(profileStorageKey(activeProfile),JSON.stringify(config))}catch(e){console.warn('Control layout not saved',e)}cancelEdit()}
 function clearStyle(btn){for(const v of ['left','top','right','bottom','transform','width','height','opacity','--chip-scale','--hud-scale'])btn.style.removeProperty(v);btn.classList.remove('layout-user-hidden')}
 function normalizeLayout(raw){
  const out={};if(!raw||typeof raw!=='object')return out;
  for(const id of controls){const p=raw[id];if(!p||![p.x,p.y,p.size,p.opacity].every(Number.isFinite))continue;
   out[id]={x:clamp(p.x,0,100),y:clamp(p.y,0,100),size:clamp(p.size,36,96),opacity:clamp(p.opacity,.3,1),hidden:!!p.hidden};}return out;
 }
 function applyControls(){
  config=normalizeLayout(config);
  for(const id of controls){const b=$(id);if(!b)continue;const p=config[id];clearStyle(b);
   if(!p)continue;
   b.classList.toggle('layout-user-hidden',!!p.hidden);
   if(id==='cross'){
    b.style.opacity=p.opacity;
    b.style.transform='scale('+clamp(p.size/52,.6,1.8)+')';
    continue;
   }
   if(id==='chips'){
    b.style.left=`clamp(calc(var(--safe-l, 0px) + 12vw), ${p.x}%, calc(100% - var(--safe-r, 0px) - 12vw))`;
    b.style.top=`clamp(calc(var(--safe-t, 0px) + 20px), ${p.y}%, calc(100% - var(--safe-b, 0px) - 20px))`;
    b.style.right='auto';b.style.bottom='auto';b.style.transform='translate(-50%,-50%)';
    b.style.opacity=p.opacity;b.style.setProperty('--chip-scale',String(p.size/52));
    continue;
   }
   if(HUD_WIDGET_IDS.includes(id)){
    const scale=clamp(p.size/52,.65,1.65);
    b.style.left=`clamp(calc(env(safe-area-inset-left, 0px) + 28px), ${p.x}%, calc(100% - env(safe-area-inset-right, 0px) - 28px))`;
    b.style.top=`clamp(calc(env(safe-area-inset-top, 0px) + 18px), ${p.y}%, calc(100% - env(safe-area-inset-bottom, 0px) - 18px))`;
    b.style.right='auto';b.style.bottom='auto';b.style.transform=`translate(-50%,-50%) scale(${scale})`;
    b.style.opacity=p.opacity;
    continue;
   }
   const half=p.size/2;
   b.style.left=`clamp(calc(env(safe-area-inset-left, 0px) + ${half}px), ${p.x}%, calc(100% - env(safe-area-inset-right, 0px) - ${half}px))`;
   b.style.top=`clamp(calc(env(safe-area-inset-top, 0px) + ${half}px), ${p.y}%, calc(100% - env(safe-area-inset-bottom, 0px) - ${half}px))`;
   b.style.right='auto';b.style.bottom='auto';b.style.transform='translate(-50%,-50%)';
   b.style.setProperty('width',p.size+'px','important');b.style.setProperty('height',p.size+'px','important');b.style.opacity=p.opacity;
  }
 }
 // CS 1.6 Android (Xash3D) reference layout matching IMG_3057 / IMG_3058
 const CLASSIC_LAYOUT={
  fire:[88,66],ads:[81,46],jump:[94,44],rel:[79,67],swap:[94,28],buybtn:[50,91],
  grenadeBtn:[72,67],grenadeTypeBtn:[72,49],crouchBtn:[93,86],walkBtn:[14,84],pickupBtn:[94,65],
  nvgBtn:[34,9],dropBtn:[40,9],settingsGameBtn:[47,9],flashBtn:[54,9],teamBtn:[61,9],
  sprayBtn:[84,9],scoreBtn:[91,9],radioBtn:[5,55],
  chips:[20,10],radar:[6,14],hp:[8,94],armor:[20,94],economy:[91,78],ammo:[91,94],cross:[50,50]
 };
 const SMALL_UTILITY_IDS=['nvgBtn','scoreBtn','radioBtn','dropBtn','flashBtn','sprayBtn','settingsGameBtn','teamBtn'];
 function defaultEntry(id){
  const fb=CLASSIC_LAYOUT[id]||[50,50];
  const sz=id==='fire'?66:(HUD_WIDGET_IDS.includes(id)?52:(SMALL_UTILITY_IDS.includes(id)?40:48));
  return {x:fb[0],y:fb[1],size:sz,opacity:.85,hidden:false};
 }
 function ensureLayout(){
  const rect=document.documentElement.getBoundingClientRect();
  for(const id of controls){const b=$(id);if(!b||config[id])continue;
   if(HUD_WIDGET_IDS.includes(id)){config[id]=defaultEntry(id);continue;}
   const r=b.getBoundingClientRect();
   if(!r.width||!r.height||(r.left===0&&r.top===0)){config[id]=defaultEntry(id);continue;}
   config[id]={x:clamp(((r.left+r.width/2)/Math.max(1,rect.width))*100,3,97),y:clamp(((r.top+r.height/2)/Math.max(1,rect.height))*100,7,96),size:Math.round(r.width)||52,opacity:.85,hidden:false}}
 }
 function presets(type){
  const layouts={
   classic:CLASSIC_LAYOUT,
   two:{fire:[89,68],ads:[79,72],jump:[90,89],rel:[78,52],swap:[94,45],buybtn:[50,91],grenadeBtn:[68,68],grenadeTypeBtn:[68,50],crouchBtn:[79,89],walkBtn:[16,74],pickupBtn:[68,34],nvgBtn:[34,9],dropBtn:[41,9],settingsGameBtn:[48,9],flashBtn:[55,9],teamBtn:[62,9],sprayBtn:[84,9],scoreBtn:[91,9],radioBtn:[6,54]},
   three:{fire:[88,24],ads:[77,69],jump:[90,88],rel:[90,67],swap:[92,46],buybtn:[50,91],grenadeBtn:[67,71],grenadeTypeBtn:[67,53],crouchBtn:[78,88],walkBtn:[16,74],pickupBtn:[67,35],nvgBtn:[34,9],dropBtn:[41,9],settingsGameBtn:[48,9],flashBtn:[55,9],teamBtn:[62,9],sprayBtn:[84,9],scoreBtn:[91,9],radioBtn:[6,54]},
   four:{fire:[13,24],ads:[77,65],jump:[90,85],rel:[90,65],swap:[91,46],buybtn:[50,91],grenadeBtn:[66,70],grenadeTypeBtn:[66,52],crouchBtn:[78,86],walkBtn:[16,60],pickupBtn:[66,34],nvgBtn:[34,9],dropBtn:[41,9],settingsGameBtn:[48,9],flashBtn:[55,9],teamBtn:[62,9],sprayBtn:[84,9],scoreBtn:[91,9],radioBtn:[6,54]}
  };
  const current=layouts[type];if(!current)return;
  for(const id of controls){if(!current[id])continue;config[id]={x:current[id][0],y:current[id][1],size:id==='fire'?66:(HUD_WIDGET_IDS.includes(id)?52:(SMALL_UTILITY_IDS.includes(id)?40:48)),opacity:.85,hidden:false}}
  applyControls();
 }
 function openEditor(){
  editorReturnMenu=!(typeof running!=='undefined'&&running)&&!$('menu')?.classList.contains('hidden');
  editorReturnSettings=!$('settingsScreen')?.classList.contains('hidden');
  $('settingsScreen')?.classList.add('hidden');
  $('menu')?.classList.add('hidden');
  editor=true;document.body.classList.add('layout-edit');document.body.classList.toggle('layout-grid-snap',snapGrid);$('controlEditor').classList.remove('hidden');
  ensureLayout();selectControl(selectedControl);applyControls();
 }
 const CONTROL_LABELS={fire:'FIRE',ads:'ATTACK 2',jump:'JUMP',rel:'RELOAD',swap:'SWAP',buybtn:'BUY',grenadeBtn:'GRENADE',grenadeTypeBtn:'GREN TYPE',crouchBtn:'CROUCH',walkBtn:'WALK',pickupBtn:'USE',nvgBtn:'NVG',radioBtn:'RADIO',scoreBtn:'SCORE',dropBtn:'DROP',flashBtn:'FLASHLIGHT',sprayBtn:'SPRAY',teamBtn:'TEAM',settingsGameBtn:'SETTINGS',chips:'WEAPON SLOTS',radar:'RADAR',hp:'HEALTH',armor:'ARMOR',ammo:'AMMO',economy:'MONEY',cross:'CROSSHAIR'};
 function selectControl(id){
  selectedControl=id;$('layoutCurrent').textContent=CONTROL_LABELS[id]||id.replace('Btn','').toUpperCase();
  $('layoutSize').value=config[id]?.size||52;$('layoutOpacity').value=config[id]?.opacity||.85;
  const hb=$('layoutToggleHide');if(hb)hb.textContent=config[id]?.hidden?'TAMPILKAN':'SEMBUNYIKAN';
  controls.forEach(key=>$(key)?.classList.toggle('layout-selected',key===id));
 }
 function initControlEditor(){
  $('controlLayoutBtn').addEventListener('click',openEditor);
  $('layoutSave').addEventListener('click',saveControls);
  $('layoutCancel').addEventListener('click',()=>{loadProfile(activeProfile);cancelEdit()});
  $('layoutReset').addEventListener('click',()=>{config={};applyControls();ensureLayout();applyControls();selectControl(selectedControl)});
  $('layoutResetOne')?.addEventListener('click',()=>{ensureLayout();config[selectedControl]=defaultEntry(selectedControl);applyControls();selectControl(selectedControl)});
  $('layoutToggleHide')?.addEventListener('click',()=>{ensureLayout();config[selectedControl].hidden=!config[selectedControl].hidden;applyControls();selectControl(selectedControl)});
  $('layoutSnapGrid')?.addEventListener('change',e=>{snapGrid=!!e.target.checked;document.body.classList.toggle('layout-grid-snap',snapGrid)});
  $('layoutProfile')?.addEventListener('change',e=>{loadProfile(e.target.value);ensureLayout();applyControls();selectControl(selectedControl)});
  document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{presets(b.dataset.preset);selectControl(selectedControl)}));
  $('layoutSize').addEventListener('input',e=>{ensureLayout();config[selectedControl].size=+e.target.value;applyControls()});
  $('layoutOpacity').addEventListener('input',e=>{ensureLayout();config[selectedControl].opacity=+e.target.value;applyControls()});
  for(const id of controls){const b=$(id);if(!b)continue;
   b.addEventListener('pointerdown',e=>{
    if(!editor)return;e.preventDefault();e.stopImmediatePropagation();if(dragging)return;try{b.setPointerCapture(e.pointerId)}catch(_){}
    dragging={id,pointer:e.pointerId};selectControl(id);
   },true);
   b.addEventListener('pointermove',e=>{
    if(!editor||dragging?.id!==id||dragging.pointer!==e.pointerId)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(id==='cross')return; // crosshair stays centered; resize/opacity via sliders
    const w=innerWidth,h=innerHeight;
    let nx=clamp(e.clientX/w*100,3,97),ny=clamp(e.clientY/h*100,6,96);
    if(snapGrid){nx=Math.round(nx/2)*2;ny=Math.round(ny/2)*2;}
    config[id].x=nx;config[id].y=ny;applyControls();
   },true);
   for(const kind of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(kind,e=>{if(!editor)return;e.preventDefault();e.stopImmediatePropagation();if(dragging?.id===id&&dragging.pointer===e.pointerId)dragging=null},true);
   b.addEventListener('click',e=>{if(editor){e.preventDefault();e.stopImmediatePropagation()}},true);
  }
 }
 function setupIcons(){
  const names={fire:'Tembak',ads:'Bidik / fungsi senjata',jump:'Lompat',rel:'Reload',swap:'Ganti senjata',buybtn:'Beli',grenadeBtn:'Lempar grenade',grenadeTypeBtn:'Pilih grenade',crouchBtn:'Jongkok',walkBtn:'Walk',pickupBtn:'Use / ambil senjata',nvgBtn:'Night vision',radioBtn:'Perintah radio',scoreBtn:'Scoreboard',dropBtn:'Drop weapon',flashBtn:'Flashlight',sprayBtn:'Spray logo',teamBtn:'Change team',settingsGameBtn:'Settings'};
  for(const id of controls){const b=$(id);if(!b||HUD_WIDGET_IDS.includes(id)||!icons[id])continue;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>';
   b.setAttribute('role','button');b.setAttribute('tabindex','0');b.setAttribute('aria-label',names[id]||id);b.title=names[id]||id;
  }
  const pb=$('pauseBtn');if(pb)pb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+icons.pauseBtn+'</svg>';
 }
 function setup(){
  setupIcons();initControlEditor();GrenadeFX15B.preload();
  try{activeProfile=localStorage.getItem(PROFILE_KEY)||'1'}catch(_){activeProfile='1'}
  loadProfile(activeProfile);
  for(const kind of ['pointerup','pointercancel'])window.addEventListener?.(kind,e=>{if(dragging?.pointer===e.pointerId)releaseLayoutDrag()},true);
  document.addEventListener('blockstrike:reset-controls',releaseLayoutDrag);
  const crouchButton=$('crouchBtn');
  try{crouchMode=localStorage.getItem('block-strike-crouch-mode')==='hold'?'hold':'toggle'}catch(e){}
  $('crouchMode').value=crouchMode;
  $('crouchMode').addEventListener('change',e=>{crouchMode=e.target.value;mobileCrouch=false;try{localStorage.setItem('block-strike-crouch-mode',crouchMode)}catch(err){}});
  let crouchPointer=null,crouchEpoch=0;
  crouchButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(blocked()||crouchPointer!==null||e.button!==0)return;crouchPointer=e.pointerId;crouchEpoch++;try{crouchButton.setPointerCapture(e.pointerId)}catch(_){}mobileCrouch=crouchMode==='hold'?true:!mobileCrouch;updateCrouch();updateHud()});
  const finishCrouch=e=>{if(e.pointerId!==crouchPointer)return;crouchPointer=null;crouchEpoch++;if(crouchMode==='hold'){mobileCrouch=false;updateCrouch()}if(crouchButton.hasPointerCapture?.(e.pointerId))try{crouchButton.releasePointerCapture(e.pointerId)}catch(_){}};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])crouchButton.addEventListener(type,finishCrouch);
  for(const type of ['pointerup','pointercancel'])window.addEventListener?.(type,finishCrouch,true);
  for(const type of ['touchend','touchcancel'])window.addEventListener?.(type,e=>{if(e.touches.length||crouchPointer===null)return;const id=crouchPointer,epoch=crouchEpoch;setTimeout(()=>{if(crouchEpoch===epoch&&crouchPointer===id)finishCrouch({pointerId:id})},80)},{capture:true,passive:true});
  document.addEventListener('blockstrike:reset-controls',()=>{const old=crouchPointer;crouchPointer=null;crouchEpoch++;if(old!==null&&crouchButton.hasPointerCapture?.(old))try{crouchButton.releasePointerCapture(old)}catch(_){}});

  $('nvgBtn').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggleNightVision()});
  $('grenadeTypeBtn').addEventListener('click',cycleGrenade);
  $('pickupBtn').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();useNearby()});
  $('pickupAccept').addEventListener('click',pickupNearest);$('pickupCancel').addEventListener('click',()=>closePickup());
  updateHud();
 }
 setup();
 return {get famasBurst(){return famasBurst},get glockBurst(){return glockBurst},burstOn:k=>k==='famas'?famasBurst:k==='glock18'?glockBurst:false,get crouching(){return crouching},get crouchBlend(){return crouchBlend},get shieldRaised(){return shieldRaised},
  loadWorldModel,settleWorldModels,releaseWorldModels,orientGoldSrcWorld,unsilenced,firingSound,shieldPistol,lowerShield,secondaryAction,toggleNightVision,updateHud,cancelEdit,
  setCrouchInput,updateCrouch,releaseControls,blockShieldHit,shieldImpact,
  shieldActiveWeapon,tossItem,advanceDropFlight,dropBotWeapon,dropForPurchase,dropPlayerOnDeath,dropPlayerWeapon,dropDefuseKit,canSeeItem,itemFloor,clearItemDrops,pickupNearest,useNearby,blocksSight,throwGrenade,commitGrenade,cancelGrenade,cycleGrenade,handlingGrenade:()=>!!pendingThrow,getViewmodel:()=>grenadeView?.group||null,throwBotGrenade,grenadeThreat,resetRound,resetMatch,update,
  getDebugState:()=>({projectiles:projectiles.length,smoke:smokeClouds.length,pendingThrow:pendingThrow?.stage||null,
   grenadeTypes:projectiles.map(p=>p.type),grenadeBounces:projectiles.map(p=>p.bounces),smokeRadii:smokeClouds.map(c=>c.radius),
   flashStrength:activeFlash,flashTimer:flashStart,dropped:dropped.length,kitDrops:kitDrops.length,nightVisionActive,shieldRaised,crouching,fx:GrenadeFX15B.debug()})};
})();
