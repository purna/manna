/* ----------------------------- gameplay ------------------------------ */

function update(dt){
  if (state.mode !== 'playing'||(typeof campPlanningPaused==='function'&&campPlanningPaused())||(typeof musterState!=='undefined'&&musterState)) return;
  if (checkRaidAlarm()) return;
  if(state.raidAlarm&&raiders.length){openRaidDefense(raiders[0],state.raidAlarm);return;}
  if (maybeOpenStory()) return;
  if(state.pendingSiegeRaid&&(!state.trial)&&(state.tutorialDone||state.tutorialStep<0)){maybeSiegeMonth();if(state.mode!=='playing')return;}
  if (tentFires.length){
    const now = performance.now()/1000;
    tentFires = tentFires.filter(f => f.until > now);
  }
  // Exodus 18: once a year Moses re-appoints the rulers over thousands,
  // hundreds, fifties and tens — applied outright, no choice to make.
  if (!state.trial && campaignCourtAvailable() && state.judgesYear !== yearOfMonth() && !raiders.length && !state.raidDefense){
    state.pendingJudges = false;
    state.judgesYear = yearOfMonth();
    for (const t of TRIBES){
      const row = state.tribeStats[t.name];
      if (row) row.unrest = clamp((row.unrest || 0) - 8, 0, 100);
    }
    state.faith = clamp(state.faith + 3, 0, 100);
    state.score += 30;
    say(t('Moses appoints rulers of thousands, hundreds, fifties and tens. The hard cases come to Moses; the rest are judged in the camps.'));
    saveGame();
    return;
  }
  const gameDt = dt * state.speed;
  // Advance approaches first. An alarm raised by movement takes ownership of
  // this frame before time, dusk/day transitions, vitals or work can advance.
  updateRaiders(gameDt);
  if (state.mode !== 'playing') return;
  addGameTime(gameDt * 24 / DAY_LENGTH);
  if (state.mode !== 'playing') return;
  updatePlayer(gameDt);
  updatePeople(gameDt);
  updateVitals(gameDt);
  updateManna(gameDt);
  updateFx(gameDt);
  updatePops(gameDt);
  updateFlights(gameDt);
  updateParticles(gameDt);
  updateExplore(gameDt);
  state.stationWarnCd = Math.max(0, state.stationWarnCd - gameDt);
  checkStation();
  checkEnd();
  updateInteraction();
  updateTutorial();
  if (updateTrial()) return;
  updateHud(false);
}

function updatePlayer(dt){
  const p = state.player;
  const k = state.keys;
  let kx = (k.d||k.ArrowRight?1:0) - (k.a||k.ArrowLeft?1:0);
  let ky = (k.s||k.ArrowDown?1:0) - (k.w||k.ArrowUp?1:0);
  let stickStrength=1;
  if(!kx&&!ky&&typeof journeyStick!=='undefined'&&journeyStick.id!=null){
    kx=journeyStick.x;ky=journeyStick.y;stickStrength=Math.min(1,Math.hypot(kx,ky));
  }
  let moving = false;
  const sprint = !!(k.Shift && state.stamina > 8);
  const speed = TUNE.walk * (sprint ? TUNE.sprint : 1);

  if (kx || ky){
    let wx = kx + ky;
    let wy = ky - kx;
    // Keep the keys screen-relative while the view is rotated: turn the world
    // vector back by the current view yaw before walking.
    const rc = Math.cos(-settledYaw()), rs = Math.sin(-settledYaw());
    const rwx = wx*rc - wy*rs, rwy = wx*rs + wy*rc;
    wx = rwx; wy = rwy;
    const len = Math.hypot(wx,wy) || 1;
    wx /= len; wy /= len;
    if(p.journeyRoute&&typeof cancelJourneyRoute==='function')cancelJourneyRoute();
    moveEntity(p, wx*speed*dt*stickStrength, wy*speed*dt*stickStrength);
    p.tx = null; p.ty = null;
    moving = true;
    state.stamina = clamp(state.stamina - (sprint ? TUNE.staminaDrain : 3.5)*dt, 0, 100);
  } else if (p.journeyRoute&&typeof advanceJourneyRoute==='function'){
    moving=advanceJourneyRoute(speed*dt);
  } else if (p.tx != null){
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const d = Math.hypot(dx,dy);
    if (d > 0.08){
      const step = Math.min(d, speed*dt);
      moveEntity(p, dx/d*step, dy/d*step);
      moving = true;
    } else {
      p.tx = null; p.ty = null;
    }
  } else {
    state.stamina = clamp(state.stamina + TUNE.staminaRegen*dt, 0, 100);
  }
  if (sprint && moving) state.stamina = clamp(state.stamina - TUNE.staminaDrain*0.35*dt, 0, 100);
  p.moving = moving;
}

function moveEntity(e, dx, dy){
  const nx = e.x + dx, ny = e.y + dy;
  if (canStep(e, nx, ny)){ e.x = nx; e.y = ny; return; }
  if (canStep(e, nx, e.y)){ e.x = nx; return; }
  if (canStep(e, e.x, ny)){ e.y = ny; return; }
  e.tx = null; e.ty = null;
}

function updateVitals(dt){
  const night = state.hour >= 19 || state.hour < 5;
  const moving = state.player.moving;
  const nearFire = Math.hypot(state.player.x-CAMP.x, state.player.y-CAMP.y) <= TUNE.fireRadius;

  state.hunger = clamp(state.hunger - (TUNE.hunger + (moving ? TUNE.hungerMove : 0))*dt, 0, 100);
  state.hydration = clamp(state.hydration - (TUNE.hydration + (night ? 0.04 : TUNE.hydrationDay))*dt, 0, 100);
  if (nearFire) state.warmth = clamp(state.warmth + TUNE.warmthGain*0.12*dt, 0, 100);
  else if (night) state.warmth = clamp(state.warmth - TUNE.warmthNight*dt, 0, 100);
  else state.warmth = clamp(state.warmth + TUNE.warmthDay*dt, 0, 100);

  // The camp's shared water is also the player's lifeline.
  if (state.campWater <= 0){
    state.hydration = clamp(state.hydration - 0.45*dt, 0, 100);
    loseWellbeing('campWater',0.35*dt);
    state.faith = clamp(state.faith - 0.05*dt, 0, 100);
  }

  if (state.hunger <= 0) loseWellbeing('hunger',TUNE.healthStarve*dt,false);
  if (state.hydration <= 0) loseWellbeing('thirst',TUNE.healthThirst*dt,false);
  if (state.warmth <= 0) loseWellbeing('cold',TUNE.healthCold*dt,false);
  if (state.stamina <= 0 && moving) loseWellbeing('exhaustion',1.1*dt,false);
  if (night && !nearFire) loseWellbeing('night',0.28*dt,false);

  const critical = state.hunger < 15 || state.hydration < 15 || state.warmth < 15;
  if (critical) state.faith = clamp(state.faith - TUNE.faithCritical*dt, 0, 100);

  // Colony obedience drift: murmurers and hoarders pull the camp down;
  // faithful citizens and good order lift it.
  const counts = traitCounts();
  const drift = counts.faithful*0.050 - counts.murmurer*0.045 - counts.lazy*0.012 - Math.min(4, totalHoard()*0.035);
  state.faith = clamp(state.faith + drift*dt, 0, 100);
  if (state.sick > 0) loseWellbeing('illness',state.sick*0.02*dt);
  if (state.faith >= 75) state.health = clamp(state.health + 0.05*dt, 0, 100);

  state.health = clamp(state.health, 0, 100);
  state.faith = clamp(state.faith, 0, 100);
}

function updateManna(dt){
  if (!mannaEnabled()) return;
  if (!state.trial) return; // Campaign resources are assigned at muster.
  const p = state.player;
  for (let i=manna.length-1;i>=0;i--){
    const m = manna[i];
    if (Math.hypot(m.x-p.x,m.y-p.y) <= TUNE.pickupRadius){
      manna.splice(i,1);
      state.manna++; state.score++;
      if (state.monthTracking) state.monthTracking.mannaGathered++;
      if (state.dayTracking) state.dayTracking.manna++;
      pops.push({ x:m.x, y:m.y, text:t('+{n} manna',{n:1}), color:'#ffe27a', t:1, max:1 });
      spawnFlight(m.x, m.y, 'manna', 1, false);
      burst(m.x, m.y, '#ffe27a', 7);
      playSfx('pickup', 0.35);
      if (!state.startHinted){
        state.startHinted = true;
        say(t('Manna gathered. Eat with F; the camp eats at dusk.'));
      }
    }
  }
}


function glowSprite(color){
  const key = color;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const n = parseInt(color.slice(1),16);
  const r = (n>>16)&255, gg = (n>>8)&255, b = n&255;
  const grd = g.createRadialGradient(32,32,0,32,32,32);
  grd.addColorStop(0,   `rgba(${r},${gg},${b},1)`);
  grd.addColorStop(0.35,`rgba(${r},${gg},${b},0.75)`);
  grd.addColorStop(0.7, `rgba(${r},${gg},${b},0.18)`);
  grd.addColorStop(1,   `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grd;
  g.fillRect(0,0,64,64);
  glowCache.set(key,c);
  return c;
}

function updateFx(dt){
  const t = performance.now()/1000;
  const night = state.hour >= 19 || state.hour < 5.5;

  // Ambient dust / drifting sand around Moses.
  fxTimers.ambient -= dt;
  if (fxTimers.ambient <= 0 && fx.length < 150){
    fxTimers.ambient = 0.16 + Math.random()*0.14;
    const a = Math.random()*Math.PI*2, r = 4 + Math.random()*10;
    fx.push({
      kind:'dust',
      x: state.player.x + Math.cos(a)*r, y: state.player.y + Math.sin(a)*r,
      z: 6 + Math.random()*40,
      vx: 0.18 + Math.random()*0.22, vy: (Math.random()-0.5)*0.08, vz: 1 + Math.random()*3,
      life: 2 + Math.random()*2.2, max: 4.2,
      size: 0.9 + Math.random()*1.6, phase: Math.random()*6.28, sway: 2 + Math.random()*3,
      color: night ? '#c9d4ff' : '#fff0c8'
    });
  }

  // Pillar of Cloud by day, Pillar of Fire by night.
  const station = currentStation();
  if (station && fx.length < 170){
    const sp = W2S(station.x, station.y);
    if (sp.x > -220 && sp.x < W+220 && sp.y > -260 && sp.y < H+180){
      fxTimers.pillar -= dt;
      if (fxTimers.pillar <= 0){
        fxTimers.pillar = night ? 0.035 : 0.075;
        const count = night ? 2 : 2;
        for (let i=0;i<count;i++){
          if (night){
            const ember = Math.random() < 0.24;
            fx.push({
              kind: ember ? 'ember' : 'fire',
              x: station.x + (Math.random()-0.5)*0.28,
              y: station.y + (Math.random()-0.5)*0.28,
              z: 4 + Math.random()*28,
              vx: (Math.random()-0.5)*0.22, vy: (Math.random()-0.5)*0.18,
              vz: 26 + Math.random()*34,
              life: 0.7 + Math.random()*0.9, max: 1.6,
              size: ember ? 1.6 + Math.random()*1.6 : 4 + Math.random()*6,
              phase: Math.random()*6.28, sway: 4 + Math.random()*6,
              color: ember ? '#ffe27a' : (Math.random()<0.4 ? '#e0584a' : Math.random()<0.5 ? '#ff9a45' : '#ffc24a')
            });
          } else {
            fx.push({
              kind:'cloud',
              x: station.x + (Math.random()-0.5)*0.55,
              y: station.y + (Math.random()-0.5)*0.55,
              z: 18 + Math.random()*88,
              vx: (Math.random()-0.5)*0.10, vy: (Math.random()-0.5)*0.08,
              vz: 5 + Math.random()*12,
              life: 2.4 + Math.random()*2.6, max: 5,
              size: 8 + Math.random()*13,
              phase: Math.random()*6.28, sway: 6 + Math.random()*8,
              color: Math.random()<0.5 ? '#eef7ff' : '#d9ecff'
            });
          }
        }
      }
    }
  }

  // Campfire embers when Moses is near the camp.
  if (decor.some(d=>d.kind==='fire') && placementGroundSafe(FIREP.x,FIREP.y,.7) && Math.hypot(state.player.x-CAMP.x, state.player.y-CAMP.y) < 13 && fx.length < 170){
    fxTimers.fire -= dt;
    if (fxTimers.fire <= 0){
      fxTimers.fire = 0.16 + Math.random()*0.12;
      fx.push({
        kind:'ember',
        x: FIREP.x + (Math.random()-0.5)*0.32,
        y: FIREP.y + (Math.random()-0.5)*0.32,
        z: 7 + Math.random()*12,
        vx: (Math.random()-0.5)*0.16, vy: (Math.random()-0.5)*0.16,
        vz: 14 + Math.random()*22,
        life: 0.7 + Math.random()*0.8, max: 1.5,
        size: 1.1 + Math.random()*1.8, phase: Math.random()*6.28, sway: 2 + Math.random()*3,
        color: Math.random() < 0.3 ? '#ffe27a' : '#ff9a45'
      });
    }
  }

  for (const p of fx){
    p.life -= dt;
    p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
    if (p.kind === 'cloud'){
      p.vx += Math.sin(t*1.1 + p.phase) * 0.018 * dt;
      p.vz *= 0.996;
    } else if (p.kind === 'fire'){
      p.vx += Math.sin(t*6 + p.phase) * 0.16 * dt;
    }
  }
  if (fx.length > 180) fx.splice(0, fx.length-180);
  fx = fx.filter(p => p.life > 0);
}

function drawFx(t){
  if (state.reducedMotion || perfActive) return;
  for (const p of fx){
    const base = W2S(p.x,p.y);
    const sx = base.x + Math.sin(t*1.4 + p.phase) * p.sway;
    const sy = base.y - p.z;
    if (sx < -40 || sx > W+40 || sy < -60 || sy > H+40) continue;
    const lifeK = Math.max(0, p.life / p.max);
    const alpha = Math.min(1, lifeK * 1.5);
    const sprite = glowSprite(p.color || '#ffffff');
    let radius;
    if (p.kind === 'cloud') radius = p.size * (1.0 + (1-lifeK)*0.45);
    else if (p.kind === 'fire') radius = p.size * (0.55 + lifeK*0.65);
    else if (p.kind === 'ember') radius = p.size * (0.5 + lifeK*0.5);
    else radius = p.size;
    const a = p.kind === 'dust' ? alpha*0.20 : p.kind === 'cloud' ? alpha*0.44 : p.kind === 'fire' ? alpha*0.62 : alpha*0.8;
    g.globalAlpha = a;
    g.globalCompositeOperation = (p.kind === 'fire' || p.kind === 'ember') ? 'lighter' : 'source-over';
    g.drawImage(sprite, sx-radius, sy-radius, radius*2, radius*2);
    if (p.kind === 'fire' || p.kind === 'ember'){
      g.globalAlpha = a*0.9;
      g.drawImage(sprite, sx-radius*0.45, sy-radius*0.45, radius*0.9, radius*0.9);
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

function updatePops(dt){ for (const p of pops) p.t -= dt; pops = pops.filter(p => p.t > 0); }

/* Resource flights: a gathered item arcs from where it was collected to the
   camp stores, so the gain is visible even when the basket is off-screen. */
function spawnFlight(x,y,kind,amount,showPop){
  const labels = { manna:'manna', wood:'wood', stone:'stone' };
  const colors = { manna:'#ffe27a', wood:'#c99a5a', stone:'#a8977f' };
  const label = labels[kind] || 'wood';
  if (state.reducedMotion){
    if (showPop) pops.push({ x:CAMP.x, y:CAMP.y, text:`+${amount} ${t(label)}`, color: colors[kind] || '#c99a5a', t:0.9, max:0.9 });
    return;
  }
  flights.push({ x, y, kind, amount, pop:!!showPop, t:0, max:0.85 + Math.random()*0.35, delay: Math.random()*0.15 });
}
function updateFlights(dt){
  for (const f of flights){
    if (f.delay > 0){ f.delay -= dt; continue; }
    f.t += dt;
    if (f.t >= f.max){
      const col = f.kind === 'manna' ? '#ffe27a' : f.kind === 'stone' ? '#a8977f' : '#c99a5a';
      const label = f.kind === 'manna' ? 'manna' : f.kind === 'stone' ? 'stone' : 'wood';
      burst(CAMP.x, CAMP.y, col, 4);
      if (f.pop) pops.push({ x:CAMP.x, y:CAMP.y, text:`+${f.amount} ${t(label)}`, color: col, t:0.9, max:0.9 });
    }
  }
  flights = flights.filter(f => f.t < f.max);
}
function drawFlights(){
  if (!flights.length) return;
  const camp = W2S(CAMP.x, CAMP.y);
  g.globalAlpha = 0.55;
  g.strokeStyle = '#f7e8bf'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(camp.x, camp.y); g.lineTo(camp.x, camp.y-30); g.stroke();
  g.globalAlpha = 1;
  for (const f of flights){
    if (f.delay > 0) continue;
    const k = Math.min(1, f.t/f.max);
    const from = W2S(f.x, f.y);
    const x = from.x + (camp.x-from.x)*k;
    const y = from.y + (camp.y-from.y)*k - Math.sin(k*Math.PI)*36;
    if (f.kind === 'manna'){
      g.fillStyle = '#ffe27a'; g.shadowColor = '#ffe27a'; g.shadowBlur = 6;
      g.beginPath(); g.arc(x, y, 3.4, 0, 6.28); g.fill();
      g.shadowBlur = 0;
    } else if (f.kind === 'stone'){
      g.fillStyle = '#9a8a78'; g.shadowColor = '#a8977f'; g.shadowBlur = 4;
      g.beginPath();
      g.moveTo(x-3.4,y+1); g.lineTo(x-1,y-3); g.lineTo(x+2.6,y-2.4); g.lineTo(x+3.4,y+1); g.closePath(); g.fill();
      g.shadowBlur = 0;
    } else {
      g.save(); g.translate(x, y); g.rotate(0.5*k);
      g.fillStyle = '#a86f38'; g.fillRect(-4.5, -1.6, 9, 3.2);
      g.strokeStyle = '#5d3c1c'; g.lineWidth = 0.8; g.strokeRect(-4.5, -1.6, 9, 3.2);
      g.restore();
    }
  }
}
function updateParticles(dt){
  for (const q of particles){ q.x += q.vx*dt; q.y += q.vy*dt; q.vy += 40*dt; q.t -= dt; }
  particles = particles.filter(q => q.t > 0);
}
function burst(x,y,color,count){
  const s = W2S(x,y);
  for (let i=0;i<count;i++){
    const a = Math.random()*Math.PI*2, sp = 15+Math.random()*40;
    particles.push({ sx:s.x, sy:s.y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp-20, t:0.5+Math.random()*0.35, color });
  }
}

function updateExplore(dt){
  state.exploreTimer -= dt;
  if (state.exploreTimer > 0) return;
  state.exploreTimer = 0.35;
  revealAround(state.player.x, state.player.y, 5.2);
  state.visited.forEach(i => {
    const s = STATIONS[i];
    if (s) revealAround(s.x, s.y, 3.2);
  });
}

function traitCounts(){
  const c = { greedy:0, lazy:0, murmurer:0, faithful:0, ordinary:0 };
  for (const p of people) c[p.trait] = (c[p.trait] || 0) + 1;
  return c;
}

function totalHoard(){
  let n = 0;
  for (const p of people) n += p.hoard || 0;
  return n;
}

function sickCount(){
  let n = 0;
  for (const p of people) if (p.sick) n++;
  return n;
}
function sickenCitizens(n){
  let marked = 0;
  for (const p of people){
    if (marked >= n) break;
    if (!p.sick){ p.sick = true; marked++; }
  }
  state.sick = sickCount();
}
// A gameplay consequence representing divine judgement, not a claim that
// Scripture specifies this numerical plague penalty for Sabbath violations.
function applySabbathPlague(){
  const result={affectedTribes:0,totalHealthLost:0,minLoss:0,maxLoss:0,sickAdded:0};
  if(state.trial||state.day%7!==0||!musterDayInfo().sabbath)return result;
  const losses=[];
  for(const row of Object.values(state.tribeStats||{})){
    if(!row)continue;
    const before=Number.isFinite(row.health)?clamp(row.health,0,100):100;
    row.health=Math.max(0,before-12);
    losses.push(before-row.health);
  }
  result.affectedTribes=losses.filter(loss=>loss>0).length;
  result.totalHealthLost=losses.reduce((sum,loss)=>sum+loss,0);
  result.minLoss=losses.length?Math.min(...losses):0;
  result.maxLoss=losses.length?Math.max(...losses):0;
  const previouslySick=sickCount();
  sickenCitizens(4);
  result.sickAdded=Math.max(0,sickCount()-previouslySick);
  const loss=result.minLoss===result.maxLoss
    ? t('{n} health points per tribe',{n:+result.maxLoss.toFixed(1)})
    : t('{min}–{max} health points per tribe',{min:+result.minLoss.toFixed(1),max:+result.maxLoss.toFixed(1)});
  say(t('Sabbath violation: the game represents divine punishment as a plague. Health loss: {loss}; {n} additional camp citizens fell ill.',{loss,n:result.sickAdded}));
  return result;
}
function healSickCitizens(n){
  let healed = 0;
  for (const p of people){
    if (healed >= n) break;
    if (p.sick){ p.sick = false; healed++; }
  }
  state.sick = sickCount();
}

function cardinalOf(dx,dy){
  const deg = (Math.atan2(dx, -dy) * 180/Math.PI + 360) % 360;
  return ['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45) % 8];
}

function orderInfo(){
  const f = state.faith;
  if (f >= 75) return { id:'optimal',  label:t('Optimal Order'),  color:'#9dbb74', speed:1.12 };
  if (f >= 50) return { id:'unrest',   label:t('Growing Unrest'), color:'#d6c04a', speed:0.96 };
  if (f >= 25) return { id:'idolatry', label:t('Secret Idolatry'),color:'#e08a3a', speed:0.82 };
  return { id:'rebellion', label:t('Open Rebellion'), color:'#e0584a', speed:0.64 };
}

function wanderTarget(p){
  for (let i=0;i<8;i++){
    const x = p.hx + (Math.random()-0.5)*5.5;
    const y = p.hy + (Math.random()-0.5)*5.5;
    if (!blocked(x,y)) return { x, y };
  }
  return { x:p.hx, y:p.hy };
}

function nearestManna(p){
  let best = null, bd = 1e9;
  for (const m of manna){
    const d = Math.hypot(m.x-p.x, m.y-p.y);
    if (d < bd){ bd = d; best = m; }
  }
  return best;
}

function nearestWoodNode(p){
  let best = null, bd = 1e9;
  for (const n of state.trial ? woodNodes : []){
    if (n.wood <= 0) continue;
    const d = Math.hypot(n.x-p.x, n.y-p.y);
    if (d < bd){ bd = d; best = n; }
  }
  return best;
}

function citizenSpeed(p, order){
  let sp = 0.88;
  if (p.trait === 'faithful') sp += 0.14;
  if (p.trait === 'lazy') sp -= 0.32;
  if (p.sick) sp -= 0.28;
  sp += (order.speed - 1) * 0.7;
  return Math.max(0.32, sp);
}

function moveCitizen(p, tx, ty, speed, dt){
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx,dy);
  if (d < 0.12) return 0;
  const step = Math.min(d, speed*dt);
  const nx = p.x + dx/d*step, ny = p.y + dy/d*step;
  if (canStep(p, nx,ny)){ p.x = nx; p.y = ny; p.stuck = 0; }
  else if (canStep(p, nx,p.y)){ p.x = nx; p.stuck += dt; }
  else if (canStep(p, p.x,ny)){ p.y = ny; p.stuck += dt; }
  else { p.stuck += dt; }
  return Math.hypot(tx-p.x, ty-p.y);
}

function depositCitizen(p){
  if (p.carry > 0){
    state.manna += p.carry;
    if (state.monthTracking) state.monthTracking.mannaGathered += p.carry;
    if (state.dayTracking) state.dayTracking.manna += p.carry;
    spawnFlight(p.x, p.y, 'manna', p.carry, p.carry >= 2);
    p.carry = 0;
  }
  if (p.woodCarry > 0){
    state.wood += p.woodCarry;
    state.areaHarvest = (state.areaHarvest || 0) + p.woodCarry;
    if (state.monthTracking) state.monthTracking.woodGathered += p.woodCarry;
    if (state.dayTracking) state.dayTracking.wood += p.woodCarry;
    spawnFlight(p.x, p.y, 'wood', p.woodCarry, true);
    p.woodCarry = 0;
  }
}

function chooseCitizenTask(p){
  if (p.carry > 0 || p.woodCarry > 0){ p.task = 'deposit'; p.target = { x:CAMP.x, y:CAMP.y }; return; }
  if (p.sick){ p.task = 'rest'; p.target = { x:p.hx, y:p.hy }; return; }
  const h = state.hour;
  const dawn = h >= 6 && h < 12;
  const day = h >= 12 && h < 18;
  const night = h >= 20 || h < 6;
  if (p.trait === 'lazy' && !night && Math.random() < 0.62){
    p.task = 'wander'; p.target = wanderTarget(p); p.t = 2 + Math.random()*3; return;
  }
  if (state.trial && dawn && p.gatheredMonth < 1 && manna.length && !(p.trait === 'lazy' && Math.random() < 0.7)){
    const m = nearestManna(p);
    if (m){ p.task = 'manna'; p.target = m; return; }
  }
  if (state.trial && day && !night && p.trait !== 'lazy' && p.trait !== 'murmurer'){
    const n = nearestWoodNode(p);
    if (n){ p.task = 'wood'; p.target = n; return; }
  }
  if (night){
    p.task = 'wander';
    p.target = { x:p.hx + (Math.random()-0.5)*1.4, y:p.hy + (Math.random()-0.5)*1.4 };
    return;
  }
  p.task = 'wander'; p.target = wanderTarget(p);
}

function updatePeople(dt){
  const order = orderInfo();
  state.order = order.label;
  for (const p of people){
    p.phase += dt*2.2;
    p.counselCd = Math.max(0, p.counselCd - dt);
    p.murmurCd = Math.max(0, p.murmurCd - dt);

    if (p.trait === 'murmurer' && p.murmurCd <= 0 && Math.hypot(p.x-CAMP.x, p.y-CAMP.y) < 9){
      p.murmurCd = 32 + Math.random()*24;
      if (Math.random() < 0.3){
        say(t('A murmurer stirs discontent around the tents.'));
        state.faith = clamp(state.faith - 0.35, 0, 100);
      }
    }

    if (p.carry > 0 || p.woodCarry > 0) p.task = 'deposit';
    if (!p.target && p.task !== 'idle') chooseCitizenTask(p);
    if (p.task === 'idle'){
      p.t -= dt;
      if (p.t <= 0){ chooseCitizenTask(p); p.t = 1.5 + Math.random()*2.5; }
      continue;
    }

    const speed = citizenSpeed(p, order);

    if (p.task === 'deposit'){
      const d = moveCitizen(p, CAMP.x, CAMP.y, speed*1.1, dt);
      if (d < 1.7){ depositCitizen(p); p.task = 'idle'; p.t = 0.8 + Math.random()*1.8; }
    } else if (p.task === 'manna'){
      const m = p.target;
      if (!m || !manna.includes(m)){ p.target = null; p.task = 'idle'; p.t = 0.3; continue; }
      const d = moveCitizen(p, m.x, m.y, speed, dt);
      if (d < 0.55){
        manna.splice(manna.indexOf(m),1);
        p.gatheredMonth++;
        if (p.trait === 'greedy' && Math.random() < 0.6) p.hoard++;
        else p.carry++;
        p.target = null;
        if (p.carry + p.hoard >= 1 || manna.length === 0) p.task = 'deposit';
        else chooseCitizenTask(p);
      }
    } else if (p.task === 'wood'){
      const n = p.target;
      if (!n || n.wood <= 0){ p.target = null; p.task = 'idle'; p.t = 0.4; continue; }
      const d = moveCitizen(p, n.x, n.y, speed, dt);
      if (d < 0.95){
        p.work += dt;
        if (p.work >= 1.25){
          n.wood = Math.max(0, n.wood - 1);
          p.woodCarry++;
          p.work = 0;
          if (p.woodCarry >= 3 || n.wood <= 0){ p.target = null; p.task = 'deposit'; }
        }
      }
    } else if (p.task === 'rest'){
      moveCitizen(p, p.hx, p.hy, speed*0.7, dt);
    } else {
      if (!p.target) p.target = wanderTarget(p);
      const d = moveCitizen(p, p.target.x, p.target.y, speed*0.8, dt);
      if (d < 0.25){
        p.target = null;
        p.t -= dt;
        if (p.t <= 0){ chooseCitizenTask(p); p.t = 1.5 + Math.random()*3; }
      }
    }

    if (p.stuck > 2.4){ p.target = null; p.task = 'idle'; p.t = 0.5; p.stuck = 0; }
  }
}

/* Night approaches only become an alarm when a staffed post, Moses, or
   the camp perimeter actually spots them. Detection uses the level's range
   and integrity rather than the number of decorative buildings. */
function raidAlarmFor(raider){
  if (!raider || raider.state !== 'raid') return null;
  const distance = Math.hypot(raider.x-CAMP.x, raider.y-CAMP.y);
  const staffing = campDefenseStaffing();
  const posts = structures.filter(st => {
    const men=staffing.get(st)||0,profile=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,men):defenseProfile(st);
    return profile && men>0 && defenseCondition(st)>0
      && Math.hypot(st.x-raider.x,st.y-raider.y)<=profile.range*defenseCondition(st);
  }).sort((a,b)=>Math.hypot(b.x-CAMP.x,b.y-CAMP.y)-Math.hypot(a.x-CAMP.x,a.y-CAMP.y));
  if(posts.length){
    const st=posts[0],profile=defenseProfile(st);
    return { source:profile.kind, level:profile.level, distance, staffed:staffing.get(st)||0 };
  }
  if(Math.hypot(state.player.x-raider.x,state.player.y-raider.y)<=4) return {source:'moses',distance,staffed:0};
  if(distance<=(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)) return {source:'perimeter',distance,staffed:0};
  return null;
}
function checkRaidAlarm(){
  if(state.mode!=='playing'||!raiders.length) return false;
  for(const r of raiders){
    const alarm=raidAlarmFor(r);
    if(alarm){openRaidDefense(r,{...alarm,monthly:!!r.monthly});return true;}
  }
  return false;
}
/* Protection measures the actual incoming approach: a staffed defense whose
   circle crosses the raider's path can intercept, whereas a post behind the
   camp or an unstaffed tower cannot. Farther placements buy more warning. */
function raidEncounterProtection(){
  const staff=campDefenseStaffing();
  const incoming=raiders.filter(r=>r.state==='raid');
  if(!incoming.length)return {strength:0,towers:0,posts:0,companies:0,bonus:0,pillageFactor:1};
  const used=new Set();let total=0;
  for(const r of incoming){
    const dx=r.x-CAMP.x,dy=r.y-CAMP.y,len2=dx*dx+dy*dy;
    let strength=0;
    for(const st of structures){
      const men=staff.get(st)||0,p=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,men):defenseProfile(st);
      if(!p||!men||defenseCondition(st)<=0)continue;
      const sx=st.x-CAMP.x,sy=st.y-CAMP.y;
      const along=len2?clamp((sx*dx+sy*dy)/len2,0,1):0;
      if(Math.hypot(sx-dx*along,sy-dy*along)>p.range*defenseCondition(st))continue;
      used.add(st);
      strength+=effectiveDefenseStrength(st,men)*(0.65+0.35*along);
    }
    total+=strength;
  }
  const strength=total/incoming.length;
  return {strength,posts:used.size,towers:[...used].filter(s=>s.kind==='tower').length,
    companies:[...used].reduce((n,s)=>n+(staff.get(s)||0),0)/100,
    bonus:Math.min(.38,strength/110),pillageFactor:1-Math.min(.75,strength/90)};
}
function raidAlarmSource(alarm=state.raidAlarm){
  if(!alarm)return t('The camp perimeter');
  if(alarm.source==='tower'||alarm.source==='sentry')
    return t('{name} · level {n}',{name:t(alarm.source==='tower'?'Watchtower':'Sentry post'),n:alarm.level});
  return t(alarm.source==='moses'?'Moses':'The camp perimeter');
}

function updateRaiders(dt){
  if (!raiders.length){
    if (!(state.hour >= 20 || state.hour < 5.5)) state.raidSpawned = false;
    return;
  }
  const night = state.hour >= 20 || state.hour < 5.5;
  if (!night){ clearRaiders('The raiders withdraw at dawn.'); return; }
  if(checkRaidAlarm())return;
  const staffing=campDefenseStaffing();
  for (let i = raiders.length - 1; i >= 0; i--){
    const r = raiders[i];
    // Staffed posts only. A detected approach opens the defense council
    // before theft; returning/fleeing legacy raiders can still be intercepted.
    for(const st of structures){
      const men=staffing.get(st)||0,p=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,men):defenseProfile(st);
      if(p&&men&&Math.hypot(st.x-r.x,st.y-r.y)<p.range)
        r.hp-=effectiveDefenseStrength(st,men)*dt;
    }
    if (r.hp <= 0){
      state.manna += r.loot;
      state.silver += r.lootSilver || 0;
      recordBattleCollection({recoveredManna:r.loot||0,recoveredSilver:r.lootSilver||0});
      creditRecoveredRaidLoot(r.loot || 0, r.lootSilver || 0);
      if (state.monthTracking) state.monthTracking.raidersDefeated++;
      state.faith = clamp(state.faith + 1, 0, 100);
      state.score += 15;
      pops.push({ x:r.x, y:r.y, text:r.loot || r.lootSilver ? t('Raider defeated +{n} manna{extra}',{n:r.loot,extra:r.lootSilver?t(' · +{n} silver',{n:r.lootSilver}):''}) : t('Raider defeated'), color:'#ff8a6a', t:1.2, max:1.2 });
      burst(r.x, r.y, '#e0584a', 8);
      raiders.splice(i,1);
      continue;
    }
    if (r.state === 'raid'){
      const d = moveCitizen(r, CAMP.x, CAMP.y, 1.75, dt);
      if ((r.stuck || 0) > 2.5){
        const a = Math.atan2(CAMP.y-r.y, CAMP.x-r.x);
        const nx = r.x + Math.cos(a)*3, ny = r.y + Math.sin(a)*3;
        if (!blocked(nx,ny)){ r.x = nx; r.y = ny; }
        r.stuck = 0;
      }
      if(checkRaidAlarm())return;
      if (d < 2.4){
        // Defensive interception is resolved before thieves reach the stores.
        const factor=raidEncounterProtection().pillageFactor;
        const steal = Math.max(1, Math.round(3*factor));
        const got = Math.min(steal, state.manna);
        const wantSilver = Math.max(0, Math.round(2*factor));
        const gotSilver = Math.min(wantSilver, state.silver);
        state.manna -= got;
        state.silver -= gotSilver;
        r.loot += got;
        r.lootSilver = (r.lootSilver || 0) + gotSilver;
        if (state.monthTracking){
          state.monthTracking.stolen += got;
          state.monthTracking.silverLost = (state.monthTracking.silverLost || 0) + gotSilver;
        }
        r.state = 'flee';
        state.faith = clamp(state.faith - 1.3, 0, 100);
        say(t('A raider steals {m} manna{silver} and flees{watch}.', { m: got, silver: gotSilver ? t(' and {n} silver', { n: gotSilver }) : '', watch: staffing.size ? t(' past the watch') : '' }));
        igniteTents(1);
        playSfx('hurt', 0.2);
      }
    } else {
      const a = Math.atan2(r.y-CAMP.y, r.x-CAMP.x);
      moveCitizen(r, r.x + Math.cos(a)*12, r.y + Math.sin(a)*12, 2.2, dt);
      if (Math.hypot(r.x-CAMP.x, r.y-CAMP.y) > Math.max(19,(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)+11)) raiders.splice(i,1);
    }
  }
}

function raidRayLimit(dx,dy){
  const xs=dx>0?(N-2-CAMP.x)/dx:dx<0?(1-CAMP.x)/dx:Infinity;
  const ys=dy>0?(N-2-CAMP.y)/dy:dy<0?(1-CAMP.y)/dy:Infinity;
  return Math.max(0,Math.min(xs,ys));
}
function raidStartDistance(dx,dy,base,staffing=campDefenseStaffing()){
  let distance=base;
  for(const [st,men] of staffing){
    const profile=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,men):defenseProfile(st),range=(profile?.range||0)*defenseCondition(st);
    if(!men||!range)continue;
    const sx=st.x-CAMP.x,sy=st.y-CAMP.y,along=sx*dx+sy*dy;
    const off=Math.hypot(sx-along*dx,sy-along*dy);
    if(along>0&&off<range)distance=Math.max(distance,along+Math.sqrt(range*range-off*off)+1);
  }
  return Math.min(distance,raidRayLimit(dx,dy)-.15);
}
function spawnRaid(monthly=false,scheduled=false){
  if (!monthly&&(state.raidSpawned || state.day < 2 || musterDayInfo().sabbath)) return;
  state.raidSpawned = true;
  // A lingering foe (the Amalekites after Rephidim) drives tougher, named raids.
  const foeId = foeCamps.find(camp => FOES[camp.id] && !FOES[camp.id].practice)?.id;
  const foe = foeId ? FOES[foeId] : null;
  const baseCount = Math.min(6, 1 + Math.floor(yearOfMonth()/6));
  const count = monthly ? Math.min(8,baseCount+2) : foe ? Math.min(8, foe.raiders.count) : baseCount;
  const raidHp = (foe ? foe.raiders.hp : 95) + Math.floor(yearOfMonth()/5)*15;
  const staffing=campDefenseStaffing();
  for (let i=0;i<count;i++){
    let spot = null;
    for (let a=0;a<30;a++){
      const ang = Math.random()*Math.PI*2, dx=Math.cos(ang),dy=Math.sin(ang);
      const r=raidStartDistance(dx,dy,(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)+5+Math.random()*6,staffing);
      if(r<(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)+1)continue;
      const x=CAMP.x+dx*r,y=CAMP.y+dy*r;
      if (!blocked(x,y)){ spot = {x,y}; break; }
    }
    if (!spot) continue;
    raiders.push({ x:spot.x, y:spot.y, hp:raidHp, maxHp:raidHp, loot:0, state:'raid', phase:Math.random()*6.28, foe:foeId||undefined,monthly });
  }
  if (state.monthTracking){
    state.monthTracking.attacks = (state.monthTracking.attacks || 0) + 1;
    state.monthTracking.raids += raiders.length;
  }
  if (raiders.length){
    // The raiders start outside camp. An occupied outer tower can identify
    // them immediately; otherwise the ordinary perimeter alarm is later.
    if(monthly||scheduled){
      // A scheduled raid enters the same council. Advance its approach to
      // first contact without advancing the campaign calendar.
      state.pendingSiegeRaid=false;
      for(let step=0;step<N*3&&!checkRaidAlarm();step++){
        for(const r of raiders){const d=Math.hypot(r.x-CAMP.x,r.y-CAMP.y);if(d>(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)-.2){r.x+=(CAMP.x-r.x)/d*.5;r.y+=(CAMP.y-r.y)/d*.5;}}
      }
      if(state.mode==='playing')openRaidDefense(raiders[0],{source:'perimeter',distance:typeof campRaidPerimeter==='function'?campRaidPerimeter():8,staffed:0,monthly});
    }else checkRaidAlarm();
    updateStageMenu();
  }
}

function updateRaidIndicator(){
  const el = $('raidIndicator');
  if (!el) return;
  if (!raiders.length || !state.raidAlarm || state.mode === 'menu' || state.mode === 'end' || state.mode === 'raid'){
    el.hidden = true;
    return;
  }
  const p = state.player;
  let lead = null, bd = 1e9;
  for (const r of raiders){
    const d = Math.hypot(r.x-p.x, r.y-p.y);
    if (d < bd){ bd = d; lead = r; }
  }
  if (!lead){ el.hidden = true; return; }
  const sp = W2S(lead.x, lead.y);
  const dx = sp.x - W/2;
  const dy = sp.y - H/2;
  const angle = Math.atan2(dy, dx);
  const kx = dx !== 0 ? (W/2 - 95) / Math.abs(dx) : Infinity;
  const ky = dy !== 0 ? (H/2 - 135) / Math.abs(dy) : Infinity;
  const k = Math.min(1, kx, ky);
  const x = clamp(W/2 + dx*k, 90, W-90);
  const y = clamp(H/2 + dy*k, 110, H-130);
  el.hidden = false;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  const arrow = el.querySelector('.raid-arrow');
  if (arrow) arrow.style.transform = `rotate(${angle}rad)`;
  const text = el.querySelector('.raid-text');
  if (text){
    const cardinal = cardinalOf(lead.x-p.x, lead.y-p.y);
    text.textContent = `${raiders.length} ${t("raider")}${raiders.length > 1 ? 's' : ''} · ${Math.round(bd*10)}m ${t(cardinal)}`;
  }
}

function clearRaiders(msg){
  const el = $('raidIndicator');
  if (el) el.hidden = true;
  state.raidAlarm=null; state.raidDefense=null;
  if (!raiders.length){ state.raidSpawned = false; return; }
  raiders = [];
  state.raidSpawned = false;
  updateStageMenu();
  if (msg) say(msg);
}

function checkStation(){
  if (state.visited.size >= STATIONS.length) return;
  const s = currentStation();
  if (!s) return;
  if (state.mode !== 'playing') return;
  if (dist(state.player, s) <= TUNE.stationRadius){
    const req = stationRequirements();
    if (!canEnterStation()){
      if (state.stationWarnCd <= 0){
        state.stationWarnCd = 4;
        say(foodSentence('The camp is not ready to move on. Needs {m} manna, {w} camp water and {f}% faith.','The camp is not ready to move on. Needs {m} provisions, {w} camp water and {f}% faith.', { m: req.manna, w: req.water, f: req.faith }));
      }
      return;
    }
    openStation();
  }
}

function checkEnd(){
  if (state.mode !== 'playing') return;
  if (state.health <= 0){
    endGame(false, 'Wellbeing failed. Moses cannot lead the people any further.', {kind:'wellbeing'});
  } else if (state.faith <= 0){
    endGame(false, 'story.lowFaith', {kind:'faith'});
  }
}

function updateInteraction(){
  const p = state.player;
  let nearest = null, best = 99;

  for (const r of raiders){
    const d = Math.hypot(r.x-p.x, r.y-p.y);
    if (d < 2.0 && d < best){ best = d; nearest = { type:'raider', raider:r }; }
  }
  for (const n of state.trial ? woodNodes : []){
    if (n.wood <= 0) continue;
    const d = Math.hypot(n.x-p.x, n.y-p.y);
    if (d < 2.0 && d < best){ best = d; nearest = { type:'wood', node:n }; }
  }
  for (const n of state.trial ? rockNodes : []){
    if (n.stone <= 0) continue;
    const d = Math.hypot(n.x-p.x, n.y-p.y);
    if (d < 2.0 && d < best){ best = d; nearest = { type:'rock', node:n }; }
  }
  const market = { x:CAMP.x+2.9, y:CAMP.y-2.3 };
  const dm = Math.hypot(p.x-market.x, p.y-market.y);
  if (dm < 2.3 && dm < best){ best = dm; nearest = { type:'market' }; }
  const dc = Math.hypot(p.x-CAMP.x, p.y-CAMP.y);
  if (dc < TUNE.fireRadius && dc < best){ best = dc; nearest = { type:'fire' }; }
  for (const t of waterTiles){
    const d = Math.hypot(t.x-p.x, t.y-p.y);
    if (d < 2.15 && d < best){ best = d; nearest = { type:'water' }; }
  }
  for (const c of people){
    const d = Math.hypot(c.x-p.x, c.y-p.y);
    if (d < 1.6 && d < best){ best = d; nearest = { type:'citizen', citizen:c }; }
  }
  for (const fc of foeCamps){
    const d = Math.hypot(fc.x-p.x, fc.y-p.y);
    if (d < 3.2 && d < best){ best = d; nearest = { type:'foe', foe:fc }; }
  }

  state.interaction = nearest;

  $('contextNote').textContent =
    nearest?.type === 'raider' ? t('Raiders within reach — press E to choose who defends the camp.')
    : nearest?.type === 'wood' ? `${t("Acacia wood:")} ${nearest.node.wood} ${t("remaining.")}`
    : nearest?.type === 'rock' ? `${t("A boulder —")} ${nearest.node.stone} ${t("stone remaining.")}`
    : nearest?.type === 'foe' ? `${FOES[nearest.foe.id]?.name || t('The enemy')} ${t("camped near the camp — press E for war counsel.")}`
    : nearest?.type === 'citizen' ? `${nearest.citizen.tribe} · ${TRAITS[nearest.citizen.trait].label}${t('. Counsel with E.')}`
    : nearest?.type === 'water' ? t(state.trial ? 'A spring — draw water into the waterskin and the camp stores.' : 'A water source — assign water crews at muster.')
    : nearest?.type === 'fire' ? t('The campfire — warm yourself and recover.')
    : nearest?.type === 'market' ? foodSentence('The market stall — trade surplus manna and tithe silver.','The market stall — trade surplus provisions and tithe silver.')
    : '';
  updateStageMenu();
}

function attackRaider(r){
  if (!r || !raiders.includes(r)) return;
  r.hp -= 48;
  burst(r.x, r.y, '#ffb257', 8);
  playSfx('hurt', 0.25);
  if (r.hp <= 0){
    state.manna += r.loot;
    state.silver += r.lootSilver || 0;
    recordBattleCollection({recoveredManna:r.loot||0,recoveredSilver:r.lootSilver||0});
    creditRecoveredRaidLoot(r.loot || 0, r.lootSilver || 0);
    if (state.monthTracking) state.monthTracking.raidersDefeated++;
    state.faith = clamp(state.faith + 1, 0, 100);
    state.score += 15;
    pops.push({ x:r.x, y:r.y, text:r.loot ? t('+{n} manna',{n:r.loot}) : t('Raider defeated'), color:'#ff8a6a', t:1.2, max:1.2 });
    raiders.splice(raiders.indexOf(r),1);
    say(t('You strike down a raider and recover what was taken.'));
  } else {
    say(t('You strike the raider. They stagger back.'));
  }
  updateHud(true);
}

/* -------------------- raid defense choice -------------------- */

function raidPressure(){
  const lead = state.raidDefense?.lead || raiders[0] || null;
  const count = Math.max(1, raiders.length);
  const hp = lead ? Math.max(0, lead.hp) : 100;
  const foe = lead?.foe ? FOES[lead.foe] : null;
  return { lead, count, hp, foe,
    pressure: (count-1)*0.055 + Math.max(0, hp-95)/520 + (foe ? foe.strength*0.05 : 0) };
}

function tribeDefenseOption(t){
  if (!t) return null;
  const row = state.tribeStats[t.name] || { population:0, livestock:0 };
  const martial = TRIBE_MARTIAL[t.name] ?? 0.85;
  const share = (row.population || 0) / Math.max(1, totalPopulation());
  const protection=raidEncounterProtection();
  const { pressure } = raidPressure();
  const faithMod = (state.faith - 50) / 320;
  const defenseMod = protection.bonus;
  const chance = clamp(0.30 + martial*0.28 + Math.min(0.12, share*1.1) + faithMod + defenseMod - pressure, 0.18, 0.94);
  const manna = 1 + Math.round(martial*1.6);
  const water = martial >= 1.05 ? 2 : 1;
  return { t, row, martial, share, chance, manna, water, affordable: state.manna >= manna && state.campWater >= water };
}

function mosesDefenseChance(){
  const { pressure } = raidPressure();
  return clamp(0.16 + state.health*0.0016 + state.stamina*0.0014 + state.faith*0.001 + raidEncounterProtection().bonus*.4 - pressure, 0.12, 0.78);
}

function towerDefenseChance(){
  const protection=raidEncounterProtection();
  const { pressure } = raidPressure();
  return clamp(0.45 + protection.bonus + (state.faith-50)/500 - pressure, 0.15, 0.95);
}

function watchDefenseChance(){
  const p=raidEncounterProtection(),{pressure}=raidPressure();
  return clamp(.32+p.bonus*1.45+(state.faith-50)/500-pressure,.1,.9);
}

function chanceClass(pct){
  return pct < 40 ? 'low' : pct < 65 ? 'mid' : '';
}

function coverageSummary(){
  const towers=structures.filter(s=>s.kind==='tower'),sentries=structures.filter(s=>s.kind==='sentry');
  const staffing=campDefenseStaffing(), coveredSet=new Set();
  const grown=typeof campPopulationRatio==='function'&&campPopulationRatio()>=1.4;
  const approaches=grown?['E','SE','S','SW','W','NW','N','NE']:['NE','NW','SE','SW'];
  const ring=grown?(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)*.75:0;
  let capacity=0,staffed=0,staffedTowers=0,staffedSentries=0,bonus=0;
  for(const st of [...towers,...sentries]){
    const p=defenseProfile(st);if(!p)continue;
    capacity+=p.capacity;
    const men=staffing.get(st)||0,integrity=defenseCondition(st);
    staffed+=men;
    if(!men||integrity<=0)continue;
    if(st.kind==='tower')staffedTowers++;else staffedSentries++;
    bonus+=effectiveDefenseStrength(st,men)*.24;
    const effective=typeof staffedDefenseProfile==='function'?staffedDefenseProfile(st,men):p;
    const dx=st.x-CAMP.x,dy=st.y-CAMP.y;
    // A post guards its quadrant and any adjacent approach reached by the
    // staffed, integrity-adjusted coverage circle on the outer ring.
    for(const name of approaches){
      const angles=grown?[-Math.PI/16,0,Math.PI/16].map(d=>approaches.indexOf(name)*Math.PI/4+d):
        [Math.PI/12,Math.PI/6,Math.PI/4,Math.PI/3,5*Math.PI/12].map(a=>Math.atan2((name[0]==='N'?-1:1)*Math.sin(a),(name[1]==='E'?1:-1)*Math.cos(a)));
      for(const angle of angles){
        const x=Math.cos(angle),y=Math.sin(angle);
        const cap=typeof raidRayLimit==='function'?raidRayLimit(x,y):Math.max(19,Math.hypot(dx,dy)+p.range);
        const along=clamp(dx*x+dy*y,Math.min(ring,cap),cap);
        if(Math.hypot(dx-x*along,dy-y*along)<=effective.range*integrity){coveredSet.add(name);break;}
      }
    }
  }
  const covered=approaches.filter(name=>coveredSet.has(name));
  const weak=approaches.filter(name=>!coveredSet.has(name));
  return {towers:towers.length,sentries:sentries.length,covered,totalApproaches:approaches.length,weak:weak.length?weak:['none'],
    bonus:Math.min(45,bonus),staffed,capacity,staffedTowers,staffedSentries};
}

/* Quadrants the current raiders are approaching from, relative to the camp. */
function raidersApproach(){
  const quads = new Set();
  for (const r of raiders){
    const dx = r.x - CAMP.x, dy = r.y - CAMP.y;
    quads.add((dy >= 0 ? 'S' : 'N') + (dx >= 0 ? 'E' : 'W'));
  }
  return [...quads];
}

/* Expected losses when a raid breaks through: raiders steal
   min(manna, 2+count) and a tribe defense loses 1+floor(count/2) flocks.
   A failed Moses/tower defense costs 1 flock plus wounds. */
function expectedRaidLoss(){
  const count = Math.max(1, raiders.length);
  const pillageMod=raidEncounterProtection().pillageFactor;
  return {
    manna: Math.min(state.manna, Math.round((2 + count)*pillageMod)),
    silver: Math.min(state.silver, Math.round((1 + Math.floor(count/2))*pillageMod)),
    flocks: Math.round((1 + Math.floor(count/2))*pillageMod)
  };
}

/* Compact one-line coverage state for the always-visible HUD chip. */
function coverageStatus(){
  const c = coverageSummary();
  if (!c.staffed) return { text:t('no staffed cover'), color:'#e0584a' };
  const weak = c.weak.filter(q => q !== 'none');
  if (!weak.length) return { text:t('all sides'), color:'#9dbb74' };
  return { text:t('{n}/{total} sides',{n:c.covered.length,total:c.totalApproaches||4}), color: c.covered.length >= (c.totalApproaches||4)/2 ? '#d6c04a' : '#e0584a' };
}

function recordRaid(entry){
  state.raidLog.unshift({ day:state.day, at:Date.now(), ...entry });
  state.raidLog = state.raidLog.slice(0, 12);
  // Fold the attack into today's summary (see endDay) — the chronicle's
  // record of the days notes every attack and its outcome.
  (state.dayAttacks = state.dayAttacks || []).push({
    label: entry.label || 'Defense', success: !!entry.success,
    stolen: entry.stolen || 0, silver: entry.silver || 0, flocks: entry.flocks || 0
  });
}

function renderRaidLog(){
  const el = $('raidLog');
  if (!el) return;
  el.innerHTML = state.raidLog.length
    ? state.raidLog.slice(0, 6).map(r =>
        `<div><b>${t('Day {n}',{n:r.day})}</b> · ${t(r.label || 'Defense')} · ${t(r.success ? 'held' : 'overwhelmed')}` +
        `${r.stolen ? ` · ${r.stolen} ${t("manna lost")}` : ''}${r.silver ? ` · ${r.silver} ${t("silver lost")}` : ''}${r.flocks ? ` · ${r.flocks} ${t("flocks lost")}` : ''}</div>`).join('')
    : `<div>${t('No raids recorded yet.')}</div>`;
}

// Duotone icon headings for the raid briefing (not the outcome receipt).
function raidBriefIcon(kind){
  const shapes={
    "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"#e8b84a\" opacity=\".32\"/><circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"none\" stroke=\"#f2cc6b\" stroke-width=\"1.5\"/><path d=\"M9 8v8m6-8v8\" stroke=\"#f2cc6b\" stroke-width=\"2.7\" stroke-linecap=\"round\"/>",
    "approach": "<circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"#e8b84a\" opacity=\".22\"/><circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"none\" stroke=\"#e8b84a\" stroke-width=\"1.4\"/><path d=\"m17.5 6.5-3.2 7.8-7.8 3.2 3.2-7.8z\" fill=\"#e99b85\"/><path d=\"m17.5 6.5-3.2 7.8-4.6-4.6z\" fill=\"#f2cc6b\"/>",
    "tower": "<path d=\"M5 3h3v3h3V3h2v3h3V3h3v6l-3 2v10H8V11L5 9z\" fill=\"#e8b84a\" opacity=\".36\"/><path d=\"M5 3h3v3h3V3h2v3h3V3h3v6l-3 2v10H8V11L5 9zM5 9h14m-7 5v3M5 21h14\" fill=\"none\" stroke=\"#f2cc6b\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>",
    "covered": "<path d=\"m12 2 8 3v6.5c0 5-3.5 8.3-8 10.5-4.5-2.2-8-5.5-8-10.5V5z\" fill=\"#9dbb74\" opacity=\".35\"/><path d=\"m12 2 8 3v6.5c0 5-3.5 8.3-8 10.5-4.5-2.2-8-5.5-8-10.5V5zM8 12l3 3 5-6\" fill=\"none\" stroke=\"#bddb93\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
    "weak": "<path d=\"M12 2 22 20H2z\" fill=\"#e0584a\" opacity=\".35\"/><path d=\"M12 2 22 20H2zM12 8v5\" fill=\"none\" stroke=\"#ffb0a1\" stroke-width=\"1.7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"12\" cy=\"16.5\" r=\"1\" fill=\"#ffb0a1\"/>",
    "stores": "<path d=\"m3 7 9-4 9 4v12H3z\" fill=\"#e8b84a\" opacity=\".34\"/><path d=\"M3 7 12 3l9 4v12H3zM3 9h18m-16 5h14m-7-5v10\" fill=\"none\" stroke=\"#f2cc6b\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>",
    "companies": "<g fill=\"#e8b84a\" opacity=\".35\"><circle cx=\"6\" cy=\"6\" r=\"3\"/><circle cx=\"18\" cy=\"6\" r=\"3\"/><path d=\"M1 18v-3c0-3 2-5 5-5s5 2 5 5v3zm12 0v-3c0-3 2-5 5-5s5 2 5 5v3z\"/></g><circle cx=\"12\" cy=\"8\" r=\"3.2\" fill=\"#f2cc6b\"/><path d=\"M6 21v-4c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5v4z\" fill=\"#f2cc6b\"/>",
    "loss": "<path d=\"M3 4h13v13H3z\" fill=\"#e0584a\" opacity=\".30\"/><path d=\"M3 4h13v13H3zM3 8h13m-6 0v9m7-3v8m-4-4 4 4 4-4\" stroke=\"#ffb0a1\" fill=\"none\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>"
};
  return shapes[kind]?'<span class="raid-metric-icon" aria-hidden="true">'+SVG(shapes[kind])+'</span>':raidOutcomeIcon(kind);
}
function raidBriefHeading(kind,label){
  return '<b class="raid-brief-heading">'+raidBriefIcon(kind)+'<span>'+label+'</span></b>';
}
function renderRaidDefense(){
  updateStageMenu();
  $('raidHeading').dataset.i18n='Defend the camp';$('raidHeading').textContent=t('Defend the camp');
  const kicker=$('raidKicker');if(kicker){const label=state.raidAlarm?.monthly?'Monthly raid':'Night raid';kicker.dataset.i18n=label;kicker.textContent=t(label);}
  const { count, foe } = raidPressure();
  const protection=raidEncounterProtection();
  const prior=state.raidAlarm?.priorLoss||{flocks:0,manna:0,silver:0};
  const reserve=musterPoolTotal('defend-raid'),garrison=campDefenseGarrison().total;
  const who = foe ? `<b>${t('{n} of {name}',{n:count,name:foeDisplayName(foe)})}</b> (${t(foe.scripture)})` : `<b>${t(count===1?'{n} raider':'{n} raiders', { n: count })}</b>`;
  $('raidIntro').innerHTML =
    raidBriefHeading('clock',t('Camp clock paused — choose a defense before the raiders advance.')) +
    `${t('{source} raised the alarm at about {n} metres from camp.',{source:raidAlarmSource(),n:Math.round((state.raidAlarm?.distance||0)*10)})} ` +
    `${t(protection.companies===1?'{n} stationed clan protects this approach.':'{n} stationed clans protect this approach.',{n:protection.companies})} ` +
    `${t(count===1?'{who} is approaching camp.':'{who} are approaching camp.', { who })} ` +
    `${t('Choose stationed defenders, call available Watch clans, or negotiate tribute.')} ` +
    `<span class="raid-brief-line ${prior.flocks||prior.manna||prior.silver?'raid-brief-loss':''}">${raidBriefIcon('loss')}<span>${t('Already carried away before the alarm: {f} flocks, {m} manna, {s} silver.',{f:prior.flocks,m:prior.manna,s:prior.silver})}</span></span>` +
    `<span class="raid-brief-line">${raidBriefIcon('companies')}<span>${t('Mobile Watch clans available: {n}.',{n:Math.floor(reserve/100)})} ${t('Raiding squads expected: {n}.',{n:count*2})}</span></span>` +
    (!reserve&&!garrison?`<span class="raid-brief-line raid-brief-loss">${raidBriefIcon('weak')}<strong>${t('No clans are ready. The camp may be overwhelmed.')}</strong></span>`:'') +
    `${t('The camp may lose further supplies, buildings and lives during the defense.')}` +
    (foe ? ` <br><span style="color:#a8916a">${t(foe.text)}</span>` : '');
  $('raidRetreat').hidden=true;
  $('raidInspect').hidden=true;
  $('raidRetreat').classList.remove('primary');
  $('raidRetreat').classList.add('ghost');
  if($('raidCards').previousElementSibling)$('raidCards').previousElementSibling.hidden=false;
  $('raidSpecials').innerHTML =
    `<button data-raid-action="watch">${raidBriefHeading('defend',t('Defend with the standing watch'))}<span>${t('Play the defense with no additional clans')}</span></button>` +
    `<button data-raid-action="tribute" ${state.silver >= 6 ? '' : 'disabled'}>${raidBriefHeading('silver',t('Tribute'))}<span>${t('6 silver')}</span></button>`;

  // The tribal muster: one popup lists every tribe with the men it can
  // send; the committed force is what holds the line.
  const prevDraft = musterDraftFor('defend-raid');
  const musterOpt = reserve > 0 ? musteredDefenseOption({ byTribe: prevDraft }) : null;
  $('raidCards').innerHTML =
    `<button class="raid-card muster-call" data-raid-muster="1" style="--tribe:#e8b84a" ` +
      `title="${t('Choose how many clans each tribe sends to defend the camp')}" ${reserve?'':'disabled'}>` +
      `<span class="raid-card-name raid-brief-heading">${raidBriefIcon('companies')}<span>${t('Clans from each tribe')}</span></span>` +
      `<span class="raid-card-epithet">${t('Open the tribal muster — commit available Watch clans, then play the defense on the field')}</span>` +
      `<span class="raid-card-stats"><span class="raid-card-chance">${t('{n} clans available',{n:Math.floor(reserve/100)})}</span>` +
      `<span class="raid-card-cost">${musterOpt ? t('{m} manna · {w} water', { m: musterOpt.manna, w: musterOpt.water }) : t('no men to muster')}</span></span>` +
      `<span class="raid-card-note">${t('The result depends on the actual fighting and supplies protected.')}</span>` +
    `</button>`;
  const cover = coverageSummary();
  const scout = $('raidScout');
  if (scout){
    scout.classList.remove('raid-outcome-grid');
    scout.classList.add('raid-brief-grid');
    const weakSet = new Set(cover.weak.filter(q => q !== 'none'));
    const approaches = raidersApproach();
    const approachText = approaches.length
      ? approaches.map(q => weakSet.has(q) ? t('{q} · exposed', { q:t(q) }) : t(q)).join(', ')
      : t('scattered');
    scout.innerHTML =
      `<div>${raidBriefHeading('approach',t('Raider approach'))}${approachText}</div>` +
      `<div>${raidBriefHeading('tower',t('{n} watchtowers', { n: cover.towers }))}${t('{n} sentry posts', { n: cover.sentries })} · ${t('+{p}% defense', { p: Math.round(cover.bonus) })}</div>` +
      `<div>${raidBriefHeading('covered',t('Covered approaches'))}${cover.covered.length ? cover.covered.map(q=>t(q)).join(', ') : t('none')}</div>` +
      `<div>${raidBriefHeading('weak',t('Weak approaches'))}${cover.weak.map(q=>t(q)).join(', ')}</div>` +
      `<div>${raidBriefHeading('stores',t('Camp stores'))}${t('{m} manna · {s} silver · {w} water · {wo} wood · {st} stone', { m: state.manna, s: state.silver, w: Math.round(state.campWater), wo: state.wood, st: state.stone })}</div>`;
  }
  $('raidHint').innerHTML =
    `${t('Earlier warning gives defenders more time to mobilise. Loot already carried off can only be reclaimed from the raider camp.')} ` +
    `${t('Move structures from Camp to cover a weak side before the next raid — exposed approaches are marked above.')}`;
  renderRaidLog();
}

/* The defend-the-camp popup: troop counts, tribe by tribe. */
function openRaidMuster(){
  if (state.mode !== 'raid' || !raiders.length) return;
  openMusterModal({
    kind:'defend-raid',
    title:'Choose the defenders',
    kicker:'Defense of the camp',
    goLabel:'Stand and fight',
    intro:'Commit available Watch clans from each tribe. If supplies run short, defend with the standing watch without additional troops.',
    onConfirm: muster => resolveRaidDefense('muster', muster)
  });
}

/* A late alarm can reveal animals already driven away by a separate
   raiding party. These losses are removed once, before the player chooses,
   and can only be reclaimed from the raider camp, never by replaying alarm. */
function settleLateRaidAlarm(alarm){
  if(alarm.priorLoss)return alarm.priorLoss;
  const loss={manna:0,silver:0,flocks:0};
  alarm.priorLoss=loss;
  if(alarm.distance>(typeof campRaidPerimeter==='function'?campRaidPerimeter():8)||raidEncounterProtection().companies>0||!state.tribeStats)return loss;
  const count=raiders.length, wt=state.monthTracking;
  const rows=Object.values(state.tribeStats),herds=rows.map(r=>Math.max(0,Math.floor(r.livestock||0)));
  const herd=herds.reduce((a,b)=>a+b,0);
  loss.flocks=Math.min(herd,Math.max(1,count*2));
  loss.manna=Math.min(state.manna||0,Math.floor(count/2));
  loss.silver=Math.min(state.silver||0,Math.floor(count/3));
  const shares=apportionRaidUnits(loss.flocks,herds);
  rows.forEach((r,i)=>r.livestock-=shares[i]);
  if(wt){wt.raidFlockBase=Math.max(wt.raidFlockBase||0,herd);wt.raidFoodBase=Math.max(wt.raidFoodBase||0,state.manna||0);
    wt.flocksLost=(wt.flocksLost||0)+loss.flocks;wt.stolen=(wt.stolen||0)+loss.manna;wt.silverLost=(wt.silverLost||0)+loss.silver;}
  state.manna-=loss.manna;state.silver-=loss.silver;
  if(loss.flocks||loss.manna||loss.silver)tieRaiderCamp(0,loss.manna,loss.flocks,loss.silver);
  return loss;
}

function openRaidDefense(lead,alarm=null){
  if (state.mode !== 'playing' || !raiders.length) return;
  const r=lead||raiders[0];
  state.raidAlarm=alarm||state.raidAlarm||raidAlarmFor(r)||{source:'moses',distance:Math.hypot(r.x-CAMP.x,r.y-CAMP.y),staffed:0};
  settleLateRaidAlarm(state.raidAlarm);
  state.mode = 'raid';
  state.raidDefense = { lead:r };
  state.player.moving=false; state.keys={};
  renderRaidDefense();
  $('raidOverlay').classList.add('open');
  updateRaidIndicator();
  saveGame();
  playSfx('hurt', 0.2);
  haptic(35);
}

function closeRaidDefense(force=false){
  // Dismissing an unresolved alarm cannot unpause the camp. Only battle
  // transition or an actual outcome may release this screen.
  if(force!==true&&state.raidAlarm&&raiders.length)return false;
  const acknowledging=state.mode==='raid-result'&&state.pendingRaidReceipt;
  state.pendingRaidReceipt=false;
  $('raidOverlay').classList.remove('open');
  if (state.mode === 'raid'||state.mode==='raid-result') state.mode = 'playing';
  state.raidDefense = null;
  updateStageMenu();
  if(acknowledging)saveGame();
}

function finishRaid(){
  raiders = [];
  state.raidAlarm=null;
  state.raidSpawned = true;
  const ind = $('raidIndicator');
  if (ind) ind.hidden = true;
  updateStageMenu();
}

// The quick raid receipt uses the same resource/health motifs as the camp
// forecast and tribe dossiers. Keep losses, recovery, expenditure and damage
// distinct so a tribute payment is not confused with stolen silver.
function raidOutcomeIcon(kind){
  const art=kind==='manna'||kind==='water'||kind==='wood'||kind==='defend'
    ? needIcon(kind)
    : kind==='fire' ? SVG('<path d="M12 2.5c1 4.4 5.9 7.3 5.9 12.6a5.9 5.9 0 1 1-11.8 0c0-2.3 1.6-4.5 3.4-6.9-.2 2.5 1 3.7 1.8 3.7 1.4-3.4 1.2-6.6.7-9.4z" fill="#e0584a" opacity=".45"/><path d="M12 11.5c.7 2 3.2 3.2 3.2 6a3.2 3.2 0 1 1-6.4 0c0-2.1 1.5-4.1 3.2-6z" fill="#e8b84a"/>')
    : dsIcon(kind);
  return '<span class="raid-metric-icon" aria-hidden="true">'+art+'</span>';
}
function raidOutcomeHTML(result){
  const group=(name,kind,tone,rows)=>'<section class="raid-outcome-group '+tone+'"><h3>'+raidOutcomeIcon(kind)+t(name)+'</h3><dl class="raid-outcome-values">'+rows.map(([label,value,icon])=>{
    const n=Number(value||0),formatted=n.toLocaleString(typeof I18N!=='undefined'?I18N.locale:'en');
    return '<div class="raid-outcome-metric '+(n===0?'zero':'changed')+'"><dt>'+raidOutcomeIcon(icon)+'<span>'+t(label)+'</span></dt><dd>'+formatted+'</dd></div>';
  }).join('')+'</dl></section>';
  return group('Supplies lost','flocks','loss',[
    ['Manna lost',result.stolen,'manna'],['Silver stolen',result.silverLost,'silver'],['Flocks lost',result.flocksLost,'flocks']
  ])+group('Recovered goods','silverGained','recovery',[
    ['Manna recovered',result.recoveredManna,'manna'],['Silver recovered',result.recoveredSilver,'silverGained']
  ])+(result.recoverable?group('Recoverable from the raider camp','flocks','recovery',[['Manna',result.recoverable.manna,'manna'],['Silver',result.recoverable.silver,'silver'],['Flocks',result.recoverable.flocks,'flocks']]):'')+group('Defence expenditure','defend','expense',[
    ['Manna spent on defense',result.mannaSpent,'manna'],['Water spent on defense',result.waterSpent,'water'],['Wood spent on defense',result.woodSpent,'wood'],['Tribute paid in silver',result.tribute,'silver']
  ])+group('Damage and casualties','wellbeing','damage',[
    ['Moses’s health lost',result.healthLost,'wellbeing'],['Tents set alight',result.tentsLit,'fire'],['Men lost',result.soulsLost,'souls'],
    // These are persisted campaign losses, not a second tactical report.
    ...[
      ['Tents destroyed',result.damage?.tents,'fire'],
      ['Flock pens destroyed',result.damage?.pens,'flocks'],
      ['Grain stores destroyed',result.damage?.stores,'manna'],
      ['Defense posts destroyed',result.damage?.postsDestroyed,'defend'],
      ['Defense posts damaged',result.damage?.postsDamaged,'defend']
    ].filter(([,count])=>Number(count)>0)
  ]);
}

/* Quick choices still settle real resources immediately, but the campaign
   stays paused while a player reads the actual result. */
function normalizeRaidReceipt(raw){
  if(!raw||typeof raw!=='object')return null;
  const n=v=>Math.max(0,Math.min(100000000,Math.round(Number(v)||0)));
  const keys=['stolen','silverLost','flocksLost','recoveredManna','recoveredSilver','mannaSpent','waterSpent','woodSpent','tribute','healthLost','tentsLit','soulsLost'];
  const out={label:['night raid','monthly raid','Tribute','Stationed clans','Moses','The watchtower',...((typeof TRIBES!=='undefined'?TRIBES:[]).map(t=>t.name))].includes(raw.label)?raw.label:'Defense',success:!!raw.success};
  for(const k of keys)out[k]=n(raw[k]);
  if(raw.recoverable)out.recoverable=Object.fromEntries(["manna","silver","flocks"].map(k=>[k,n(raw.recoverable[k])]));
  const d=raw.damage;
  if(d&&typeof d==='object'){
    out.damage=Object.fromEntries(['tents','pens','stores','postsDestroyed','postsDamaged'].map(k=>[k,n(d[k])]));
    if(Number.isFinite(d.camp?.x)&&Number.isFinite(d.camp?.y))out.damage.camp={x:d.camp.x,y:d.camp.y};
    out.damage.markers=Array.isArray(d.markers)?d.markers.filter(m=>m&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&['destroyed','damaged','burning'].includes(m.kind)).slice(0,240).map(m=>({x:m.x,y:m.y,kind:m.kind})): [];
  }
  return out;
}
function renderQuickRaidOutcome(result,review=false){
  if(!review){state.lastRaidReceipt=normalizeRaidReceipt(result);state.pendingRaidReceipt=true;}
  state.mode='raid-result';
  $('raidHeading').dataset.i18n='Raid report';$('raidHeading').textContent=t('Raid report');
  $('raidIntro').innerHTML='<span class="raid-result-banner '+(result.tribute?'expense':result.success?'recovery':'loss')+'">'+
    raidOutcomeIcon(result.tribute?'silver':'defend')+'<span><b>'+t(result.tribute?'Tribute paid':result.success?'Raid held':'The camp was breached')+'</b><span class="raid-result-subtitle">'+
    t('Defense: {name}',{name:t(result.label)})+' · '+t('Review the results before returning to camp.')+'</span></span></span>';
  $('raidSpecials').innerHTML='';
  $('raidCards').innerHTML='';
  if($('raidCards').previousElementSibling)$('raidCards').previousElementSibling.hidden=true;
  $('raidScout').classList.remove('raid-brief-grid');
  $('raidScout').classList.add('raid-outcome-grid');
  $('raidScout').innerHTML=raidOutcomeHTML(result);
  $('raidHint').textContent=t('These are the actual campaign changes. The clock resumes when you return to camp.');
  $('raidInspect').hidden=!(result.damage?.camp&&typeof CAMP!=='undefined'&&result.damage.camp.x===CAMP.x&&result.damage.camp.y===CAMP.y);
  $('raidRetreat').hidden=false;$('raidRetreat').textContent=t('Return to camp');
  $('raidRetreat').dataset.i18n='Return to camp';
  $('raidRetreat').classList.remove('ghost');$('raidRetreat').classList.add('primary');
  $('raidOverlay').classList.add('open');
  renderRaidLog();updateStageMenu();updateHud(true);updateCampUI();if(!review)saveGame();
}

function resolveRaidDefense(action, tribeName){
  if (state.mode !== 'raid' || !raiders.length) return;
  const count = raiders.length;
  const prior=state.raidAlarm?.priorLoss||{manna:0,silver:0,flocks:0};
  if(action==='watch'||action==='moses'||action==='tower'){
    saveGame();state.perimeterDeployment={manna:0,water:0};
    closeRaidDefense(true);launchPerimeterDefense({byTribe:{},total:0});return;
  }
  const healthBefore=state.health;
  let mannaSpent=0,waterSpent=0,woodSpent=0,tentsLit=0;
  let chance = 1, label = '', opt = null;

  if (action === 'muster'){
    // tribeName carries the mustered tribal host { byTribe, total }.
    opt = musteredDefenseOption(tribeName);
    if (!opt || !opt.affordable) return;
    // Save the unresolved alarm before provision costs. Reloading a running
    // defense restarts the same alarm rather than charging supplies again.
    saveGame();
    state.perimeterDeployment={manna:opt.manna,water:opt.water};
    state.manna -= opt.manna;
    state.campWater = clamp(state.campWater - opt.water, 0, 100);
    // The mustered host fights the raid on the field: the same tactical
    // defend battle as the monthly raid, so the player watches the camp's
    // defenders hold the line instead of a dice roll.
    closeRaidDefense(true);
    launchPerimeterDefense(tribeName);
    return;
  } else if (action === 'tribe'){
    const tribe = TRIBES.find(t => t.name === tribeName);
    opt = tribeDefenseOption(tribe);
    if (!opt || !opt.affordable) return;
    state.manna -= opt.manna;
    state.campWater = clamp(state.campWater - opt.water, 0, 100);
    mannaSpent=opt.manna;waterSpent=opt.water;
    chance = opt.chance;
    label = opt.t.name;
  } else if (action === 'moses'){
    chance = mosesDefenseChance();
    label = 'Moses';
  } else if (action === 'watch'){
    if(!raidEncounterProtection().companies)return;
    chance=watchDefenseChance();
    label='Stationed clans';
  } else if (action === 'tower'){
    if (!raidEncounterProtection().towers || state.wood < 2) return;
    state.wood -= 2;woodSpent=2;
    chance = towerDefenseChance();
    label = 'The watchtower';
  } else if (action === 'tribute'){
    if (state.silver < 6) return;
    state.silver -= 6;
    state.faith = clamp(state.faith - 0.5, 0, 100);
    const carried=raiders.reduce((n,r)=>n+(r.loot||0),0),carriedSilver=raiders.reduce((n,r)=>n+(r.lootSilver||0),0);
    if(carried||carriedSilver)tieRaiderCamp(0,carried,0,carriedSilver);
    finishRaid();
    say(t('You pay the raiders tribute. They withdraw without taking the camp.'));
    recordRaid({label:'Tribute',success:true,stolen:carried+prior.manna,silver:carriedSilver+6+prior.silver,flocks:prior.flocks});
    renderQuickRaidOutcome({label:'Tribute',success:true,tribute:6,stolen:carried+prior.manna,silverLost:carriedSilver+prior.silver,flocksLost:prior.flocks});
    return;
  } else return;

  state.raidSeed = CORE.nextRaidSeed(state.raidSeed);
  const success = state.raidSeed / 4294967296 < chance;
  const loot = raiders.reduce((sum, r) => sum + (r.loot || 0), 0);
  const lootSilver = raiders.reduce((sum, r) => sum + (r.lootSilver || 0), 0);
  let stolen = 0, silverLost = 0, flocksLost = 0;

  if (success){
    state.manna += loot;
    state.silver += lootSilver;
    recordBattleCollection({recoveredManna:loot,recoveredSilver:lootSilver});
    creditRecoveredRaidLoot(loot, lootSilver);
    if (state.monthTracking){
      state.monthTracking.raidersDefeated = (state.monthTracking.raidersDefeated || 0) + count;
      state.monthTracking.defenseWins = (state.monthTracking.defenseWins || 0) + 1;
    }
    state.faith = clamp(state.faith + 1.5, 0, 100);
    state.score += 15*count;
    pops.push({ x:state.player.x, y:state.player.y, text:(loot || lootSilver) ? t('Raid broken +{n} manna{extra}',{n:loot,extra:lootSilver?t(' · +{n} silver',{n:lootSilver}):''}) : t('Raid broken'), color:'#9dbb74', t:1.5, max:1.5 });
    for (const r of raiders) burst(r.x, r.y, '#e0584a', 8);
    finishRaid();
    say(t('{name} drive off {n} raiders{loot}.',{name:t(label),n:count,loot:loot?t(' and recover {n} manna',{n:loot}):''}));
    playSfx('coins', 0.3);
    haptic(20);
  } else {
    // Watchtowers and sentry posts blunt the raiders' hands: what they can
    // carry off shrinks with every structure raised.
    const pillageMod=raidEncounterProtection().pillageFactor;
    const loss=expectedRaidLoss();
    const steal=loss.manna;
    stolen = steal;
    state.manna -= steal;
    const silverSteal=loss.silver;
    state.silver -= silverSteal;
    silverLost = silverSteal;
    if (opt){
      flocksLost = Math.min(opt.row.livestock || 0, loss.flocks);
      opt.row.livestock = Math.max(0, (opt.row.livestock || 0) - flocksLost);
    } else if (action === 'moses'){
      loseWellbeing('raid',10);
      state.stamina = clamp(state.stamina - 25, 0, 100);
      const names = Object.keys(state.tribeStats);
      const name = names[Math.floor(Math.random()*names.length)];
      flocksLost = Math.min(state.tribeStats[name].livestock || 0, loss.flocks);
      state.tribeStats[name].livestock = Math.max(0, (state.tribeStats[name].livestock || 0) - flocksLost);
    } else {
      const names = Object.keys(state.tribeStats);
      const name = names[Math.floor(Math.random()*names.length)];
      flocksLost = Math.min(state.tribeStats[name].livestock || 0, loss.flocks);
      state.tribeStats[name].livestock = Math.max(0, (state.tribeStats[name].livestock || 0) - flocksLost);
    }
    if (state.monthTracking){
      state.monthTracking.defenseLosses = (state.monthTracking.defenseLosses || 0) + 1;
      state.monthTracking.stolen = (state.monthTracking.stolen || 0) + steal;
      state.monthTracking.silverLost = (state.monthTracking.silverLost || 0) + silverSteal;
      state.monthTracking.flocksLost = (state.monthTracking.flocksLost || 0) + flocksLost;
    }
    state.faith = clamp(state.faith - 2, 0, 100);
    finishRaid();
    const damage=Math.round((1 + Math.floor(count/2))*pillageMod);
    if(damage>0)tentsLit=igniteTents(damage);
    tieRaiderCamp(0,stolen+loot,flocksLost,silverLost+lootSilver);
    say(t('{label} {fate}; raiders take {m} manna, {s} silver and {f} flock{p}.', { label, fate: t(action === 'moses' ? 'is driven back' : 'is overwhelmed'), m: steal, s: silverSteal, f: flocksLost, p: flocksLost === 1 ? '' : 's' }));
    playSfx('hurt', 0.35);
    haptic([20, 40, 20]);
  }
  globalThis.MannaAudio?.cue?.(success?'victory':'defeat');
  recordRaid({label,success,stolen:stolen+(success?0:loot),silver:silverLost+(success?0:lootSilver),flocks:flocksLost});
  renderQuickRaidOutcome({label,success,stolen:stolen+(success?0:loot),silverLost:silverLost+(success?0:lootSilver),flocksLost,
    recoveredManna:success?loot:0,recoveredSilver:success?lootSilver:0,mannaSpent,waterSpent,woodSpent,tentsLit,
    healthLost:Math.max(0,healthBefore-state.health)});
}

function gatherWood(node){
  if (!state.trial) { say(t("Assign wood crews at muster.")); return; }
  if (!node || node.wood <= 0) return;
  const amount = Math.min(3, node.wood);
  node.wood -= amount;
  state.wood += amount;
  state.areaHarvest = (state.areaHarvest || 0) + amount;
  if (state.monthTracking) state.monthTracking.woodGathered += amount;
  if (state.dayTracking) state.dayTracking.wood += amount;
  spawnFlight(node.x, node.y, 'wood', amount, true);
  burst(node.x, node.y, '#c99a5a', 6);
  playSfx('click', 0.2);
  say(t('You gather {n} acacia wood.', { n: amount }));
  updateHud(true);
}

function gatherStone(node){
  if (!state.trial) { say(t("Assign stone crews at muster.")); return; }
  if (!node || node.stone <= 0) return;
  const amount = Math.min(3, node.stone);
  node.stone -= amount;
  state.stone += amount;
  state.areaHarvest = (state.areaHarvest || 0) + amount;
  if (state.monthTracking) state.monthTracking.stoneGathered = (state.monthTracking.stoneGathered||0) + amount;
  if (state.dayTracking) state.dayTracking.stone += amount;
  spawnFlight(node.x, node.y, 'stone', amount, true);
  burst(node.x, node.y, '#a8977f', 6);
  playSfx('click', 0.2);
  say(t('You collect {n} stone from the boulder.', { n: amount }));
  updateHud(true);
}

function counselCitizen(c){
  if (!c) return;
  if (c.trait === 'faithful'){ say(t('{tribe} is already devout. Praise given.', { tribe: c.tribe })); return; }
  if (c.counselCd > 0){ say(t('They are still weighing your words. Give them time.')); return; }
  c.counselCd = 28;
  if (state.trial) state.trial.counsels = (state.trial.counsels || 0) + 1;
  const success = Math.random() < (c.trait === 'murmurer' ? 0.5 : 0.62);
  if (success){
    if (c.hoard > 0){
      state.manna += c.hoard;
      pops.push({ x:c.x, y:c.y, text:t('+{n} manna',{n:c.hoard}), color:'#ffe27a', t:1.1, max:1.1 });
      c.hoard = 0;
    }
    c.trait = 'faithful';
    state.faith = clamp(state.faith + 2, 0, 100);
    state.score += 5;
    say(t('{tribe} heeds your counsel and mends their ways.', { tribe: c.tribe }));
    burst(c.x, c.y, '#9dbb74', 7);
  } else {
    state.faith = clamp(state.faith - 1, 0, 100);
    say(t('{tribe} refuses your counsel and turns away.', { tribe: c.tribe }));
  }
  updateHud(true);
}

function selectCampTab(activeTab){
  for (const tab of $('campTabs').querySelectorAll('[role="tab"]')){
    const active = tab === activeTab;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !active;
  }
  $('campOverlay').querySelector('.camp-scroll').scrollTop = 0;
}

function openCamp(){
  if (state.mode !== 'playing') return;
  if (state.layoutEdit) closeLayoutEditor();
  state.tutorialCampSeen = true;
  state.mode = 'camp';
  $('buildBanner').hidden = true;
  updateCampUI();
  $('campOverlay').classList.add('open');
  selectCampTab($('campOverviewTab'));
  updateStageMenu();
}
function closeCamp(){
  $('campOverlay').classList.remove('open');
  if (state.mode === 'camp') state.mode = 'playing';
  if (state.buildMode) showBuildBanner();
  updateStageMenu();
}

function unrestColor(u){
  if (u >= 70) return '#e0584a';
  if (u >= 40) return '#e0a24a';
  return '#9dbb74';
}
