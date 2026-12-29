import { BRAWLERS, BRAWLER_BY_ID, RARITIES, BOXES, LEVEL_UP_COST, STAR_UP_COST, GADGET_PRICE, SPEED_PRICE, STAR_UNLOCK_LEVEL, MAX_LEVEL, levelMult } from "./data.js";
import { S, persist, upgradeLevel, buyGadget, upgradeStar, buySpeed, openBox, buyBrawler, BRAWLER_PRICE, resetSave } from "./save.js";
import { Game } from "./game.js";

const $ = (s) => document.querySelector(s);
let game = null;
let detailId = null;

function rar(b) { return RARITIES[b.rarity]; }
function lvlBar(n, max = 9) { let s = '<span class="lvlbar">'; for (let i = 1; i <= max; i++) s += `<i class="${i <= n ? "on" : ""}"></i>`; return s + "</span>"; }

function refreshWallet() {
  $("#w-coins").textContent = S.coins;
  $("#w-stars").textContent = S.stars;
  $("#w-trophies").textContent = S.trophies;
}

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  $("#screen-" + name).classList.remove("hidden");
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.screen === name));
  render();
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showScreen(t.dataset.screen)));

function render() {
  refreshWallet();
  renderHome(); renderBrawlers(); renderShop(); renderHelp();
}

function brawlerCard(b, opts = {}) {
  const bs = S.brawlers[b.id];
  const r = rar(b);
  const sel = S.selected === b.id;
  return `<div class="card ${r.cls} ${bs.unlocked ? "" : "locked"} ${sel ? "selected" : ""}" data-id="${b.id}">
    ${bs.unlocked ? "" : '<span class="lock">🔒</span>'}
    <div class="face">${b.face}</div>
    <div class="nm">${b.name}</div>
    <div class="rar ${r.txt}">${r.name}</div>
    <div class="meta">${bs.unlocked ? "רמה " + bs.level + " · 🏆 " + bs.trophies : "נעול · " + BRAWLER_PRICE[b.rarity] + " 🪙"}</div>
    ${bs.unlocked ? `<button class="btn ${sel ? "gray" : "yellow"}" data-act="select" data-id="${b.id}">${sel ? "נבחר ✓" : "בחירה"}</button>`
      : `<button class="btn blue" data-act="buyb" data-id="${b.id}" ${S.coins < BRAWLER_PRICE[b.rarity] ? "disabled" : ""}>קנייה</button>`}
  </div>`;
}

function renderHome() {
  const b = BRAWLER_BY_ID[S.selected], bs = S.brawlers[b.id];
  $("#screen-home").innerHTML = `
    <div class="hero">
      <h1>ברוכים הבאים לזירה!</h1>
      <p>משחק פרטי נגד בוטים. בוחרים לוחם, נלחמים, מרוויחים מטבעות, כוכבים וגביעים.</p>
    </div>
    <div class="selected-card">
      <div style="font-size:54px">${b.face}</div>
      <div style="flex:1">
        <div style="font-size:22px;font-weight:900">${b.name} <span class="${rar(b).txt}" style="font-size:15px">${rar(b).name}</span></div>
        <div>רמה ${bs.level} ${lvlBar(bs.level)} · ${b.role}</div>
        <div style="font-size:14px;opacity:.9">חיים ${Math.round(b.hp * levelMult(bs.level))} · ${bs.gadget ? "גאדג'ט ✓" : "בלי גאדג'ט"} · ${bs.star ? "כוח כוכב רמה " + bs.star : "בלי כוח כוכב"}</div>
      </div>
      <button class="btn blue" data-act="gobrawlers">החלפה</button>
    </div>
    <div class="modes">
      <div class="mode team">
        <div class="emoji">🤝</div>
        <h2>קרב קבוצות 3 נגד 3</h2>
        <p>את/ה ועוד שני חברי קבוצה נגד שלושה בוטים. הקבוצה עם הכי הרבה פסילות מנצחת. 2 דקות.</p>
        <button class="btn" data-act="play" data-mode="team">▶ למשחק</button>
      </div>
      <div class="mode chaos">
        <div class="emoji">🌪️</div>
        <h2>כאוס – כולם נגד כולם</h2>
        <p>6 לוחמים, כל אחד לעצמו. אירועים משוגעים, חיזוקים וכוכבים לאיסוף. מי שאוסף הכי הרבה כוכבים ומנצח הכי הרבה – מנצח!</p>
        <button class="btn yellow" data-act="play" data-mode="chaos">▶ לכאוס</button>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat">🎮 משחקים: ${S.matches}</div>
      <div class="stat">🥇 ניצחונות: ${S.wins}</div>
      <div class="stat">🦸 לוחמים: ${BRAWLERS.filter((x) => S.brawlers[x.id].unlocked).length}/${BRAWLERS.length}</div>
      <div class="stat">📦 קופסאות: ${S.boxesOpened}</div>
    </div>`;
}

function renderBrawlers() {
  const order = [...BRAWLERS].sort((a, b) => rar(a).order - rar(b).order);
  let html = '<h2 class="sec">הלוחמים שלי</h2><div class="grid">' + order.map((b) => brawlerCard(b)).join("") + "</div>";
  if (detailId) html += detailHtml(detailId);
  $("#screen-brawlers").innerHTML = html;
}

function detailHtml(id) {
  const b = BRAWLER_BY_ID[id], bs = S.brawlers[id], r = rar(b);
  const upCost = bs.level < MAX_LEVEL ? LEVEL_UP_COST[bs.level] : null;
  const gPrice = GADGET_PRICE[b.rarity];
  const starCost = bs.star === 0 ? 0 : STAR_UP_COST[bs.star - 1];
  const spPrice = bs.speed < 3 ? SPEED_PRICE[bs.speed] : null;
  return `<div class="detail ${r.cls}" id="detail">
    <h3>${b.face} ${b.name} <span class="${r.txt}" style="font-size:16px">${r.name}</span></h3>
    <div class="bars">
      <span>רמה ${bs.level} ${lvlBar(bs.level)}</span>
      <span>❤️ חיים ${Math.round(b.hp * levelMult(bs.level))}</span>
      <span>⚔️ נזק ×${levelMult(bs.level).toFixed(2)}</span>
      <span>👟 מהירות +${bs.speed * 5}%</span>
      <span>🏆 ${bs.trophies}</span>
    </div>
    ${!bs.unlocked ? `<div class="note">🔒 הלוחם נעול. אפשר למצוא אותו בקופסאות או לקנות ב-${BRAWLER_PRICE[b.rarity]} 🪙. <button class="btn blue" data-act="buyb" data-id="${id}" ${S.coins < BRAWLER_PRICE[b.rarity] ? "disabled" : ""}>קנייה</button></div>` : ""}
    <div class="abil">
      <div class="ab"><b>🎯 התקפה: ${b.attack.name}</b><p>${b.attack.desc}</p></div>
      <div class="ab"><b>💥 סופר: ${b.super.name}</b><p>${b.super.desc}</p></div>
      <div class="ab"><b>⚙️ גאדג'ט: ${b.gadget.name}</b><p>${b.gadget.desc} (${b.gadget.uses} שימושים במשחק)</p>
        ${bs.gadget ? '<span>✅ נקנה</span>' : `<button class="btn yellow" data-act="gadget" data-id="${id}" ${!bs.unlocked || S.coins < gPrice ? "disabled" : ""}>קנייה · ${gPrice} 🪙</button>`}</div>
      <div class="ab"><b>⭐ כוח כוכב: ${b.star.name}</b><p>${b.star.desc} ${bs.star ? "(עוצמה " + bs.star + "/3)" : ""}</p>
        ${bs.star >= 3 ? "<span>✅ רמה מקסימלית</span>"
          : bs.level < STAR_UNLOCK_LEVEL ? `<span>🔒 נפתח ברמה ${STAR_UNLOCK_LEVEL}</span>`
          : `<button class="btn blue" data-act="star" data-id="${id}" ${!bs.unlocked || S.stars < starCost ? "disabled" : ""}>${bs.star === 0 ? "פתיחה חינם" : "שדרוג · " + starCost + " ⭐"}</button>`}</div>
      <div class="ab"><b>⬆️ שדרוג רמה</b><p>כל רמה מוסיפה 8% לחיים ולנזק. עד רמה 9.</p>
        ${upCost === null ? "<span>✅ רמה מקסימלית</span>" : `<button class="btn" data-act="level" data-id="${id}" ${!bs.unlocked || S.coins < upCost ? "disabled" : ""}>שדרוג לרמה ${bs.level + 1} · ${upCost} 🪙</button>`}</div>
      <div class="ab"><b>👟 שדרוג מהירות</b><p>כל שדרוג מוסיף 5% למהירות התנועה (עד 3).</p>
        ${spPrice === null ? "<span>✅ מקסימום</span>" : `<button class="btn" data-act="speed" data-id="${id}" ${!bs.unlocked || S.coins < spPrice ? "disabled" : ""}>שדרוג ${bs.speed + 1}/3 · ${spPrice} 🪙</button>`}</div>
    </div>
  </div>`;
}

function renderShop() {
  const boxes = Object.values(BOXES).map((bx) => `<div class="shop-item ${RARITIES[bx.id].cls}">
      <div class="box">${bx.emoji}</div>
      <h3 class="${RARITIES[bx.id].txt}">${bx.name}</h3>
      <p>${bx.drops} פרסים: מטבעות 🪙, כוכבים ⭐ ${bx.drops > 2 ? "ואולי לוחם חדש 🦸" : "ואולי לוחם חדש"}</p>
      <button class="btn yellow" data-act="box" data-tier="${bx.id}" ${S.coins < bx.price ? "disabled" : ""}>קנייה · ${bx.price} 🪙</button>
    </div>`).join("");
  const locked = BRAWLERS.filter((b) => !S.brawlers[b.id].unlocked);
  $("#screen-shop").innerHTML = `
    <h2 class="sec">📦 קופסאות</h2>
    <div class="note">קונים רק במטבעות של המשחק – אין כאן כסף אמיתי. ככל שהקופסה נדירה יותר, יש בה יותר פרסים וסיכוי גבוה יותר ללוחם נדיר.</div>
    <div class="shop-grid">${boxes}</div>
    <h2 class="sec">🦸 לוחמים לקנייה</h2>
    ${locked.length ? '<div class="grid">' + locked.map((b) => brawlerCard(b)).join("") + "</div>" : '<div class="note">כל הלוחמים כבר אצלך! 🎉</div>'}
    <h2 class="sec">⚙️ שדרוגים</h2>
    <div class="note">גאדג'טים, כוחות כוכב, רמות ומהירות משדרגים במסך <b>לוחמים</b> – לוחצים על לוחם.</div>
    <button class="btn gray" data-act="gobrawlers">למסך הלוחמים</button>
  `;
}

function renderHelp() {
  $("#screen-help").innerHTML = `<div class="help">
    <h2 class="sec">איך משחקים?</h2>
    <h3>💻 מחשב</h3>
    <ul><li><b>WASD</b> או חצים – תנועה</li><li><b>עכבר</b> – כיוון, <b>קליק שמאלי</b> – ירי</li><li><b>רווח</b> או <b>E</b> או קליק ימני – סופר</li><li><b>Shift</b> או <b>Q</b> – גאדג'ט</li></ul>
    <h3>📱 טלפון</h3>
    <ul><li>ג'ויסטיק בצד שמאל – תנועה וכיוון</li><li>🎯 ירי, 💥 סופר, ⚙️ גאדג'ט – הכפתורים בצד ימין</li><li>כשעומדים במקום, הירי מכוון אוטומטית לאויב הקרוב</li></ul>
    <h3>⭐ התקדמות</h3>
    <ul><li>מנצחים משחקים ומקבלים מטבעות, כוכבים וגביעים.</li><li>במטבעות קונים קופסאות, לוחמים, גאדג'טים, מהירות ומשדרגים רמות (עד 9).</li>
    <li>בכוכבים משדרגים את כוח הכוכב (נפתח ברמה 5).</li><li>יש 4 נדירויות: <span class="t-rare">נדיר</span>, <span class="t-super">נדיר מאוד</span>, <span class="t-epic">אפי</span>, <span class="t-legend">אגדי</span> – גם ללוחמים וגם לקופסאות.</li>
    <li>שיחים מסתירים אתכם! ההתקדמות נשמרת בדפדפן.</li></ul>
    <button class="btn red" data-act="reset">איפוס ההתקדמות</button>
  </div>`;
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) {
    const card = e.target.closest(".card[data-id]");
    if (card && $("#screen-brawlers").contains(card)) { detailId = card.dataset.id; render(); $("#detail")?.scrollIntoView({ behavior: "smooth" }); }
    return;
  }
  const id = el.dataset.id, act = el.dataset.act;
  if (act === "select") { S.selected = id; detailId = id; persist(); }
  else if (act === "buyb") { if (buyBrawler(id)) { detailId = id; toast("לוחם חדש: " + BRAWLER_BY_ID[id].name + "! 🎉"); } }
  else if (act === "level") upgradeLevel(id);
  else if (act === "gadget") buyGadget(id);
  else if (act === "star") upgradeStar(id);
  else if (act === "speed") buySpeed(id);
  else if (act === "gobrawlers") { detailId = S.selected; showScreen("brawlers"); return; }
  else if (act === "play") { startMatch(el.dataset.mode); return; }
  else if (act === "box") { startBox(el.dataset.tier); return; }
  else if (act === "reset") { if (confirm("לאפס את כל ההתקדמות?")) resetSave(); }
  else if (act === "close") { closeOverlay(); }
  render();
  if (detailId && !$("#screen-brawlers").classList.contains("hidden")) { /* keep */ }
});

function toast(msg) {
  const d = document.createElement("div");
  d.textContent = msg;
  d.style.cssText = "position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#000c;padding:10px 18px;border-radius:14px;font-weight:800;z-index:50";
  document.body.appendChild(d); setTimeout(() => d.remove(), 2200);
}

// ---------- boxes ----------
function startBox(tier) {
  const res = openBox(tier);
  if (!res) return;
  refreshWallet();
  const bx = BOXES[tier];
  const ov = $("#overlay");
  ov.classList.remove("hidden");
  ov.innerHTML = `<div class="modal"><h2 class="${RARITIES[tier].txt}">${bx.name}</h2>
    <div class="boxstage"><div class="bigbox shake" id="bigbox">${bx.emoji}</div></div>
    <div class="drops" id="drops"></div>
    <p>לחצו על הקופסה כדי לפתוח!</p>
    <div class="row"><button class="btn gray hidden" id="boxdone">סגירה</button></div></div>`;
  let opened = false, shown = 0;
  const bb = $("#bigbox");
  const reveal = () => {
    if (!opened) { opened = true; bb.classList.remove("shake"); bb.classList.add("open"); bb.textContent = "🎉"; ov.querySelector("p").textContent = ""; }
    if (shown < res.drops.length) {
      const d = res.drops[shown++];
      const el = document.createElement("div");
      el.className = "drop";
      if (d.type === "coins") el.innerHTML = "🪙 " + d.amount + " מטבעות";
      else if (d.type === "stars") el.innerHTML = "⭐ " + d.amount + " כוכבים";
      else { const b = BRAWLER_BY_ID[d.id]; el.innerHTML = `${b.face} לוחם חדש: ${b.name} <span class="${rar(b).txt}">(${rar(b).name})</span>`; el.style.borderColor = rar(b).color; }
      $("#drops").appendChild(el);
      if (shown === res.drops.length) $("#boxdone").classList.remove("hidden");
    }
  };
  bb.addEventListener("click", reveal);
  ov.querySelector(".modal").addEventListener("click", (e) => { if (e.target.id !== "boxdone" && shown < res.drops.length) reveal(); });
  $("#boxdone").addEventListener("click", () => { closeOverlay(); render(); });
}
function closeOverlay() { $("#overlay").classList.add("hidden"); $("#overlay").innerHTML = ""; }

// ---------- match ----------
function startMatch(mode) {
  const bs = S.brawlers[S.selected];
  $("#app").classList.add("hidden");
  $("#game").classList.remove("hidden");
  closeOverlay();
  game = new Game({
    canvas: $("#canvas"), mode,
    playerSave: { id: S.selected, level: bs.level, gadget: bs.gadget, star: bs.star, speed: bs.speed },
    hud: { timer: $("#hud-timer"), score: $("#hud-score"), event: $("#hud-event"), joystick: $("#joystick"), knob: $("#joy-knob"), attack: $("#btn-attack"), super: $("#btn-super"), gadget: $("#btn-gadget"), respawn: $("#respawn") },
    onEnd: (result) => endMatch(result),
  });
  window.__game = game;
}

function quitMatch() {
  if (game) { game.destroy(); game = null; }
  $("#game").classList.add("hidden");
  $("#app").classList.remove("hidden");
  closeOverlay(); render();
}
$("#btn-quit").addEventListener("click", () => { if (!game || game.over || confirm("לצאת מהמשחק? לא יתקבלו פרסים.")) quitMatch(); });

function endMatch(r) {
  let coins, stars, trophies, title;
  const bs = S.brawlers[S.selected];
  if (r.mode === "team") {
    if (r.win) { coins = 60; stars = 4; trophies = 8; title = "🏆 ניצחון!"; }
    else if (r.draw) { coins = 35; stars = 2; trophies = 2; title = "🤝 תיקו"; }
    else { coins = 20; stars = 1; trophies = -4; title = "😅 הפסדנו, בפעם הבאה ננצח!"; }
    coins += r.kills * 3;
  } else {
    const table = { 1: [80, 5, 10], 2: [55, 3, 6], 3: [40, 2, 3], 4: [25, 1, 0], 5: [15, 1, -2], 6: [10, 0, -4] };
    [coins, stars, trophies] = table[r.place];
    title = r.place === 1 ? "🏆 מקום ראשון בכאוס!" : "🌪️ סיימת במקום " + r.place;
  }
  trophies = Math.max(trophies, -bs.trophies);
  S.coins += coins; S.stars += stars; S.trophies = Math.max(0, S.trophies + trophies); bs.trophies = Math.max(0, bs.trophies + trophies);
  S.matches++;
  if ((r.mode === "team" && r.win) || (r.mode === "chaos" && r.place === 1)) S.wins++;
  persist();
  const ov = $("#overlay");
  ov.classList.remove("hidden");
  const board = r.mode === "chaos" ? `<table class="board">${r.board.map((b, i) => `<tr class="${b.me ? "me" : ""}"><td>${i + 1}</td><td>${b.face} ${b.name} (${b.brawler})</td><td>⭐ ${b.score}</td><td>💀 ${b.kills}</td></tr>`).join("")}</table>`
    : `<p style="font-size:22px"><span style="color:#8cc8ff">כחול ${r.score[0]}</span> : <span style="color:#ff8a95">${r.score[1]} אדום</span></p><p>פסילות שלך: ${r.kills}</p>`;
  ov.innerHTML = `<div class="modal"><h2>${title}</h2>${board}
    <div><span class="reward">🪙 +${coins}</span><span class="reward">⭐ +${stars}</span><span class="reward">🏆 ${trophies >= 0 ? "+" : ""}${trophies}</span></div>
    <div class="row"><button class="btn" id="again">עוד משחק</button><button class="btn gray" id="tomenu">לתפריט</button></div></div>`;
  const mode = r.mode;
  $("#again").addEventListener("click", () => { if (game) game.destroy(); game = null; startMatch(mode); });
  $("#tomenu").addEventListener("click", quitMatch);
}

render();
