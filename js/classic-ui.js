/* Classic menus; purchases are checked at the transaction boundary. */
const BUY={pistols:['usp','glock18','p228','deagle','elite','fiveseven'],shotguns:['m3','xm1014'],smgs:['mac10','tmp','mp5','ump45','p90'],rifles:['galil','ak47','famas','m4a1','aug','sg552','scout','awp','g3sg1','sg550'],machineguns:['m249'],
 primaryAmmo:[{id:'primaryAmmo',name:'PRIMARY AMMO',price:60,desc:'Isi cadangan senjata utama'}],secondaryAmmo:[{id:'secondaryAmmo',name:'SECONDARY AMMO',price:40,desc:'Isi cadangan pistol'}],equipment:[
 {id:'kevlar',name:'KEVLAR VEST',price:650,desc:'Armor 100'}, {id:'helmet',name:'VEST + HELMET',price:1000,desc:'Armor 100 + helmet'},
 {id:'flash',name:'FLASHBANG',price:200,desc:'Maksimum 2'}, {id:'he',name:'HE GRENADE',price:300,desc:'Maksimum 1'}, {id:'smoke',name:'SMOKE GRENADE',price:300,desc:'Maksimum 1'},
 {id:'shield',name:'TACTICAL SHIELD',price:2200,desc:'CT only · uses primary slot'}, {id:'defuse',name:'DEFUSE KIT',price:200,desc:'CT only · defuse in 5 seconds'}, {id:'nightvision',name:'NIGHT VISION',price:1250,desc:'Penglihatan untuk area gelap'}]};
let activeBuyTab='',playerClass='gign',playerAvatar;
function ammoWeapon(id){return inventory.find(k=>W[k].slot===(id==='primaryAmmo'?'primary':'pistol'))}
function getItem(id){if(typeof id!=='string'||id==='knife')return null;if(id==='primaryAmmo'||id==='secondaryAmmo'){const key=ammoWeapon(id),offer=Economy45.ammoOffer(key,A[key]?.res||0);return {id,name:id==='primaryAmmo'?'PRIMARY AMMO':'SECONDARY AMMO',price:offer?.price??0,desc:offer?`+${offer.count} rounds · ${A[key].res}/${offer.max}`:'NO WEAPON'}}if(id==='helmet')return {id,name:'VEST + HELMET',price:Combat12.armorPrice(id,armor,helmet),desc:armor>=100&&!helmet?'HELMET UPGRADE':helmet?'REFILL ARMOR':'Armor 100 + helmet'};if(Object.hasOwn(W,id))return {id,name:WeaponImport.active(id)?.name||W[id].n,price:W[id].price,desc:id==='shield'?'CT · Perisai + pistol':' '+W[id].mag+' rounds · '+(W[id].team||'ALL TEAMS')};return Object.values(BUY).flat().find(x=>typeof x==='object'&&x.id===id)}
function buyReason(item){
 const id=item.id,w=W[id];if(!running||P.hp<=0||Phase13.isSpectating()||roundWait>0||buyTime<=0||!inBuyZone())return 'BUY ZONE CLOSED';
 const shieldRule=Phase14C.guardPurchase(id,inventory,W,playerTeam);if(shieldRule)return shieldRule;
 if(w?.team&&w.team!==playerTeam)return w.team+' ONLY';
 if(w&&inventory.includes(id))return 'OWNED';
 if((id==='elite'&&inventory.includes('shield'))||(id==='shield'&&inventory.includes('elite')))return 'DUAL ELITES NOT COMPATIBLE WITH SHIELD';
 if(id==='defuse'){if(!BombMode.active())return 'ELIMINATION MODE';if(playerTeam!=='CT')return 'CT ONLY';if(defuseKit)return 'OWNED'}
 if(id==='kevlar'&&armor>=100||id==='helmet'&&armor>=100&&helmet||id==='nightvision'&&nightVision)return 'OWNED';
 if(['he','flash','smoke'].includes(id)&&grenades[id]>=(id==='flash'?2:1))return 'FULL';
 if(id.endsWith('Ammo')){const k=inventory.find(k=>W[k].slot===(id==='primaryAmmo'?'primary':'pistol'));if(!k)return 'NO WEAPON';if(A[k].res>=W[k].res)return 'FULL'}
 if(money<item.price)return 'NOT ENOUGH MONEY';return '';
}
function openBuyMenu(){
 if(!running||P.hp<=0||Phase13.isSpectating()||roundWait>0)return;Phase10.closeRadio();if(buyTime<=0||!inBuyZone()){say('BUY ZONE CLOSED');return}
 resetInputs();aiming=false;syncAim();$('buyMenu').classList.remove('hidden');renderBuyTab('');if(document.pointerLockElement)document.exitPointerLock();$('closeBuy').focus();
}
function closeBuyMenu(){resetInputs();$('buyMenu').classList.add('hidden');if(running&&!isT)requestLock()}
function renderBuyTab(tab){
 activeBuyTab=tab;const box=$('buyItems');box.replaceChildren();
 document.querySelectorAll('#buyTabs [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 $('buyCategory').textContent=tab?document.querySelector('#buyTabs [data-tab="'+tab+'"]').textContent.replace(/^\d\s*/,''):'SELECT A CATEGORY';
 if(!tab){box.innerHTML='<div class="armory-intro"><img src="assets/ui/cs16/ak47.png" alt="AK-47"><strong>PREPARE TO FIGHT</strong><p>Pilih kategori, lalu senjata atau perlengkapan. Pembelian hanya tersedia di buy zone.</p><small>1–8 CATEGORY · 9 CANCEL · ESC CLOSE</small></div>'}
 (BUY[tab]||[]).forEach(entry=>{
  const item=getItem(typeof entry==='string'?entry:entry.id),reason=buyReason(item),b=document.createElement('button');
  b.className='buy-item';b.dataset.item=item.id;b.disabled=!!reason;
  const icon=item.id==='nightvision'?'nightvision.svg':item.id.endsWith('Ammo')?'ammo.svg':item.id==='defuse'?'defuse.png':item.id+'.png';
  const cs16Icon=WeaponImport.imageUrl(item.id)||CS16VGUI.icon(item.id);
  const img=document.createElement('img');img.className='buy-icon';img.src=cs16Icon||'assets/ui/icons/'+icon;img.alt=item.name;
  const info=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('span'),state=document.createElement('small'),price=document.createElement('b');
  title.textContent=item.name;desc.textContent=item.desc;state.textContent=reason||'BUY';price.textContent='$'+item.price;
  info.append(title,desc,state);b.append(img,info,price);
  b.onclick=()=>purchase(item.id);box.appendChild(b);
 });
 $('buyCash').textContent='$'+money;$('buyContext').textContent=playerTeam+' · BUY '+Math.ceil(buyTime);$('buyHint').textContent=tab?'Pilih item untuk membeli':'Pilih kategori di sebelah kiri';
 box.scrollTop=0;
}
function purchase(id){
 const item=getItem(id);if(!item)return false;const reason=buyReason(item);if(reason){$('buyHint').textContent=reason;return false}
 if(W[id]){const slot=W[id].slot,old=inventory.find(k=>W[k].slot===slot);if(old&&!Phase9.dropForPurchase(old)){ $('buyHint').textContent='TOO MANY DROPPED WEAPONS';return false;}inventory=inventory.filter(k=>W[k].slot!==slot);inventory.splice(slot==='pistol'?0:Math.min(1,inventory.length),0,id);playerAmmo(id,W[id].mag);setW(inventory.indexOf(id));}
 else if(id==='defuse')defuseKit=true;
 else if(id==='kevlar')armor=100;
 else if(id==='helmet'){armor=100;helmet=true}
 else if(['flash','he','smoke'].includes(id))grenades[id]++;
 else if(id==='nightvision'){nightVision=true;Phase9.updateHud()}
 else if(id.endsWith('Ammo')){const k=inventory.find(k=>W[k].slot===(id==='primaryAmmo'?'primary':'pistol'));Economy45.grant(ammoPool,k,Economy45.spec(k).pack)}
 money-=item.price;CS16SFX.purchase(item.id);Phase9.updateHud();const scroll=$('buyItems').scrollTop;renderBuyTab(activeBuyTab);$('buyItems').scrollTop=scroll;$('buyHint').textContent='PURCHASED · '+item.name;hud();return true;
}
document.querySelectorAll('#buyTabs [data-tab]').forEach(b=>b.onclick=()=>renderBuyTab(b.dataset.tab));
$('closeBuy').onclick=$('closeBuy2').onclick=$('buyCancel').onclick=closeBuyMenu;
$('buyBack').onclick=()=>renderBuyTab('');$('buybtn').onclick=openBuyMenu;
for(const type of ['pointerdown','pointermove','pointerup','wheel'])$('buyMenu').addEventListener(type,e=>e.stopPropagation());
$('buyMenu').addEventListener('keydown',e=>{
 if(e.code==='Escape'){e.stopPropagation();closeBuyMenu()}
 if(e.code==='Tab'){const focus=[...$('buyMenu').querySelectorAll('button:not(:disabled)')];if(!focus.length)return;let n=focus.indexOf(document.activeElement)+(e.shiftKey?-1:1);e.preventDefault();focus[(n+focus.length)%focus.length].focus()}
});
addEventListener('keydown',e=>{if($('buyMenu').classList.contains('hidden'))return;if(/^Digit[1-8]$/.test(e.code)){e.preventDefault();renderBuyTab(Object.keys(BUY)[+e.code[5]-1])}if(e.code==='Digit9')closeBuyMenu()});
const CLASS_NAMES={gign:'GIGN',gsg9:'GSG-9',sas:'SAS',urban:'SEAL TEAM 6',arctic:'ARCTIC AVENGERS',guerilla:'GUERILLA WARFARE',leet:'ELITE CREW',terror:'PHOENIX CONNEXION'};
async function showClasses(){
 await CharacterImport.ready;
 $('teamScreen').classList.add('hidden');$('classScreen').classList.remove('hidden');$('classTitle').textContent=playerTeam==='CT'?'CT Forces / Choose a class':'Terrorists / Choose a class';
 const names=playerTeam==='CT'?CTN:TN;if(!names.includes(playerClass))playerClass=names[0];
 $('classOptions').replaceChildren();names.forEach((id,i)=>{const b=document.createElement('button');b.dataset.class=id;b.className='class-card'+(playerClass===id?' selected':'');const image=document.createElement('img');const mod=CharacterImport.active(id);image.alt=mod?.name||CLASS_NAMES[id];if(mod?.model){image.alt='Loading '+(mod.name||id);CharacterImport.preview(id,THREE).then(url=>{if(!b.isConnected)return;if(url){image.src=url;image.alt=mod.name||id;}else image.alt='Mod preview unavailable';});}else image.src=CharacterImport.image(id)||'assets/ui/cs16/'+id+'.png';const title=document.createElement('strong');title.textContent=(i+1)+' '+(mod?.name||CLASS_NAMES[id])+(mod?.gender==='female'?' · Female':mod?.gender==='male'?' · Male':'');b.append(image,title);b.onclick=()=>{playerClass=id;document.querySelectorAll('.class-card').forEach(c=>c.classList.toggle('selected',c.dataset.class===id))};$('classOptions').appendChild(b)});
}
function createPlayerClass(){
 if(playerAvatar){S.remove(playerAvatar);playerAvatar.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()});playerAvatar=null}
 const gl=(playerTeam==='CT'?CTC:TC)[playerClass];if(!gl)return;
 try{playerAvatar=THREE.SkeletonUtils.clone(gl.scene)}catch(e){CharacterCompat.record(playerClass,'Player rig clone: '+String(e?.message||e));return;}playerAvatar.name='PLAYER_'+playerClass;playerAvatar.visible=false;playerAvatar.position.copy(P.pos);S.add(playerAvatar);
}
$('classBack').onclick=()=>{$('classScreen').classList.add('hidden');$('teamScreen').classList.remove('hidden')};
$('startMatch').onclick=beginMatch;
$('loadBack').onclick=()=>{
 ['loadingScreen','mapScreen','matchConfigScreen','teamScreen','classScreen'].forEach(id=>$(id).classList.add('hidden'));
 over=true;pauseToMenu();$('resumeBtn').classList.add('hidden');
};
$('settingsBtn').onclick=()=>$('settingsScreen').classList.remove('hidden');
$('creditsBtn').onclick=()=>$('creditsScreen').classList.remove('hidden');
$('selectMapBtn').onclick=$('go').onclick;
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).classList.add('hidden'));
$('pauseBtn').onclick=()=>{pauseToMenu();$('resumeBtn').classList.toggle('hidden',over||RuntimeHealth.halted())};
$('resumeBtn').onclick=()=>{if(!R||over||RuntimeHealth.blocked())return;$('menu').classList.add('hidden');document.body.classList.add('playing');running=true;t0=performance.now();resetInputs()};
$('volume').oninput=e=>masterVolume=+e.target.value;
const classicModelsField=$('classicModels'),weaponSourceField=$('weaponSource');
classicModelsField.value=CharacterImport.mode;weaponSourceField.value=WeaponImport.mode;
classicModelsField.addEventListener('change',()=>CharacterImport.setMode(classicModelsField.value));
weaponSourceField.addEventListener('change',()=>WeaponImport.setMode(weaponSourceField.value));
