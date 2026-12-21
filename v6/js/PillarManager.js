import * as THREE from 'three';

/**
 * PillarManager
 * -------------
 * The Pillar of Cloud by day and Fire by night, in the stylised low-poly
 * sculpt of pillar_of_cloud_fire_exodus_13_21_22_v3 at roughly 70% towards
 * the stylised end: a column of flat-shaded puffs with a billowing crown, a
 * luminous core, two swirling ribbons and a modest ember drift at night.
 * It stands over the next station of the journey and visibly crosses the
 * wilderness when the camp moves on. It doubles as the player's compass
 * landmark (the halo and the far-seen beam are kept from the old build).
 */
export class PillarManager {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    this.scene.add(this.group);

    this.target = null;
    this.time = 0;
    this.daylight = 1;

    this._build();
  }

  _build() {
    // Ground halo — a soft ring that marks the place the pillar stands.
    const haloGeo = new THREE.RingGeometry(5.2, 8.4, 48);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd98a, transparent: true, opacity: 0.28,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.rotation.x = -Math.PI / 2;
    this.halo.position.y = 0.25;
    this.group.add(this.halo);

    // ---- The sculpted column (v3) --------------------------------------
    // Column radius profile: a gently swelling shaft that breaks into a
    // billowing crown in the last quarter of its height.
    const COL_H = 10.4, CROWN_T = 0.76;
    this.colHeight = COL_H;
    this.crownT = CROWN_T;
    const tierRadius = (ratio) => ratio < CROWN_T
      ? 1.15 + Math.sin(ratio * Math.PI * 1.1) * 0.22
      : 1.05 + Math.sin(((ratio - CROWN_T) / (1 - CROWN_T)) * Math.PI * 0.85) * 1.35;

    // Luminous core.
    this.coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e6, transparent: true, opacity: 0.42, depthWrite: false,
    });
    this.core = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, COL_H, 12, 1, true), this.coreMat);
    this.core.position.y = COL_H / 2 + 0.3;
    this.group.add(this.core);

    // Puff tiers: 12 tiers of 6 flat-shaded icosahedra.
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    this.puffs = [];
    const TIERS = 12, PER = 6;
    for (let t = 0; t < TIERS; t++) {
      const ratio = t / (TIERS - 1);
      const baseY = 0.65 + ratio * (COL_H - 0.6);
      const tr = tierRadius(ratio);
      const puffBase = ratio < CROWN_T
        ? 0.72 + Math.sin(ratio * Math.PI) * 0.14
        : 0.88 + ((ratio - CROWN_T) / (1 - CROWN_T)) * 0.42;
      for (let k = 0; k < PER; k++) {
        const angle = (k / PER) * Math.PI * 2 + t * 0.55;
        const mat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc, emissive: 0xffe8b8, emissiveIntensity: 0.18,
          roughness: 0.78, metalness: 0, flatShading: true, transparent: true, opacity: 0.96,
        });
        const mesh = new THREE.Mesh(puffGeo, mat);
        const sz = puffBase * (0.84 + Math.random() * 0.34);
        mesh.scale.set(sz, sz * (0.88 + Math.random() * 0.22), sz);
        this.group.add(mesh);
        this.puffs.push({
          mesh, mat, ratio, baseY, tierRadius: tr, angle,
          speed: (0.28 + (1 - ratio * 0.45) * 0.22) * (t % 2 === 0 ? 1 : -0.85),
          phase: Math.random() * Math.PI * 2,
          bobAmp: 0.08 + ratio * 0.12,
          baseScale: sz,
        });
      }
    }

    // Two swirling ribbons winding up the column.
    this.ribbons = [];
    for (let r = 0; r < 2; r++) {
      const pts = [];
      const turns = 2.6, steps = 64;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const ang = u * Math.PI * 2 * turns + r * Math.PI;
        const rad = 1.15 + Math.sin(u * Math.PI) * 0.35 + (u > 0.78 ? (u - 0.78) * 3.8 : 0);
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.5 + u * (COL_H - 0.8), Math.sin(ang) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: 0.25, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.075, 6, false), mat);
      this.group.add(mesh);
      this.ribbons.push({ mesh, mat, speed: r === 0 ? 0.35 : -0.28 });
    }

    // ---- The 30% hint of the volumetric layer: night embers -------------
    // A small drifting ember population, visible only as the fire rises.
    const emberTex = PillarManager.emberTexture();
    this.embers = [];
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.SpriteMaterial({
        map: emberTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      this.group.add(sp);
      this.embers.push({
        sp, mat, age: Math.random() * 4, life: 2 + Math.random() * 2,
        y: 0.5 + Math.random() * 5, vy: 1.5 + Math.random() * 1.4,
        angle: Math.random() * Math.PI * 2, av: (Math.random() - 0.5) * 1.2,
        size: 0.16 + Math.random() * 0.16, seed: Math.random() * 100,
      });
    }

    this.light = new THREE.PointLight(0xffa347, 0, 46, 1.15);
    this.light.position.y = 6;
    this.group.add(this.light);

    // A tall, fog-ignoring shaft so the pillar can be seen across the desert.
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.8, 44, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe4a8, transparent: true, opacity: 0.13,
        side: THREE.DoubleSide, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false,
      })
    );
    this.beam.position.y = 22;
    this.group.add(this.beam);
  }

  /** Soft round ember sprite texture, generated once. */
  static emberTexture() {
    if (PillarManager._emberTex) return PillarManager._emberTex;
    // Node tests build the pillar without a DOM; embers simply go untextured.
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,220,140,0.85)');
    grad.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    PillarManager._emberTex = new THREE.CanvasTexture(c);
    return PillarManager._emberTex;
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  setTarget(target, snap = false) {
    this.target = target;
    if (!target) return;
    this.setVisible(true);
    if (snap) {
      this.group.position.set(target.x, target.y, target.z);
    }
  }

  update(dt, daylightFactor = 1) {
    if (!this.group.visible) return;
    this.time += dt;
    this.daylight = daylightFactor;
    const t = this.time;

    if (this.target) {
      // The pillar glides across the desert rather than teleporting.
      const dx = this.target.x - this.group.position.x;
      const dz = this.target.z - this.group.position.z;
      const distance = Math.hypot(dx, dz);
      const k = Math.min(1, (1.5 + distance * 0.04) * dt);
      this.group.position.x += dx * k;
      this.group.position.z += dz * k;
      this.group.position.y += (this.target.y - this.group.position.y) * Math.min(1, 5 * dt);
    }

    // 1 = full day, 0 = night. The sculpted column is always the pillar;
    // day shows the cloud, night the fire, blended around dusk.
    const fireAmount = Math.max(0, Math.min(1, (0.62 - daylightFactor) / 0.32));
    const flicker = 0.95 + Math.sin(t * 4.5) * 0.035 + Math.cos(t * 7.2) * 0.015;

    const cloudBase = new THREE.Color(0xdbe4ef), cloudLit = new THREE.Color(0xffffff);
    const fireBase = new THREE.Color(0xff4500), fireTip = new THREE.Color(0xffc947);
    const cloudEm = new THREE.Color(0xffe7b3), fireEm = new THREE.Color(0xff5a00);

    // Core: cream cloud glow by day, burning amber by night.
    this.coreMat.color.setHex(0xfff8e6).lerp(new THREE.Color(0xffaa33), fireAmount);
    this.coreMat.opacity = 0.36 + 0.44 * fireAmount;
    const corePulse = 1 + Math.sin(t * 5) * 0.06;
    this.core.scale.set(corePulse, 1, corePulse);

    // Puffs swirl, bob and pick up the day-night colour blend.
    const tmpA = new THREE.Color(), tmpB = new THREE.Color(), tmpC = new THREE.Color();
    for (const p of this.puffs) {
      p.angle += dt * p.speed;
      const yOff = Math.sin(t * 1.8 + p.phase) * p.bobAmp;
      const rad = p.tierRadius + Math.sin(t * 2.2 + p.phase) * 0.07;
      p.mesh.position.set(Math.cos(p.angle) * rad, p.baseY + yOff, Math.sin(p.angle) * rad);
      p.mesh.rotation.y += dt * 0.4 * p.speed;
      p.mesh.rotation.z = Math.sin(t * 1.4 + p.phase) * 0.14;
      const scalePulse = 1 + Math.sin(t * 2.5 + p.phase) * 0.08;
      p.mesh.scale.setScalar(p.baseScale * Math.max(0.45, scalePulse) / Math.max(0.2, p.baseScale));

      tmpA.copy(cloudBase).lerp(cloudLit, 0.35 + p.ratio * 0.65);
      tmpB.copy(fireBase).lerp(fireTip, Math.min(1, p.ratio * 1.25));
      p.mat.color.copy(tmpA).lerp(tmpB, fireAmount);
      tmpC.copy(cloudEm).lerp(fireEm, fireAmount);
      p.mat.emissive.copy(tmpC);
      p.mat.emissiveIntensity = (0.12 + 0.25 * (1 - p.ratio)) * (1 - fireAmount) + 0.85 * flicker * fireAmount;
      p.mat.opacity = 0.96 - 0.12 * fireAmount;
    }

    // Ribbons wind round the column, burning by night.
    for (const rb of this.ribbons) {
      rb.mesh.rotation.y += dt * rb.speed;
      rb.mat.color.setHex(0xfff1d0).lerp(new THREE.Color(0xff8c1a), fireAmount);
      rb.mat.opacity = 0.16 + 0.56 * fireAmount;
    }

    // Night embers: the small touch of the volumetric layer.
    for (const e of this.embers) {
      e.age += dt;
      if (e.age >= e.life) {
        if (fireAmount < 0.25) { e.sp.visible = false; e.age = 0; continue; }
        e.age = 0;
        e.life = 2 + Math.random() * 2;
        e.y = 0.5 + Math.random() * 5;
        e.vy = 1.5 + Math.random() * 1.4;
        e.angle = Math.random() * Math.PI * 2;
      }
      e.y += e.vy * dt;
      e.angle += e.av * dt;
      const lifeT = e.age / e.life;
      const drift = Math.pow(Math.min(1, e.y / 8), 1.3) * 1.2;
      const spread = 0.6 + Math.sin(e.seed + t * 3) * 0.45;
      e.sp.position.set(Math.cos(e.angle) * spread + drift, e.y, Math.sin(e.angle) * spread);
      e.mat.color.setHex(0xffb84d).lerp(new THREE.Color(0xff5500), lifeT);
      e.mat.opacity = Math.sin(lifeT * Math.PI) * (0.35 + 0.65 * fireAmount);
      e.sp.visible = e.mat.opacity > 0.03;
      e.sp.scale.set(e.size, e.size, 1);
    }

    this.light.intensity = 4.2 * fireAmount * flicker;
    this.light.color.setHex(0xffa347);

    // The distant shaft keeps the pillar visible through fog, but fades out
    // when the player is standing at the station so it never whites out the view.
    if (this.beam) {
      const player = this.game?.player;
      const dist = player ? Math.hypot(player.position.x - this.group.position.x, player.position.z - this.group.position.z) : 100;
      const nearFade = Math.max(0, Math.min(1, (dist - 16) / 54));
      const base = 0.035 + 0.035 * (1 - fireAmount) + 0.03 * fireAmount + Math.sin(t * 1.2) * 0.008;
      this.beam.material.opacity = base * nearFade;
      this.beam.material.color.setHex(fireAmount > 0.5 ? 0xffa347 : 0xffe4a8);
      this.beam.rotation.y = t * 0.15;
      this.beam.visible = nearFade > 0.02;
    }

    // Halo breathes and shifts with the pillar's nature.
    const pulse = 1 + Math.sin(t * 1.6) * 0.06;
    this.halo.scale.set(pulse, pulse, 1);
    this.halo.material.opacity = (0.16 + 0.12 * fireAmount) * Math.max(0.25, Math.min(1, daylightFactor));
    this.halo.material.color.setHex(fireAmount > 0.5 ? 0xff8a2a : 0xffe4a8);
  }

  /** A soft beam of light visible from far away during the day. */
  getBearingPosition() {
    return this.group.position;
  }
}
