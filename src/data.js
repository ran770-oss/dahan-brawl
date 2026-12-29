// הגדרות הלוחמים, הנדירויות והקופסאות של דהן בראול (תוכן מקורי)

export const RARITIES = {
  rare:   { id: "rare",   name: "נדיר",     cls: "r-rare",   txt: "t-rare",   color: "#43d17a", order: 0 },
  super:  { id: "super",  name: "נדיר מאוד", cls: "r-super",  txt: "t-super",  color: "#3aa0ff", order: 1 },
  epic:   { id: "epic",   name: "אפי",      cls: "r-epic",   txt: "t-epic",   color: "#c05cff", order: 2 },
  legend: { id: "legend", name: "אגדי",     cls: "r-legend", txt: "t-legend", color: "#ffd23f", order: 3 },
};

// attack.kind: spread | heavy | twin | boomerang | beam | lob | burst | nova
export const BRAWLERS = [
  {
    id: "kobi", name: "קובי", face: "😎", color: "#ffb703", rarity: "rare", role: "לוחם מאוזן",
    hp: 3400, speed: 250, reload: 1.1, range: 430,
    attack: { kind: "spread", name: "יריית כוכבים", desc: "יורה 3 כוכבים במניפה קטנה.", count: 3, dmg: 420, spread: 0.22, pspeed: 640, pr: 9 },
    super: { kind: "dash", name: "זינוק כוכב", desc: "מזנק קדימה ופוגע בכל מי שבדרך.", dmg: 900, dist: 330 },
    gadget: { kind: "heal", name: "חטיף אנרגיה", desc: "מחזיר 1500 נקודות חיים.", uses: 3, heal: 1500 },
    star: { name: "כוכב מזל", desc: "כל פגיעה באויב מרפאת את קובי ב-12% מהנזק." },
  },
  {
    id: "tzipi", name: "ציפי", face: "🤠", color: "#e76f51", rarity: "rare", role: "צלפית",
    hp: 2700, speed: 255, reload: 1.5, range: 640,
    attack: { kind: "heavy", name: "חץ ארוך", desc: "חץ מהיר וארוך טווח עם נזק גבוה.", count: 1, dmg: 1250, spread: 0, pspeed: 980, pr: 8 },
    super: { kind: "pierce", name: "חץ ענק", desc: "חץ ענק שחודר דרך אויבים וקירות.", dmg: 1900 },
    gadget: { kind: "backflip", name: "קפיצה לאחור", desc: "קופצת אחורה ומתרחקת מהסכנה.", uses: 3 },
    star: { name: "עין הנץ", desc: "טווח הירי גדל ב-15%." },
  },
  {
    id: "bamba", name: "במבה", face: "🤖", color: "#90be6d", rarity: "rare", role: "יורה מהיר",
    hp: 3000, speed: 260, reload: 0.8, range: 400,
    attack: { kind: "twin", name: "צמד ברגים", desc: "יורה שני ברגים מהירים ברצף.", count: 2, dmg: 360, spread: 0.06, pspeed: 720, pr: 7 },
    super: { kind: "turret", name: "צריח חבר", desc: "מציב צריח שיורה על אויבים קרובים.", dmg: 300 },
    gadget: { kind: "mine", name: "מוקש קפיצי", desc: "מניח מוקש שמתפוצץ כשאויב מתקרב.", uses: 3, dmg: 1100 },
    star: { name: "סוללה כפולה", desc: "הצריח יורה מהר יותר ב-40%." },
  },
  {
    id: "roki", name: "רוקי", face: "🗿", color: "#8d99ae", rarity: "super", role: "ענק חזק",
    hp: 5400, speed: 225, reload: 1.4, range: 250,
    attack: { kind: "spread", name: "אגרוף סלע", desc: "מכת סלעים רחבה וחזקה מטווח קצר.", count: 5, dmg: 380, spread: 0.6, pspeed: 560, pr: 11 },
    super: { kind: "slam", name: "רעידת אדמה", desc: "קופץ ונוחת בעוצמה, פוגע ומאט אויבים סביב.", dmg: 1300, dist: 260 },
    gadget: { kind: "shield", name: "שריון אבן", desc: "מגן שסופג 60% מהנזק למשך 4 שניות.", uses: 3 },
    star: { name: "לב אבן", desc: "מתחת לחצי חיים, מקבל 25% פחות נזק." },
  },
  {
    id: "shushu", name: "שושו", face: "🥷", color: "#6d597a", rarity: "super", role: "מתנקש זריז",
    hp: 2800, speed: 285, reload: 0.9, range: 270,
    attack: { kind: "spread", name: "סכינים זורקות", desc: "זריקת סכינים מהירה מטווח קצר.", count: 3, dmg: 480, spread: 0.28, pspeed: 760, pr: 7 },
    super: { kind: "invis", name: "צל נעלם", desc: "הופך לבלתי נראה ל-4 שניות ורץ מהר יותר.", dmg: 0 },
    gadget: { kind: "smoke", name: "פצצת עשן", desc: "ענן עשן שמאט אויבים שבתוכו.", uses: 3 },
    star: { name: "דקירה מהצל", desc: "הפגיעה הראשונה מתוך ההיעלמות גורמת נזק כפול." },
  },
  {
    id: "lulu", name: "לולו", face: "🧚", color: "#f72585", rarity: "super", role: "תומכת",
    hp: 3100, speed: 250, reload: 1.2, range: 420,
    attack: { kind: "boomerang", name: "בומרנג לבבות", desc: "בומרנג שפוגע בדרך הלוך וחזור.", count: 1, dmg: 620, spread: 0, pspeed: 560, pr: 12 },
    super: { kind: "healzone", name: "מעגל חיים", desc: "יוצרת מעגל שמרפא אותה ואת חברי הקבוצה.", dmg: 0 },
    gadget: { kind: "healpulse", name: "חיבוק קבוצתי", desc: "מרפאת את עצמה וחברים קרובים ב-1200.", uses: 3, heal: 1200 },
    star: { name: "לב זהב", desc: "מעגל החיים גם גורם 250 נזק לשנייה לאויבים." },
  },
  {
    id: "ziki", name: "זיקי", face: "⚡", color: "#4cc9f0", rarity: "epic", role: "קרן חשמל",
    hp: 3200, speed: 250, reload: 1.3, range: 560,
    attack: { kind: "beam", name: "קרן ברק", desc: "קרן מיידית שפוגעת בכל האויבים בקו.", count: 1, dmg: 1000, spread: 0, pspeed: 0, pr: 0 },
    super: { kind: "chain", name: "סערת ברקים", desc: "ברק שקופץ בין עד 4 אויבים.", dmg: 1200 },
    gadget: { kind: "blink", name: "קפיצת ברק", desc: "משתגר קדימה לכיוון הכוונת.", uses: 3 },
    star: { name: "מתח גבוה", desc: "הקרן גורמת 30% יותר נזק לאויבים רחוקים." },
  },
  {
    id: "pitzutz", name: "פיצוץ", face: "💣", color: "#f3722c", rarity: "epic", role: "מפציץ",
    hp: 3300, speed: 240, reload: 1.6, range: 460,
    attack: { kind: "lob", name: "פצצה מתקתקת", desc: "זורק פצצה מעל קירות שמתפוצצת באזור.", count: 1, dmg: 1100, spread: 0, pspeed: 520, pr: 12, blast: 95 },
    super: { kind: "bomb", name: "פצצת ענק", desc: "זורק פצצת ענק עם פיצוץ ענק.", dmg: 2200, blast: 170 },
    gadget: { kind: "knock", name: "הדף אוויר", desc: "הודף את כל האויבים הקרובים.", uses: 3 },
    star: { name: "פתיל קצר", desc: "הפצצות מתפוצצות מהר יותר והפיצוץ רחב ב-20%." },
  },
  {
    id: "glido", name: "גלידו", face: "🍦", color: "#a0e7e5", rarity: "epic", role: "מקפיא",
    hp: 3500, speed: 245, reload: 1.2, range: 440,
    attack: { kind: "burst", name: "כדורי שלג", desc: "יורה 4 כדורי שלג ברצף שמאטים.", count: 4, dmg: 330, spread: 0.1, pspeed: 680, pr: 8, slow: 0.3 },
    super: { kind: "freeze", name: "סופת קרח", desc: "מקפיא את כל האויבים סביבו ל-1.6 שניות.", dmg: 600 },
    gadget: { kind: "iceshield", name: "חומת קרח", desc: "חומת קרח זמנית לפניו שחוסמת יריות.", uses: 3 },
    star: { name: "קור עמוק", desc: "ההאטה של כדורי השלג חזקה וארוכה יותר." },
  },
  {
    id: "kokit", name: "כוכבית", face: "🌟", color: "#ffd60a", rarity: "legend", role: "כוח כוכבים",
    hp: 3600, speed: 255, reload: 1.3, range: 470,
    attack: { kind: "nova", name: "מטר כוכבים", desc: "יורה כוכב שמתפצל ל-6 כוכבים קטנים.", count: 1, dmg: 700, spread: 0, pspeed: 600, pr: 12, splitDmg: 260 },
    super: { kind: "meteor", name: "גשם כוכבים", desc: "מורידה מטר כוכבים על אזור המטרה.", dmg: 650 },
    gadget: { kind: "starshield", name: "מגן כוכבים", desc: "מגן שסופג 50% מהנזק ופוגע באויבים קרובים.", uses: 3 },
    star: { name: "אור כוכבים", desc: "טוענת את הסופר מהר יותר ב-25%." },
  },
  {
    id: "mango", name: "מנגו", face: "🥭", color: "#fb8500", rarity: "legend", role: "דרקון אש",
    hp: 4200, speed: 245, reload: 1.0, range: 330,
    attack: { kind: "spread", name: "נשיפת אש", desc: "נשיפת להבות רחבה ששורפת לאורך זמן.", count: 6, dmg: 260, spread: 0.55, pspeed: 520, pr: 12, burn: 120 },
    super: { kind: "firedash", name: "מעוף הדרקון", desc: "עף קדימה, שורף אויבים ומשאיר שובל אש.", dmg: 1000, dist: 380 },
    gadget: { kind: "fireburst", name: "פיצוץ להבה", desc: "טבעת אש סביבו שפוגעת ושורפת.", uses: 3, dmg: 800 },
    star: { name: "גחלים לוחשות", desc: "השריפה גורמת נזק כפול." },
  },
];

export const BRAWLER_BY_ID = Object.fromEntries(BRAWLERS.map((b) => [b.id, b]));

export const BOXES = {
  rare:   { id: "rare",   name: "קופסה נדירה",      emoji: "📦", price: 60,  color: "#43d17a", drops: 2, coins: [20, 50],   stars: [1, 3],  unlock: 0.10 },
  super:  { id: "super",  name: "קופסה נדירה מאוד", emoji: "🎁", price: 150, coins: [50, 110], drops: 3, stars: [3, 6],  unlock: 0.18 },
  epic:   { id: "epic",   name: "קופסה אפית",       emoji: "🧰", price: 320, coins: [110, 220], drops: 3, stars: [6, 11], unlock: 0.30 },
  legend: { id: "legend", name: "קופסה אגדית",      emoji: "👑", price: 650, coins: [220, 420], drops: 4, stars: [10, 18], unlock: 0.45 },
};

// סיכוי לנדירות של לוחם חדש לפי סוג הקופסה
export const UNLOCK_WEIGHTS = {
  rare:   { rare: 70, super: 24, epic: 5,  legend: 1 },
  super:  { rare: 45, super: 40, epic: 13, legend: 2 },
  epic:   { rare: 20, super: 40, epic: 32, legend: 8 },
  legend: { rare: 5,  super: 25, epic: 45, legend: 25 },
};

export const LEVEL_UP_COST = [0, 20, 35, 55, 80, 110, 150, 200, 260]; // מעלות מרמה i לרמה i+1 (אינדקס = רמה נוכחית)
export const STAR_UP_COST = [10, 25]; // כוכבית רמה 1->2, 2->3
export const GADGET_PRICE = { rare: 100, super: 150, epic: 220, legend: 300 };
export const SPEED_PRICE = [80, 160, 260];
export const SPEED_BONUS = [0, 0.05, 0.10, 0.15];
export const STAR_UNLOCK_LEVEL = 5;
export const MAX_LEVEL = 9;

export function levelMult(level) { return 1 + 0.08 * (level - 1); }
