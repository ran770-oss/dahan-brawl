import { BRAWLERS, BRAWLER_BY_ID, BOXES, UNLOCK_WEIGHTS, LEVEL_UP_COST, STAR_UP_COST, GADGET_PRICE, SPEED_PRICE, STAR_UNLOCK_LEVEL, MAX_LEVEL } from "./data.js";

const KEY = "dahan-brawl-save-v1";

function fresh() {
  const brawlers = {};
  for (const b of BRAWLERS) brawlers[b.id] = { unlocked: b.id === "kobi", level: 1, gadget: false, star: 0, speed: 0, trophies: 0 };
  return { coins: 150, stars: 0, trophies: 0, selected: "kobi", brawlers, matches: 0, wins: 0, boxesOpened: 0 };
}

export let S = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    const f = fresh();
    const out = { ...f, ...s, brawlers: { ...f.brawlers } };
    for (const b of BRAWLERS) if (s.brawlers && s.brawlers[b.id]) out.brawlers[b.id] = { ...f.brawlers[b.id], ...s.brawlers[b.id] };
    if (!out.brawlers[out.selected] || !out.brawlers[out.selected].unlocked) out.selected = "kobi";
    const int = (v, d, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
    for (const b of BRAWLERS) { const bs = out.brawlers[b.id]; bs.level = int(bs.level, 1, 1, 9); bs.speed = int(bs.speed, 0, 0, 3); bs.star = int(bs.star, 0, 0, 3); }
    out.coins = int(out.coins, 0, 0, 1e9); out.stars = int(out.stars, 0, 0, 1e9); out.trophies = int(out.trophies, 0, 0, 1e9);
    return out;
  } catch { return fresh(); }
}

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
}

export function resetSave() { S = fresh(); persist(); }

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function upgradeLevel(id) {
  const bs = S.brawlers[id];
  if (bs.level >= MAX_LEVEL) return false;
  const cost = LEVEL_UP_COST[bs.level];
  if (S.coins < cost) return false;
  S.coins -= cost; bs.level++; persist(); return true;
}
export function buyGadget(id) {
  const bs = S.brawlers[id];
  const price = GADGET_PRICE[BRAWLER_BY_ID[id].rarity];
  if (bs.gadget || S.coins < price) return false;
  S.coins -= price; bs.gadget = true; persist(); return true;
}
export function upgradeStar(id) {
  const bs = S.brawlers[id];
  if (bs.level < STAR_UNLOCK_LEVEL || bs.star >= 3) return false;
  const cost = bs.star === 0 ? 0 : STAR_UP_COST[bs.star - 1];
  if (S.stars < cost) return false;
  S.stars -= cost; bs.star++; persist(); return true;
}
export function buySpeed(id) {
  const bs = S.brawlers[id];
  if (bs.speed >= 3) return false;
  const price = SPEED_PRICE[bs.speed];
  if (S.coins < price) return false;
  S.coins -= price; bs.speed++; persist(); return true;
}

function pickRarity(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [k, w] of Object.entries(weights)) { r -= w; if (r <= 0) return k; }
  return "rare";
}

export function openBox(tier) {
  const box = BOXES[tier];
  if (!box || S.coins < box.price) return null;
  S.coins -= box.price;
  S.boxesOpened++;
  const drops = [];
  const coins = rnd(box.coins[0], box.coins[1]);
  drops.push({ type: "coins", amount: coins });
  S.coins += coins;
  const stars = rnd(box.stars[0], box.stars[1]);
  drops.push({ type: "stars", amount: stars });
  S.stars += stars;

  for (let i = 2; i < box.drops; i++) {
    const locked = BRAWLERS.filter((b) => !S.brawlers[b.id].unlocked);
    if (locked.length && Math.random() < box.unlock) {
      const rar = pickRarity(UNLOCK_WEIGHTS[tier]);
      let pool = locked.filter((b) => b.rarity === rar);
      if (!pool.length) pool = locked;
      const b = pool[Math.floor(Math.random() * pool.length)];
      S.brawlers[b.id].unlocked = true;
      drops.push({ type: "brawler", id: b.id });
    } else if (Math.random() < 0.5) {
      const c = rnd(box.coins[0], box.coins[1]);
      S.coins += c; drops.push({ type: "coins", amount: c });
    } else {
      const st = rnd(box.stars[0], box.stars[1]);
      S.stars += st; drops.push({ type: "stars", amount: st });
    }
  }
  // בונוס: אם כל הלוחמים פתוחים אין צורך בשינוי
  persist();
  return { tier, drops };
}

export function buyBrawler(id) {
  const b = BRAWLER_BY_ID[id];
  const price = { rare: 120, super: 300, epic: 700, legend: 1500 }[b.rarity];
  if (S.brawlers[id].unlocked || S.coins < price) return false;
  S.coins -= price; S.brawlers[id].unlocked = true; persist(); return true;
}
export const BRAWLER_PRICE = { rare: 120, super: 300, epic: 700, legend: 1500 };
