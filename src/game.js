const KEY_FALLBACK = { "'": "KeyW", "ש": "KeyA", "ד": "KeyS", "ג": "KeyD", w: "KeyW", a: "KeyA", s: "KeyS", d: "KeyD", W: "KeyW", A: "KeyA", S: "KeyS", D: "KeyD", " ": "Space", e: "KeyE", q: "KeyQ" };
function keyCode(e) {
  if (e.code) return e.code;
  if (e.key && KEY_FALLBACK[e.key]) return KEY_FALLBACK[e.key];
  const kc = e.keyCode || e.which;
  return { 87: "KeyW", 65: "KeyA", 83: "KeyS", 68: "KeyD", 38: "ArrowUp", 40: "ArrowDown", 37: "ArrowLeft", 39: "ArrowRight", 32: "Space", 69: "KeyE", 81: "KeyQ", 16: "ShiftLeft" }[kc] || "";
}
import { BRAWLERS, BRAWLER_BY_ID, levelMult, SPEED_BONUS } from "./data.js";

const ARENA_W = 2200, ARENA_H = 1400;
const MATCH_TIME = 120;
const R = 30; // רדיוס לוחם
const TEAM_COLORS = ["#3aa0ff", "#ff4d5e", "#ffd23f", "#43d17a", "#c05cff", "#ff9f1c", "#00c2c7"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function circleRect(cx, cy, r, w) {
  const nx = clamp(cx, w.x, w.x + w.w), ny = clamp(cy, w.y, w.y + w.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}
function segRect(x1, y1, x2, y2, w) {
  // בדיקת חיתוך קטע-מלבן בדגימות
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 12);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return true;
  }
  return false;
}

function makeWalls(mode) {
  const W = [];
  const add = (x, y, w, h, kind = "wall") => W.push({ x, y, w, h, kind, hp: kind === "bush" ? 0 : 3000 });
  // סימטרי סביב המרכז
  const mirror = (x, y, w, h, kind) => { add(x, y, w, h, kind); add(ARENA_W - x - w, ARENA_H - y - h, w, h, kind); };
  mirror(420, 260, 90, 260);
  mirror(700, 600, 260, 80);
  mirror(250, 760, 200, 80);
  mirror(980, 180, 80, 220);
  add(ARENA_W / 2 - 70, ARENA_H / 2 - 70, 140, 140);
  // שיחים
  mirror(560, 900, 180, 150, "bush");
  mirror(120, 300, 160, 160, "bush");
  mirror(1050, 520, 150, 120, "bush");
  if (mode === "chaos") { mirror(850, 1000, 120, 120); }
  return W;
}

export class Game {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.ctx = this.canvas.getContext("2d");
    this.mode = opts.mode; // team | chaos
    this.playerSave = opts.playerSave; // {id, level, gadget, star, speed}
    this.onEnd = opts.onEnd;
    this.hud = opts.hud;
    this.walls = makeWalls(this.mode);
    this.fighters = [];
    this.projectiles = [];
    this.zones = [];
    this.particles = [];
    this.floats = [];
    this.pickups = [];
    this.time = MATCH_TIME;
    this.elapsed = 0;
    this.over = false;
    this.teamScore = [0, 0];
    this.event = null;
    this.nextEvent = 14;
    this.eventText = "";
    this.eventTextT = 0;
    this.damageMul = 1;
    this.speedMul = 1;
    this.shrink = 0;
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.input = { mx: 0, my: 0, aimX: 0, aimY: 0, aimActive: false, attack: false, super: false, gadget: false, mouseDown: false };
    this.keys = {};
    this.shake = 0;
    this.setupFighters();
    this.bindInput();
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  setupFighters() {
    const ps = this.playerSave;
    const names = ["נועה", "איתי", "יובל", "מאיה", "עומר", "תמר", "אריאל", "שירה", "דניאל", "רוני"];
    const botLevel = clamp(ps.level + Math.round(rnd(-1, 1)), 1, 9);
    if (this.mode === "team") {
      const teamIds = [ps.id];
      while (teamIds.length < 3) teamIds.push(pick(BRAWLERS).id);
      const enemyIds = [pick(BRAWLERS).id, pick(BRAWLERS).id, pick(BRAWLERS).id];
      const spotsA = [[180, 300], [180, 700], [180, 1100]];
      const spotsB = [[ARENA_W - 180, 1100], [ARENA_W - 180, 700], [ARENA_W - 180, 300]];
      teamIds.forEach((id, i) => this.fighters.push(this.makeFighter(id, 0, spotsA[i], i === 0, i === 0 ? ps.level : botLevel, i === 0 ? "את/ה" : names[i])));
      enemyIds.forEach((id, i) => this.fighters.push(this.makeFighter(id, 1, spotsB[i], false, botLevel, names[3 + i])));
    } else {
      const spots = [[180, 250], [ARENA_W - 180, 250], [180, 1150], [ARENA_W - 180, 1150], [ARENA_W / 2, 160], [ARENA_W / 2, ARENA_H - 160]];
      this.fighters.push(this.makeFighter(ps.id, 0, spots[0], true, ps.level, "את/ה"));
      for (let i = 1; i < 6; i++) this.fighters.push(this.makeFighter(pick(BRAWLERS).id, i, spots[i], false, botLevel, names[i]));
    }
    this.player = this.fighters[0];
  }

  makeFighter(id, team, spot, isPlayer, level, name) {
    const def = BRAWLER_BY_ID[id];
    const ps = this.playerSave;
    const star = isPlayer ? ps.star : (level >= 5 && Math.random() < 0.6 ? 1 + Math.floor(Math.random() * 3) : 0);
    const gadget = isPlayer ? ps.gadget : Math.random() < 0.6;
    const speedUp = isPlayer ? ps.speed : Math.floor(Math.random() * 2);
    const maxHp = Math.round(def.hp * levelMult(level));
    return {
      def, id, team, isPlayer, level, star, gadget, name,
      x: spot[0], y: spot[1], sx: spot[0], sy: spot[1],
      hp: maxHp, maxHp, speed: def.speed * (1 + 0.015 * (level - 1)) * (1 + SPEED_BONUS[speedUp]),
      ammo: 3, reloadT: 0, superCharge: 0, gadgetUses: gadget ? def.gadget.uses : 0,
      alive: true, respawnT: 0, aim: team === 0 ? 0 : Math.PI, face: 0,
      kills: 0, deaths: 0, score: 0,
      slowT: 0, slowAmt: 0, stunT: 0, shieldT: 0, shieldAmt: 0, invisT: 0, invisBonus: false,
      burnT: 0, burnDps: 0, burnFrom: null, dash: null, hitFlash: 0, lastHitBy: null, lastHitT: 0,
      dmgDealt: 0,
      ai: { tx: spot[0], ty: spot[1], think: 0, strafe: Math.random() < 0.5 ? 1 : -1, target: null, dodgeT: 0, gadgetT: rnd(3, 8) },
      radius: R,
    };
  }

  // ---------- input ----------
  bindInput() {
    this.onKeyDown = (e) => {
      this.keys[keyCode(e)] = true;
      const c = keyCode(e);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(c)) e.preventDefault();
      if (c === "Space" || c === "KeyE") this.input.super = true;
      if (c === "ShiftLeft" || c === "ShiftRight" || c === "KeyQ") this.input.gadget = true;
    };
    this.onKeyUp = (e) => { this.keys[keyCode(e)] = false; };
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    const c = this.canvas;
    this.onMouseMove = (e) => { const r = c.getBoundingClientRect(); this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.onMouseDown = (e) => { if (e.button === 0) { this.input.mouseDown = true; this.onMouseMove(e); } if (e.button === 2) this.input.super = true; };
    this.onMouseUp = (e) => { if (e.button === 0) this.input.mouseDown = false; };
    this.onCtx = (e) => e.preventDefault();
    c.addEventListener("mousemove", this.onMouseMove);
    c.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
    c.addEventListener("contextmenu", this.onCtx);

    // ג'ויסטיק מגע דינמי: כל נגיעה בחצי השמאלי של המסך (חוץ מכפתורים) מפעילה אותו.
    // מאזינים ל-Pointer Events כשיש תמיכה, ואחרת ל-Touch Events. הג'ויסטיק עצמו לא קולט נגיעות (pointer-events: none).
    const joy = this.hud.joystick, knob = this.hud.knob;
    const gameEl = document.getElementById("game");
    this.joyId = null;
    this.joyKind = null; // "pointer" | "touch"
    const setKnob = (dx, dy) => { knob.style.transform = "translate(" + dx + "px, " + dy + "px)"; };
    const placeJoy = (x, y) => {
      joy.style.left = (x - joy.offsetWidth / 2) + "px";
      joy.style.top = (y - joy.offsetHeight / 2) + "px";
      joy.style.bottom = "auto";
    };
    const joyStart = (kind, id, x, y) => {
      document.body.classList.add("touch");
      this.joyKind = kind; this.joyId = id;
      this.joyCenter = { x, y };
      placeJoy(x, y);
      setKnob(0, 0);
      this.input.mx = 0; this.input.my = 0;
    };
    const joyMove = (x, y) => {
      let dx = x - this.joyCenter.x, dy = y - this.joyCenter.y;
      const d = Math.hypot(dx, dy), max = 50;
      if (d > max) {
        const extra = d - max;
        this.joyCenter.x += dx / d * extra; this.joyCenter.y += dy / d * extra;
        placeJoy(this.joyCenter.x, this.joyCenter.y);
        dx = dx / d * max; dy = dy / d * max;
      }
      setKnob(dx, dy);
      if (Math.min(1, d / max) < 0.12) { this.input.mx = 0; this.input.my = 0; }
      else { this.input.mx = dx / max; this.input.my = dy / max; }
    };
    const joyEnd = () => {
      this.joyId = null; this.joyKind = null;
      this.input.mx = 0; this.input.my = 0;
      setKnob(0, 0);
      joy.style.left = ""; joy.style.top = ""; joy.style.bottom = "";
    };
    this.joyEnd = joyEnd;
    const isUiControl = (el) => !!(el && el.closest && el.closest("button, .act, a, input"));
    const inLeftZone = (x) => x < window.innerWidth * 0.5;
    const findTouch = (list, id) => { for (const t of list) if (t.identifier === id) return t; return null; };

    this.usePointer = typeof window.PointerEvent === "function";
    if (this.usePointer) {
      this.onPtrDown = (e) => {
        if (e.pointerType === "mouse") return;
        if (this.joyId !== null || isUiControl(e.target) || !inLeftZone(e.clientX)) return;
        joyStart("pointer", e.pointerId, e.clientX, e.clientY);
        try { gameEl.setPointerCapture(e.pointerId); } catch (err) {}
        if (e.cancelable) e.preventDefault();
      };
      this.onPtrMove = (e) => {
        if (this.joyKind !== "pointer" || e.pointerId !== this.joyId) return;
        joyMove(e.clientX, e.clientY);
        if (e.cancelable) e.preventDefault();
      };
      this.onPtrUp = (e) => {
        if (this.joyKind === "pointer" && e.pointerId === this.joyId) joyEnd();
      };
      gameEl.addEventListener("pointerdown", this.onPtrDown, { passive: false });
      window.addEventListener("pointermove", this.onPtrMove, { passive: false });
      window.addEventListener("pointerup", this.onPtrUp);
      window.addEventListener("pointercancel", this.onPtrUp);
    } else {
      this.onTouchStartGame = (e) => {
        if (this.joyId !== null || isUiControl(e.target)) return;
        for (const t of e.changedTouches) {
          if (inLeftZone(t.clientX)) { joyStart("touch", t.identifier, t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); break; }
        }
      };
      this.onTouchMove = (e) => {
        if (this.joyKind !== "touch") return;
        const t = findTouch(e.changedTouches, this.joyId);
        if (t) { joyMove(t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); }
      };
      this.onTouchEnd = (e) => {
        if (this.joyKind === "touch" && findTouch(e.changedTouches, this.joyId)) joyEnd();
      };
      gameEl.addEventListener("touchstart", this.onTouchStartGame, { passive: false });
      window.addEventListener("touchmove", this.onTouchMove, { passive: false });
      window.addEventListener("touchend", this.onTouchEnd);
      window.addEventListener("touchcancel", this.onTouchEnd);
    }

    this.onBlur = () => { this.keys = {}; this.input.mouseDown = false; if (this.joyId !== null) joyEnd(); };
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onBlur);
    const hold = (el, prop) => {
      el.addEventListener("touchstart", (e) => { document.body.classList.add("touch"); this.input[prop] = true; e.preventDefault(); }, { passive: false });
      el.addEventListener("touchend", (e) => { if (prop === "attack") this.input[prop] = false; e.preventDefault(); }, { passive: false });
      el.addEventListener("mousedown", (e) => { this.input[prop] = true; e.preventDefault(); });
      el.addEventListener("mouseup", () => { if (prop === "attack") this.input[prop] = false; });
    };
    hold(this.hud.attack, "attack");
    hold(this.hud.super, "super");
    hold(this.hud.gadget, "gadget");
    this.onResize = () => this.resize();
    window.addEventListener("resize", this.onResize);
  }

  unbind() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("mouseup", this.onMouseUp);
    const gameEl = document.getElementById("game");
    if (this.usePointer) {
      gameEl.removeEventListener("pointerdown", this.onPtrDown);
      window.removeEventListener("pointermove", this.onPtrMove);
      window.removeEventListener("pointerup", this.onPtrUp);
      window.removeEventListener("pointercancel", this.onPtrUp);
    } else {
      gameEl.removeEventListener("touchstart", this.onTouchStartGame);
      window.removeEventListener("touchmove", this.onTouchMove);
      window.removeEventListener("touchend", this.onTouchEnd);
      window.removeEventListener("touchcancel", this.onTouchEnd);
    }
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onBlur);
    this.keys = {};
    window.removeEventListener("resize", this.onResize);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = window.innerWidth; this.vh = window.innerHeight;
    this.canvas.width = this.vw * dpr; this.canvas.height = this.vh * dpr;
    this.dpr = dpr;
    // זום כך שרואים בערך 1100 יחידות לרוחב
    this.cam.zoom = clamp(Math.min(this.vw / 1050, this.vh / 680), 0.45, 1.2);
  }

  destroy() { this.unbind(); cancelAnimationFrame(this.raf); this.destroyed = true; }

  // ---------- helpers ----------
  isEnemy(a, b) { return a !== b && a.team !== b.team; }
  enemiesOf(f) { return this.fighters.filter((o) => o.alive && this.isEnemy(f, o)); }
  alliesOf(f) { return this.fighters.filter((o) => o.alive && o !== f && o.team === f.team); }
  solidWalls() { return this.walls.filter((w) => w.kind !== "bush" && !(w.kind === "ice" && w.dead)); }
  blocked(x, y, r = R) {
    if (x < r + this.shrink || y < r + this.shrink || x > ARENA_W - r - this.shrink || y > ARENA_H - r - this.shrink) return true;
    return this.solidWalls().some((w) => circleRect(x, y, r, w));
  }
  los(a, b) {
    return !this.solidWalls().some((w) => segRect(a.x, a.y, b.x, b.y, w));
  }
  inBush(f) { return this.walls.some((w) => w.kind === "bush" && f.x > w.x && f.x < w.x + w.w && f.y > w.y && f.y < w.y + w.h); }
  hidden(f, viewer) {
    if (f.invisT > 0) return true;
    if (this.inBush(f) && f.lastShotT > 1.2) {
      if (this.inBush(viewer) && dist(f, viewer) < 260) return false;
      return dist(f, viewer) > 120;
    }
    return false;
  }
  rangeOf(f) { return f.def.range * (f.star > 0 && f.def.id === "tzipi" ? 1.15 : 1); }
  dmgOf(f, base) { return base * levelMult(f.level) * this.damageMul * (f.dmgBoostT > 0 ? 2 : 1); }

  moveFighter(f, dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    if (!Number.isFinite(f.x) || !Number.isFinite(f.y)) { f.x = f.sx; f.y = f.sy; }
    // אם הלוחם נמצא בתוך קיר (למשל קיר קרח שהופיע עליו) – מאפשרים לצאת
    if (this.blocked(f.x, f.y, f.radius)) {
      const tx = f.x + dx, ty = f.y + dy;
      if (tx > f.radius && ty > f.radius && tx < ARENA_W - f.radius && ty < ARENA_H - f.radius) { f.x = tx; f.y = ty; }
      return;
    }
    const nx = f.x + dx;
    if (!this.blocked(nx, f.y, f.radius)) f.x = nx;
    const ny = f.y + dy;
    if (!this.blocked(f.x, ny, f.radius)) f.y = ny;
  }

  addParticles(x, y, color, n = 8, spd = 200) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rnd(spd * 0.3, spd);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.3, 0.6), color, r: rnd(3, 7) });
    }
  }
  floatText(x, y, text, color = "#fff") { this.floats.push({ x, y, text, color, life: 0.9 }); }

  damage(target, amount, from, opts = {}) {
    if (!target.alive || this.over) return;
    let dmg = amount;
    if (target.shieldT > 0) dmg *= 1 - target.shieldAmt;
    if (target.star > 0 && target.def.id === "roki" && target.hp < target.maxHp / 2) dmg *= 0.75;
    if (from && from.star > 0 && from.def.id === "kobi" && from !== target) {
      const heal = dmg * 0.12; from.hp = Math.min(from.maxHp, from.hp + heal);
    }
    target.hp -= dmg;
    target.hitFlash = 0.12;
    if (from && from !== target) {
      from.lastShotT = 0;
      target.lastHitBy = from; target.lastHitT = 0;
      const rate = from.star > 0 && from.def.id === "kokit" ? 1.25 : 1;
      from.superCharge = clamp(from.superCharge + (dmg / (target.maxHp * 1.35)) * rate, 0, 1);
      from.dmgDealt += dmg;
    }
    if (opts.slow) { target.slowT = Math.max(target.slowT, opts.slowT || 1.2); target.slowAmt = Math.max(target.slowAmt, opts.slow); }
    if (opts.burn) { target.burnT = 2.5; target.burnDps = opts.burn; target.burnFrom = from; }
    this.floatText(target.x + rnd(-10, 10), target.y - 40, String(Math.round(dmg)), from && from.isPlayer ? "#ffe066" : "#fff");
    if (target.hp <= 0) this.kill(target, from);
  }

  kill(target, from) {
    target.alive = false; target.hp = 0; target.deaths++;
    target.respawnT = 3;
    target.dash = null;
    this.addParticles(target.x, target.y, target.def.color, 22, 320);
    this.shake = 0.25;
    if (from && from !== target && this.isEnemy(from, target)) {
      from.kills++;
      if (this.mode === "team") this.teamScore[from.team]++;
      else from.score++;
    } else if (this.mode === "chaos") {
      // התאבדות/סביבה: לא מוסיפים
    }
    // כוכב נופל במצב כאוס
    if (this.mode === "chaos" && Math.random() < 0.8) this.pickups.push({ x: target.x, y: target.y, kind: pick(["heal", "damage", "speed", "super", "star"]), life: 14 });
  }

  respawn(f) {
    f.alive = true; f.hp = f.maxHp; f.ammo = 3; f.x = f.sx; f.y = f.sy;
    f.shieldT = 1.5; f.shieldAmt = 0.5; f.slowT = 0; f.burnT = 0; f.stunT = 0; f.invisT = 0;
  }

  // ---------- attacks ----------
  shoot(f, angle, superShot = false) {
    const d = f.def, a = d.attack;
    f.aim = angle; f.lastShotT = 0;
    if (superShot) return this.useSuper(f, angle);
    if (f.ammo < 1) return false;
    f.ammo -= 1;
    const range = this.rangeOf(f);
    const mk = (ang, extra = {}) => {
      const sp = a.pspeed;
      this.projectiles.push({
        x: f.x + Math.cos(ang) * (R + 6), y: f.y + Math.sin(ang) * (R + 6), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        owner: f, dmg: this.dmgOf(f, a.dmg), r: a.pr, traveled: 0, range, kind: a.kind, color: d.color, hit: new Set(), ...extra,
      });
    };
    switch (a.kind) {
      case "spread":
        for (let i = 0; i < a.count; i++) mk(angle + (i - (a.count - 1) / 2) * (a.spread / Math.max(1, a.count - 1)) * 1.0 * (a.count > 1 ? 1 : 0) + (a.count > 1 ? 0 : 0), { burn: a.burn ? this.dmgOf(f, a.burn) * (f.star > 0 ? 2 : 1) : 0 });
        break;
      case "heavy": mk(angle); break;
      case "twin":
        mk(angle - 0.03); setTimeout(() => { if (f.alive && !this.destroyed) mk(angle + 0.03); }, 110);
        break;
      case "burst":
        for (let i = 0; i < a.count; i++) setTimeout(() => { if (f.alive && !this.destroyed) mk(angle + rnd(-a.spread, a.spread), { slow: f.star > 0 ? 0.5 : a.slow, slowT: f.star > 0 ? 2 : 1.2 }); }, i * 90);
        break;
      case "boomerang": mk(angle, { boomerang: true, returning: false, traveledMax: range }); break;
      case "lob": {
        const tx = f.x + Math.cos(angle) * range * 0.9, ty = f.y + Math.sin(angle) * range * 0.9;
        const t = range * 0.9 / a.pspeed;
        this.projectiles.push({ x: f.x, y: f.y, sx: f.x, sy: f.y, tx, ty, t: 0, dur: t, owner: f, dmg: this.dmgOf(f, a.dmg), r: a.pr, kind: "lob", color: d.color, blast: a.blast * (f.star > 0 ? 1.2 : 1), fuse: f.star > 0 ? 0.25 : 0.6 });
        break;
      }
      case "beam": {
        const ex = f.x + Math.cos(angle) * range, ey = f.y + Math.sin(angle) * range;
        let endX = ex, endY = ey;
        for (const w of this.solidWalls()) {
          if (segRect(f.x, f.y, ex, ey, w)) {
            // מקצרים עד הקיר
            for (let s = 0; s <= 1; s += 0.02) { const x = f.x + (ex - f.x) * s, y = f.y + (ey - f.y) * s; if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) { endX = x; endY = y; break; } }
          }
        }
        this.zones.push({ kind: "beamfx", x1: f.x, y1: f.y, x2: endX, y2: endY, life: 0.18, color: d.color });
        for (const e of this.enemiesOf(f)) {
          const px = e.x - f.x, py = e.y - f.y, L = Math.hypot(endX - f.x, endY - f.y);
          const t = clamp((px * Math.cos(angle) + py * Math.sin(angle)) / L, 0, 1);
          const cx = f.x + Math.cos(angle) * L * t, cy = f.y + Math.sin(angle) * L * t;
          if (Math.hypot(e.x - cx, e.y - cy) < R + 12) {
            let dmg = this.dmgOf(f, a.dmg);
            if (f.star > 0 && t > 0.6) dmg *= 1.3;
            this.damage(e, dmg, f);
          }
        }
        break;
      }
      case "nova": mk(angle, { nova: true }); break;
    }
    this.addParticles(f.x + Math.cos(angle) * 30, f.y + Math.sin(angle) * 30, "#fff", 3, 120);
    return true;
  }

  explode(x, y, radius, dmg, owner, opts = {}) {
    this.addParticles(x, y, "#ffb703", 24, 360);
    this.addParticles(x, y, "#ff5d3a", 16, 260);
    this.zones.push({ kind: "blast", x, y, r: radius, life: 0.3 });
    this.shake = Math.max(this.shake, 0.15);
    for (const e of this.fighters) {
      if (!e.alive || e === owner) continue;
      if (owner && !this.isEnemy(owner, e) && !opts.hurtAll) continue;
      const dd = Math.hypot(e.x - x, e.y - y);
      if (dd < radius + R) {
        this.damage(e, dmg * (1 - 0.35 * dd / (radius + R)), owner, opts);
        if (opts.knock) { const a = Math.atan2(e.y - y, e.x - x); this.moveFighter(e, Math.cos(a) * opts.knock, Math.sin(a) * opts.knock); }
      }
    }
    for (const w of this.walls) if (w.kind === "ice" && circleRect(x, y, radius, w)) w.dead = true;
  }

  useSuper(f, angle) {
    if (f.superCharge < 1) return false;
    f.superCharge = 0;
    const s = f.def.super;
    const range = this.rangeOf(f);
    const tx = f.x + Math.cos(angle) * range * 0.85, ty = f.y + Math.sin(angle) * range * 0.85;
    this.floatText(f.x, f.y - 60, s.name + "!", "#ffe066");
    switch (s.kind) {
      case "dash": case "firedash":
        f.dash = { dx: Math.cos(angle), dy: Math.sin(angle), left: s.dist, speed: 900, dmg: this.dmgOf(f, s.dmg), hit: new Set(), fire: s.kind === "firedash" };
        break;
      case "pierce":
        this.projectiles.push({ x: f.x, y: f.y, vx: Math.cos(angle) * 1000, vy: Math.sin(angle) * 1000, owner: f, dmg: this.dmgOf(f, s.dmg), r: 22, traveled: 0, range: 1100, kind: "pierce", pierce: true, throughWalls: true, color: "#fff", hit: new Set() });
        break;
      case "turret":
        this.zones.push({ kind: "turret", x: f.x + Math.cos(angle) * 70, y: f.y + Math.sin(angle) * 70, owner: f, life: 12, hp: 2200, cd: 0, fast: f.star > 0 });
        break;
      case "slam":
        f.dash = { dx: Math.cos(angle), dy: Math.sin(angle), left: s.dist, speed: 800, dmg: 0, hit: new Set(), slam: true, slamDmg: this.dmgOf(f, s.dmg) };
        break;
      case "invis":
        f.invisT = 4; f.invisBonus = f.star > 0;
        break;
      case "healzone":
        this.zones.push({ kind: "heal", x: f.x, y: f.y, r: 190, owner: f, life: 6, hurt: f.star > 0 });
        break;
      case "chain": {
        let cur = f, hit = new Set(), from = f;
        for (let i = 0; i < 4; i++) {
          let best = null, bd = 420;
          for (const e of this.enemiesOf(f)) if (!hit.has(e) && dist(cur, e) < bd) { bd = dist(cur, e); best = e; }
          if (!best) break;
          hit.add(best);
          this.zones.push({ kind: "beamfx", x1: cur.x, y1: cur.y, x2: best.x, y2: best.y, life: 0.3, color: "#4cc9f0" });
          this.damage(best, this.dmgOf(f, s.dmg) * (1 - i * 0.15), f);
          cur = best;
        }
        if (!hit.size) f.superCharge = 0.6;
        break;
      }
      case "bomb": {
        const t = Math.hypot(tx - f.x, ty - f.y) / 520;
        this.projectiles.push({ x: f.x, y: f.y, sx: f.x, sy: f.y, tx, ty, t: 0, dur: t, owner: f, dmg: this.dmgOf(f, s.dmg), r: 20, kind: "lob", color: "#222", blast: s.blast, fuse: 0.5, big: true });
        break;
      }
      case "freeze":
        this.zones.push({ kind: "blast", x: f.x, y: f.y, r: 300, life: 0.5, color: "#a0e7e5" });
        for (const e of this.enemiesOf(f)) if (dist(e, f) < 300 + R) { this.damage(e, this.dmgOf(f, s.dmg), f); e.stunT = 1.6; }
        break;
      case "meteor":
        for (let i = 0; i < 7; i++) this.zones.push({ kind: "meteor", x: tx + rnd(-170, 170), y: ty + rnd(-170, 170), r: 80, owner: f, delay: 0.6 + i * 0.18, dmg: this.dmgOf(f, s.dmg), life: 1 });
        break;
    }
    return true;
  }

  useGadget(f) {
    if (!f.gadget || f.gadgetUses <= 0) return false;
    const g = f.def.gadget;
    f.gadgetUses--;
    this.floatText(f.x, f.y - 60, g.name, "#7dffab");
    const ang = f.aim;
    switch (g.kind) {
      case "heal": f.hp = Math.min(f.maxHp, f.hp + g.heal * levelMult(f.level)); this.addParticles(f.x, f.y, "#7dffab", 14); break;
      case "backflip": {
        const a = ang + Math.PI; for (let i = 0; i < 12; i++) this.moveFighter(f, Math.cos(a) * 18, Math.sin(a) * 18); break;
      }
      case "mine": this.zones.push({ kind: "mine", x: f.x, y: f.y, owner: f, life: 20, dmg: this.dmgOf(f, g.dmg), arm: 0.6 }); break;
      case "shield": f.shieldT = 4; f.shieldAmt = 0.6; break;
      case "smoke": this.zones.push({ kind: "smoke", x: f.x, y: f.y, r: 170, owner: f, life: 5 }); break;
      case "healpulse":
        for (const a of [f, ...this.alliesOf(f)]) if (dist(a, f) < 320) { a.hp = Math.min(a.maxHp, a.hp + g.heal * levelMult(f.level)); this.addParticles(a.x, a.y, "#ff7ad9", 12); }
        break;
      case "blink": for (let i = 0; i < 14; i++) this.moveFighter(f, Math.cos(ang) * 18, Math.sin(ang) * 18); this.addParticles(f.x, f.y, "#4cc9f0", 14); break;
      case "knock":
        for (const e of this.enemiesOf(f)) if (dist(e, f) < 260) { const a = Math.atan2(e.y - f.y, e.x - f.x); for (let i = 0; i < 12; i++) this.moveFighter(e, Math.cos(a) * 16, Math.sin(a) * 16); this.damage(e, this.dmgOf(f, 300), f); }
        this.zones.push({ kind: "blast", x: f.x, y: f.y, r: 260, life: 0.3 });
        break;
      case "iceshield": {
        const cx = f.x + Math.cos(ang) * 90, cy = f.y + Math.sin(ang) * 90;
        const horiz = Math.abs(Math.cos(ang)) < Math.abs(Math.sin(ang));
        this.walls.push({ x: horiz ? cx - 90 : cx - 18, y: horiz ? cy - 18 : cy - 90, w: horiz ? 180 : 36, h: horiz ? 36 : 180, kind: "ice", life: 6 });
        break;
      }
      case "starshield":
        f.shieldT = 3.5; f.shieldAmt = 0.5;
        for (const e of this.enemiesOf(f)) if (dist(e, f) < 200) this.damage(e, this.dmgOf(f, 500), f);
        break;
      case "fireburst":
        this.explode(f.x, f.y, 210, this.dmgOf(f, g.dmg), f, { burn: this.dmgOf(f, 150) * (f.star > 0 ? 2 : 1) });
        break;
    }
    return true;
  }

  // ---------- AI ----------
  updateAI(f, dt) {
    const ai = f.ai;
    ai.think -= dt; ai.gadgetT -= dt;
    let mx = 0, my = 0;
    const enemies = this.enemiesOf(f).filter((e) => !this.hidden(e, f));
    let target = null, bd = 1e9;
    for (const e of enemies) { const d = dist(e, f); if (d < bd) { bd = d; target = e; } }
    const range = this.rangeOf(f);

    // התחמקות מקליעים
    let dodgeX = 0, dodgeY = 0;
    for (const p of this.projectiles) {
      if (p.kind === "lob" || !p.owner || !this.isEnemy(f, p.owner)) continue;
      const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
      if (d > 280) continue;
      const sp = Math.hypot(p.vx, p.vy); const vx = p.vx / sp, vy = p.vy / sp;
      const along = dx * vx + dy * vy;
      const side = Math.abs(dx * -vy + dy * vx);
      if (along > 0 && side < 60 && Math.random() < 0.7) { const s = (dx * -vy + dy * vx) > 0 ? 1 : -1; dodgeX += -vy * s * 1.4; dodgeY += vx * s * 1.4; }
    }

    // איסוף חיזוקים בכאוס
    let goal = null;
    if (this.mode === "chaos" && this.pickups.length && f.hp < f.maxHp * 0.8) {
      let bp = null, bpd = 380;
      for (const p of this.pickups) { const d = dist(p, f); if (d < bpd) { bpd = d; bp = p; } }
      if (bp) goal = bp;
    }

    if (target) {
      const dx = target.x - f.x, dy = target.y - f.y, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      const lowHp = f.hp < f.maxHp * 0.3;
      const ideal = range * 0.7;
      if (lowHp && d < range) { mx = -ux; my = -uy; }
      else if (d > ideal) { mx = ux; my = uy; }
      else { mx = -uy * ai.strafe * 0.9; my = ux * ai.strafe * 0.9; if (d < ideal * 0.55) { mx -= ux * 0.6; my -= uy * 0.6; } }
      if (ai.think <= 0) { ai.think = rnd(0.8, 1.8); if (Math.random() < 0.4) ai.strafe *= -1; }
      // ירי עם הובלת מטרה
      const visible = this.los(f, target);
      if (d < range * 0.98 && (visible || f.def.attack.kind === "lob") && f.stunT <= 0) {
        const ps = f.def.attack.pspeed || 900;
        const lead = d / ps;
        const tvx = (target.x - (target.px ?? target.x)) / dt, tvy = (target.y - (target.py ?? target.y)) / dt;
        let ang = Math.atan2(dy + tvy * lead * 0.8, dx + tvx * lead * 0.8);
        ang += rnd(-0.07, 0.07);
        if (f.ammo >= 1 && Math.random() < 0.9) this.shoot(f, ang);
        if (f.superCharge >= 1 && d < range * 1.1 && Math.random() < 0.05) {
          const k = f.def.super.kind;
          if (k === "healzone") { if (f.hp < f.maxHp * 0.7) this.useSuper(f, ang); }
          else if (k === "invis") { if (f.hp < f.maxHp * 0.6 || d < 300) this.useSuper(f, ang); }
          else this.useSuper(f, ang);
        }
      }
      if (f.gadget && f.gadgetUses > 0 && ai.gadgetT <= 0) {
        ai.gadgetT = rnd(4, 9);
        const k = f.def.gadget.kind;
        f.aim = Math.atan2(dy, dx);
        if (["heal", "healpulse"].includes(k)) { if (f.hp < f.maxHp * 0.55) this.useGadget(f); }
        else if (["shield", "starshield", "smoke", "iceshield"].includes(k)) { if (f.hp < f.maxHp * 0.6 && d < 400) this.useGadget(f); }
        else if (d < 350) this.useGadget(f);
      }
      if (f.def.super.kind === "healzone" && f.superCharge >= 1 && f.hp < f.maxHp * 0.6) this.useSuper(f, 0);
    } else {
      // אין מטרה: משוטטים למרכז או לחיזוק
      if (ai.think <= 0) { ai.think = rnd(1.5, 3); ai.tx = rnd(300, ARENA_W - 300); ai.ty = rnd(250, ARENA_H - 250); }
      const g = goal || { x: ai.tx, y: ai.ty };
      const dx = g.x - f.x, dy = g.y - f.y, d = Math.hypot(dx, dy);
      if (d > 30) { mx = dx / d; my = dy / d; }
      if (f.superCharge >= 1 && f.def.super.kind === "healzone" && f.hp < f.maxHp * 0.6) this.useSuper(f, 0);
    }
    if (goal && target) { const dx = goal.x - f.x, dy = goal.y - f.y, d = Math.hypot(dx, dy) || 1; mx += dx / d * 0.5; my += dy / d * 0.5; }
    mx += dodgeX; my += dodgeY;
    // הימנעות מגבול הכיווץ
    if (this.shrink > 0) {
      if (f.x < this.shrink + 120) mx += 1; if (f.x > ARENA_W - this.shrink - 120) mx -= 1;
      if (f.y < this.shrink + 120) my += 1; if (f.y > ARENA_H - this.shrink - 120) my -= 1;
    }
    const m = Math.hypot(mx, my);
    if (m > 0.05) {
      mx /= m; my /= m;
      // עקיפת קירות: אם תקוע, מנסים כיוון צדדי
      const sp = this.currentSpeed(f) * dt;
      const bx = f.x, by = f.y;
      this.moveFighter(f, mx * sp, my * sp);
      if (Math.hypot(f.x - bx, f.y - by) < sp * 0.3) {
        const a = Math.atan2(my, mx) + (ai.strafe * Math.PI) / 2;
        this.moveFighter(f, Math.cos(a) * sp, Math.sin(a) * sp);
        if (Math.random() < 0.05) ai.strafe *= -1;
      }
      if (!target) f.aim = Math.atan2(my, mx);
    }
    f.px = f.x; f.py = f.y;
  }

  currentSpeed(f) {
    let s = f.speed * this.speedMul;
    if (!Number.isFinite(s) || s <= 0) s = f.def.speed;
    if (f.slowT > 0) s *= 1 - f.slowAmt;
    if (f.invisT > 0) s *= 1.25;
    if (f.stunT > 0) s = 0;
    if (f.boostT > 0) s *= 1.35;
    return s;
  }

  // ---------- player ----------
  updatePlayer(f, dt) {
    let mx = this.input.mx, my = this.input.my;
    if (this.keys.KeyW || this.keys.ArrowUp) my -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) my += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) mx -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) mx += 1;
    const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    if (f.stunT <= 0 && !f.dash) { const sp = this.currentSpeed(f) * dt; this.moveFighter(f, mx * sp, my * sp); }

    // כיוון
    let aim = f.aim;
    if (this.mouse && !document.body.classList.contains("touch")) {
      const wx = (this.mouse.x - this.vw / 2) / this.cam.zoom + this.cam.x;
      const wy = (this.mouse.y - this.vh / 2) / this.cam.zoom + this.cam.y;
      aim = Math.atan2(wy - f.y, wx - f.x);
    } else if (m > 0.1) aim = Math.atan2(my, mx);
    // במגע: מכוונים אוטומטית לאויב הקרוב אם לא זזים? נשאיר כיוון תנועה, ואם עומדים ניקח אויב קרוב
    if (document.body.classList.contains("touch") && m <= 0.1) {
      const t = this.autoTarget(f);
      if (t) aim = Math.atan2(t.y - f.y, t.x - f.x);
    }
    f.aim = aim;

    const wantAttack = this.input.attack || this.input.mouseDown;
    if (wantAttack && f.stunT <= 0) {
      let a = aim;
      if (document.body.classList.contains("touch")) { const t = this.autoTarget(f); if (t && m <= 0.1) a = Math.atan2(t.y - f.y, t.x - f.x); else if (t) { const ta = Math.atan2(t.y - f.y, t.x - f.x); if (Math.abs(Math.atan2(Math.sin(ta - aim), Math.cos(ta - aim))) < 0.6) a = ta; } }
      if (f.ammo >= 1) { if (this.shoot(f, a)) this.input.attack = false; }
    }
    if (this.input.super) {
      this.input.super = false;
      let a = aim; const t = this.autoTarget(f);
      if (t && (document.body.classList.contains("touch") || f.def.super.kind === "chain")) a = Math.atan2(t.y - f.y, t.x - f.x);
      if (f.stunT <= 0) this.useSuper(f, a);
    }
    if (this.input.gadget) {
      this.input.gadget = false;
      let a = aim; const t = this.autoTarget(f);
      if (t && document.body.classList.contains("touch")) a = Math.atan2(t.y - f.y, t.x - f.x);
      f.aim = a;
      this.useGadget(f);
    }
  }
  autoTarget(f) {
    let best = null, bd = this.rangeOf(f) * 1.25;
    for (const e of this.enemiesOf(f)) { if (this.hidden(e, f)) continue; const d = dist(e, f); if (d < bd && (this.los(f, e) || f.def.attack.kind === "lob")) { bd = d; best = e; } }
    return best;
  }

  // ---------- update ----------
  loop(t) {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  }

  update(dt) {
    if (this.over) { this.updateParticles(dt); return; }
    this.elapsed += dt;
    this.time -= dt;
    if (this.shake > 0) this.shake -= dt;

    for (const f of this.fighters) {
      if (!f.alive) {
        f.respawnT -= dt;
        if (f.respawnT <= 0 && this.time > 0) this.respawn(f);
        continue;
      }
      f.lastShotT = (f.lastShotT ?? 9) + dt;
      f.lastHitT += dt;
      if (f.hitFlash > 0) f.hitFlash -= dt;
      for (const k of ["slowT", "stunT", "shieldT", "invisT", "boostT", "dmgBoostT"]) if (f[k] > 0) f[k] -= dt;
      if (f.burnT > 0) { f.burnT -= dt; f.hp -= f.burnDps * dt; if (f.hp <= 0) this.kill(f, f.burnFrom); }
      // טעינה
      if (f.ammo < 3) { f.reloadT += dt; if (f.reloadT >= f.def.reload) { f.reloadT = 0; f.ammo++; } }
      // ריפוי טבעי
      if (f.lastHitT > 3 && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.06 * dt);

      if (f.dash) { this.updateDash(f, dt); continue; }
      if (f.isPlayer) this.updatePlayer(f, dt);
      else if (f.stunT <= 0) this.updateAI(f, dt);
    }

    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    if (this.mode === "chaos") this.updateChaos(dt);

    // נזק מאזור הכיווץ
    if (this.shrink > 0) {
      for (const f of this.fighters) if (f.alive && (f.x < this.shrink || f.y < this.shrink || f.x > ARENA_W - this.shrink || f.y > ARENA_H - this.shrink)) {
        f.hp -= 500 * dt; if (f.hp <= 0) this.kill(f, null);
      }
    }

    if (this.time <= 0) this.finish();
    this.updateHud();
  }

  updateDash(f, dt) {
    const d = f.dash;
    const step = Math.min(d.left, d.speed * dt);
    const bx = f.x, by = f.y;
    this.moveFighter(f, d.dx * step, d.dy * step);
    const moved = Math.hypot(f.x - bx, f.y - by);
    d.left -= step;
    if (d.fire) this.zones.push({ kind: "fire", x: f.x, y: f.y, r: 50, owner: f, life: 2.5, dmg: this.dmgOf(f, 200) * (f.star > 0 ? 2 : 1) });
    for (const e of this.enemiesOf(f)) if (!d.hit.has(e) && dist(e, f) < R * 2 + 6) { d.hit.add(e); if (d.dmg) this.damage(e, d.dmg, f, d.fire ? { burn: this.dmgOf(f, 120) } : {}); }
    if (d.left <= 0 || moved < step * 0.3) {
      if (d.slam) {
        this.zones.push({ kind: "blast", x: f.x, y: f.y, r: 230, life: 0.4, color: "#8d99ae" });
        this.shake = 0.3;
        for (const e of this.enemiesOf(f)) if (dist(e, f) < 230 + R) this.damage(e, d.slamDmg, f, { slow: 0.5, slowT: 1.5 });
        this.addParticles(f.x, f.y, "#8d99ae", 24, 300);
      }
      f.dash = null;
    }
  }

  updateProjectiles(dt) {
    const walls = this.solidWalls();
    for (const p of this.projectiles) {
      if (p.dead) continue;
      if (p.kind === "lob") {
        p.t += dt;
        const k = clamp(p.t / p.dur, 0, 1);
        p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
        p.h = Math.sin(k * Math.PI) * 80;
        if (k >= 1) {
          p.fuse -= dt;
          if (p.fuse <= 0) { p.dead = true; this.explode(p.x, p.y, p.blast, p.dmg, p.owner); }
        }
        continue;
      }
      const mx = p.vx * dt, my = p.vy * dt;
      p.x += mx; p.y += my;
      p.traveled += Math.hypot(mx, my);
      if (p.x < 0 || p.y < 0 || p.x > ARENA_W || p.y > ARENA_H) { p.dead = true; continue; }
      if (!p.throughWalls) {
        const w = walls.find((w) => circleRect(p.x, p.y, p.r, w));
        if (w) {
          if (w.kind === "ice") { w.dead = true; }
          p.dead = true; this.addParticles(p.x, p.y, "#fff", 4, 100); continue;
        }
      }
      // פגיעה בצריח
      for (const z of this.zones) if (z.kind === "turret" && !z.dead && this.isEnemy(p.owner, z.owner) && Math.hypot(z.x - p.x, z.y - p.y) < 30 + p.r) {
        z.hp -= p.dmg; if (z.hp <= 0) { z.dead = true; this.addParticles(z.x, z.y, "#999", 12); }
        if (!p.pierce) p.dead = true;
      }
      if (p.dead) continue;
      for (const e of this.fighters) {
        if (!e.alive || !this.isEnemy(p.owner, e) || p.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < R + p.r) {
          p.hit.add(e);
          let dmg = p.dmg;
          if (p.owner.invisBonus && p.owner.invisT > 0) { dmg *= 2; p.owner.invisBonus = false; p.owner.invisT = 0; }
          this.damage(e, dmg, p.owner, { slow: p.slow, slowT: p.slowT, burn: p.burn });
          if (p.nova) {
            for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.projectiles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, owner: p.owner, dmg: this.dmgOf(p.owner, p.owner.def.attack.splitDmg), r: 7, traveled: 0, range: 200, kind: "split", color: "#ffd60a", hit: new Set([e]) }); }
          }
          if (!p.pierce && !p.boomerang) { p.dead = true; break; }
        }
      }
      if (p.boomerang) {
        if (!p.returning && p.traveled >= p.traveledMax) { p.returning = true; p.hit.clear(); }
        if (p.returning) {
          const a = Math.atan2(p.owner.y - p.y, p.owner.x - p.x), sp = 620;
          p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
          if (dist(p, p.owner) < 30) p.dead = true;
        }
      } else if (p.traveled >= p.range) {
        p.dead = true;
        if (p.nova) {
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.projectiles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, owner: p.owner, dmg: this.dmgOf(p.owner, p.owner.def.attack.splitDmg), r: 7, traveled: 0, range: 200, kind: "split", color: "#ffd60a", hit: new Set() }); }
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  updateZones(dt) {
    for (const z of this.zones) {
      if (z.dead) continue;
      if (z.kind === "meteor") {
        z.delay -= dt;
        if (z.delay <= 0) { z.dead = true; this.explode(z.x, z.y, z.r, z.dmg, z.owner, { hurtAll: z.hurtAll }); }
        continue;
      }
      z.life -= dt;
      if (z.life <= 0) { z.dead = true; continue; }
      if (z.kind === "turret") {
        z.cd -= dt;
        if (z.cd <= 0) {
          let best = null, bd = 480;
          for (const e of this.enemiesOf(z.owner)) if (dist(e, z) < bd && this.los(z, e)) { bd = dist(e, z); best = e; }
          if (best) {
            z.cd = z.fast ? 0.45 : 0.75;
            const a = Math.atan2(best.y - z.y, best.x - z.x);
            this.projectiles.push({ x: z.x, y: z.y, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, owner: z.owner, dmg: this.dmgOf(z.owner, z.owner.def.super.dmg), r: 7, traveled: 0, range: 500, kind: "twin", color: "#90be6d", hit: new Set() });
          }
        }
      } else if (z.kind === "heal") {
        for (const f of this.fighters) {
          if (!f.alive || dist(f, z) > z.r) continue;
          if (f === z.owner || f.team === z.owner.team) f.hp = Math.min(f.maxHp, f.hp + 450 * dt);
          else if (z.hurt) { f.hp -= 250 * dt; if (f.hp <= 0) this.kill(f, z.owner); }
        }
      } else if (z.kind === "smoke") {
        for (const e of this.enemiesOf(z.owner)) if (dist(e, z) < z.r) { e.slowT = 0.3; e.slowAmt = Math.max(e.slowAmt, 0.45); }
      } else if (z.kind === "fire") {
        z.tick = (z.tick || 0) - dt;
        if (z.tick <= 0) { z.tick = 0.5; for (const e of this.enemiesOf(z.owner)) if (dist(e, z) < z.r + R) this.damage(e, z.dmg * 0.5, z.owner); }
      } else if (z.kind === "mine") {
        z.arm -= dt;
        if (z.arm <= 0) for (const e of this.enemiesOf(z.owner)) if (dist(e, z) < 70) { z.dead = true; this.explode(z.x, z.y, 120, z.dmg, z.owner); break; }
      }
    }
    this.zones = this.zones.filter((z) => !z.dead);
    for (const w of this.walls) if (w.kind === "ice") { w.life -= dt; if (w.life <= 0) w.dead = true; }
    this.walls = this.walls.filter((w) => !w.dead);
  }

  updatePickups(dt) {
    if (this.mode === "chaos" && Math.random() < dt * 0.35 && this.pickups.length < 8) {
      for (let tries = 0; tries < 10; tries++) {
        const x = rnd(200, ARENA_W - 200), y = rnd(200, ARENA_H - 200);
        if (!this.blocked(x, y, 30)) { this.pickups.push({ x, y, kind: pick(["heal", "damage", "speed", "super", "star"]), life: 20 }); break; }
      }
    }
    for (const p of this.pickups) {
      p.life -= dt;
      for (const f of this.fighters) {
        if (!f.alive || dist(f, p) > R + 22) continue;
        p.life = 0;
        if (p.kind === "heal") { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.35); this.floatText(f.x, f.y - 50, "ריפוי!", "#7dffab"); }
        if (p.kind === "damage") { f.dmgBoostT = 8; this.floatText(f.x, f.y - 50, "נזק כפול!", "#ff7a59"); }
        if (p.kind === "speed") { f.boostT = 8; this.floatText(f.x, f.y - 50, "מהירות!", "#4cc9f0"); }
        if (p.kind === "super") { f.superCharge = 1; this.floatText(f.x, f.y - 50, "סופר מוכן!", "#ffe066"); }
        if (p.kind === "star") { f.score += 1; this.floatText(f.x, f.y - 50, "+⭐", "#ffe066"); }
        this.addParticles(p.x, p.y, "#fff", 10);
        break;
      }
    }
    this.pickups = this.pickups.filter((p) => p.life > 0);
  }

  updateChaos(dt) {
    this.nextEvent -= dt;
    if (this.eventTextT > 0) this.eventTextT -= dt;
    if (this.event) {
      this.event.t -= dt;
      if (this.event.kind === "double") this.damageMul = 2;
      if (this.event.kind === "fast") this.speedMul = 1.3;
      if (this.event.t <= 0) { this.damageMul = 1; this.speedMul = 1; this.event = null; }
    }
    if (this.nextEvent <= 0) {
      this.nextEvent = rnd(13, 18);
      const kind = pick(["meteors", "double", "fast", "heal", "shrink", "stars"]);
      this.eventTextT = 3;
      if (kind === "meteors") {
        this.eventText = "☄️ מטר מטאורים!";
        for (let i = 0; i < 12; i++) this.zones.push({ kind: "meteor", x: rnd(150, ARENA_W - 150), y: rnd(150, ARENA_H - 150), r: 110, owner: null, delay: rnd(1, 3), dmg: 900, life: 1, hurtAll: true });
      } else if (kind === "double") { this.event = { kind, t: 8 }; this.eventText = "💢 נזק כפול לכולם!"; }
      else if (kind === "fast") { this.event = { kind, t: 8 }; this.eventText = "💨 כולם רצים מהר!"; }
      else if (kind === "heal") { this.eventText = "💖 גשם מרפא!"; for (const f of this.fighters) if (f.alive) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3); }
      else if (kind === "shrink") { this.shrink = Math.min(this.shrink + 110, 380); this.eventText = "🌀 הזירה מתכווצת!"; }
      else if (kind === "stars") {
        this.eventText = "⭐ גשם כוכבים!";
        for (let i = 0; i < 6; i++) this.pickups.push({ x: rnd(300, ARENA_W - 300), y: rnd(250, ARENA_H - 250), kind: "star", life: 18 });
      }
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) { f.life -= dt; f.y -= 40 * dt; }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  finish() {
    if (this.over) return;
    this.over = true;
    let result;
    if (this.mode === "team") {
      const [a, b] = this.teamScore;
      result = { mode: "team", win: a > b, draw: a === b, score: [a, b], kills: this.player.kills };
    } else {
      const sorted = [...this.fighters].sort((x, y) => y.score - x.score || y.kills - x.kills);
      const place = sorted.indexOf(this.player) + 1;
      result = { mode: "chaos", place, board: sorted.map((f) => ({ name: f.name, face: f.def.face, brawler: f.def.name, score: f.score, kills: f.kills, me: f.isPlayer })) };
    }
    setTimeout(() => this.onEnd && this.onEnd(result), 900);
  }

  updateHud() {
    const h = this.hud;
    const t = Math.max(0, Math.ceil(this.time));
    h.timer.textContent = Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
    if (this.mode === "team") h.score.innerHTML = `<span style="color:#8cc8ff">כחול ${this.teamScore[0]}</span> : <span style="color:#ff8a95">${this.teamScore[1]} אדום</span>`;
    else {
      const sorted = [...this.fighters].sort((x, y) => y.score - x.score);
      h.score.innerHTML = `⭐ ${this.player.score} · מקום ${sorted.indexOf(this.player) + 1}/6`;
    }
    h.event.textContent = this.eventTextT > 0 ? this.eventText : (this.event ? (this.event.kind === "double" ? "💢 נזק כפול" : "💨 מהירות מוגברת") : "");
    const p = this.player;
    h.attack.querySelector(".ammo").textContent = "●".repeat(p.ammo) + "○".repeat(3 - p.ammo);
    h.gadget.querySelector(".cnt").textContent = p.gadget ? String(p.gadgetUses) : "🔒";
    h.gadget.classList.toggle("disabled", !p.gadget || p.gadgetUses <= 0);
    const ring = h.super.querySelector("circle");
    ring.style.strokeDashoffset = String(283 * (1 - p.superCharge));
    h.super.classList.toggle("ready", p.superCharge >= 1);
    if (!p.alive) { h.respawn.classList.remove("hidden"); h.respawn.textContent = "חוזרים לזירה בעוד " + Math.ceil(p.respawnT) + "..."; }
    else h.respawn.classList.add("hidden");
  }

  // ---------- draw ----------
  draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "#1d3b1f";
    ctx.fillRect(0, 0, this.vw, this.vh);
    const p = this.player;
    const z = this.cam.zoom;
    const tx = p.alive ? p.x : p.sx, ty = p.alive ? p.y : p.sy;
    this.cam.x += (tx - this.cam.x) * 0.15; this.cam.y += (ty - this.cam.y) * 0.15;
    if (!this.camInit) { this.cam.x = tx; this.cam.y = ty; this.camInit = true; }
    const hw = this.vw / 2 / z, hh = this.vh / 2 / z;
    this.cam.x = hw * 2 >= ARENA_W + 200 ? ARENA_W / 2 : clamp(this.cam.x, hw - 100, ARENA_W - hw + 100);
    this.cam.y = hh * 2 >= ARENA_H + 200 ? ARENA_H / 2 : clamp(this.cam.y, hh - 100, ARENA_H - hh + 100);

    let sx = 0, sy = 0;
    if (this.shake > 0) { sx = rnd(-6, 6); sy = rnd(-6, 6); }
    ctx.translate(this.vw / 2 + sx, this.vh / 2 + sy);
    ctx.scale(z, z);
    ctx.translate(-this.cam.x, -this.cam.y);

    // רצפה
    const tile = 100;
    for (let y = 0; y < ARENA_H; y += tile) for (let x = 0; x < ARENA_W; x += tile) {
      ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? "#6cc04a" : "#63b543";
      if (this.mode === "chaos") ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? "#8a6fd1" : "#7f63c7";
      ctx.fillRect(x, y, tile, tile);
    }
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 8; ctx.strokeRect(0, 0, ARENA_W, ARENA_H);
    if (this.mode === "team") {
      ctx.fillStyle = "rgba(58,160,255,.18)"; ctx.fillRect(0, 0, 320, ARENA_H);
      ctx.fillStyle = "rgba(255,77,94,.18)"; ctx.fillRect(ARENA_W - 320, 0, 320, ARENA_H);
    }
    if (this.shrink > 0) {
      ctx.fillStyle = "rgba(120,0,160,.45)";
      ctx.fillRect(0, 0, ARENA_W, this.shrink); ctx.fillRect(0, ARENA_H - this.shrink, ARENA_W, this.shrink);
      ctx.fillRect(0, this.shrink, this.shrink, ARENA_H - 2 * this.shrink); ctx.fillRect(ARENA_W - this.shrink, this.shrink, this.shrink, ARENA_H - 2 * this.shrink);
    }

    // אזורים מתחת
    for (const zz of this.zones) {
      if (zz.kind === "heal") { ctx.fillStyle = "rgba(255,122,217,.35)"; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.fill(); }
      if (zz.kind === "smoke") { ctx.fillStyle = "rgba(80,80,90,.6)"; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.fill(); }
      if (zz.kind === "fire") { ctx.fillStyle = `rgba(255,120,30,${0.5 * Math.min(1, zz.life)})`; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.fill(); }
      if (zz.kind === "blast") { ctx.strokeStyle = zz.color || "#ffb703"; ctx.lineWidth = 8; ctx.globalAlpha = Math.min(1, zz.life * 3); ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      if (zz.kind === "meteor") {
        ctx.fillStyle = "rgba(255,60,40,.35)"; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.fill();
        ctx.strokeStyle = "#ff3c28"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, 7); ctx.stroke();
      }
      if (zz.kind === "mine") { ctx.font = "34px serif"; ctx.textAlign = "center"; ctx.fillText("💣", zz.x, zz.y + 12); }
    }

    // שיחים מתחת לדמויות? נצייר קירות קודם ושיחים אחר כך
    for (const w of this.walls) {
      if (w.kind === "bush") continue;
      if (w.kind === "ice") { ctx.fillStyle = "#bdefff"; ctx.strokeStyle = "#6fc3e8"; }
      else { ctx.fillStyle = "#b5651d"; ctx.strokeStyle = "#7a3e0e"; }
      ctx.lineWidth = 5;
      roundRect(ctx, w.x, w.y, w.w, w.h, 12); ctx.fill(); ctx.stroke();
      if (w.kind !== "ice") { ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(w.x + 8, w.y + 6, w.w - 16, 8); }
    }

    // חיזוקים
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const pk of this.pickups) {
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(pk.x, pk.y, 22, 0, 7); ctx.fill();
      ctx.font = "26px serif";
      ctx.fillText({ heal: "💖", damage: "💢", speed: "💨", super: "⚡", star: "⭐" }[pk.kind], pk.x, pk.y + 1);
    }

    // צריחים
    for (const zz of this.zones) if (zz.kind === "turret") {
      ctx.fillStyle = TEAM_COLORS[zz.owner.team]; ctx.beginPath(); ctx.arc(zz.x, zz.y, 28, 0, 7); ctx.fill();
      ctx.font = "30px serif"; ctx.fillText("🔫", zz.x, zz.y + 2);
      ctx.fillStyle = "#222"; ctx.fillRect(zz.x - 26, zz.y - 42, 52, 6);
      ctx.fillStyle = "#7dffab"; ctx.fillRect(zz.x - 26, zz.y - 42, 52 * clamp(zz.hp / 2200, 0, 1), 6);
    }

    // דמויות
    const sorted = [...this.fighters].sort((a, b) => a.y - b.y);
    for (const f of sorted) this.drawFighter(ctx, f);

    // שיחים מעל (שקיפות)
    for (const w of this.walls) {
      if (w.kind !== "bush") continue;
      ctx.fillStyle = "rgba(30,120,40,.78)";
      roundRect(ctx, w.x, w.y, w.w, w.h, 18); ctx.fill();
      ctx.font = "30px serif";
      for (let y = w.y + 25; y < w.y + w.h; y += 42) for (let x = w.x + 25; x < w.x + w.w; x += 42) ctx.fillText("🌿", x, y);
    }

    // קליעים
    for (const pr of this.projectiles) {
      const x = pr.x, y = pr.y - (pr.h || 0);
      if (pr.kind === "lob") {
        ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 16, 8, 0, 0, 7); ctx.fill();
        ctx.font = (pr.big ? 46 : 30) + "px serif"; ctx.fillText("💣", x, y);
        continue;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(pr.vy, pr.vx) + (pr.boomerang ? this.elapsed * 15 : 0));
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2;
      if (pr.kind === "pierce") { ctx.fillStyle = "#fff6b0"; ctx.beginPath(); ctx.ellipse(0, 0, 40, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (pr.boomerang) { ctx.strokeStyle = pr.color; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 14, 0.4, 5.2); ctx.stroke(); }
      else if (["spread", "nova", "split"].includes(pr.kind) && pr.owner.def.id !== "mango" && pr.owner.def.id !== "roki" && pr.owner.def.id !== "shushu") { drawStar(ctx, 0, 0, pr.r + 3, (pr.r + 3) / 2, 5); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(0, 0, pr.r * 1.4, pr.r, 0, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    for (const zz of this.zones) if (zz.kind === "beamfx") {
      ctx.strokeStyle = zz.color; ctx.lineWidth = 14; ctx.globalAlpha = Math.min(1, zz.life * 5); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(zz.x1, zz.y1); ctx.lineTo(zz.x2, zz.y2); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const pt of this.particles) { ctx.globalAlpha = clamp(pt.life * 2, 0, 1); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.font = "bold 26px Arial"; ctx.lineWidth = 4;
    for (const fl of this.floats) {
      ctx.globalAlpha = clamp(fl.life * 1.5, 0, 1);
      ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  drawFighter(ctx, f) {
    if (!f.alive) return;
    const viewer = this.player;
    const hiddenFromMe = !f.isPlayer && this.isEnemy(viewer, f) && this.hidden(f, viewer);
    if (hiddenFromMe) return;
    const ally = f.team === viewer.team;
    let alpha = 1;
    if (f.invisT > 0) alpha = f.isPlayer || ally ? 0.45 : 0.12;
    if (!f.isPlayer && this.inBush(f)) alpha = Math.min(alpha, 0.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    // צל
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(f.x, f.y + 24, 30, 11, 0, 0, 7); ctx.fill();
    // טבעת קבוצה
    ctx.strokeStyle = this.mode === "team" ? (ally ? "#3aa0ff" : "#ff4d5e") : (f.isPlayer ? "#3aa0ff" : TEAM_COLORS[f.team]);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 22, 32, 13, 0, 0, 7); ctx.stroke();
    // גוף
    ctx.fillStyle = f.hitFlash > 0 ? "#fff" : f.def.color;
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = "36px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(f.def.face, f.x, f.y + 2);
    // כיוון
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.arc(f.x + Math.cos(f.aim) * (R + 6), f.y + Math.sin(f.aim) * (R + 6), 6, 0, 7); ctx.fill();
    if (f.shieldT > 0) { ctx.strokeStyle = "rgba(140,220,255,.9)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(f.x, f.y, R + 10, 0, 7); ctx.stroke(); }
    if (f.stunT > 0) { ctx.font = "24px serif"; ctx.fillText("❄️", f.x + 24, f.y - 26); }
    if (f.burnT > 0) { ctx.font = "22px serif"; ctx.fillText("🔥", f.x - 24, f.y - 26); }
    ctx.globalAlpha = 1;
    // פס חיים
    const bw = 70, bh = 10, bx = f.x - bw / 2, by = f.y - 58;
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = f.isPlayer ? "#43d17a" : ally && this.mode === "team" ? "#3aa0ff" : "#ff4d5e";
    ctx.fillRect(bx, by, bw * clamp(f.hp / f.maxHp, 0, 1), bh);
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px Arial";
    ctx.fillText(String(Math.ceil(f.hp)), f.x + bw / 2 - 16, by + bh / 2 + 1);
    ctx.font = "bold 16px Arial"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.6)";
    const label = f.name + " · " + f.level;
    ctx.strokeText(label, f.x, by - 12); ctx.fillStyle = f.isPlayer ? "#ffe066" : "#fff"; ctx.fillText(label, f.x, by - 12);
    // תחמושת של השחקן
    if (f.isPlayer) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < f.ammo ? "#ff9f1c" : "rgba(0,0,0,.4)";
        ctx.fillRect(bx + i * 24, by + bh + 4, 21, 5);
        if (i === f.ammo && f.ammo < 3) { ctx.fillStyle = "#ffe066"; ctx.fillRect(bx + i * 24, by + bh + 4, 21 * (f.reloadT / f.def.reload), 5); }
      }
    }
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawStar(ctx, cx, cy, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner, a = (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}
