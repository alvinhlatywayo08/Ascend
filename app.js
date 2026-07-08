const {
  Flame,
  Check,
  Plus,
  Target,
  Home,
  ListChecks,
  Trash2,
  X,
  Pencil,
  ChevronRight,
  Sparkles,
  Lock,
  TrendingUp,
  CalendarDays,
  Award,
  Sunrise,
  Sun,
  Moon,
  RotateCcw,
  Circle,
  Compass,
  Brain,
  Dumbbell,
  Heart,
  Users,
  Wallet,
  GraduationCap,
  Lightbulb,
  RefreshCw,
  Zap
} = window.__ICONS__;
const {
  useState,
  useEffect,
  useCallback
} = React;

/* ------------------------------------------------------------------ */
/*  Resilient storage (persists across sessions; falls back to memory) */
/* ------------------------------------------------------------------ */
// ---- IndexedDB-backed storage (persists on-device, survives reloads) ----
const DB_NAME = 'ascend_db';
const STORE = 'kv';
let _dbP = null;
function openDB() {
  if (_dbP) return _dbP;
  _dbP = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return _dbP;
}
async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    tx.onsuccess = () => resolve(tx.result === undefined ? null : {
      key,
      value: tx.result
    });
    tx.onerror = () => reject(tx.error);
  });
}
async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite').objectStore(STORE).put(value, key);
    tx.onsuccess = () => resolve({
      key,
      value
    });
    tx.onerror = () => reject(tx.error);
  });
}
async function idbList(prefix = '') {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const keys = [];
    const tx = db.transaction(STORE, 'readonly').objectStore(STORE).openKeyCursor();
    tx.onsuccess = () => {
      const cur = tx.result;
      if (cur) {
        if (String(cur.key).startsWith(prefix)) keys.push(cur.key);
        cur.continue();
      } else resolve({
        keys
      });
    };
    tx.onerror = () => reject(tx.error);
  });
}
const memStore = {};
const memStorage = {
  get: async k => k in memStore ? {
    key: k,
    value: memStore[k]
  } : null,
  set: async (k, v) => (memStore[k] = v, {
    key: k,
    value: v
  }),
  list: async (p = '') => ({
    keys: Object.keys(memStore).filter(x => x.startsWith(p))
  })
};
const idbAvailable = typeof indexedDB !== 'undefined';
const store = idbAvailable ? {
  get: idbGet,
  set: idbSet,
  list: idbList
} : memStorage;
const withTimeout = (promise, ms = 4000) => Promise.race([Promise.resolve(promise), new Promise((_, reject) => setTimeout(() => reject(new Error("storage timeout")), ms))]);
const load = async (key, fallback) => {
  try {
    const r = await withTimeout(store.get(key));
    if (r && r.value != null) return JSON.parse(r.value);
  } catch (_) {}
  return fallback;
};
const save = async (key, val) => {
  try {
    await withTimeout(store.set(key, JSON.stringify(val)));
  } catch (e) {
    console.error("save skipped", e);
  }
};
const listKeys = async prefix => {
  try {
    const r = await withTimeout(store.list(prefix));
    return r && r.keys || [];
  } catch (_) {
    return [];
  }
};

/* ------------------------------------------------------------------ */
/*  Date helpers (local time)                                          */
/* ------------------------------------------------------------------ */
const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayKey = () => keyOf(new Date());
const dateFromKey = k => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (k, n) => {
  const d = dateFromKey(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
};
const yesterdayKey = k => addDays(k, -1);
const weekKeyOf = k => {
  const d = dateFromKey(k);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return keyOf(d);
};
const prettyDate = k => dateFromKey(k).toLocaleDateString(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
});

/* ------------------------------------------------------------------ */
/*  Pillars                                                            */
/* ------------------------------------------------------------------ */
const PILLARS = {
  physical: {
    label: "Physical",
    dot: "bg-emerald-400",
    text: "text-emerald-400"
  },
  mental: {
    label: "Mental",
    dot: "bg-sky-400",
    text: "text-sky-400"
  },
  spiritual: {
    label: "Spiritual",
    dot: "bg-violet-400",
    text: "text-violet-400"
  },
  academic: {
    label: "Academic",
    dot: "bg-amber-400",
    text: "text-amber-400"
  },
  social: {
    label: "Social",
    dot: "bg-rose-400",
    text: "text-rose-400"
  },
  financial: {
    label: "Financial",
    dot: "bg-teal-400",
    text: "text-teal-400"
  }
};
const PILLAR_KEYS = Object.keys(PILLARS);

/* ------------------------------------------------------------------ */
/*  Seed data (fully editable in-app)                                  */
/* ------------------------------------------------------------------ */
const SEED_VERSION = 2;
const uid = () => `h_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const seedHabits = () => [{
  id: uid(),
  name: "Read a book",
  type: "build",
  pillar: "mental",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Bodybuild — train",
  type: "build",
  pillar: "physical",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Drink 3 L of water",
  type: "build",
  pillar: "physical",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Work on projects — school & personal",
  type: "build",
  pillar: "academic",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Do my daily routines",
  type: "build",
  pillar: "physical",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Sleep & wake early — no late nights",
  type: "break",
  pillar: "physical",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Beat procrastination",
  type: "break",
  pillar: "mental",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "No binge scrolling",
  type: "break",
  pillar: "mental",
  mandatory: true,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}, {
  id: uid(),
  name: "Study Python & data science",
  type: "build",
  pillar: "academic",
  mandatory: false,
  active: true,
  currentStreak: 0,
  longestStreak: 0,
  lastCloseDate: null
}];
const seedConfig = () => ({
  identity: "I am a disciplined founder mastering Python & data science to build tech for small businesses.",
  northStar: "Build a company that provides tech solutions to small businesses.",
  goalTitle: "Become proficient in Python & data science",
  goalTarget: 100,
  goalCurrent: 0,
  dayStreak: 0,
  lastClosedDate: null,
  lastRestWeek: null,
  seedVersion: SEED_VERSION,
  seeded: false
});

/* ------------------------------------------------------------------ */
/*  Streak engine                                                     */
/* ------------------------------------------------------------------ */
function updateStreaks(habits, entries, dateK, mode) {
  return habits.map(h => {
    if (!h.active) return h;
    const n = {
      ...h
    };
    if (mode === "rest") {
      if (n.currentStreak > 0) n.lastCloseDate = dateK; // keep the chain alive
      return n;
    }
    if (entries[h.id] === true) {
      const y = yesterdayKey(dateK);
      if (n.lastCloseDate === y) n.currentStreak = (n.currentStreak || 0) + 1;else if (n.lastCloseDate !== dateK) n.currentStreak = 1;
      n.lastCloseDate = dateK;
      n.longestStreak = Math.max(n.longestStreak || 0, n.currentStreak);
    } else {
      n.currentStreak = 0;
    }
    return n;
  });
}

/* ------------------------------------------------------------------ */
/*  Recommendation engine                                             */
/*  Reads the user's real state and surfaces ranked, specific nudges. */
/*  Each rule: { id, pillar, text, why, when(ctx)->bool, weight }      */
/* ------------------------------------------------------------------ */
const PILLAR_ICON = {
  physical: Dumbbell,
  mental: Brain,
  spiritual: Heart,
  academic: GraduationCap,
  social: Users,
  financial: Wallet,
  interest: Compass
};

// A daily deterministic shuffle seed so suggestions feel fresh but stable within a day.
const daySeed = k => k.split("-").reduce((a, c) => a + Number(c), 0);
const pick = (arr, seed, n) => {
  const out = [];
  const used = new Set();
  let s = seed;
  while (out.length < Math.min(n, arr.length)) {
    s = (s * 9301 + 49297) % 233280;
    const i = Math.floor(s / 233280 * arr.length);
    if (!used.has(i)) {
      used.add(i);
      out.push(arr[i]);
    }
  }
  return out;
};
const RULES = [
// ----- state-reactive (fire based on today's data) -----
{
  id: "neglect",
  pillar: "any",
  weight: 100,
  dynamic: true
},
// handled specially
{
  id: "broke",
  pillar: "any",
  weight: 95,
  dynamic: true
},
// a streak just broke
{
  id: "lowenergy",
  pillar: "physical",
  weight: 90,
  dynamic: true
},
// energy <= 2
{
  id: "highenergy",
  pillar: "academic",
  weight: 60,
  dynamic: true
},
// energy >= 4
{
  id: "momentum",
  pillar: "any",
  weight: 55,
  dynamic: true
},
// strong streak

// ----- Academic / Career (goal: Python + data science + company) -----
{
  pillar: "academic",
  weight: 50,
  text: "Do one focused 45-min Python block today — pick a single concept (list comprehensions, dicts, or functions) and build 3 tiny scripts with it.",
  why: "Directly serves your goal of Python proficiency."
}, {
  pillar: "academic",
  weight: 48,
  text: "Start a small data-science mini-project: grab a free dataset (Kaggle Titanic or Iris) and just load it with pandas and print 5 rows.",
  why: "Data science proficiency compounds from tiny reps."
}, {
  pillar: "academic",
  weight: 45,
  text: "Write down one real problem a small business near you has. That's your company's first potential product.",
  why: "Your north star is tech for small businesses — start from real pain."
}, {
  pillar: "academic",
  weight: 42,
  text: "Do 2 problems on a coding practice site (HackerRank/LeetCode easy). Consistency beats intensity.",
  why: "Keeps your problem-solving sharp for engineering."
}, {
  pillar: "academic",
  weight: 38,
  text: "Explain a Python concept you learned this week out loud, as if teaching it. If you can't, you don't own it yet.",
  why: "Teaching exposes the gaps in your understanding."
}, {
  pillar: "academic",
  weight: 35,
  text: "Spend 15 min reading one section of the pandas or NumPy docs — not a tutorial, the actual docs.",
  why: "Real proficiency means reading primary sources."
},
// ----- Mental -----
{
  pillar: "mental",
  weight: 40,
  text: "Before you touch your phone this morning, sit for 3 minutes and write the one thing that would make today a win.",
  why: "Beats the reactive, scroll-first morning you're breaking."
}, {
  pillar: "mental",
  weight: 38,
  text: "Do a 10-minute 'single-tab' focus sprint: one task, phone in another room, no switching.",
  why: "Trains the deep focus your goal demands."
}, {
  pillar: "mental",
  weight: 35,
  text: "Tonight, write 3 things that went right today, however small. Discipline includes noticing progress.",
  why: "Counters the all-or-nothing mindset that makes people quit."
}, {
  pillar: "mental",
  weight: 32,
  text: "When you catch yourself reaching to scroll, set a 5-min timer and do literally anything else first.",
  why: "A tiny pause breaks the binge-scroll reflex you're fighting."
},
// ----- Physical -----
{
  pillar: "physical",
  weight: 40,
  text: "Front-load your water: drink 750ml in the first hour awake. Hitting 3L is easier when you start early.",
  why: "One of your non-negotiables — stack it early so it's not a night-time scramble."
}, {
  pillar: "physical",
  weight: 38,
  text: "Lay out your gym clothes tonight. Decisions made in advance don't rely on willpower.",
  why: "Removes friction from your bodybuilding habit."
}, {
  pillar: "physical",
  weight: 35,
  text: "Set a hard phone cutoff 45 min before bed. Late scrolling is why you sleep and wake late.",
  why: "Attacks the root of the late-sleep habit you're breaking."
}, {
  pillar: "physical",
  weight: 33,
  text: "Get 10 minutes of morning sunlight within an hour of waking — it anchors your body clock.",
  why: "Fixing your wake time starts with light, not alarms."
},
// ----- Spiritual -----
{
  pillar: "spiritual",
  weight: 30,
  text: "Take 5 quiet minutes today with no input — no phone, no music. Just sit with your thoughts.",
  why: "Inner stillness is a muscle; it makes the discipline sustainable."
}, {
  pillar: "spiritual",
  weight: 28,
  text: "Write one sentence on *why* you want to build this company. Reconnect to the purpose, not just the task.",
  why: "Purpose is what carries you when motivation runs out."
}, {
  pillar: "spiritual",
  weight: 25,
  text: "Do one small thing for someone else today with no expectation of return.",
  why: "Grounds you outside your own goals — a quiet source of meaning."
},
// ----- Social -----
{
  pillar: "social",
  weight: 30,
  text: "Message one person in tech or business you admire — a genuine question, not a pitch.",
  why: "Your network is a founder's real asset. Start building it now."
}, {
  pillar: "social",
  weight: 28,
  text: "Have one real, phone-free conversation with family today. Presence, not proximity.",
  why: "Deep family connection is one of your pillars — protect it."
}, {
  pillar: "social",
  weight: 25,
  text: "Join or check one online community (a Python or indie-hacker Discord/subreddit) and post once.",
  why: "Surrounds you with people on the same path."
},
// ----- Financial -----
{
  pillar: "financial",
  weight: 32,
  text: "Write down every dollar you spent yesterday. Awareness is step one of wealth.",
  why: "You can't manage cash flow you don't see."
}, {
  pillar: "financial",
  weight: 28,
  text: "Set one small automatic saving — even a tiny fixed amount. Systems beat intentions.",
  why: "Wealth is built by default, not willpower."
}, {
  pillar: "financial",
  weight: 25,
  text: "Research one low-cost way founders fund early projects (grants, freelancing, pre-sales). Knowledge is optionality.",
  why: "Funding literacy helps you build your company without debt traps. Not financial advice — just a starting point to research."
},
// ----- Interest / skill discovery (accelerators for your journey) -----
{
  pillar: "interest",
  weight: 30,
  text: "Try building a tiny automation script this week — rename files, scrape a page, send yourself a reminder. Python gets fun when it saves you time.",
  why: "Turns your goal skill into a rewarding hobby."
}, {
  pillar: "interest",
  weight: 28,
  text: "Explore data visualization: make one chart from any data you care about (your own habit logs count).",
  why: "A high-leverage, genuinely enjoyable data-science skill."
}, {
  pillar: "interest",
  weight: 26,
  text: "Pick up technical writing — start a simple blog documenting what you learn. It compounds into reputation.",
  why: "Founders who write build an audience before they build a product."
}, {
  pillar: "interest",
  weight: 24,
  text: "Learn the basics of a no-code tool (like a database or automation platform). Founders ship faster knowing them.",
  why: "Broadens how you can build solutions for clients."
}, {
  pillar: "interest",
  weight: 22,
  text: "Try public speaking or recording a short video explaining a concept. Communication multiplies technical skill.",
  why: "The best engineers who lead can also explain."
}];
function buildRecommendations(config, habits, log, tk, fin, hourOverride, shuffleSeed) {
  const active = habits.filter(h => h.active);
  const byPillar = {};
  PILLAR_KEYS.forEach(p => byPillar[p] = active.filter(h => h.pillar === p));
  const seed = daySeed(tk) + (config.dayStreak || 0) + (shuffleSeed || 0) * 13;
  const recs = [];
  const hour = typeof hourOverride === "number" ? hourOverride : new Date().getHours();

  // ---- 1. Neglected pillars (no active habits at all) ----
  const neglected = PILLAR_KEYS.filter(p => byPillar[p].length === 0);
  neglected.forEach(p => {
    recs.push({
      pillar: p,
      weight: 100,
      text: `You have no ${PILLARS[p].label.toLowerCase()} habits yet. Add one small ${PILLARS[p].label.toLowerCase()} action to round out your growth.`,
      why: "A best-self system covers every pillar — this one's a blind spot right now.",
      tag: "gap"
    });
  });

  // ---- 2. Streaks that just broke (were >0, missed today after being completed before) ----
  const broke = active.filter(h => (h.longestStreak || 0) >= 2 && (h.currentStreak || 0) === 0 && log.entries[h.id] !== true);
  if (broke.length) {
    const h = broke[0];
    recs.push({
      pillar: h.pillar,
      weight: 96,
      text: `"${h.name}" lost its streak. Don't spiral — just do it once today and start the chain again.`,
      why: "One reset day doesn't erase your progress. Quitting does.",
      tag: "recover"
    });
  }

  // ---- 3. Energy-reactive ----
  if (log.mood && log.mood <= 2) {
    recs.push({
      pillar: "physical",
      weight: 92,
      text: "Energy's low today. Don't force a hero effort — protect the basics: water, a short walk, and an early night. Momentum over intensity.",
      why: "Discipline on low days means showing up small, not burning out.",
      tag: "energy"
    });
  } else if (log.mood && log.mood >= 4) {
    recs.push({
      pillar: "academic",
      weight: 88,
      text: "High energy today — spend it on your hardest goal work. Do a long, uninterrupted Python or project block while you've got the fuel.",
      why: "Your best days should push your biggest goal forward.",
      tag: "energy"
    });
  }

  // ---- 4. Momentum ----
  const best = active.reduce((m, h) => Math.max(m, h.currentStreak || 0), 0);
  if (best >= 5) {
    recs.push({
      pillar: "mental",
      weight: 54,
      text: `You're on a ${best}-day streak on your strongest habit. Momentum is real — consider promoting your "Study Python & data science" bonus habit to non-negotiable.`,
      why: "When a base is solid, that's the moment to raise the bar.",
      tag: "level-up"
    });
  }

  // ---- 4b. Finance-reactive (reads this month's real numbers) ----
  if (fin) {
    const fs = financeSummary(fin, tk);
    const cur = fin.currency || "$";
    if (fs.status === "overspending") {
      recs.push({
        pillar: "financial",
        weight: 94,
        text: `You're spending more than you're earning this month (net ${fs.net < 0 ? "-" : ""}${fmtMoney(fs.net, cur)}). Pick one expense category to cut this week before it compounds.`,
        why: "Negative cash flow is the fastest way to stall your other goals.",
        tag: "gap"
      });
    } else if (fs.status === "saving") {
      recs.push({
        pillar: "financial",
        weight: 52,
        text: `Strong month — you're saving. Consider moving this month's surplus toward "${fin.savingsGoalName}" so it's not spent by accident.`,
        why: "Surplus that isn't allocated tends to disappear.",
        tag: "level-up"
      });
    }
    if (fs.overBudget.length) {
      const c = fs.overBudget[0];
      recs.push({
        pillar: "financial",
        weight: 78,
        text: `You've gone over your ${c.label.toLowerCase()} budget (${fmtMoney(c.spent, cur)} of ${fmtMoney(c.budget, cur)}). Ease off that category for the rest of the month.`,
        why: "Budgets only work if you course-correct when you cross them.",
        tag: "recover"
      });
    }
    if (fs.status === "empty") {
      recs.push({
        pillar: "financial",
        weight: 46,
        text: "You haven't logged any money yet this month. Start by recording today's spending — awareness is step one of wealth.",
        why: "You can't manage cash flow you can't see.",
        tag: "daily"
      });
    }
  }

  // ---- 4c. Time-of-day reactive (how the day is going, right now) ----
  const mandToday = active.filter(h => h.mandatory);
  const doneMand = mandToday.filter(h => log.entries[h.id] === true).length;
  const remaining = mandToday.length - doneMand;
  if (!log.closedOut && mandToday.length > 0) {
    if (hour >= 20 && remaining > 0) {
      recs.push({
        pillar: "mental",
        weight: 86,
        text: `It's late and you've still got ${remaining} non-negotiable${remaining > 1 ? "s" : ""} left. Knock out the quickest one now before the day closes on you.`,
        why: "Streaks are protected in the last hour, not the first.",
        tag: "energy"
      });
    } else if (hour >= 12 && hour < 17 && doneMand === 0) {
      recs.push({
        pillar: "physical",
        weight: 70,
        text: "Half the day's gone and nothing's checked yet. Do the single easiest non-negotiable right now to break the inertia.",
        why: "One completed action changes the momentum of the whole day.",
        tag: "energy"
      });
    } else if (hour < 11 && doneMand === 0) {
      recs.push({
        pillar: "academic",
        weight: 58,
        text: "Fresh day. Front-load your hardest goal work — a Python or project block — while your focus is highest.",
        why: "Willpower is a morning resource; spend it on what matters most.",
        tag: "daily"
      });
    }
  }

  // ---- 5. Fill the rest from the static bank, biased toward the goal ----
  const staticRules = RULES.filter(r => !r.dynamic && r.text);
  // prioritize academic + interest (goal-aligned), then rotate others daily
  const goalRules = staticRules.filter(r => r.pillar === "academic" || r.pillar === "interest");
  const otherRules = staticRules.filter(r => r.pillar !== "academic" && r.pillar !== "interest");
  const chosen = [...pick(goalRules, seed, 2), ...pick(otherRules, seed + 7, 3)];
  chosen.forEach(r => recs.push({
    ...r,
    tag: "daily"
  }));

  // sort by weight, dedupe by text, cap
  const seen = new Set();
  return recs.sort((a, b) => b.weight - a.weight).filter(r => seen.has(r.text) ? false : (seen.add(r.text), true)).slice(0, 6);
}

/* ------------------------------------------------------------------ */
/*  Finance model + engine                                            */
/* ------------------------------------------------------------------ */
const DEFAULT_CATEGORIES = [{
  id: "food",
  label: "Food & groceries",
  budget: 0
}, {
  id: "transport",
  label: "Transport",
  budget: 0
}, {
  id: "housing",
  label: "Housing & bills",
  budget: 0
}, {
  id: "education",
  label: "Education & books",
  budget: 0
}, {
  id: "fun",
  label: "Fun & eating out",
  budget: 0
}, {
  id: "other",
  label: "Other",
  budget: 0
}];
const defaultFinance = () => ({
  currency: "$",
  savingsGoalName: "Emergency fund",
  savingsGoalTarget: 0,
  savingsSaved: 0,
  categories: DEFAULT_CATEGORIES.map(c => ({
    ...c
  })),
  tx: [] // { id, kind: 'income'|'expense', amount, category, note, date }
});
const monthKeyOf = k => k.slice(0, 7); // YYYY-MM
const fmtMoney = (n, cur) => {
  const v = Math.abs(Number(n) || 0);
  const s = v.toLocaleString(undefined, {
    minimumFractionDigits: v % 1 ? 2 : 0,
    maximumFractionDigits: 2
  });
  return `${cur}${s}`;
};
function financeSummary(fin, tk) {
  const month = monthKeyOf(tk);
  const monthTx = fin.tx.filter(t => monthKeyOf(t.date) === month);
  const income = monthTx.filter(t => t.kind === "income").reduce((a, t) => a + (Number(t.amount) || 0), 0);
  const expense = monthTx.filter(t => t.kind === "expense").reduce((a, t) => a + (Number(t.amount) || 0), 0);
  const net = income - expense;

  // per-category spend this month
  const spendByCat = {};
  monthTx.filter(t => t.kind === "expense").forEach(t => {
    spendByCat[t.category] = (spendByCat[t.category] || 0) + (Number(t.amount) || 0);
  });

  // status flag
  let status = "balanced";
  if (income > 0) {
    const rate = net / income;
    if (net < 0) status = "overspending";else if (rate >= 0.2) status = "saving";else status = "balanced";
  } else if (expense > 0) {
    status = "overspending"; // spending with no logged income
  } else {
    status = "empty";
  }

  // any category over budget
  const overBudget = fin.categories.filter(c => (c.budget || 0) > 0 && (spendByCat[c.id] || 0) > c.budget).map(c => ({
    ...c,
    spent: spendByCat[c.id] || 0
  }));
  return {
    month,
    income,
    expense,
    net,
    spendByCat,
    status,
    overBudget
  };
}

/* ------------------------------------------------------------------ */
/*  Small UI pieces                                                   */
/* ------------------------------------------------------------------ */
function Ring({
  streak,
  size = 46
}) {
  const cap = 30;
  const pct = Math.min((streak || 0) / cap, 1);
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0",
    style: {
      width: size,
      height: size
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    className: "-rotate-90"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: "#27272a",
    strokeWidth: "4"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: streak > 0 ? "#f59e0b" : "#3f3f46",
    strokeWidth: "4",
    strokeLinecap: "round",
    strokeDasharray: c,
    strokeDashoffset: c - pct * c,
    style: {
      transition: "stroke-dashoffset .4s ease"
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: `text-sm font-bold ${streak > 0 ? "text-amber-400" : "text-zinc-600"}`
  }, streak || 0)));
}
const TypeBadge = ({
  type
}) => /*#__PURE__*/React.createElement("span", {
  className: `text-[10px] px-1.5 py-0.5 rounded-full font-medium ${type === "break" ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"}`
}, type === "break" ? "break" : "build");

/* ------------------------------------------------------------------ */
/*  Main app                                                          */
/* ------------------------------------------------------------------ */
function Ascend() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("today");
  const [config, setConfig] = useState(null);
  const [habits, setHabits] = useState([]);
  const [log, setLog] = useState(null);
  const [fin, setFin] = useState(null);
  const tk = todayKey();

  /* ---- initial load ---- */
  useEffect(() => {
    let done = false;

    // Hard safety net: if loading hasn't finished in 5s, show the app anyway.
    const failsafe = setTimeout(() => {
      if (!done) {
        done = true;
        setConfig(c => c || seedConfig());
        setHabits(h => h && h.length ? h : seedHabits());
        setLog(l => l || {
          date: tk,
          entries: {},
          reflection: "",
          mood: null,
          closedOut: false,
          restDay: false,
          snapshot: null
        });
        setFin(f => f || defaultFinance());
        setReady(true);
      }
    }, 5000);
    (async () => {
      try {
        let cfg = await load("config", null);
        let hbs = await load("habits", null);
        if (!cfg || cfg.seedVersion !== SEED_VERSION) {
          const fresh = seedConfig();
          if (cfg) {
            fresh.dayStreak = cfg.dayStreak || 0;
            fresh.lastClosedDate = cfg.lastClosedDate || null;
            fresh.lastRestWeek = cfg.lastRestWeek || null;
          }
          cfg = fresh;
          hbs = seedHabits();
          save("config", cfg);
          save("habits", hbs);
        } else if (!hbs) {
          hbs = seedHabits();
          save("habits", hbs);
        }
        let lg = await load(`log:${tk}`, null);
        if (!lg) lg = {
          date: tk,
          entries: {},
          reflection: "",
          mood: null,
          closedOut: false,
          restDay: false,
          snapshot: null
        };
        let fn = await load("finance", null);
        if (!fn) {
          fn = defaultFinance();
          save("finance", fn);
        }
        if (!done) {
          done = true;
          clearTimeout(failsafe);
          setConfig(cfg);
          setHabits(hbs);
          setLog(lg);
          setFin(fn);
          setReady(true);
        }
      } catch (e) {
        // Absolute last resort: never leave the user on the splash.
        if (!done) {
          done = true;
          clearTimeout(failsafe);
          setConfig(seedConfig());
          setHabits(seedHabits());
          setLog({
            date: tk,
            entries: {},
            reflection: "",
            mood: null,
            closedOut: false,
            restDay: false,
            snapshot: null
          });
          setFin(defaultFinance());
          setReady(true);
        }
      }
    })();
    return () => clearTimeout(failsafe);
  }, [tk]);
  const persistLog = useCallback(next => {
    setLog(next);
    save(`log:${tk}`, next);
  }, [tk]);
  const persistHabits = useCallback(next => {
    setHabits(next);
    save("habits", next);
  }, []);
  const persistConfig = useCallback(next => {
    setConfig(next);
    save("config", next);
  }, []);
  const persistFinance = useCallback(next => {
    setFin(next);
    save("finance", next);
  }, []);
  if (!ready || !config || !log || !fin) {
    return /*#__PURE__*/React.createElement("div", {
      className: "min-h-screen bg-zinc-950 flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-amber-500 animate-pulse text-sm tracking-widest"
    }, "ASCEND"));
  }
  const activeHabits = habits.filter(h => h.active);
  const mandatory = activeHabits.filter(h => h.mandatory);
  const optional = activeHabits.filter(h => !h.mandatory);
  const pendingMandatory = mandatory.filter(h => log.entries[h.id] !== true);
  const hasReflection = log.reflection.trim().length > 0;
  const canClose = pendingMandatory.length === 0 && hasReflection;
  const restAvailable = config.lastRestWeek !== weekKeyOf(tk);
  const toggleEntry = id => {
    if (log.closedOut) return;
    persistLog({
      ...log,
      entries: {
        ...log.entries,
        [id]: !log.entries[id]
      }
    });
  };
  const snapshot = () => ({
    habits: JSON.parse(JSON.stringify(habits)),
    dayStreak: config.dayStreak,
    lastClosedDate: config.lastClosedDate,
    lastRestWeek: config.lastRestWeek
  });
  const closeDay = mode => {
    if (!hasReflection) return;
    if (mode === "complete" && pendingMandatory.length > 0) return;
    if (mode === "rest" && !restAvailable) return;
    const snap = snapshot();
    const newHabits = updateStreaks(habits, log.entries, tk, mode);
    const cfg = {
      ...config
    };
    if (mode === "complete") {
      if (cfg.lastClosedDate === yesterdayKey(tk)) cfg.dayStreak = (cfg.dayStreak || 0) + 1;else if (cfg.lastClosedDate !== tk) cfg.dayStreak = 1;
      cfg.lastClosedDate = tk;
    } else {
      if ((cfg.dayStreak || 0) > 0) cfg.lastClosedDate = tk; // preserve day-streak on rest
      cfg.lastRestWeek = weekKeyOf(tk);
    }
    persistHabits(newHabits);
    persistConfig(cfg);
    persistLog({
      ...log,
      closedOut: true,
      restDay: mode === "rest",
      snapshot: snap
    });
  };
  const undoClose = () => {
    const snap = log.snapshot;
    if (snap) {
      persistHabits(snap.habits);
      persistConfig({
        ...config,
        dayStreak: snap.dayStreak,
        lastClosedDate: snap.lastClosedDate,
        lastRestWeek: snap.lastRestWeek
      });
    }
    persistLog({
      ...log,
      closedOut: false,
      restDay: false,
      snapshot: null
    });
  };
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return {
      t: "Good morning",
      Icon: Sunrise
    };
    if (h < 18) return {
      t: "Good afternoon",
      Icon: Sun
    };
    return {
      t: "Good evening",
      Icon: Moon
    };
  })();
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen bg-zinc-950 text-zinc-100 pb-24"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-xl mx-auto px-4"
  }, /*#__PURE__*/React.createElement("header", {
    className: "sticky top-0 z-10 bg-zinc-950/90 backdrop-blur border-b border-zinc-800/70 -mx-4 px-4 py-3 flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(TrendingUp, {
    size: 16,
    className: "text-zinc-950"
  })), /*#__PURE__*/React.createElement("span", {
    className: "font-bold tracking-widest text-sm"
  }, "ASCEND")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1"
  }, /*#__PURE__*/React.createElement(Flame, {
    size: 15,
    className: config.dayStreak > 0 ? "text-amber-400" : "text-zinc-600"
  }), /*#__PURE__*/React.createElement("span", {
    className: `text-sm font-bold ${config.dayStreak > 0 ? "text-amber-400" : "text-zinc-500"}`
  }, config.dayStreak || 0), /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] text-zinc-500"
  }, "day", config.dayStreak === 1 ? "" : "s"))), view === "today" && /*#__PURE__*/React.createElement(TodayView, {
    greeting: greeting,
    config: config,
    tk: tk,
    log: log,
    mandatory: mandatory,
    optional: optional,
    pendingMandatory: pendingMandatory,
    hasReflection: hasReflection,
    canClose: canClose,
    restAvailable: restAvailable,
    toggleEntry: toggleEntry,
    persistLog: persistLog,
    closeDay: closeDay,
    undoClose: undoClose
  }), view === "habits" && /*#__PURE__*/React.createElement(HabitsView, {
    habits: habits,
    persistHabits: persistHabits
  }), view === "vision" && /*#__PURE__*/React.createElement(VisionView, {
    config: config,
    persistConfig: persistConfig,
    habits: activeHabits
  }), view === "history" && /*#__PURE__*/React.createElement(HistoryView, {
    tk: tk
  }), view === "coach" && /*#__PURE__*/React.createElement(CoachView, {
    config: config,
    habits: habits,
    log: log,
    tk: tk,
    fin: fin
  }), view === "finance" && /*#__PURE__*/React.createElement(FinanceView, {
    fin: fin,
    persistFinance: persistFinance,
    tk: tk
  })), /*#__PURE__*/React.createElement("nav", {
    className: "fixed bottom-0 inset-x-0 bg-zinc-900/95 backdrop-blur border-t border-zinc-800"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-w-xl mx-auto grid grid-cols-6"
  }, [{
    id: "today",
    label: "Today",
    Icon: Home
  }, {
    id: "coach",
    label: "Coach",
    Icon: Compass
  }, {
    id: "finance",
    label: "Money",
    Icon: Wallet
  }, {
    id: "habits",
    label: "Habits",
    Icon: ListChecks
  }, {
    id: "vision",
    label: "Vision",
    Icon: Target
  }, {
    id: "history",
    label: "History",
    Icon: CalendarDays
  }].map(({
    id,
    label,
    Icon
  }) => /*#__PURE__*/React.createElement("button", {
    key: id,
    onClick: () => setView(id),
    className: `py-3 flex flex-col items-center gap-1 transition-colors ${view === id ? "text-amber-400" : "text-zinc-500 hover:text-zinc-300"}`
  }, /*#__PURE__*/React.createElement(Icon, {
    size: 18
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] font-medium"
  }, label))))));
}

/* ------------------------------------------------------------------ */
/*  Streak widget (glanceable, home of the Today view)                */
/* ------------------------------------------------------------------ */
function StreakWidget({
  config,
  habits,
  log
}) {
  const mand = habits.filter(h => h.active && h.mandatory);
  const doneToday = mand.filter(h => log.entries[h.id] === true).length;
  const best = habits.filter(h => h.active).reduce((m, h) => Math.max(m, h.currentStreak || 0), 0);
  const ds = config.dayStreak || 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-zinc-900 to-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(Flame, {
    size: 28,
    className: ds > 0 ? "text-amber-400" : "text-zinc-600"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline gap-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: `text-4xl font-bold leading-none ${ds > 0 ? "text-amber-400" : "text-zinc-500"}`
  }, ds), /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-zinc-400"
  }, "day", ds === 1 ? "" : "s")), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-zinc-500 mt-1"
  }, "current streak"))), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-2xl font-bold text-zinc-200"
  }, doneToday, /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-600 text-lg"
  }, "/", mand.length)), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-zinc-500"
  }, "today"))), /*#__PURE__*/React.createElement("div", {
    className: "mt-4 flex gap-1.5"
  }, mand.map(h => {
    const done = log.entries[h.id] === true;
    return /*#__PURE__*/React.createElement("div", {
      key: h.id,
      title: h.name,
      className: `h-2 flex-1 rounded-full transition-colors ${done ? "bg-emerald-500" : log.closedOut ? "bg-rose-500/40" : "bg-zinc-700"}`
    });
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex items-center justify-between text-xs"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-500"
  }, "Best streak ", /*#__PURE__*/React.createElement("span", {
    className: "text-amber-400 font-semibold"
  }, best, "🔥")), /*#__PURE__*/React.createElement("span", {
    className: log.closedOut ? "text-emerald-400" : "text-zinc-500"
  }, log.closedOut ? log.restDay ? "Rest day ✓" : "Day closed ✓" : `${mand.length - doneToday} left to close`)));
}

/* ------------------------------------------------------------------ */
/*  Today                                                             */
/* ------------------------------------------------------------------ */
function TodayView({
  greeting,
  config,
  tk,
  log,
  mandatory,
  optional,
  pendingMandatory,
  hasReflection,
  canClose,
  restAvailable,
  toggleEntry,
  persistLog,
  closeDay,
  undoClose
}) {
  const {
    t,
    Icon
  } = greeting;
  const HabitRow = ({
    h
  }) => {
    const done = log.entries[h.id] === true;
    const p = PILLARS[h.pillar] || {};
    return /*#__PURE__*/React.createElement("button", {
      onClick: () => toggleEntry(h.id),
      disabled: log.closedOut,
      className: `w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${done ? "bg-zinc-800/40 border-zinc-700" : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"} ${log.closedOut ? "opacity-80 cursor-default" : ""}`
    }, /*#__PURE__*/React.createElement(Ring, {
      streak: h.currentStreak
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: `font-medium truncate ${done ? "text-zinc-400 line-through" : "text-zinc-100"}`
    }, h.name), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mt-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-1.5 h-1.5 rounded-full ${p.dot || "bg-zinc-600"}`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-zinc-500"
    }, p.label || "—"), /*#__PURE__*/React.createElement(TypeBadge, {
      type: h.type
    }))), /*#__PURE__*/React.createElement("div", {
      className: `w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 ${done ? "bg-emerald-500 border-emerald-500" : "border-zinc-600"}`
    }, done ? /*#__PURE__*/React.createElement(Check, {
      size: 16,
      className: "text-zinc-950",
      strokeWidth: 3
    }) : null));
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-6"
  }, /*#__PURE__*/React.createElement(StreakWidget, {
    config: config,
    habits: [...mandatory, ...optional],
    log: log
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 text-zinc-500 text-sm"
  }, /*#__PURE__*/React.createElement(Icon, {
    size: 16
  }), " ", t, " · ", prettyDate(tk)), /*#__PURE__*/React.createElement("p", {
    className: "mt-2 text-lg font-semibold leading-snug text-zinc-100"
  }, config.identity), /*#__PURE__*/React.createElement("p", {
    className: "mt-1 text-sm text-zinc-500 flex items-start gap-1.5"
  }, /*#__PURE__*/React.createElement(Sparkles, {
    size: 14,
    className: "mt-0.5 text-amber-500/70 shrink-0"
  }), " ", config.northStar)), config.seeded && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Pencil, {
    size: 13,
    className: "text-amber-500"
  }), "These are starter habits — open ", /*#__PURE__*/React.createElement("span", {
    className: "text-amber-400 font-medium"
  }, "Habits"), " to make them yours."), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-2"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Non-negotiables"), /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-zinc-500"
  }, mandatory.length - pendingMandatory.length, "/", mandatory.length)), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, mandatory.length ? mandatory.map(h => /*#__PURE__*/React.createElement(HabitRow, {
    key: h.id,
    h: h
  })) : /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-zinc-600 py-3"
  }, "No mandatory habits yet. Add some in Habits."))), optional.length > 0 && /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-2"
  }, "Bonus"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, optional.map(h => /*#__PURE__*/React.createElement(HabitRow, {
    key: h.id,
    h: h
  })))), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-2"
  }, "Energy today"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, [1, 2, 3, 4, 5].map(m => /*#__PURE__*/React.createElement("button", {
    key: m,
    disabled: log.closedOut,
    onClick: () => persistLog({
      ...log,
      mood: m
    }),
    className: `flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${log.mood === m ? "bg-amber-500 border-amber-500 text-zinc-950" : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"} ${log.closedOut ? "opacity-80" : ""}`
  }, m)))), /*#__PURE__*/React.createElement("section", {
    className: "pt-1"
  }, log.closedOut ? /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 text-emerald-400 font-semibold"
  }, log.restDay ? /*#__PURE__*/React.createElement(Lock, {
    size: 18
  }) : /*#__PURE__*/React.createElement(Award, {
    size: 18
  }), log.restDay ? "Rest day logged" : "Day complete"), /*#__PURE__*/React.createElement("p", {
    className: "mt-2 text-sm text-zinc-300 whitespace-pre-wrap"
  }, log.reflection), /*#__PURE__*/React.createElement("button", {
    onClick: undoClose,
    className: "mt-3 text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1"
  }, /*#__PURE__*/React.createElement(RotateCcw, {
    size: 12
  }), " Undo")) : /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "End-of-day reflection"), /*#__PURE__*/React.createElement("textarea", {
    value: log.reflection,
    onChange: e => persistLog({
      ...log,
      reflection: e.target.value
    }),
    placeholder: "What did you win today? Where did you fall short? What's tomorrow's first move?",
    rows: 3,
    className: "mt-2 w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500 resize-none"
  }), !canClose && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 space-y-1"
  }, pendingMandatory.length > 0 && /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-zinc-500 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Circle, {
    size: 11,
    className: "text-rose-400"
  }), pendingMandatory.length, " non-negotiable", pendingMandatory.length > 1 ? "s" : "", " remaining"), !hasReflection && /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-zinc-500 flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement(Circle, {
    size: 11,
    className: "text-rose-400"
  }), " Write your reflection")), /*#__PURE__*/React.createElement("button", {
    onClick: () => closeDay("complete"),
    disabled: !canClose,
    className: `mt-3 w-full py-3 rounded-xl font-bold transition-all ${canClose ? "bg-amber-500 text-zinc-950 hover:bg-amber-400" : "bg-zinc-800 text-zinc-600 cursor-not-allowed"}`
  }, "Close out the day"), hasReflection && restAvailable && pendingMandatory.length > 0 && /*#__PURE__*/React.createElement("button", {
    onClick: () => closeDay("rest"),
    className: "mt-2 w-full text-xs text-zinc-500 hover:text-amber-400 flex items-center justify-center gap-1.5 py-1"
  }, /*#__PURE__*/React.createElement(Lock, {
    size: 12
  }), " Take a rest day — protects streaks · 1 per week"))));
}

/* ------------------------------------------------------------------ */
/*  Habits                                                            */
/* ------------------------------------------------------------------ */
function HabitsView({
  habits,
  persistHabits
}) {
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [draft, setDraft] = useState({
    name: "",
    type: "build",
    pillar: "physical",
    mandatory: true
  });
  const startAdd = () => {
    setDraft({
      name: "",
      type: "build",
      pillar: "physical",
      mandatory: true
    });
    setAdding(true);
    setEditId(null);
  };
  const commitAdd = () => {
    if (!draft.name.trim()) return;
    persistHabits([...habits, {
      id: uid(),
      ...draft,
      name: draft.name.trim(),
      active: true,
      currentStreak: 0,
      longestStreak: 0,
      lastCloseDate: null
    }]);
    setAdding(false);
  };
  const patch = (id, p) => persistHabits(habits.map(h => h.id === id ? {
    ...h,
    ...p
  } : h));
  const remove = id => persistHabits(habits.filter(h => h.id !== id));
  const Field = () => /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-amber-500/30 bg-zinc-900 p-3 space-y-3"
  }, /*#__PURE__*/React.createElement("input", {
    autoFocus: true,
    value: draft.name,
    onChange: e => setDraft({
      ...draft,
      name: e.target.value
    }),
    placeholder: "Habit name…",
    className: "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, ["build", "break"].map(t => /*#__PURE__*/React.createElement("button", {
    key: t,
    onClick: () => setDraft({
      ...draft,
      type: t
    }),
    className: `flex-1 py-1.5 rounded-lg text-xs font-semibold border ${draft.type === t ? "bg-amber-500 border-amber-500 text-zinc-950" : "bg-zinc-800 border-zinc-700 text-zinc-400"}`
  }, t === "build" ? "Build good" : "Break bad"))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, PILLAR_KEYS.map(k => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setDraft({
      ...draft,
      pillar: k
    }),
    className: `px-2.5 py-1 rounded-full text-[11px] border flex items-center gap-1 ${draft.pillar === k ? "border-zinc-500 bg-zinc-800 text-zinc-100" : "border-zinc-800 text-zinc-500"}`
  }, /*#__PURE__*/React.createElement("span", {
    className: `w-1.5 h-1.5 rounded-full ${PILLARS[k].dot}`
  }), PILLARS[k].label))), /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-2 text-sm text-zinc-300"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: draft.mandatory,
    onChange: e => setDraft({
      ...draft,
      mandatory: e.target.checked
    }),
    className: "accent-amber-500 w-4 h-4"
  }), "Non-negotiable (required to close the day)"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: commitAdd,
    className: "flex-1 bg-amber-500 text-zinc-950 rounded-lg py-2 text-sm font-bold"
  }, "Save"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setAdding(false),
    className: "px-4 bg-zinc-800 text-zinc-300 rounded-lg py-2 text-sm"
  }, "Cancel")));
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-xl font-bold"
  }, "Habits"), !adding && /*#__PURE__*/React.createElement("button", {
    onClick: startAdd,
    className: "flex items-center gap-1 bg-amber-500 text-zinc-950 rounded-full px-3 py-1.5 text-sm font-semibold"
  }, /*#__PURE__*/React.createElement(Plus, {
    size: 16
  }), " New")), adding && /*#__PURE__*/React.createElement(Field, null), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, habits.map(h => {
    const p = PILLARS[h.pillar] || {};
    if (editId === h.id) {
      return /*#__PURE__*/React.createElement("div", {
        key: h.id,
        className: "rounded-xl border border-zinc-700 bg-zinc-900 p-3 flex gap-2"
      }, /*#__PURE__*/React.createElement("input", {
        value: h.name,
        onChange: e => patch(h.id, {
          name: e.target.value
        }),
        className: "flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-amber-500"
      }), /*#__PURE__*/React.createElement("button", {
        onClick: () => setEditId(null),
        className: "px-3 bg-amber-500 text-zinc-950 rounded-lg text-sm font-semibold"
      }, "Done"));
    }
    return /*#__PURE__*/React.createElement("div", {
      key: h.id,
      className: `rounded-xl border p-3 flex items-center gap-3 ${h.active ? "bg-zinc-900 border-zinc-800" : "bg-zinc-900/40 border-zinc-800/50 opacity-60"}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-medium truncate flex items-center gap-2"
    }, h.name, h.mandatory && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded-full"
    }, "req")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mt-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-1.5 h-1.5 rounded-full ${p.dot}`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-zinc-500"
    }, p.label), /*#__PURE__*/React.createElement(TypeBadge, {
      type: h.type
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-zinc-600"
    }, "· best ", h.longestStreak || 0, "🔥"))), /*#__PURE__*/React.createElement("button", {
      onClick: () => patch(h.id, {
        mandatory: !h.mandatory
      }),
      title: "Toggle required",
      className: `text-[10px] px-2 py-1 rounded-lg border ${h.mandatory ? "border-amber-500/40 text-amber-400" : "border-zinc-700 text-zinc-500"}`
    }, h.mandatory ? "Req" : "Opt"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setEditId(h.id),
      className: "text-zinc-500 hover:text-zinc-200 p-1"
    }, /*#__PURE__*/React.createElement(Pencil, {
      size: 15
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => remove(h.id),
      className: "text-zinc-600 hover:text-rose-400 p-1"
    }, /*#__PURE__*/React.createElement(Trash2, {
      size: 15
    })));
  })));
}

/* ------------------------------------------------------------------ */
/*  Vision                                                            */
/* ------------------------------------------------------------------ */
function VisionView({
  config,
  persistConfig,
  habits
}) {
  const [c, setC] = useState(config);
  useEffect(() => setC(config), [config]);
  const commit = () => persistConfig({
    ...c,
    seeded: false,
    goalTarget: Number(c.goalTarget) || 100,
    goalCurrent: Number(c.goalCurrent) || 0
  });
  const pct = Math.min(100, Math.round((Number(c.goalCurrent) || 0) / (Number(c.goalTarget) || 1) * 100));
  const pillarCounts = PILLAR_KEYS.map(k => ({
    k,
    n: habits.filter(h => h.pillar === k).length
  }));
  const Input = ({
    label,
    val,
    onChange,
    area,
    type = "text"
  }) => /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, label), area ? /*#__PURE__*/React.createElement("textarea", {
    value: val,
    onChange: onChange,
    rows: 2,
    className: "mt-1.5 w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 resize-none"
  }) : /*#__PURE__*/React.createElement("input", {
    type: type,
    value: val,
    onChange: onChange,
    className: "mt-1.5 w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
  }));
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-5"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-xl font-bold"
  }, "Vision"), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-4"
  }, /*#__PURE__*/React.createElement(Input, {
    label: "Identity — who you're becoming",
    val: c.identity,
    area: true,
    onChange: e => setC({
      ...c,
      identity: e.target.value
    })
  }), /*#__PURE__*/React.createElement(Input, {
    label: "North star",
    val: c.northStar,
    area: true,
    onChange: e => setC({
      ...c,
      northStar: e.target.value
    })
  })), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-4"
  }, /*#__PURE__*/React.createElement(Input, {
    label: "#1 goal right now",
    val: c.goalTitle,
    onChange: e => setC({
      ...c,
      goalTitle: e.target.value
    })
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement(Input, {
    label: "Current",
    val: c.goalCurrent,
    type: "number",
    onChange: e => setC({
      ...c,
      goalCurrent: e.target.value
    })
  }), /*#__PURE__*/React.createElement(Input, {
    label: "Target",
    val: c.goalTarget,
    type: "number",
    onChange: e => setC({
      ...c,
      goalTarget: e.target.value
    })
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between text-xs text-zinc-500 mb-1"
  }, /*#__PURE__*/React.createElement("span", null, "Progress"), /*#__PURE__*/React.createElement("span", {
    className: "text-amber-400 font-semibold"
  }, pct, "%")), /*#__PURE__*/React.createElement("div", {
    className: "h-2.5 bg-zinc-800 rounded-full overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full bg-amber-500 rounded-full transition-all",
    style: {
      width: `${pct}%`
    }
  })))), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-3"
  }, "Pillar balance"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, pillarCounts.map(({
    k,
    n
  }) => /*#__PURE__*/React.createElement("div", {
    key: k,
    className: "flex items-center gap-2 text-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: `w-2 h-2 rounded-full ${PILLARS[k].dot} ${n === 0 ? "opacity-30" : ""}`
  }), /*#__PURE__*/React.createElement("span", {
    className: n === 0 ? "text-zinc-600" : "text-zinc-300"
  }, PILLARS[k].label), /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-600 text-xs ml-auto"
  }, n))))), /*#__PURE__*/React.createElement("button", {
    onClick: commit,
    className: "w-full bg-amber-500 text-zinc-950 rounded-xl py-3 font-bold hover:bg-amber-400"
  }, "Save vision"));
}

/* ------------------------------------------------------------------ */
/*  History                                                           */
/* ------------------------------------------------------------------ */
function HistoryView({
  tk
}) {
  const [logs, setLogs] = useState(null);
  useEffect(() => {
    (async () => {
      let keys = await listKeys("log:");
      const items = [];
      for (const k of keys) {
        const l = await load(k, null);
        if (l && l.closedOut) items.push(l);
      }
      items.sort((a, b) => a.date < b.date ? 1 : -1);
      setLogs(items);
    })();
  }, [tk]);
  if (logs === null) return /*#__PURE__*/React.createElement("div", {
    className: "pt-8 text-center text-zinc-600 text-sm"
  }, "Loading…");
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-4"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-xl font-bold"
  }, "History"), logs.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-zinc-600 pt-4"
  }, "No completed days yet. Close out today to start your record.") : /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, logs.map(l => /*#__PURE__*/React.createElement("div", {
    key: l.date,
    className: "rounded-xl border border-zinc-800 bg-zinc-900 p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-semibold"
  }, prettyDate(l.date)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, l.mood && /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] text-zinc-500"
  }, "energy ", l.mood, "/5"), l.restDay ? /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] bg-zinc-700/50 text-zinc-400 px-2 py-0.5 rounded-full"
  }, "rest") : /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full"
  }, "done"))), l.reflection && /*#__PURE__*/React.createElement("p", {
    className: "mt-2 text-sm text-zinc-400 whitespace-pre-wrap"
  }, l.reflection)))));
}

/* ------------------------------------------------------------------ */
/*  Coach — the recommendation engine                                 */
/* ------------------------------------------------------------------ */
const TAG_STYLE = {
  gap: {
    label: "Blind spot",
    cls: "bg-rose-500/15 text-rose-400"
  },
  recover: {
    label: "Recover",
    cls: "bg-amber-500/15 text-amber-400"
  },
  energy: {
    label: "Energy",
    cls: "bg-sky-500/15 text-sky-400"
  },
  "level-up": {
    label: "Level up",
    cls: "bg-emerald-500/15 text-emerald-400"
  },
  daily: {
    label: "Focus",
    cls: "bg-zinc-700/50 text-zinc-400"
  }
};
function CoachView({
  config,
  habits,
  log,
  tk,
  fin
}) {
  const [refresh, setRefresh] = useState(0);
  const recs = buildRecommendations(config, habits, log, tk, fin, undefined, refresh);
  const active = habits.filter(h => h.active);
  const doneToday = active.filter(h => h.mandatory && log.entries[h.id] === true).length;
  const totalMand = active.filter(h => h.mandatory).length;
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Compass, {
    size: 22,
    className: "text-amber-400"
  }), /*#__PURE__*/React.createElement("h1", {
    className: "text-xl font-bold"
  }, "Coach")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setRefresh(r => r + 1),
    className: "flex items-center gap-1 text-xs text-zinc-400 hover:text-amber-400 bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5"
  }, /*#__PURE__*/React.createElement(RefreshCw, {
    size: 13
  }), " Shuffle")), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-zinc-500 -mt-1"
  }, "Tuned to your goal — Python, data science, and building your company. These react to what you've logged today."), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-3"
  }, "What I'm seeing"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2 text-sm text-zinc-300"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Zap, {
    size: 15,
    className: "text-amber-400 shrink-0"
  }), log.mood ? `Energy ${log.mood}/5 today.` : "You haven't logged energy yet today.", " ", totalMand > 0 && `${doneToday}/${totalMand} non-negotiables done.`), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Flame, {
    size: 15,
    className: config.dayStreak > 0 ? "text-amber-400 shrink-0" : "text-zinc-600 shrink-0"
  }), config.dayStreak > 0 ? `${config.dayStreak}-day streak going — protect it tonight.` : "No active streak yet. Closing out today starts it."))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, recs.map((r, i) => {
    const Icon = PILLAR_ICON[r.pillar] || Lightbulb;
    const tag = TAG_STYLE[r.tag] || TAG_STYLE.daily;
    const p = PILLARS[r.pillar];
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start gap-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0"
    }, /*#__PURE__*/React.createElement(Icon, {
      size: 17,
      className: p ? p.text : "text-amber-400"
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mb-1.5 flex-wrap"
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-[10px] px-2 py-0.5 rounded-full font-medium ${tag.cls}`
    }, tag.label), p && /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-zinc-500"
    }, p.label)), /*#__PURE__*/React.createElement("p", {
      className: "text-sm text-zinc-100 leading-snug"
    }, r.text), r.why && /*#__PURE__*/React.createElement("p", {
      className: "text-xs text-zinc-500 mt-1.5 flex items-start gap-1"
    }, /*#__PURE__*/React.createElement(Sparkles, {
      size: 12,
      className: "text-amber-500/60 mt-0.5 shrink-0"
    }), r.why))));
  })), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-zinc-600 text-center pb-2"
  }, "These are prompts to act on, not commands — and any money-related suggestion is a starting point to research, not financial advice. The more you log, the sharper they get."));
}

/* ------------------------------------------------------------------ */
/*  Finance — tracker, budgets, savings goal                          */
/* ------------------------------------------------------------------ */
const STATUS_META = {
  saving: {
    label: "Saving",
    cls: "text-emerald-400",
    ring: "border-emerald-500/30 bg-emerald-500/5"
  },
  balanced: {
    label: "Balanced",
    cls: "text-amber-400",
    ring: "border-amber-500/30 bg-amber-500/5"
  },
  overspending: {
    label: "Overspending",
    cls: "text-rose-400",
    ring: "border-rose-500/30 bg-rose-500/5"
  },
  empty: {
    label: "No data yet",
    cls: "text-zinc-400",
    ring: "border-zinc-800 bg-zinc-900"
  }
};
function FinanceView({
  fin,
  persistFinance,
  tk
}) {
  const [tab, setTab] = useState("overview"); // overview | add | budgets
  const [form, setForm] = useState({
    kind: "expense",
    amount: "",
    category: "food",
    note: ""
  });
  const cur = fin.currency || "$";
  const s = financeSummary(fin, tk);
  const meta = STATUS_META[s.status] || STATUS_META.empty;
  const addTx = () => {
    const amt = Number(form.amount);
    if (!amt || amt <= 0) return;
    const tx = {
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: form.kind,
      amount: amt,
      category: form.kind === "expense" ? form.category : "income",
      note: form.note.trim(),
      date: tk
    };
    persistFinance({
      ...fin,
      tx: [tx, ...fin.tx]
    });
    setForm({
      kind: form.kind,
      amount: "",
      category: form.category,
      note: ""
    });
    setTab("overview");
  };
  const delTx = id => persistFinance({
    ...fin,
    tx: fin.tx.filter(t => t.id !== id)
  });
  const setCatBudget = (id, val) => persistFinance({
    ...fin,
    categories: fin.categories.map(c => c.id === id ? {
      ...c,
      budget: Number(val) || 0
    } : c)
  });
  const setField = patch => persistFinance({
    ...fin,
    ...patch
  });
  const savingsPct = fin.savingsGoalTarget > 0 ? Math.min(100, Math.round(fin.savingsSaved / fin.savingsGoalTarget * 100)) : 0;
  const monthTx = fin.tx.filter(t => monthKeyOf(t.date) === s.month);
  const TabBtn = ({
    id,
    label
  }) => /*#__PURE__*/React.createElement("button", {
    onClick: () => setTab(id),
    className: `flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === id ? "bg-amber-500 text-zinc-950" : "bg-zinc-900 text-zinc-400 border border-zinc-800"}`
  }, label);
  const monthLabel = dateFromKey(tk).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });
  return /*#__PURE__*/React.createElement("div", {
    className: "pt-5 space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Wallet, {
    size: 22,
    className: "text-amber-400"
  }), /*#__PURE__*/React.createElement("h1", {
    className: "text-xl font-bold"
  }, "Finance")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(TabBtn, {
    id: "overview",
    label: "Overview"
  }), /*#__PURE__*/React.createElement(TabBtn, {
    id: "add",
    label: "Add"
  }), /*#__PURE__*/React.createElement(TabBtn, {
    id: "budgets",
    label: "Budgets"
  })), tab === "overview" && /*#__PURE__*/React.createElement("div", {
    className: "space-y-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: `rounded-2xl border p-4 ${meta.ring}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, monthLabel), /*#__PURE__*/React.createElement("span", {
    className: `text-sm font-bold ${meta.cls}`
  }, meta.label)), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex items-end justify-between"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-zinc-500"
  }, "Net this month"), /*#__PURE__*/React.createElement("div", {
    className: `text-3xl font-bold ${s.net < 0 ? "text-rose-400" : s.net > 0 ? "text-emerald-400" : "text-zinc-300"}`
  }, s.net < 0 ? "-" : "", fmtMoney(s.net, cur))), /*#__PURE__*/React.createElement("div", {
    className: "text-right text-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-emerald-400"
  }, "+", fmtMoney(s.income, cur), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-600 text-xs"
  }, "in")), /*#__PURE__*/React.createElement("div", {
    className: "text-rose-400"
  }, "-", fmtMoney(s.expense, cur), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-600 text-xs"
  }, "out"))))), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0",
    style: {
      width: 72,
      height: 72
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "72",
    height: "72",
    className: "-rotate-90"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "36",
    cy: "36",
    r: "30",
    fill: "none",
    stroke: "#27272a",
    strokeWidth: "6"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "36",
    cy: "36",
    r: "30",
    fill: "none",
    stroke: "#f59e0b",
    strokeWidth: "6",
    strokeLinecap: "round",
    strokeDasharray: 2 * Math.PI * 30,
    strokeDashoffset: 2 * Math.PI * 30 * (1 - savingsPct / 100),
    style: {
      transition: "stroke-dashoffset .4s ease"
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center text-sm font-bold text-amber-400"
  }, savingsPct, "%")), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Savings goal"), /*#__PURE__*/React.createElement("input", {
    value: fin.savingsGoalName,
    onChange: e => setField({
      savingsGoalName: e.target.value
    }),
    className: "mt-1 w-full bg-transparent text-zinc-100 font-medium focus:outline-none"
  }), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 text-sm text-zinc-400"
  }, fmtMoney(fin.savingsSaved, cur), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-600"
  }, "of"), " ", fmtMoney(fin.savingsGoalTarget, cur)))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2 mt-3"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-zinc-500"
  }, "Saved so far", /*#__PURE__*/React.createElement("input", {
    type: "number",
    inputMode: "decimal",
    value: fin.savingsSaved || "",
    onChange: e => setField({
      savingsSaved: Number(e.target.value) || 0
    }),
    className: "mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
  })), /*#__PURE__*/React.createElement("label", {
    className: "text-xs text-zinc-500"
  }, "Target", /*#__PURE__*/React.createElement("input", {
    type: "number",
    inputMode: "decimal",
    value: fin.savingsGoalTarget || "",
    onChange: e => setField({
      savingsGoalTarget: Number(e.target.value) || 0
    }),
    className: "mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
  })))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase mb-2"
  }, "This month"), monthTx.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-zinc-600 py-2"
  }, "Nothing logged yet. Tap “Add” to record income or an expense.") : /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, monthTx.slice(0, 30).map(t => {
    const catLabel = t.kind === "income" ? "Income" : fin.categories.find(c => c.id === t.category)?.label || "Other";
    return /*#__PURE__*/React.createElement("div", {
      key: t.id,
      className: "flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: `w-1.5 h-8 rounded-full ${t.kind === "income" ? "bg-emerald-500" : "bg-rose-500/70"}`
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-sm text-zinc-100 truncate"
    }, t.note || catLabel), /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] text-zinc-500"
    }, catLabel, " · ", t.date.slice(5))), /*#__PURE__*/React.createElement("div", {
      className: `text-sm font-semibold ${t.kind === "income" ? "text-emerald-400" : "text-zinc-200"}`
    }, t.kind === "income" ? "+" : "-", fmtMoney(t.amount, cur)), /*#__PURE__*/React.createElement("button", {
      onClick: () => delTx(t.id),
      className: "text-zinc-600 hover:text-rose-400 p-1"
    }, /*#__PURE__*/React.createElement(Trash2, {
      size: 14
    })));
  })))), tab === "add" && /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, ["expense", "income"].map(k => /*#__PURE__*/React.createElement("button", {
    key: k,
    onClick: () => setForm({
      ...form,
      kind: k
    }),
    className: `flex-1 py-2 rounded-lg text-sm font-semibold border ${form.kind === k ? k === "income" ? "bg-emerald-500 border-emerald-500 text-zinc-950" : "bg-rose-500 border-rose-500 text-zinc-950" : "bg-zinc-800 border-zinc-700 text-zinc-400"}`
  }, k === "income" ? "Income" : "Expense"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Amount"), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5 flex items-center bg-zinc-800 border border-zinc-700 rounded-xl px-3 focus-within:border-amber-500"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-zinc-400 text-lg"
  }, cur), /*#__PURE__*/React.createElement("input", {
    autoFocus: true,
    type: "number",
    inputMode: "decimal",
    value: form.amount,
    onChange: e => setForm({
      ...form,
      amount: e.target.value
    }),
    placeholder: "0",
    className: "flex-1 bg-transparent px-2 py-2.5 text-lg text-zinc-100 focus:outline-none"
  }))), form.kind === "expense" && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Category"), /*#__PURE__*/React.createElement("div", {
    className: "mt-1.5 flex flex-wrap gap-1.5"
  }, fin.categories.map(c => /*#__PURE__*/React.createElement("button", {
    key: c.id,
    onClick: () => setForm({
      ...form,
      category: c.id
    }),
    className: `px-3 py-1.5 rounded-full text-xs border ${form.category === c.id ? "border-amber-500 bg-amber-500/10 text-amber-400" : "border-zinc-700 text-zinc-400"}`
  }, c.label)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Note (optional)"), /*#__PURE__*/React.createElement("input", {
    value: form.note,
    onChange: e => setForm({
      ...form,
      note: e.target.value
    }),
    placeholder: "e.g. groceries, freelance payment",
    className: "mt-1.5 w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
  })), /*#__PURE__*/React.createElement("button", {
    onClick: addTx,
    className: "w-full py-3 rounded-xl font-bold bg-amber-500 text-zinc-950 hover:bg-amber-400"
  }, "Add ", form.kind)), tab === "budgets" && /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Currency symbol"), /*#__PURE__*/React.createElement("input", {
    value: fin.currency,
    onChange: e => setField({
      currency: e.target.value.slice(0, 3)
    }),
    className: "mt-1.5 w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
  })), /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold tracking-wider text-zinc-500 uppercase"
  }, "Monthly budgets"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, fin.categories.map(c => {
    const spent = s.spendByCat[c.id] || 0;
    const pct = c.budget > 0 ? Math.min(100, Math.round(spent / c.budget * 100)) : 0;
    const over = c.budget > 0 && spent > c.budget;
    return /*#__PURE__*/React.createElement("div", {
      key: c.id,
      className: "rounded-xl border border-zinc-800 bg-zinc-900 p-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-sm text-zinc-200"
    }, c.label), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1 text-sm"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-zinc-500"
    }, cur), /*#__PURE__*/React.createElement("input", {
      type: "number",
      inputMode: "decimal",
      value: c.budget || "",
      placeholder: "0",
      onChange: e => setCatBudget(c.id, e.target.value),
      className: "w-20 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-sm text-right text-zinc-100 focus:outline-none focus:border-amber-500"
    }))), c.budget > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "mt-2 h-1.5 bg-zinc-800 rounded-full overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: `h-full rounded-full ${over ? "bg-rose-500" : "bg-amber-500"}`,
      style: {
        width: `${pct}%`
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "mt-1 text-[11px] flex justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: over ? "text-rose-400" : "text-zinc-500"
    }, fmtMoney(spent, cur), " spent"), /*#__PURE__*/React.createElement("span", {
      className: "text-zinc-600"
    }, over ? "over budget" : `${fmtMoney(c.budget - spent, cur)} left`))));
  }))), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-zinc-600 text-center pb-2"
  }, "Everything here stays on your device. Not financial advice — a tool to see your own money clearly."));
}
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(Ascend));