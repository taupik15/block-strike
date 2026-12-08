/* CS 1.6 Features Pack (Batch 2–4):
 * - Real Flashlight (F / HUD toggle) with THREE.SpotLight
 * - Spray Logo decal (T / HUD button)
 * - F1 Autobuy / F2 Rebuy aliases
 * - Custom Touch HUD Layout Editor (drag, scale, opacity, persisted in localStorage)
 * - CS 1.6 Developer Console (~ / Menu button)
 * - Team Deathmatch (TDM) & Deathmatch (FFA) instant-respawn mode
 */
const CS16Features = (() => {
 'use strict';
 const HUD_STORAGE_KEY = 'bs.touchHudLayout.v1';
 const MODE_STORAGE_KEY = 'bs.matchMode.v1';
 const EDITABLE_IDS = [
  'fire', 'ads', 'jump', 'crouchBtn', 'rel', 'swap', 'walkBtn',
  'dropBtn', 'buybtn', 'radioBtn', 'scoreBtn', 'grenadeBtn',
  'bombUse', 'nvgBtn', 'flashlightBtn', 'sprayBtn'
 ];

 let flashLight = null, flashTarget = null, flashOn = false;
 let sprayDecals = [], sprayTex = null, lastSprayAt = -10;
 let matchMode = 'standard'; // 'standard' | 'tdm' | 'dm'
 let playerRespawnAt = 0, dmGoalKills = 50;
 const botRespawnQueue = [];
 const consoleHistory = [];
 let historyIdx = -1, consoleOpen = false, hudEditOpen = false, selectedHudEl = null;

 try {
  const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
  if (savedMode === 'tdm' || savedMode === 'dm' || savedMode === 'standard') matchMode = savedMode;
 } catch (_) {}

 function byId(id) { return document.getElementById(id); }

 /* ---------------- 1. FLASHLIGHT (F) ---------------- */
 function ensureFlashlight() {
  if (flashLight || typeof THREE === 'undefined' || typeof S === 'undefined' || typeof cam === 'undefined' || !S || !cam) return;
  flashLight = new THREE.SpotLight(0xfff4dc, 0, 24, Math.PI / 5.2, 0.55, 1.35);
  flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, 0, -10);
  cam.add(flashLight);
  cam.add(flashTarget);
  flashLight.target = flashTarget;
  if (!cam.parent) S.add(cam);
 }
 function toggleFlashlight(force) {
  if (typeof running === 'undefined' || !running) return;
  ensureFlashlight();
  flashOn = typeof force === 'boolean' ? force : !flashOn;
  if (flashLight) flashLight.intensity = flashOn ? 2.4 : 0;
  const btn = byId('flashlightBtn');
  if (btn) btn.classList.toggle('active', flashOn);
  if (typeof snd === 'function') snd(0.14, 0.04, flashOn ? 1900 : 1400);
 }

 /* ---------------- 2. SPRAY LOGO (T) ---------------- */
 function getSprayTexture() {
  if (sprayTex) return sprayTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffae00';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20, 24, 18, 0.72)';
  ctx.fill();
  ctx.fillStyle = '#ffae00';
  ctx.font = 'bold 46px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BS', 64, 56);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#f5e1a4';
  ctx.fillText('1.6', 64, 92);
  sprayTex = new THREE.CanvasTexture(cv);
  return sprayTex;
 }
 function clearSprays() {
  for (const m of sprayDecals) {
   m.parent?.remove(m);
   m.geometry?.dispose?.();
   m.material?.dispose?.();
  }
  sprayDecals.length = 0;
 }
 function placeSpray() {
  if (typeof running === 'undefined' || !running || typeof inputBlocked === 'function' && inputBlocked()) return;
  const now = performance.now() / 1000;
  if (now - lastSprayAt < 6) {
   if (typeof say === 'function') say('SPRAY COOLDOWN');
   return;
  }
  if (typeof cam === 'undefined' || typeof obsM === 'undefined' || !obsM.length || typeof S === 'undefined') return;
  const dir = new THREE.Vector3();
  cam.getWorldDirection(dir);
  const rc = new THREE.Raycaster(cam.position, dir, 0.05, 3.4);
  const hit = rc.intersectObjects(obsM, true).find(x => x.object.visible !== false && x.face);
  if (!hit) return;
  const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  if (normal.dot(dir) > 0) normal.negate();
  const geo = new THREE.PlaneGeometry(0.76, 0.76);
  const mat = new THREE.MeshBasicMaterial({
   map: getSprayTexture(),
   transparent: true,
   depthWrite: false,
   polygonOffset: true,
   polygonOffsetFactor: -4
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(hit.point).addScaledVector(normal, 0.015);
  mesh.lookAt(mesh.position.clone().add(normal));
  S.add(mesh);
  sprayDecals.push(mesh);
  while (sprayDecals.length > 12) {
   const old = sprayDecals.shift();
   old.parent?.remove(old);
   old.geometry?.dispose?.();
   old.material?.dispose?.();
  }
  lastSprayAt = now;
  if (typeof snd === 'function') snd(0.18, 0.14, 2400);
 }

 /* ---------------- 3. CUSTOM TOUCH HUD LAYOUT EDITOR ---------------- */
 function loadHudLayout() {
  try { return JSON.parse(localStorage.getItem(HUD_STORAGE_KEY) || '{}') || {}; }
  catch (_) { return {}; }
 }
 function saveHudLayout(data) {
  try { localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
 }
 function applyHudLayout() {
  const data = loadHudLayout();
  for (const id of EDITABLE_IDS) {
   const el = byId(id);
   if (!el) continue;
   const cfg = data[id];
   if (!cfg) {
    el.style.removeProperty('--hud-tx');
    el.style.removeProperty('--hud-ty');
    el.style.removeProperty('--hud-scale');
    el.style.removeProperty('opacity');
    el.classList.remove('bs-hud-custom');
    continue;
   }
   el.classList.add('bs-hud-custom');
   el.style.setProperty('--hud-tx', (cfg.tx || 0) + 'px');
   el.style.setProperty('--hud-ty', (cfg.ty || 0) + 'px');
   el.style.setProperty('--hud-scale', String(cfg.scale ?? 1));
   if (typeof cfg.opacity === 'number') el.style.opacity = String(cfg.opacity);
  }
 }
 function createHudEditorUI() {
  if (byId('csHudEditorBar')) return;
  const bar = document.createElement('div');
  bar.id = 'csHudEditorBar';
  bar.className = 'hidden';
  const title = document.createElement('strong');
  title.textContent = 'TOUCH HUD EDITOR — Drag tombol untuk memindahkan';
  const selLabel = document.createElement('span');
  selLabel.id = 'csHudSelLabel';
  selLabel.textContent = 'Pilih tombol';
  const sizeWrap = document.createElement('label');
  sizeWrap.textContent = 'Size ';
  const sizeIn = document.createElement('input');
  sizeIn.id = 'csHudSize'; sizeIn.type = 'range'; sizeIn.min = '60'; sizeIn.max = '160'; sizeIn.value = '100';
  sizeWrap.appendChild(sizeIn);
  const opWrap = document.createElement('label');
  opWrap.textContent = 'Opacity ';
  const opIn = document.createElement('input');
  opIn.id = 'csHudOpacity'; opIn.type = 'range'; opIn.min = '30'; opIn.max = '100'; opIn.value = '100';
  opWrap.appendChild(opIn);
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button'; resetBtn.textContent = 'RESET DEFAULT';
  const doneBtn = document.createElement('button');
  doneBtn.type = 'button'; doneBtn.className = 'primary'; doneBtn.textContent = 'SAVE & CLOSE';
  bar.append(title, selLabel, sizeWrap, opWrap, resetBtn, doneBtn);
  document.body.appendChild(bar);

  function updateSelected(patch) {
   if (!selectedHudEl) return;
   const data = loadHudLayout();
   const cur = data[selectedHudEl.id] || { tx: 0, ty: 0, scale: 1, opacity: 1 };
   data[selectedHudEl.id] = { ...cur, ...patch };
   saveHudLayout(data);
   applyHudLayout();
  }
  sizeIn.addEventListener('input', () => updateSelected({ scale: Number(sizeIn.value) / 100 }));
  opIn.addEventListener('input', () => updateSelected({ opacity: Number(opIn.value) / 100 }));
  resetBtn.addEventListener('click', () => {
   saveHudLayout({});
   applyHudLayout();
   sizeIn.value = '100';
   opIn.value = '100';
  });
  doneBtn.addEventListener('click', () => setHudEditor(false));

  let drag = null;
  document.addEventListener('pointerdown', e => {
   if (!hudEditOpen) return;
   const el = e.target?.closest?.(EDITABLE_IDS.map(id => '#' + id).join(','));
   if (!el) return;
   e.preventDefault(); e.stopPropagation();
   if (selectedHudEl) selectedHudEl.classList.remove('bs-hud-selected');
   selectedHudEl = el;
   el.classList.add('bs-hud-selected');
   const data = loadHudLayout();
   const cur = data[el.id] || { tx: 0, ty: 0, scale: 1, opacity: 1 };
   selLabel.textContent = '#' + el.id;
   sizeIn.value = String(Math.round((cur.scale ?? 1) * 100));
   opIn.value = String(Math.round((cur.opacity ?? 1) * 100));
   drag = { el, sx: e.clientX, sy: e.clientY, bx: cur.tx || 0, by: cur.ty || 0, pid: e.pointerId };
   el.setPointerCapture?.(e.pointerId);
  }, true);
  document.addEventListener('pointermove', e => {
   if (!drag || e.pointerId !== drag.pid) return;
   e.preventDefault(); e.stopPropagation();
   updateSelected({ tx: Math.round(drag.bx + (e.clientX - drag.sx)), ty: Math.round(drag.by + (e.clientY - drag.sy)) });
  }, true);
  const endDrag = e => { if (drag && e.pointerId === drag.pid) drag = null; };
  document.addEventListener('pointerup', endDrag, true);
  document.addEventListener('pointercancel', endDrag, true);
 }
 function setHudEditor(on) {
  createHudEditorUI();
  hudEditOpen = !!on;
  document.body.classList.toggle('bs-hud-editing', hudEditOpen);
  byId('csHudEditorBar')?.classList.toggle('hidden', !hudEditOpen);
  if (hudEditOpen) {
   byId('settingsScreen')?.classList.add('hidden');
   byId('menu')?.classList.add('hidden');
  } else if (selectedHudEl) {
   selectedHudEl.classList.remove('bs-hud-selected');
   selectedHudEl = null;
  }
 }

 /* ---------------- 4. CS 1.6 CONSOLE (~) ---------------- */
 function createConsoleUI() {
  if (byId('csConsole')) return;
  const wrap = document.createElement('div');
  wrap.id = 'csConsole';
  wrap.className = 'hidden';
  const hdr = document.createElement('header');
  const ttl = document.createElement('strong');
  ttl.textContent = 'BLOCK STRIKE CONSOLE (CS 1.6)';
  const cls = document.createElement('button');
  cls.type = 'button'; cls.textContent = '✕';
  cls.onclick = () => setConsole(false);
  hdr.append(ttl, cls);
  const log = document.createElement('pre');
  log.id = 'csConsoleLog';
  log.textContent = 'BLOCK STRIKE Console ready. Ketik "help" untuk daftar perintah.\n';
  const form = document.createElement('form');
  const inp = document.createElement('input');
  inp.id = 'csConsoleInput'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
  inp.placeholder = 'mp_startmoney 16000 · sv_restart 1 · mp_gamemode tdm';
  const run = document.createElement('button');
  run.type = 'submit'; run.textContent = 'SUBMIT';
  form.append(inp, run);
  wrap.append(hdr, log, form);
  document.body.appendChild(wrap);

  form.addEventListener('submit', e => {
   e.preventDefault();
   const line = inp.value.trim();
   if (!line) return;
   consoleHistory.push(line);
   historyIdx = consoleHistory.length;
   inp.value = '';
   execCommand(line);
  });
  inp.addEventListener('keydown', e => {
   e.stopPropagation();
   if (e.code === 'Escape' || e.code === 'Backquote') { e.preventDefault(); setConsole(false); return; }
   if (e.code === 'ArrowUp' && historyIdx > 0) { e.preventDefault(); inp.value = consoleHistory[--historyIdx] || ''; }
   if (e.code === 'ArrowDown' && historyIdx < consoleHistory.length) {
    e.preventDefault();
    historyIdx++;
    inp.value = consoleHistory[historyIdx] || '';
   }
  });
 }
 function printConsole(text) {
  const log = byId('csConsoleLog');
  if (!log) return;
  log.textContent += text + '\n';
  log.scrollTop = log.scrollHeight;
 }
 function setConsole(on) {
  createConsoleUI();
  consoleOpen = typeof on === 'boolean' ? on : !consoleOpen;
  byId('csConsole').classList.toggle('hidden', !consoleOpen);
  if (consoleOpen) {
   if (typeof resetInputs === 'function') resetInputs();
   if (document.pointerLockElement) document.exitPointerLock?.();
   byId('csConsoleInput')?.focus();
  }
 }
 function execCommand(raw) {
  printConsole('] ' + raw);
  const parts = raw.trim().split(/\s+/);
  const cmd = (parts[0] || '').toLowerCase();
  const arg = parts[1];
  const num = Number(arg);
  if (cmd === 'help') {
   printConsole('Commands: mp_startmoney, mp_roundtime, mp_freezetime, mp_friendlyfire, sv_gravity, bot_quota, bot_difficulty, bot_kill, sv_restart, mp_gamemode <standard|tdm|dm>, impulse 101, hud_edit, clear');
   return;
  }
  if (cmd === 'clear') { const l = byId('csConsoleLog'); if (l) l.textContent = ''; return; }
  if (cmd === 'hud_edit') { setConsole(false); setHudEditor(true); return; }
  if (cmd === 'impulse' && arg === '101') {
   if (typeof money !== 'undefined') { money = 16000; if (typeof hud === 'function') hud(); }
   printConsole('Money set to $16000.');
   return;
  }
  if (cmd === 'mp_startmoney') {
   if (!Number.isFinite(num)) { printConsole('mp_startmoney = ' + (window.PhaseMenu15?.rules?.startMoney ?? 800)); return; }
   const v = Math.max(800, Math.min(16000, Math.round(num)));
   if (window.PhaseMenu15?.rules) window.PhaseMenu15.rules.startMoney = v;
   if (typeof money !== 'undefined') { money = v; if (typeof hud === 'function') hud(); }
   printConsole('mp_startmoney set to ' + v);
   return;
  }
  if (cmd === 'mp_roundtime') {
   if (!Number.isFinite(num)) { printConsole('mp_roundtime = ' + (window.PhaseMenu15?.rules?.roundSeconds ?? 120)); return; }
   const v = Math.max(30, Math.min(600, Math.round(num)));
   if (window.PhaseMenu15?.rules) window.PhaseMenu15.rules.roundSeconds = v;
   if (typeof roundTime !== 'undefined') roundTime = v;
   printConsole('mp_roundtime set to ' + v + 's');
   return;
  }
  if (cmd === 'mp_freezetime') {
   if (!Number.isFinite(num)) { printConsole('mp_freezetime = ' + (window.PhaseMenu15?.rules?.freezeSeconds ?? 3)); return; }
   const v = Math.max(0, Math.min(15, Math.round(num)));
   if (window.PhaseMenu15?.rules) window.PhaseMenu15.rules.freezeSeconds = v;
   printConsole('mp_freezetime set to ' + v + 's');
   return;
  }
  if (cmd === 'mp_friendlyfire') {
   if (arg == null) { printConsole('mp_friendlyfire = ' + (window.GAME_FRIENDLY_FIRE ? 1 : 0)); return; }
   window.GAME_FRIENDLY_FIRE = arg === '1' || arg === 'true';
   printConsole('mp_friendlyfire set to ' + (window.GAME_FRIENDLY_FIRE ? 1 : 0));
   return;
  }
  if (cmd === 'sv_gravity') {
   if (!Number.isFinite(num)) { printConsole('sv_gravity = ' + (window.BSP?.GRAV ?? 800)); return; }
   const v = Math.max(100, Math.min(2000, Math.round(num)));
   if (window.BSP) window.BSP.GRAV = v;
   printConsole('sv_gravity set to ' + v);
   return;
  }
  if (cmd === 'bot_quota') {
   if (!Number.isFinite(num)) { printConsole('bot_quota = ' + ((window.Phase10?.config?.players || 10) - 1)); return; }
   const v = Math.max(0, Math.min(31, Math.round(num)));
   if (window.Phase10?.config) window.Phase10.config.players = v + 1;
   printConsole('bot_quota set to ' + v + ' (berlaku saat sv_restart 1 / ronde baru)');
   return;
  }
  if (cmd === 'bot_difficulty') {
   if (!['easy', 'normal', 'hard', 'expert'].includes(arg)) { printConsole('Usage: bot_difficulty <easy|normal|hard|expert>'); return; }
   if (window.Phase10?.config) window.Phase10.config.difficulty = arg;
   printConsole('bot_difficulty set to ' + arg);
   return;
  }
  if (cmd === 'bot_kill') {
   let killed = 0;
   if (typeof bots !== 'undefined' && typeof damageBot === 'function') {
    for (const b of bots.slice()) { if (!b.dead) { damageBot(b, 9999, 'generic', null, false, null, 'console'); killed++; } }
   }
   printConsole('Killed ' + killed + ' bots.');
   return;
  }
  if (cmd === 'sv_restart') {
   if (typeof startRound === 'function' && typeof running !== 'undefined' && running) {
    botRespawnQueue.length = 0;
    clearSprays();
    startRound();
    printConsole('Round restarted.');
   } else printConsole('Start a match first.');
   return;
  }
  if (cmd === 'mp_gamemode') {
   if (!arg) { printConsole('mp_gamemode = ' + matchMode); return; }
   if (!['standard', 'tdm', 'dm'].includes(arg.toLowerCase())) { printConsole('Usage: mp_gamemode <standard|tdm|dm>'); return; }
   setMatchMode(arg.toLowerCase());
   printConsole('mp_gamemode set to ' + matchMode);
   return;
  }
  printConsole('Unknown command: ' + cmd + ' (ketik "help")');
 }

 /* ---------------- 5. DEATHMATCH (FFA) & TEAM DEATHMATCH (TDM) ---------------- */
 function setMatchMode(m) {
  matchMode = ['standard', 'tdm', 'dm'].includes(m) ? m : 'standard';
  try { localStorage.setItem(MODE_STORAGE_KEY, matchMode); } catch (_) {}
  const sel = byId('csMatchModeSelect');
  if (sel && sel.value !== matchMode) sel.value = matchMode;
  if (typeof say === 'function' && typeof running !== 'undefined' && running) {
   say('MODE: ' + (matchMode === 'tdm' ? 'TEAM DEATHMATCH' : matchMode === 'dm' ? 'DEATHMATCH (FFA)' : 'CLASSIC CS 1.6'));
  }
 }
 function isRespawnMode() { return matchMode === 'tdm' || matchMode === 'dm'; }
 function pickSafeSpawn(team) {
  const col = window.bspCol;
  if (col?.spawnTeams) {
   const pool = matchMode === 'dm'
    ? [...(col.spawnTeams.CT || []), ...(col.spawnTeams.T || [])]
    : (col.spawnTeams[team] || col.spawns || []);
   if (pool.length) {
    let best = pool[0], bestDist = -1;
    for (const h of pool) {
     const g = BSP.toGame(col.T, h);
     let minD = Infinity;
     if (typeof bots !== 'undefined') {
      for (const b of bots) {
       if (b.dead) continue;
       const d = (b.g.position.x - g[0]) ** 2 + (b.g.position.z - g[2]) ** 2;
       if (d < minD) minD = d;
      }
     }
     if (minD > bestDist) { bestDist = minD; best = g; }
    }
    const y = BSP.snapSpawn(col, best[0], best[2]);
    return V(best[0], y, best[2]);
   }
  }
  return V(0, 1, 0);
 }
 function onBotDeath(b, byPlayer, attacker) {
  if (!isRespawnMode()) return false;
  const now = performance.now() / 1000;
  botRespawnQueue.push({ team: b.team, index: b.teamIndex || 0, at: now + 2.6 });
  if (byPlayer && typeof kills !== 'undefined' && kills >= dmGoalKills) {
   if (typeof say === 'function') say('MATCH COMPLETE — ' + dmGoalKills + ' KILLS!');
   if (typeof roundWait !== 'undefined') roundWait = 4;
  }
  return true; // prevent standard round-end elimination
 }
 function update(dt) {
  if (typeof running === 'undefined' || !running) return;
  if (isRespawnMode()) {
   // Keep buy available anytime in DM/TDM
   if (typeof buyTime !== 'undefined' && buyTime < 60) buyTime = 999;
   if (typeof freezeLeft !== 'undefined' && freezeLeft > 0) freezeLeft = 0;
   const now = performance.now() / 1000;
   // Instant player respawn after 2.5s
   if (typeof P !== 'undefined' && P.hp <= 0) {
    if (!playerRespawnAt) {
     playerRespawnAt = now + 2.5;
     if (typeof say === 'function') say('RESPAWNING IN 2.5s...');
    } else if (now >= playerRespawnAt) {
     playerRespawnAt = 0;
     const sp = pickSafeSpawn(playerTeam);
     P.pos.copy(sp); P.vy = 0; P.hp = 100;
     if (typeof armor !== 'undefined') { armor = 100; helmet = true; }
     if (typeof money !== 'undefined' && money < 4500) money = 4500;
     if (typeof Phase13 !== 'undefined') Phase13.exitSpectator?.();
     if (typeof hud === 'function') hud();
     if (typeof say === 'function') say('RESPAWNED');
    }
   } else playerRespawnAt = 0;
   // Bot respawns
   for (let i = botRespawnQueue.length - 1; i >= 0; i--) {
    if (now >= botRespawnQueue[i].at) {
     const item = botRespawnQueue.splice(i, 1)[0];
     if (typeof mkBot === 'function') {
      const sp = pickSafeSpawn(item.team);
      const nb = mkBot(item.team, item.index);
      if (nb?.g) {
       nb.g.position.copy(sp);
       nb.money = 4500;
       if (typeof equipBot === 'function') equipBot(nb, item.index);
      }
     }
    }
   }
  }
 }

 /* ---------------- 6. INJECT HUD BUTTONS, SETTINGS & KEYBINDS ---------------- */
 function mountUI() {
  // Mobile Flashlight & Spray buttons
  if (!byId('flashlightBtn')) {
   const fb = document.createElement('button');
   fb.id = 'flashlightBtn'; fb.type = 'button'; fb.className = 'ui cs16-extra-btn';
   fb.title = 'Flashlight (F)'; fb.textContent = '🔦';
   fb.onclick = e => { e.stopPropagation(); toggleFlashlight(); };
   document.body.appendChild(fb);
  }
  if (!byId('sprayBtn')) {
   const sb = document.createElement('button');
   sb.id = 'sprayBtn'; sb.type = 'button'; sb.className = 'ui cs16-extra-btn';
   sb.title = 'Spray Logo (T)'; sb.textContent = '🎨';
   sb.onclick = e => { e.stopPropagation(); placeSpray(); };
   document.body.appendChild(sb);
  }
  // Inject Settings controls: Match Mode, Touch HUD Editor, Console
  const settings = byId('settingsScreen');
  if (settings && !byId('cs16ExtrasPanel')) {
   const box = settings.querySelector('.panel, .settings-body, .modal-body') || settings;
   const panel = document.createElement('div');
   panel.id = 'cs16ExtrasPanel';
   panel.className = 'cs16-extras-panel';
   const lbl = document.createElement('label');
   lbl.textContent = 'Mode Permainan ';
   const sel = document.createElement('select');
   sel.id = 'csMatchModeSelect';
   for (const [val, txt] of [['standard', 'Classic CS 1.6 (Bomb / Hostage)'], ['tdm', 'Team Deathmatch (Respawn)'], ['dm', 'Deathmatch FFA (Respawn)']]) {
    const opt = document.createElement('option'); opt.value = val; opt.textContent = txt; sel.appendChild(opt);
   }
   sel.value = matchMode;
   sel.addEventListener('change', () => setMatchMode(sel.value));
   lbl.appendChild(sel);
   const hudBtn = document.createElement('button');
   hudBtn.type = 'button'; hudBtn.textContent = 'EDIT TOUCH HUD LAYOUT';
   hudBtn.onclick = () => setHudEditor(true);
   const conBtn = document.createElement('button');
   conBtn.type = 'button'; conBtn.textContent = 'OPEN CONSOLE (~)';
   conBtn.onclick = () => { settings.classList.add('hidden'); setConsole(true); };
   panel.append(lbl, hudBtn, conBtn);
   box.appendChild(panel);
  }
  applyHudLayout();
 }

 addEventListener('keydown', e => {
  if (e.target?.closest?.('input,select,textarea,[contenteditable]')) return;
  if (e.code === 'Backquote') { e.preventDefault(); setConsole(); return; }
  if (consoleOpen || hudEditOpen) return;
  if (e.code === 'KeyF' && !e.repeat && typeof running !== 'undefined' && running && !(typeof inputBlocked === 'function' && inputBlocked())) {
   toggleFlashlight();
  }
  if (e.code === 'KeyT' && !e.repeat && typeof running !== 'undefined' && running && !(typeof inputBlocked === 'function' && inputBlocked())) {
   placeSpray();
  }
  // Classic CS 1.6 F1 (Autobuy) & F2 (Rebuy) aliases
  if (e.code === 'F1' && typeof running !== 'undefined' && running) {
   e.preventDefault(); byId('autoBuyBtn')?.click();
  }
  if (e.code === 'F2' && typeof running !== 'undefined' && running) {
   e.preventDefault(); byId('rebuyBtn')?.click();
  }
 });

 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
 else mountUI();

 return Object.freeze({
  toggleFlashlight, placeSpray, clearSprays,
  setHudEditor, applyHudLayout,
  setConsole, execCommand,
  setMatchMode, isRespawnMode, onBotDeath, update,
  get matchMode() { return matchMode; }
 });
})();
window.CS16Features = CS16Features;
