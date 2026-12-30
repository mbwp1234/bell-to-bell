"use strict";
/* Bell to Bell — the day's plan and the gradebook, one page.
   Everything shown comes from /api/state; every change is one small call that the server
   writes to the data folder. Marks are queued on the device first so nothing is lost when
   the folder or the Wi-Fi is away. */

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Plans may use <b>, <strong>, <em>. Nothing else survives.
const rich = s => esc(s).replace(/&lt;(\/?)(b|strong|em)&gt;/g, "<$1$2>");
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const desk = () => window.matchMedia("(min-width: 900px)").matches;
const DAYKEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const mins = h => { const m = String(h || "").match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
const clock = m => (Math.floor(m / 60) % 12 || 12) + ":" + String(m % 60).padStart(2, "0");
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isoOf = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const dark = () => document.documentElement.dataset.theme === "night";
const ccol = c => (Array.isArray(c && c.color) ? c.color[dark() ? 1 : 0] : (c && c.color)) || "var(--accent)";

const I = {
  today: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  week: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  grades: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="7" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="6" cy="15" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="18" cy="15" r="2"/></svg>',
  students: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  review: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  l: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  r: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  history: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5M12 7.5V12l3 2"/></svg>',
  print: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V3.5h10V8M7 17H4.5v-7.5A1.5 1.5 0 0 1 6 8h12a1.5 1.5 0 0 1 1.5 1.5V17H17"/><path d="M7 14h10v6.5H7z"/></svg>',
  inbox: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 13.5 6 4.5h12l2.5 9v6h-17z"/><path d="M3.5 13.5H9a3 3 0 0 0 6 0h5.5"/></svg>',
  pencil: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/></svg>',
  filter: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',
  copy: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  open: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>',
  folder: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  cam: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  theme: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.3 6.3C3.6 8 2 12 2 12s3.5 7 10 7a10 10 0 0 0 5.7-1.7"/></svg>'
};

/* ---------------------------------------------------------------- state */
const S = {
  d: null, view: "today", day: null, cls: null, course: null, sid: null, cid: null, back: null,
  gmode: LS.get("btb.gmode", "all"), mcol: null, mfilt: false, rsel: null, step: null, sel: null, buf: "", sheet: null,
  filter: "all", sort: "name", showAll: false, wtab: "plan", lib: "games", week: null,
  gradesOpen: LS.get("btb.grades", "0") === "1", editProfile: false, akind: LS.get("btb.akind", "all"), amiss: false,
  q: [], nq: [], drafts: {}, flushing: false, sending: false, save: "saved", savedAt: null, undo: [], conflicts: [], pending: false, lastLive: undefined, error: null
};
const stored = k => { try { return JSON.parse(LS.get(k, "[]")) || []; } catch { return []; } };
// An edit saved mid-flight comes back as waiting; `del` is how versions before 0.14 stored an undo to nothing.
S.q = stored("btb.q").map(({ inflight, del, ...o }) => del ? { ...o, set: null } : o);
S.nq = stored("btb.nq"); for (const n of S.nq) S.drafts[n.key] = n.text;
const saveQ = () => LS.set("btb.q", JSON.stringify(S.q)), saveNq = () => LS.set("btb.nq", JSON.stringify(S.nq));

async function api(method, p, body, headers = {}) {
  const bin = body instanceof ArrayBuffer;
  const r = await fetch(p, { method, cache: "no-store",
    headers: bin ? headers : { "content-type": "application/json", ...headers },
    body: body == null ? undefined : bin ? body : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "http " + r.status), { status: r.status, body: j });
  return j;
}
async function load() {
  try {
    const j = await api("GET", "api/state" + (S.week != null ? "?week=" + S.week : ""));
    S.d = j; S.error = null;
    if (!j.ok) { S.save = "ro"; render(); return; }
    if (S.save === "ro") S.save = "saved";
    for (const o of S.q) localApply(o);        // edits still waiting must not appear undone
    if (S.day == null || !planDays().some(d => d.key === S.day)) S.day = todayKey() || (planDays()[0] || {}).key || DAYKEYS[new Date().getDay()];
    if (!S.cls || !dayList(S.day).some(x => x.k === S.cls)) S.cls = defaultCls(S.day);
    if (!S.course || !S.d.courses[S.course]) S.course = defaultCourse();
    S.pending = false;
    render(); resend();
  } catch (e) { S.error = e.message; if (!S.d) renderProblem(); }
}

/* ---------------------------------------------------------------- schedule */
const school = () => (S.d && S.d.school) || {};
const plan = () => (S.d && S.d.plan) || null;
const planDays = () => (plan() && plan().days) || [];
function todayKey() { const t = isoOf(); const d = planDays().find(x => x.iso === t); return d ? d.key : null; }
const isToday = day => day === todayKey();
function dayList(day) {
  return Object.entries(school().classes || {})
    .filter(([, c]) => (c.meets || []).includes(day) && mins(c.start) != null)
    .map(([k, c]) => ({ k, c, start: mins(c.start), end: mins(c.start) + (+c.len || 45) }))
    .sort((a, b) => a.start - b.start);
}
const planDay = (k, day) => { const p = plan(); return (p && p.classes && p.classes[k] && p.classes[k].days && p.classes[k].days[day]) || null; };
const planUnit = k => { const p = plan(); return (p && p.classes && p.classes[k] && p.classes[k].unit) || ""; };
function liveInfo(day) {
  if (!isToday(day)) return { live: null, next: null };
  const m = nowMin(), list = dayList(day);
  return { live: list.find(x => m >= x.start && m < x.end) || null, next: list.find(x => x.start > m) || null };
}
function defaultCls(day) {
  const list = dayList(day); if (!list.length) return null;
  const { live, next } = liveInfo(day);
  return (live || next || list[0]).k;
}
function defaultCourse() {
  const cs = Object.keys((S.d && S.d.courses) || {}); if (!cs.length) return null;
  const day = todayKey(), li = day ? liveInfo(day) : {};
  const k = (li.live || li.next || {}).k, c = k && school().classes[k];
  return c && c.course && S.d.courses[c.course] ? c.course : cs[0];
}
function rail(c, d) {
  const kind = (d && d.kind) || c.kind;
  const r = (school().rails || {})[kind];
  return r && r.length ? r : [{ k: "class", from: 0, to: +c.len || 45, name: "Class", tag: "" }];
}
const overrideOf = (cls, day) => (S.d.overrides || {})[`week-${S.d.week}/${cls}/${day}`] || null;
// Handouts for one class on one day: the day's own folder when the plan names one, else the
// class's week folder. `copies` is every folder worth copying, nearest first, without repeats.
function handFor(k, day) {
  const h = (S.d.handouts || {})[k]; if (!h) return null;
  const own = h.days && h.days[day], cur = own || h, wk = /\{week\}/.test(((school().classes || {})[k] || {}).folder || "");
  const copies = [];
  const add = (dir, label) => { if (dir && !copies.some(c => c.dir === dir)) copies.push({ dir, label }); };
  add(cur.dir, own ? "Today's folder" : wk ? `Week ${S.d.week} folder` : "Class folder");
  if (own) add(h.dir, wk ? `Week ${S.d.week} folder` : "Class folder");
  add(h.base, "Class folder");
  return { dir: cur.dir, files: cur.files || [], missing: !!cur.missing, copies };
}
// The path as the teacher's own computer sees it, from school.json's `folderRoot`.
function folderPath(dir) {
  const root = String(school().folderRoot || "").replace(/[\\/]+$/, "");
  if (!root) return dir;
  return root.includes("\\") ? root + "\\" + dir.replace(/\//g, "\\") : root + "/" + dir;
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch {}
  try { const ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch { return false; }
}
const gameFor = (cls, day, d) => { const o = overrideOf(cls, day); const key = (o && o.warmup) || (d && d.warmup); return key ? { key, g: (school().games || {})[key], swapped: !!o } : null; };

/* ---------------------------------------------------------------- gradebook */
const courseOf = id => (S.d.courses || {})[id] || null;
const isComp = col => col.kind === "HW" || col.kind === "XP";
const counts = col => !isComp(col) && col.kind !== "XT";
const colX = col => !!(S.d.marks[col.id] || {}).excused;
const mark = (cid, sid) => (((S.d.marks[cid] || {}).students) || {})[sid] || null;
const hashOf = (cid, sid) => ((S.d.hashes || {})[cid] || {})[sid] || "none";
const isScored = m => !!m && (m.status === "scored" || m.status === "late");
const pct = (m, col) => { const o = m.outOf || col.outOf; return m.pts == null || !o ? null : 100 * m.pts / o; };
const fmt = x => x == null ? "—" : String(Math.round(x));
const band = a => a >= 90 ? 1 : a >= 80 ? 2 : a >= 70 ? 3 : a >= 60 ? 4 : 5;
const first = n => String(n || "").split(" ")[0];
const short = t => { t = String(t || "").replace(/^Sub\s*[\d/]*\s*·\s*/, ""); return t.length > 18 ? t.slice(0, 17) + "…" : t; };
const KIND = { CW: "Classwork", HW: "Homework", XP: "Extra practice", SUB: "Sub day", TEST: "Test", XT: "Exit ticket" };
const LABEL = { scored: "Scored", late: "Scored", missing: "Missing", absent: "Absent", excused: "Excused", nopage: "Not sorted", done: "Done", partial: "Partial", notin: "Not in" };
const weeksOf = c => [...new Set(c.columns.map(x => x.week).filter(w => w != null))].sort((a, b) => a - b);
const isClaude = m => !!m && m.by === "claude" && !m.checked;

function weekTopic(c, w) {
  const col = c.columns.find(x => x.week === w && x.kind === "CW") || c.columns.find(x => x.week === w && counts(x)) || c.columns.find(x => x.week === w);
  return col ? short(col.title) : "";
}
function mainCol(c, w) { return c.columns.find(x => x.week === w && x.kind === "CW") || c.columns.find(x => x.week === w && counts(x)) || c.columns.find(x => x.week === w); }
function weekCell(c, sid, w) {
  let pts = 0, out = 0, full = 0, miss = false, abs = false, hwDone = 0, hwNot = 0, claude = false;
  for (const col of c.columns) {
    if (col.week !== w || colX(col)) continue;
    const m = mark(col.id, sid);
    if (isClaude(m)) claude = true;
    if (col.kind === "HW") { if (!m) continue; if (m.status === "notin") hwNot++; else if (m.status === "done" || m.status === "partial") hwDone++; continue; }
    if (!counts(col) || !m) continue;
    if (isScored(m) && m.pts != null) { const o = m.outOf || col.outOf; if (o) { pts += m.pts; out += o; full += Math.max(col.outOf || o, o); } }
    else if (m.status === "missing") miss = true; else if (m.status === "absent") abs = true;
  }
  return { acc: out ? 100 * pts / out : null, att: full ? Math.min(100, 100 * out / full) : null, miss, abs, claude, hw: hwNot ? "notin" : hwDone ? "done" : "" };
}
function sheetsFor(c, sid) {
  const r = [];
  for (const col of c.columns) {
    if (!counts(col) || colX(col)) continue;
    const m = mark(col.id, sid); if (!m) continue;
    r.push({ col, m, p: isScored(m) ? pct(m, col) : null, att: isScored(m) && col.outOf ? Math.min(100, 100 * (m.outOf || col.outOf) / col.outOf) : null });
  }
  return r;
}
function stats(c, sid) {
  const sh = sheetsFor(c, sid).filter(x => x.p != null);
  const avg = sh.length ? sh.reduce((a, b) => a + b.p, 0) / sh.length : null;
  const att = sh.length ? sh.reduce((a, b) => a + (b.att ?? 0), 0) / sh.length : null;
  const wk = weeksOf(c).map(w => weekCell(c, sid, w).acc).filter(x => x != null);
  let trend = 0;
  if (wk.length >= 4) { const k = Math.min(3, Math.floor(wk.length / 2)); trend = wk.slice(-k).reduce((a, b) => a + b, 0) / k - wk.slice(0, k).reduce((a, b) => a + b, 0) / k; }
  let miss = 0, owed = 0, hwd = 0, hwn = 0;
  for (const col of c.columns) {
    if (colX(col)) continue;
    const m = mark(col.id, sid); if (!m) continue;
    if (counts(col) && m.status === "missing") miss++;
    if (m.status === "absent") owed++;
    if (col.kind === "HW") { if (m.status === "done" || m.status === "partial") hwd++; if (["done", "partial", "notin"].includes(m.status)) hwn++; }
  }
  return { avg, att, n: sh.length, trend, miss, owed, hw: hwn ? hwd + " of " + hwn : "—", last: sh.length ? sh[sh.length - 1] : null, weeks: wk };
}
// The change itself, not a word for it: "Improving" on eight cards out of ten stops meaning anything.
const trendTxt = t => { const n = Math.round(t), pts = `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n)} pt${Math.abs(n) === 1 ? "" : "s"}`;
  return t > 4 ? ["↗ " + pts, "up"] : t < -4 ? ["↘ " + pts, "low"] : ["→ " + pts, "muted"]; };
function needs(c) {
  const out = [], recent = weeksOf(c).slice(-2);
  for (const st of c.students) {
    const bits = [];
    const missCols = c.columns.filter(col => !colX(col) && counts(col) && (mark(col.id, st.id) || {}).status === "missing");
    if (missCols.length) bits.push(missCols.length + " missing");
    const last = sheetsFor(c, st.id).filter(s => s.p != null).slice(-1)[0];
    if (last && last.p < 60) bits.push(Math.round(last.p) + "% on " + short(last.col.title));
    const hwN = c.columns.filter(col => col.kind === "HW" && !colX(col) && recent.includes(col.week) && (mark(col.id, st.id) || {}).status === "notin");
    if (hwN.length) bits.push("homework not in");
    if (bits.length) out.push({ sid: st.id, name: first(st.name), txt: bits.join(", "), w: missCols.length * 2 + (last && last.p < 60 ? 2 : 0) + hwN.length });
  }
  return out.sort((a, b) => b.w - a.w);
}
function claudeOpen(courseId) {
  const out = [];
  for (const [cid, c] of Object.entries(S.d.courses || {})) {
    if (courseId && cid !== courseId) continue;
    for (const col of c.columns) for (const st of c.students) { const m = mark(col.id, st.id); if (isClaude(m)) out.push({ course: cid, c, col, st, m }); }
  }
  return out;
}
function classStats(c) {
  const st = c.students.map(s => stats(c, s.id)).filter(x => x.avg != null);
  return { acc: st.length ? st.reduce((a, x) => a + x.avg, 0) / st.length : null, att: st.length ? st.reduce((a, x) => a + (x.att ?? 0), 0) / st.length : null };
}

/* grading:start — the grade that counts. Pure: it reads only mark(), colX(), isScored() and
   school(), so the smoke test runs this block on its own.
   Tests and homework are the two categories (school.json `grading`, default 60 / 40).
   A test is points over the WHOLE test (the larger of the column's and the mark's outOf), summed
   across tests, so a longer test weighs more. A homework is completion (done 1, partial ½,
   not in 0) mixed with accuracy (pts / outOf) 70 / 30 — but only when it has a score; one with
   no score counts on completion alone. Absent, excused, nopage and unmarked are left out, never
   zero. A missing test is left out of the average and counted as missing instead.
   Worksheets, sub days, extra practice and exit tickets are shown but never counted, and nor is
   a mark Claude scored until the teacher approves it. */
function weights() {
  const g = school().grading || {}, n = (v, d) => Number.isFinite(+v) && v !== null && v !== "" && +v >= 0 ? +v : d;
  return { tests: n(g.tests, 60), homework: n(g.homework, 40), completion: n(g.completion, 70), accuracy: n(g.accuracy, 30) };
}
const COMP = { done: 1, partial: 0.5, notin: 0 };
function hwPart(m, col) {
  if (!m || COMP[m.status] == null) return null;
  const o = m.outOf || col.outOf, w = weights();
  const acc = m.status !== "notin" && m.pts != null && o ? Math.min(1, m.pts / o) : null;
  const score = acc == null || !(w.completion + w.accuracy) ? COMP[m.status] : (w.completion * COMP[m.status] + w.accuracy * acc) / (w.completion + w.accuracy);
  return { comp: COMP[m.status], acc, score };
}
function testPts(m, col) {
  if (!isScored(m) || m.pts == null) return null;
  const o = Math.max(+col.outOf || 0, +m.outOf || 0);
  return o ? { pts: Math.min(m.pts, o), outOf: o } : null;
}
const testPct = (m, col) => { const t = testPts(m, col); return t ? 100 * t.pts / t.outOf : null; };
function grade(c, sid) {
  let tp = 0, to = 0, nT = 0;
  const hw = [], comp = [], acc = [];
  for (const col of c.columns) {
    if (colX(col)) continue;
    const m = mark(col.id, sid);
    if (!m || (m.by === "claude" && !m.checked)) continue;
    if (col.kind === "TEST") { const t = testPts(m, col); if (t) { tp += t.pts; to += t.outOf; nT++; } }
    else if (col.kind === "HW") { const x = hwPart(m, col); if (x) { hw.push(100 * x.score); comp.push(100 * x.comp); if (x.acc != null) acc.push(100 * x.acc); } }
  }
  const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  const w = weights(), tests = to ? 100 * tp / to : null, homework = avg(hw);
  const parts = [[tests, w.tests], [homework, w.homework]].filter(([v, wt]) => v != null && wt > 0);
  const den = parts.reduce((s, [, wt]) => s + wt, 0);
  return { grade: den ? parts.reduce((s, [v, wt]) => s + v * wt, 0) / den : null, tests, nTests: nT, homework, nHw: hw.length, comp: avg(comp), acc: avg(acc), nAcc: acc.length };
}
function classGrade(c) {
  const g = c.students.map(s => grade(c, s.id)), mean = k => { const v = g.map(x => x[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  return { grade: mean("grade"), tests: mean("tests"), homework: mean("homework"), n: g.filter(x => x.grade != null).length };
}
/* grading:end */
// What each student owes: missing tests, worksheets and sub-day sheets, and homework not in.
function missingFor(c, sid) {
  return c.columns.filter(col => !colX(col) && col.kind !== "XT" && col.kind !== "XP").filter(col => {
    const s = (mark(col.id, sid) || {}).status; return s === "missing" || (col.kind === "HW" && s === "notin");
  });
}

/* ---------------------------------------------------------------- homework */
// A homework column carries `assigned` (handed out) and `due` (collected). Today prompts for
// both, and for anything from the last two weeks that is still out or was never checked in.
const isoAdd = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return isoOf(d); };
const dayIso = day => (planDays().find(x => x.key === day) || {}).iso || null;
const niceDate = iso => new Date(iso + "T12:00:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
function dueTxt(due, from) {
  if (!due) return "no due date";
  if (due === from) return "due today";
  if (due === isoAdd(from, 1)) return "due tomorrow";
  return "due " + niceDate(due);
}
function nextMeet(k, iso) {
  const c = (school().classes || {})[k]; if (!c) return isoAdd(iso, 1);
  for (let i = 1; i <= 14; i++) { const d = isoAdd(iso, i); if ((c.meets || []).includes(DAYKEYS[new Date(d + "T12:00:00").getDay()])) return d; }
  return isoAdd(iso, 1);
}
function hwTally(c, col) {
  const t = { done: 0, partial: 0, notin: 0, absent: 0, excused: 0, marked: 0, out: [] };
  for (const s of c.students) { const m = mark(col.id, s.id); if (!m || t[m.status] == null) continue; t[m.status]++; t.marked++; if (m.status === "notin") t.out.push(s); }
  return t;
}
function hwFor(k, day) {
  const cl = (school().classes || {})[k], cid = cl && cl.course, c = cid && courseOf(cid), iso = dayIso(day);
  if (!c || !iso) return null;
  const cols = c.columns.filter(x => isComp(x) && !colX(x));
  const collect = cols.filter(x => x.due === iso).map(col => ({ col, t: hwTally(c, col) }));
  const assign = cols.filter(x => x.assigned === iso);
  const owed = cols.filter(x => x.due && x.due < iso && x.due >= isoAdd(iso, -14)).map(col => ({ col, t: hwTally(c, col) })).filter(o => o.t.notin || !o.t.marked);
  return { cid, c, iso, collect, assign, owed };
}
function hwBox(k, day, showNames) {
  const h = hwFor(k, day); if (!h) return "";
  const ro = S.save === "ro" ? " disabled" : "";
  const rows = [];
  for (const { col, t } of h.collect) rows.push(`<div class="hwr"><div><span class="hwk">Collect</span> <button class="link hwtl" data-act="hwedit" data-cid="${col.id}" title="Edit this homework">${esc(col.title)}</button><div class="small muted">${t.marked ? `${t.marked} of ${h.c.students.length} checked in` : "Nobody checked in yet"}${t.notin ? ` · ${t.notin} not in` : ""}</div></div><button class="btn sunk" data-act="hwin" data-cid="${col.id}"${ro}>${I.check}Check in</button></div>`);
  for (const col of h.assign) rows.push(`<div class="hwr"><div><span class="hwk">Hand out</span> <button class="link hwtl" data-act="hwedit" data-cid="${col.id}" title="Edit this homework">${esc(col.title)}</button><div class="small muted">${esc(dueTxt(col.due, h.iso))}</div></div><button class="btn sunk" data-act="hwedit" data-cid="${col.id}"${ro}>Edit</button></div>`);
  for (const { col, t } of h.owed) {
    const who = !t.marked ? "Never checked in" : showNames ? t.out.map(s => esc(first(s.name))).join(", ") + " not in" : `${t.notin} not in`;
    rows.push(`<div class="hwr owed"><div><span class="hwk">Still out</span> <button class="link hwtl" data-act="hwedit" data-cid="${col.id}" title="Edit this homework">${esc(col.title)}</button><div class="small">${who} · was ${esc(dueTxt(col.due, h.iso))}</div></div><button class="btn sunk" data-act="hwin" data-cid="${col.id}"${ro}>Check in</button></div>`);
  }
  return `<div class="hwbox noprint"><div class="row" style="justify-content:space-between"><div class="n">Homework</div><button class="link small" data-act="hwnew" data-cls="${k}"${ro}>+ Set homework</button></div>
    ${rows.join("") || '<div class="small muted" style="margin-top:4px">Nothing to collect or hand out.</div>'}</div>`;
}

/* ---------------------------------------------------------------- saving */
// An op is one student's mark in one column: `set` puts a whole mark back (null = no mark),
// then `patch` changes fields. Local copy of the server's rule, so the screen changes first.
function localApply(o) {
  const doc = S.d.marks[o.col] || (S.d.marks[o.col] = { students: {} });
  if (!doc.students) doc.students = {};
  const cur = "set" in o ? o.set : doc.students[o.sid], keys = Object.keys(o.patch || {});
  if (!keys.length) { if (cur) doc.students[o.sid] = { ...cur }; else delete doc.students[o.sid]; return; }
  const next = { ...(cur || {}) };
  for (const k of keys) { const v = o.patch[k]; if (v === null || (k === "note" && v === "")) delete next[k]; else next[k] = v; }
  if (!keys.every(k => k === "checked")) { next.by = "teacher"; next.checked = true; delete next.proposed; delete next.conf; }
  doc.students[o.sid] = next;
}
const sameMark = (a, b) => a.col === b.col && a.sid === b.sid;
function mergeOp(a, b) {               // b happened after a
  if ("set" in b) { a.set = b.set; a.patch = { ...b.patch }; } else Object.assign(a.patch, b.patch);
  if (b.force) a.force = true;
}
function enqueue(o) {
  const q = S.q.find(x => sameMark(x, o) && !x.inflight);
  if (q) mergeOp(q, o); else S.q.push(o);
}
let savingTimer = null;
function setSave(s) {
  S.save = s; clearTimeout(savingTimer);
  if (s === "saved") S.savedAt = new Date();
  document.querySelectorAll(".save").forEach(el => { el.outerHTML = savePill(); });
}
const waiting = () => S.q.length + S.nq.length;
const settle = () => setSave(waiting() ? "waiting" : "saved");
function savePill() {
  const n = waiting();
  const [cls, txt] = S.save === "ro" ? ["ro", "Can't reach the folder"] : S.save === "waiting" ? ["waiting", n + " change" + (n === 1 ? "" : "s") + " waiting"]
    : S.save === "saving" ? ["saving", "Saving…"] : ["ok", "Saved"];
  const tip = cls === "ok" ? (S.savedAt ? "Last saved " + S.savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }) : "Everything is saved") : txt;
  return `<span class="save ${cls}" role="status" title="${esc(tip)}"><i></i>${esc(txt)}</span>`;
}
const writeMark = (col, sid, patch, opt) => writeMarks([{ col, sid, patch }], opt);
// [{col, sid, patch, set?}] as one change: one save, one step of undo.
function writeMarks(items, opt = {}) {
  if (S.save === "ro") { toast("The folder isn't reachable, so editing is off."); return; }
  if (!items.length) return;
  const step = [];
  for (const it of items) {
    const prev = mark(it.col.id, it.sid);
    step.push({ col: it.col.id, sid: it.sid, set: prev ? { ...prev } : null });
    const o = { col: it.col.id, sid: it.sid, patch: { ...it.patch }, base: hashOf(it.col.id, it.sid) };
    if ("set" in it) o.set = it.set;
    if (opt.force) o.force = true;
    enqueue(o); localApply(o);
  }
  saveQ();
  if (!opt.noUndo) { S.undo.push(step); if (S.undo.length > 50) S.undo.shift(); }
  if (opt.toast) toast(opt.toast, !opt.noUndo);
  render(); flush();
}
async function flush() {
  if (S.flushing) return;
  if (!S.q.length) { if (S.save !== "ro") settle(); return; }
  S.flushing = true;
  const batch = S.q.slice(); batch.forEach(x => x.inflight = true);
  clearTimeout(savingTimer); savingTimer = setTimeout(() => { if (S.flushing) setSave("saving"); }, 400);
  try {
    const j = await api("POST", "api/marks", { ops: batch.map(({ inflight, ...o }) => o) });
    S.q = S.q.filter(x => !batch.includes(x));
    for (const r of j.results) {
      (S.d.hashes[r.col] = S.d.hashes[r.col] || {})[r.sid] = r.hash;
      const later = S.q.find(x => sameMark(x, r));          // edited again while this was on its way
      if (r.ok) {
        localApply({ col: r.col, sid: r.sid, set: r.mark });
        if (later) { later.base = r.hash; localApply(later); }
      } else if (r.conflict) {
        const mine = batch.find(x => sameMark(x, r));
        if (later) { mergeOp(mine, later); S.q = S.q.filter(x => x !== later); }
        S.conflicts.push({ ...r, mine });
      }
    }
    S.flushing = false; saveQ();
    if (S.q.length) return flush();
    settle();
    if (S.conflicts.length && !S.sheet) openSheet({ t: "conflict" });
  } catch (e) {
    S.flushing = false;
    if (e.status === 400) { S.q = S.q.filter(x => !batch.includes(x)); saveQ(); settle(); toast("That change was refused: " + e.message); load(); return; }
    const all = S.q; S.q = []; for (const o of all) { delete o.inflight; enqueue(o); }
    saveQ();
    if (e.status === 503) { setSave("ro"); return; }
    settle(); setTimeout(flush, 5000);
  }
}
function undo() {
  const step = S.undo.pop(); if (!step) { toast("Nothing to undo"); return; }
  const items = step.map(u => ({ col: colOf(u.col), sid: u.sid, patch: {}, set: u.set })).filter(x => x.col);
  writeMarks(items, { noUndo: true }); toast("Undone");
}
async function post(path, body, ok) {
  if (S.save === "ro") { toast("The folder isn't reachable, so editing is off."); return null; }
  try { setSave("saving"); const j = await api("POST", path, body); settle(); if (ok) ok(j); return j; }
  catch (e) { if (e.status === 503) setSave("ro"); else settle(); toast(e.status === 503 ? "The folder isn't reachable." : e.status ? "Couldn't save: " + e.message : "No connection, so that wasn't saved."); return null; }
}

/* ---------------------------------------------------------------- notes */
// What's typed in a note box is kept in S.drafts until it's saved, so a redraw can't lose it.
// The boxes that save themselves (data-note = where to) wait in S.nq while there's no connection.
const NOTE = {
  "api/classnote": (b, j) => { (S.d.cnotes = S.d.cnotes || {})[b.cls] = j.doc; return b.text.trim() ? "Note saved for Claude" : "Note removed"; },
  "api/request": (b, j) => { S.d.requests = j.requests; return b.text ? "Claude will see this next time" : "Note removed"; },
  "api/column": b => { (S.d.marks[b.col] = S.d.marks[b.col] || { students: {} }).sheetNote = b.sheetNote; return "Class note saved"; }
};
function saveNote(t) {
  const key = t.dataset.draft, text = S.drafts[key]; if (text == null) return;
  const body = t.dataset.cnote ? { cls: t.dataset.cnote, date: t.dataset.date, week: S.d.week, day: S.day, text }
    : t.dataset.req ? { key: t.dataset.req, label: t.dataset.label, text: text.trim() } : { col: t.dataset.sheetnote, sheetNote: text };
  S.nq = S.nq.filter(n => n.key !== key).concat({ key, path: t.dataset.note, body, text }); saveNq(); sendNotes();
}
async function sendNotes() {
  if (S.sending || !S.nq.length) return;
  S.sending = true; if (S.save !== "ro") setSave("saving");
  let after = settle;
  while (S.nq.length) {
    const n = S.nq[0], drop = () => { S.nq = S.nq.filter(x => x !== n); saveNq(); };
    try {
      const j = await api("POST", n.path, n.body);
      drop(); if (S.drafts[n.key] === n.text) delete S.drafts[n.key];
      toast(NOTE[n.path](n.body, j));
    } catch (e) {
      if (e.status && e.status < 500) { drop(); toast("Couldn't save: " + e.message); continue; }
      after = e.status === 503 ? () => setSave("ro") : () => { settle(); setTimeout(sendNotes, 5000); };
      break;
    }
  }
  S.sending = false; after();
}
function keepDrafts() {
  document.querySelectorAll("[data-draft]").forEach(el => { const v = S.drafts[el.dataset.draft]; if (v != null && el.value !== v) el.value = v; });
}
const resend = () => { flush(); sendNotes(); };
window.addEventListener("online", resend);
document.addEventListener("input", e => { const k = e.target.dataset.draft; if (k) S.drafts[k] = e.target.value; });
document.addEventListener("focusout", e => { if (e.target.dataset && e.target.dataset.note) saveNote(e.target); });

/* ---------------------------------------------------------------- toast */
let toastTimer = null;
function toast(msg, withUndo) {
  clearTimeout(toastTimer);
  $("#toasthost").innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span>${withUndo ? '<button data-act="undo">Undo</button>' : ""}</div>`;
  toastTimer = setTimeout(() => { $("#toasthost").innerHTML = ""; }, withUndo ? 6000 : 3500);
}

/* ---------------------------------------------------------------- shell */
// What's waiting for the teacher from Claude: marks to check and notes Claude hasn't read yet.
// The badge counts only the marks that need a look; the tab is there while anything at all is open.
const nReview = () => S.d && S.d.ok ? claudeOpen().filter(o => !sureOf(o)).length : 0;
const anyReview = () => !!(S.d && S.d.ok && (claudeOpen().length || (S.d.requests || []).some(r => r.status !== "done")));
const NAV = () => [["today", "Today"], ["week", "Week"], ["grades", "Grades"], ["students", "Students"], ...(anyReview() || S.view === "review" ? [["review", "Review"]] : [])];
/* The house bar: Home, this app's sections, the other apps. A floating pill on a phone, a rail
   down the left from 760px; the same bar every house app draws (house-nav, pasted below).
   Everything a page can DO sits with that page's title instead. */
let houseBar = null;
function drawBar() {
  if (!window.PurdyHouse) return;
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim(), n = nReview();
  const o = {
    z: 20, accent: v("--accent"), surface: v("--surface"), dark: document.documentElement.dataset.theme === "night",
    current: tabOf(S.view), onTab: k => go(k, k === "students" || k === "grades" ? { sid: null, cid: null } : {}), onHA: HAFRAME.toggle,
    tabs: S.d && S.d.ok ? NAV().map(([key, label]) => ({ key, label, icon: I[key].replace("<svg ", '<svg class="ln" '), badge: key === "review" && n ? n : 0 })) : []
  };
  if (houseBar) houseBar.update(o); else houseBar = window.PurdyHouse.bar(o);
}
/* Inside Home Assistant on a phone, HA's own bar goes away and the house bar's tray opens
   HA's sidebar, through HA's app-frame protocol (ha-panel-app). Ask for HA's properties; when
   it says narrow, ask again with kioskMode (HA hides its bar) and handleSafeArea (HA stops
   padding the frame and sends the notch sizes, so the page paints its own ground behind the
   status bar). Wide screens keep HA's docked sidebar, unless HA is set to "Always hide the
   sidebar" (per browser; HA keeps it in this origin's localStorage). An HA that does not answer
   leaves the page exactly as it was. */
const HAFRAME = (() => {
  const root = document.documentElement, post = m => { try { window.parent.postMessage(m, "*"); } catch {} };
  let kiosk = false, narrow = false;
  const sbHidden = () => { try { return JSON.parse(localStorage.getItem("dockedSidebar")) === "always_hidden"; } catch { return false; } };
  const want = on => {
    if (on && !kiosk) { kiosk = true; post({ type: "home-assistant/subscribe-properties", kioskMode: true, handleSafeArea: true }); }
    else if (!on && kiosk) { kiosk = false; post({ type: "home-assistant/unsubscribe-properties" }); post({ type: "home-assistant/subscribe-properties" }); }
  };
  if (window.parent !== window) {
    window.addEventListener("storage", e => { if (e.key === "dockedSidebar") want(narrow || sbHidden()); });
    window.addEventListener("message", e => {
      if (e.source !== window.parent) return;
      const d = e.data || {}; if (d.type !== "home-assistant/properties") return;
      narrow = !!d.narrow; want(narrow || sbHidden());
      const ins = d.safeAreaInsets || {};
      for (const k of ["top", "right", "bottom", "left"]) kiosk ? root.style.setProperty("--sa-" + k, ins[k] || "0px") : root.style.removeProperty("--sa-" + k);
      root.classList.toggle("ha-menu", kiosk);
    });
    post({ type: "home-assistant/subscribe-properties" });
  }
  const ha = () => post({ type: "home-assistant/toggle-menu" });
  return { toggle: ha };
})();
function head(o) {
  return `<header class="top">
    <div class="ttl">${o.back ? `<button class="link noprint" data-act="go" data-v="${o.back[0]}">← ${esc(o.back[1])}</button>` : ""}
      <div class="eyebrow">${o.eyebrow || ""}</div>
      <h1>${o.dot ? `<span class="cdot" style="background:${o.dot}"></span>` : ""}${o.title}</h1>
      ${o.lede ? `<p class="lede">${o.lede}</p>` : ""}</div>
    <div class="tools">${o.tools || ""}${savePill()}${themeBtn()}</div></header>`;
}
const THEMES = ["auto", "light", "dim", "night"], THEME_NAME = { auto: "Auto", light: "Light", dim: "Dim", night: "Night" };
function themeBtn() {
  const m = window.btbTheme ? btbTheme.mode() : "auto", now = document.documentElement.dataset.theme;
  const tip = m === "auto" ? `Theme: auto, ${THEME_NAME[now] || ""} now. Tap to change` : `Theme: ${THEME_NAME[m]}. Tap to change`;
  return `<button class="iconb themeb noprint" data-act="theme" aria-label="${tip}" title="${tip}">${I.theme}</button>`;
}
// Re-pick the theme; course colours depend on it, so a change re-renders.
// Paper is always light, whatever the screen is.
window.addEventListener("beforeprint", () => { document.documentElement.dataset.theme = "light"; if (S.d) render(); });
window.addEventListener("afterprint", () => retheme());
function retheme() { if (window.btbTheme && btbTheme.apply() && S.d) render(); }
async function fetchSun() {
  try { const j = await api("GET", "api/sun"); if (j && j.state) LS.set("btb.sun", JSON.stringify(j)); } catch {}
  retheme();
}
const tabOf = v => ({ student: "students", sheet: "grades" }[v] || v);
function renderProblem() {
  const msg = S.d && S.d.error === "not_mounted"
    ? `<h1 style="justify-content:center">Can't reach the folder</h1><p class="lede" style="margin:10px auto">The app reads everything from its data folder on your network storage, and that folder isn't there right now. In Home Assistant, check <b>Settings › System › Storage</b> that the network storage is connected, then reload.</p>`
    : `<h1 style="justify-content:center">Couldn't load</h1><p class="lede" style="margin:10px auto">${esc(S.error || "")}</p>`;
  $("#app").innerHTML = `<div class="problem">${msg}<button class="btn primary" data-act="reload" style="margin-top:14px">Try again</button></div>`;
  drawBar();
}
function render() {
  if (!S.d || !S.d.ok) return renderProblem();
  const views = { today: viewToday, week: viewWeek, grades: viewGrades, students: viewStudents, student: viewStudent, sheet: viewSheet, review: viewReview };
  if (!views[S.view]) S.view = "today";
  if (S.view === "student" && !findStudent(S.sid)) S.view = "students";
  if (S.view === "sheet" && !findCol(S.cid)) S.view = "grades";
  const scrolls = [...document.querySelectorAll("[data-keepx]")].map(el => [el.dataset.keepx, el.scrollLeft]);
  $("#app").innerHTML = views[S.view]();
  for (const [k, x] of scrolls) { const el = document.querySelector(`[data-keepx="${k}"]`); if (el) el.scrollLeft = x; }
  document.querySelectorAll("[data-endx]").forEach(el => { if (!scrolls.some(s => s[0] === el.dataset.keepx)) el.scrollLeft = el.scrollWidth; });
  keepDrafts(); drawBar();
  if (!sheetBusy()) renderSheet();
  try { history.replaceState(null, "", "#" + [S.view, S.course || "", S.sid || S.cid || ""].join("/")); } catch {}
}
function findStudent(sid) { for (const [cid, c] of Object.entries(S.d.courses || {})) { const s = c.students.find(x => x.id === sid); if (s) return { cid, c, s }; } return null; }
function findCol(id) { for (const [cid, c] of Object.entries(S.d.courses || {})) { const col = c.columns.find(x => x.id === id); if (col) return { cid, c, col }; } return null; }
const busyIn = sel => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox" && !!a.closest(sel); };
const sheetBusy = () => busyIn("#sheethost");

/* ---------------------------------------------------------------- today */
// The top of Today, Grades and Review: the title, what you switch between, what you can do. On a phone
// the switches drop to a row of their own; on a laptop it is all one line.
function headRow(title, mid, right) {
  return `<header class="hrow"><h1>${title}</h1>${mid ? `<div class="hmid noprint">${mid}</div>` : ""}<div class="hright noprint">${right || ""}${savePill()}</div></header>`;
}
function viewToday() {
  const p = plan(), days = planDays();
  const list = dayList(S.day);
  const dayMeta = days.find(d => d.key === S.day) || { label: S.day, date: "" };
  const li = liveInfo(S.day);
  const it = list.find(x => x.k === S.cls) || null;
  const di = days.findIndex(d => d.key === S.day), pd = days[di - 1], nd = days[di + 1];
  const dayStep = days.length ? `<div class="stepper" role="group" aria-label="Day"><button class="iconb" data-act="day" data-v="${pd ? pd.key : ""}" aria-label="Previous day"${pd ? "" : " disabled"}>${I.l}</button><b>${esc(String(dayMeta.label).slice(0, 3))} ${esc(dayMeta.date || "")}</b><button class="iconb" data-act="day" data-v="${nd ? nd.key : ""}" aria-label="Next day"${nd ? "" : " disabled"}>${I.r}</button></div>` : "";
  const title = isToday(S.day) ? "Today" : esc(dayMeta.label);
  const strip = list.length ? `<div class="chips" role="group" aria-label="Classes">${list.map(x => {
    const live = li.live && li.live.k === x.k, past = isToday(S.day) && nowMin() >= x.end;
    return `<button class="cchip${live ? " live" : past ? " past" : ""}" data-act="cls" data-v="${x.k}" aria-pressed="${x.k === S.cls}"${live ? ` aria-label="${esc(x.c.name)}, ${clock(x.start)}, now"` : ""}><span>${clock(x.start)}</span><b>${esc(x.c.short || x.c.name)}</b></button>`;
  }).join("")}</div>` : "";

  if (!p) return head({ eyebrow: "No plan", title: "Nothing planned yet", lede: "There's no week file in the Plans folder for this week. Ask Claude to plan it." }) + reqBox("week", "This week", "What should this week cover?");
  if (!it) return headRow(title, "", dayStep) + `<div class="card empty">No classes</div>`;

  const d = planDay(it.k, S.day) || {};
  const course = it.c.course && courseOf(it.c.course) ? it.c.course : null;
  const live = li.live && li.live.k === it.k;
  const segs = rail(it.c, d), off = nowMin() - it.start;
  const segNow = live ? segs.find(s => off >= s.from && off < s.to) : null;
  const gradesHere = desk() && course;
  const showNames = !desk() || S.gradesOpen;
  const eye = gradesHere ? `<button class="iconb" data-act="grades-toggle" aria-pressed="${!!S.gradesOpen}" aria-label="${S.gradesOpen ? "Hide" : "Show"} grades" title="${S.gradesOpen ? "Hide" : "Show"} grades (G)">${S.gradesOpen ? I.eye : I.eyeoff}</button>` : "";
  const hand = handFor(it.k, S.day);
  const isPast = s => isToday(S.day) && nowMin() >= it.start + s.to;
  const mins = (n, live) => `${n}<small> min${live ? " left" : ""}</small>`;

  // The card shows the step running now. Tapping another step holds that one until the class moves on.
  if (S.step && (S.step.day !== S.day || S.step.cls !== it.k || S.step.at !== (segNow ? segNow.k : null))) S.step = null;
  const held = S.step && segs.find(s => s.k === S.step.k);
  const shown = held || segNow || (live && segs.every(isPast) ? null : segs[0]) || null;
  const onNow = shown && segNow && shown.k === segNow.k;
  const total = Math.max(1, ...segs.map(s => s.to)), spare = (+it.c.len || 45) - total;
  const bar = `<div class="sbar noprint" role="group" aria-label="Steps">${segs.map(s => {
    const now = segNow && segNow.k === s.k, fill = isPast(s) ? 100 : now ? Math.round(100 * (off - s.from) / Math.max(1, s.to - s.from)) : 0;
    return `<button class="${now ? "now" : ""}" data-act="jump" data-v="${esc(s.k)}" aria-pressed="${!!(shown && shown.k === s.k)}" style="flex:${Math.max(1, s.to - s.from)} 1 0" aria-label="${esc(s.name)}, ${clock(it.start + s.from)}" title="${esc(s.name)} · ${clock(it.start + s.from)}"><i style="width:${fill}%"></i></button>`;
  }).join("")}${spare > 0 ? `<span style="flex:${spare} 1 0"></span>` : ""}</div>`;
  const stepCard = shown ? `<div class="nowh"><h2>${esc(shown.name)}${shown.tag ? `<span class="tag">${esc(shown.tag)}</span>` : ""}</h2><div class="nowm${onNow ? "" : " rest"}">${onNow ? mins(it.start + shown.to - nowMin(), true) : mins(shown.to - shown.from)}</div></div>
      <div class="nowb">${segBody(shown.k, d, it, course, showNames)}</div>`
    : `<div class="nowh"><h2>${live ? "Until the bell" : "No steps"}</h2>${live ? `<div class="nowm">${mins(it.end - nowMin(), true)}</div>` : ""}</div>`;
  const gap = d.gap ? `<div class="gap"><b style="color:var(--warn-ink)">Needs a plan</b><div class="small muted">${rich(school().gapNote || "Tell Claude where the class is and what's next.")}</div></div>${reqBox(`${S.d.week}/${it.k}`, it.c.name, "Where is the class? What's next?")}` : "";
  const left = segs.filter(s => !isPast(s) && !(segNow && segNow.k === s.k)), rows = left.length || live ? left : segs;
  const more = `<button class="srow les" data-act="lesson" data-cls="${it.k}"><span class="t">Lesson</span><b>${rich(d.focus || it.c.name)}</b>${I.r}</button>`;
  const steps = `<section class="card rows noprint">${rows.map(s => `<button class="srow" data-act="jump" data-v="${esc(s.k)}" aria-pressed="${!!(held && held.k === s.k)}"><span class="t">${clock(it.start + s.from)}</span><b>${esc(s.name)}</b><span class="m">${s.to - s.from} min</span></button>`).join("")}${more}</section>`;

  // Three counts. A class with no gradebook has a dash, never a zero.
  const hw = hwFor(it.k, S.day), toCollect = hw ? hw.collect.reduce((a, o) => a + hw.c.students.length - o.t.marked, 0) : null;
  const prints = printsOf(d);
  const xt = exitCount(it, d);
  const tiles = `<div class="tiles noprint">
    <button class="tile${toCollect ? " warn" : ""}" data-act="collect" data-cls="${it.k}"${hw ? "" : " disabled"}>${I.inbox}<b>${toCollect == null ? "—" : toCollect}</b><span>To collect</span></button>
    <button class="tile" data-act="prints" data-cls="${it.k}">${I.print}<b>${prints.length}</b><span>To print</span></button>
    <button class="tile" data-act="score" data-cls="${it.k}"${xt ? "" : " disabled"}>${I.pencil}<b>${xt ? `${xt.n}/${xt.of}` : "—"}</b><span>Exit ticket</span></button></div>`;
  const pane = gradesHere && S.gradesOpen ? `<section class="card gpane noprint">${miniGrid(course, live ? needs(courseOf(course)).slice(0, 6).map(n => n.sid) : [])}</section>` : "";
  return headRow(title, strip, eye + dayStep) +
    `<div class="tday"><section class="card nowc noprint">${bar}${stepCard}${gap}</section>${tiles}${steps}${pane}</div>${paperPlan(it, d, segs, course, prints, dayMeta)}`;
}
// What to print for a class: one line per handout, e.g. "<b>file.pdf</b> pages 1–2 · 10 copies".
const printsOf = d => Array.isArray(d.print) ? d.print.filter(Boolean) : d.print ? [d.print] : [];
const printList = prints => prints.length ? `<div class="printbox"><div class="n">Print</div><ul>${prints.map(x => `<li>${rich(x)}</li>`).join("")}</ul></div>` : "";
const watchList = d => d.watch && d.watch.length ? `<div class="watchbox"><div class="n">Watch for</div><ul class="watch">${d.watch.map(w => `<li>${rich(w)}</li>`).join("")}</ul></div>` : "";
function exitCount(it, d) {
  const c = it.c.course && courseOf(it.c.course); if (!c || !d.exit) return null;
  const id = `xt-${it.c.course}-${dayIso(S.day)}`;
  return { n: c.students.filter(st => mark(id, st.id)).length, of: c.students.length };
}
// On paper there is nothing to tap, so printing Today still gives the whole plan, every step in order.
function paperPlan(it, d, segs, course, prints, dayMeta) {
  return `<section class="ponly"><h1>${esc(it.c.name)}</h1><p>${esc(dayMeta.label)} ${esc(dayMeta.date || "")} · ${clock(it.start)}–${clock(it.end)}</p><h2>${rich(d.focus || "")}</h2>${d.sub ? `<p>${rich(d.sub)}</p>` : ""}
    ${segs.map(s => `<div class="pstep"><b>${clock(it.start + s.from)} · ${esc(s.name)} · ${s.to - s.from} min</b><div>${segBody(s.k, d, it, course, false)}</div></div>`).join("")}${watchList(d)}${printList(prints)}</section>`;
}
// The worksheet, always in the same place: top of the side column on a laptop, a button over
// the tab bar on a phone. One file opens straight away; the folder and its other files are a tap on.
function filesBox(k, hand, prints = []) {
  if (!hand || !hand.copies.length) return `<section class="card files"><div class="n">Worksheet</div><div class="small muted">No handouts folder for this class.</div></section>`;
  const open = f => `api/file?p=${encodeURIComponent(hand.dir + "/" + f)}`;
  // The highlighted one is what today's print list names; with no print list, the first file.
  const said = prints.join(" ").replace(/<[^>]+>/g, "").toLowerCase(), base = f => f.replace(/\.[a-z0-9]+$/i, "").toLowerCase();
  const named = hand.files.filter(f => said && said.includes(base(f)));
  // Every file at the same weight; the one today's print list names says so in words instead of a colour.
  return `<section class="card files noprint"><div class="row" style="justify-content:space-between"><div class="n">Worksheet${hand.files.length > 1 ? "s · " + hand.files.length : ""}</div><button class="link small" data-act="handouts" data-cls="${k}">${I.folder} Folder</button></div>
    ${hand.files.length ? hand.files.map(f => `<a class="btn sunk fileb" href="${open(f)}" target="_blank" rel="noopener"><span class="fl"><b>${esc(fileTitle(f))}</b><small>${esc(f)}</small></span>${named.includes(f) ? '<span class="ptag">Print today</span>' : ""}${I.open}</a>`).join("")
      : `<div class="small muted">${hand.missing ? "This week's folder isn't there yet." : "Nothing in the folder yet."}</div>`}</section>`;
}
// "math5-week13.pdf" reads as "Math5 week13": a name to read, with the file itself as the caption.
const fileTitle = f => { const t = String(f).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim(); return t ? t[0].toUpperCase() + t.slice(1) : f; };
// The phone's worksheet button steps aside while the worksheets themselves are on screen.
// A note on this class for Claude, one per class per day, kept in Notes/<class>.json.
function noteBox(it) {
  const iso = dayIso(S.day); if (!iso) return "";
  const notes = ((S.d.cnotes || {})[it.k] || {}).notes || [], cur = notes.find(n => n.date === iso);
  const earlier = notes.filter(n => n.date < iso).slice(-3).reverse();
  return `<div class="cnote noprint"><label class="n" for="cn-${it.k}">Notes for Claude · ${esc(it.c.short || it.c.name)}</label>
    <textarea id="cn-${it.k}" data-draft="cn-${it.k}-${iso}" data-note="api/classnote" data-cnote="${it.k}" data-date="${iso}" placeholder="How it went, where they got to, who needs what. Claude reads this the next time you ask about ${esc(it.c.name)}.">${esc(cur ? cur.text : "")}</textarea>
    <div class="small muted">Saves when you click away.${cur ? " Saved " + esc(new Date(cur.at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })) + "." : ""}</div>
    ${earlier.length ? `<details class="earlier"><summary class="small">Earlier notes · ${earlier.length}</summary>${earlier.map(n => `<div class="small"><b>${esc(niceDate(n.date))}</b> ${esc(n.text)}</div>`).join("")}</details>` : ""}</div>`;
}
function segBody(k, d, it, course, showNames) {
  const p = v => v ? `<p>${rich(v)}</p>` : "";
  switch (k) {
    case "warm": {
      const g = gameFor(it.k, S.day, d);
      if (!g || !g.g) return p(d.warm || "One problem from yesterday on the board while you take the register.");
      return `<p><button class="link" data-act="warmup" data-cls="${it.k}">${esc(g.g.name)}${g.swapped ? " (swapped)" : ""}</button> — ${rich(d.warmNote || (g.g.how || [])[0] || "")}</p>`;
    }
    case "board":
      if (!d.board) return p(d.boardText);
      return `<div class="board">${d.board.cap ? `<div class="cap">${rich(d.board.cap)}</div>` : ""}${(d.board.lines || []).map(l => `<div>${rich(l)}</div>`).join("")}</div>`;
    case "group": {
      let h = p(d.group);
      if (!course) return h;
      const n = needs(courseOf(course)).slice(0, 6);
      if (!n.length) return h + `<div class="small muted" style="margin-top:6px">The gradebook has nobody flagged right now.</div>`;
      if (!showNames) return h + `<div class="group"><div class="gk">${n.length} student${n.length > 1 ? "s" : ""} from the gradebook</div><div class="small" style="color:var(--warn-ink);padding-bottom:6px">Names show with grades, or on your phone.</div></div>`;
      return h + `<div class="group"><div class="gk">From the gradebook</div>${n.map(x => `<button class="kid" data-act="student" data-sid="${x.sid}"><span style="font-weight:600">${esc(x.name)}</span><span>${esc(x.txt)}</span></button>`).join("")}</div>`;
    }
    case "check": return p(d.check || "Group comes back. Pairs check against the posted key. You circulate.");
    case "exit":
      if (!d.exit) return p(d.exitText);
      return `<div class="exit"><div>${rich(d.exit.q)}</div>${d.exit.a ? `<div class="a"><span class="k">Answer </span>${rich(d.exit.a)}</div>` : ""}</div>`;
    case "close": return p(d.close || "Tools in, benches clear, one sentence from each group on what they need next time.");
    default: return p(d[k]);
  }
}
function reqBox(key, label, ph) {
  const r = (S.d.requests || []).find(x => x.key === key && x.status !== "done");
  return `<div class="reqbox noprint"><b>Tell Claude${label ? " · " + esc(label) : ""}</b>
    <label class="small" for="req-${esc(key)}" style="color:var(--warn-ink)">Claude reads this first the next time it plans.</label>
    <input type="text" id="req-${esc(key)}" data-draft="req-${esc(key)}" data-note="api/request" data-req="${esc(key)}" data-label="${esc(label || "")}" value="${esc(r ? r.text : "")}" placeholder="${esc(ph)}" enterkeyhint="done"></div>`;
}
function miniGrid(cid, group) {
  const c = courseOf(cid), ws = weeksOf(c).slice(-5), cs = classStats(c);
  return `<div class="row" style="justify-content:space-between"><h2 class="h2">${esc(c.name)} grades</h2><span class="small muted">${fmt(cs.acc)}% right · finish ${fmt(cs.att)}%</span></div>
    <table class="gtable" style="margin-top:8px"><thead><tr><th style="text-align:left">Student</th>${ws.map(w => `<th><button class="wh" data-act="sheetcol" data-cid="${(mainCol(c, w) || {}).id || ""}">Wk ${w}</button></th>`).join("")}<th style="text-align:right">All</th></tr></thead><tbody>
    ${c.students.map(s => { const x = stats(c, s.id);
      return `<tr class="${group.includes(s.id) ? "hl" : ""}"><th scope="row" style="text-align:left"><button class="nm" data-act="student" data-sid="${s.id}">${esc(s.name)}</button></th>${ws.map(w => cellHTML(c, s, w)).join("")}<td class="ov ${x.avg != null && x.avg < 65 ? "low" : ""}">${fmt(x.avg)}${x.avg != null ? "%" : ""}</td></tr>`; }).join("")}
    </tbody></table>`;
}

/* ---------------------------------------------------------------- week */
function viewWeek() {
  const p = plan(), ws = S.d.weeks || [];
  const i = ws.findIndex(w => w.week === S.d.week);
  const nav = `<div class="row noprint"><button class="iconb" data-act="weeknav" data-v="${i > 0 ? ws[i - 1].week : ""}" aria-label="Previous week" ${i > 0 ? "" : "disabled"}>${I.l}</button><button class="iconb" data-act="weeknav" data-v="${i >= 0 && i < ws.length - 1 ? ws[i + 1].week : ""}" aria-label="Next week" ${i >= 0 && i < ws.length - 1 ? "" : "disabled"}>${I.r}</button></div>`;
  if (!p) return head({ eyebrow: "Week", title: "This week", lede: "No plan file for this week yet.", tools: nav }) + reqBox("week", "This week", "What should this week cover?");
  const gaps = [];
  for (const d of planDays()) for (const x of dayList(d.key)) { const pd = planDay(x.k, d.key); if (!pd || pd.gap) gaps.push(x); }
  const gapCls = [...new Map(gaps.map(g => [g.k, g])).values()];
  const lede = (p.note ? esc(p.note) + ". " : "") + (gapCls.length ? `<button class="btn warnb mini" data-act="scrollto" data-v="gaps">${gapCls.length} class${gapCls.length > 1 ? "es" : ""} need${gapCls.length > 1 ? "" : "s"} a plan →</button>` : "Every class has a plan.");
  const nowW = currentWeekNo(), pastDay = d => d.iso && d.iso < isoOf();
  const dayCard = d => {
    const list = dayList(d.key), today = isToday(d.key);
    return `<section class="wday${today ? " today" : pastDay(d) && S.d.week === nowW ? " past" : ""}"><div class="wdh"><b>${esc(d.label)} ${esc(d.date || "")}</b><span class="small">${today ? "Today" : list.length + " class" + (list.length === 1 ? "" : "es")}</span></div>
      ${list.map(x => { const pd = planDay(x.k, d.key); const g = !pd || pd.gap, hw = hwFor(x.k, d.key);
        const tags = hw ? [hw.collect.length ? "Collect HW" : "", hw.assign.length ? "Hand out HW" : ""].filter(Boolean) : [];
        return `<button class="wcls" data-act="openday" data-day="${d.key}" data-cls="${x.k}"><span class="tm"><span class="cdot" style="background:${ccol(x.c)}"></span>${clock(x.start)} · ${esc(x.c.short || x.c.name)}</span>${g ? `<span class="needp">Needs a plan</span>` : `<span class="ti">${rich(pd.focus || "")}</span>`}${tags.map(t => `<span class="hwt">${t}</span>`).join(" ")}</button>`; }).join("") || '<div class="small muted" style="padding:8px 0">No classes.</div>'}</section>`;
  };
  const gapsHTML = gapCls.length ? `<div class="stack" id="gaps" style="margin-top:12px">${gapCls.map(x => reqBox(`${S.d.week}/${x.k}`, x.c.name, "Where is the class? What's next?")).join("")}</div>` : "";
  const planHTML = desk() ? `<div class="wdays">${planDays().map(dayCard).join("")}</div>${gapsHTML}` : `<div class="stack">${planDays().map(dayCard).join("")}</div>${gapsHTML}`;
  const ticks = (S.d.prep || {})["week-" + S.d.week] || {};
  const prep = p.prep || [];
  const done = prep.filter(x => ticks[x.id]).length;
  // Ticked items fold away, so a finished list is one line, not the tallest thing on the page.
  const prepRow = x => `<label class="prep"><input type="checkbox" data-prep="${esc(x.id)}" ${ticks[x.id] ? "checked" : ""}><span class="${ticks[x.id] ? "done" : ""}">${rich(x.text)}</span></label>`;
  const open = prep.filter(x => !ticks[x.id]), shut = prep.filter(x => ticks[x.id]);
  const prepHTML = `<section class="card"><div class="row" style="justify-content:space-between"><h2 class="h2">Prep</h2>${open.length && done ? `<span class="small muted">${done} of ${prep.length} done</span>` : ""}</div>
    ${open.map(prepRow).join("")}
    ${done ? `<button class="fold" data-act="prepfold" aria-expanded="${!!S.prepOpen}"><span class="okdot">${I.check}</span><span>${open.length ? done + " done" : "All " + done + " done"}</span><u>${S.prepOpen ? "Hide" : "Show"}</u></button>${S.prepOpen ? shut.map(prepRow).join("") : ""}` : ""}
    ${prep.length ? "" : '<div class="small muted">No prep list this week.</div>'}</section>`;
  const games = Object.entries(school().games || {}), prompts = (school().prompts || {}).items || [];
  const libHTML = `<section class="card"><div class="row" style="justify-content:space-between"><h2 class="h2">Library</h2>
      <div class="seg"><button data-act="lib" data-v="games" aria-pressed="${S.lib === "games"}">Warm-ups · ${games.length}</button><button data-act="lib" data-v="prompts" aria-pressed="${S.lib === "prompts"}">${esc((school().prompts || {}).label || "Prompts")} · ${prompts.length}</button></div></div>
    <div class="stack" style="margin-top:12px">${S.lib === "games" ? games.map(([k, g]) => gameCard(g)).join("") : prompts.map(x => `<div class="game"><b>${esc(x.title)}</b><div class="small muted" style="margin-top:3px">${rich(x.text)}</div></div>`).join("")}</div></section>`;
  const body = desk() ? `${planHTML}<div class="grid2 even" style="margin-top:14px">${prepHTML}${libHTML}</div>`
    : `<div class="seg" style="margin-bottom:12px"><button data-act="wtab" data-v="plan" aria-pressed="${S.wtab === "plan"}">Plan</button><button data-act="wtab" data-v="prep" aria-pressed="${S.wtab === "prep"}">Prep · ${prep.length - done} left</button><button data-act="wtab" data-v="lib" aria-pressed="${S.wtab === "lib"}">Library</button></div>` +
      (S.wtab === "prep" ? prepHTML : S.wtab === "lib" ? libHTML : planHTML);
  const w = ws[i] || {};
  return head({ eyebrow: `${esc(p.label || "Week " + S.d.week)}${w.startsOn ? " · " + esc(planDays().map(d => d.date).filter(Boolean).slice(0, 1)[0] || "") + "–" + esc((planDays().slice(-1)[0] || {}).date || "") : ""}`, title: S.d.week === currentWeekNo() ? "This week" : esc(p.label || "Week"), lede, tools: nav }) + body;
}
function currentWeekNo() { const t = isoOf(); const w = (S.d.weeks || []).find(x => x.startsOn && t >= x.startsOn && t <= (x.endsOn || x.startsOn)); return w ? w.week : null; }
function gameCard(g, open) {
  const both = (g.courses || []).length > 1;
  return `<details class="game" ${open ? "open" : ""}><summary><span>${esc(g.name)}</span><span class="small muted">${esc(g.mins || "")}${g.courses && !both ? " · " + esc(g.courses.join(", ")) + " only" : ""}</span></summary>
    ${g.needs ? `<div class="small" style="margin-top:8px"><span class="k">Assumes </span>${rich(g.needs)}</div>` : ""}
    <ol>${(g.how || []).map(h => `<li>${rich(h)}</li>`).join("")}</ol>
    ${g.easier ? `<div class="small" style="margin-top:8px"><span class="k">If it's too hard </span>${rich(g.easier)}</div>` : ""}
    ${g.forwhom ? `<div class="small muted" style="margin-top:6px;font-style:italic">${rich(g.forwhom)}</div>` : ""}</details>`;
}

/* ---------------------------------------------------------------- grades */
function courseSeg() {
  const cs = Object.entries(S.d.courses || {});
  return cs.length > 1 ? `<div class="seg">${cs.map(([id, c]) => `<button data-act="course" data-v="${id}" aria-pressed="${id === S.course}">${esc(c.name)}</button>`).join("")}</div>` : "";
}
function cellHTML(c, s, w) {
  const cell = weekCell(c, s.id, w);
  let dot;
  // One colour per week and a ring for missing work: the share-done fill and the homework dot underneath are in the label and on the student's page.
  if (cell.acc != null) dot = `<span class="dot" style="background:var(--q${band(cell.acc)})"></span>`;
  else dot = `<span class="dot ${cell.miss ? "miss" : "none"}"></span>`;
  const lab = `${s.name}, week ${w}: ` + (cell.acc != null ? `${Math.round(cell.acc)}% right, did ${Math.round(cell.att ?? 100)}% of the work` : cell.miss ? "missing" : cell.abs ? "absent" : "nothing scored") +
    (cell.hw === "done" ? ", homework done" : cell.hw === "notin" ? ", homework not in" : "") + (cell.claude ? ", scored by Claude, not checked yet" : "");
  return `<td><button class="cell" data-act="cell" data-sid="${s.id}" data-week="${w}" aria-label="${esc(lab)}" title="${esc(lab)}">${dot}${cell.claude ? '<span class="dia"></span>' : ""}</button></td>`;
}
const viewSeg = () => `<div class="seg"><button data-act="gmode" data-v="all" aria-pressed="${S.gmode === "all"}">Overview</button><button data-act="gmode" data-v="marks" aria-pressed="${S.gmode === "marks"}">Marks</button></div>`;
function viewGrades() {
  const c = courseOf(S.course);
  if (!c) return head({ title: "Grades", lede: "No courses in the gradebook folder yet." });
  if (S.gmode !== "all") S.gmode = "marks";
  const filt = S.akind !== "all" || S.amiss;
  const filtB = S.gmode === "marks" && desk() ? `<button class="iconb${filt ? " on" : ""}" data-act="mfilt" aria-expanded="${!!(S.mfilt || filt)}" aria-label="Filter" title="Filter">${I.filter}</button>` : "";
  const add = desk() ? `<button class="btn primary" data-act="add">${I.plus}Add</button>` : `<button class="iconb pri" data-act="add" aria-label="Add">${I.plus}</button>`;
  const h = headRow("Grades", courseSeg() + viewSeg(), filtB + add);
  if (S.gmode === "marks") return h + (desk() ? asgGrid(c) : markList(c));
  return h + overview(c);
}
const owesOf = c => c.students.map(s => ({ s, m: missingFor(c, s.id) })).filter(r => r.m.length).sort((a, b) => b.m.length - a.m.length);
// Two questions first (how is the class doing, who owes work), then everyone, lowest grade at the top.
function overview(c) {
  const cg = classGrade(c), owe = owesOf(c), nMiss = owe.reduce((a, r) => a + r.m.length, 0);
  const rows = c.students.map(s => ({ s, g: grade(c, s.id).grade })).sort((a, b) => (a.g == null) - (b.g == null) || a.g - b.g);
  // One dot a student, from 50 to 100, stacked where they share a place.
  const lanes = {}, dots = rows.filter(r => r.g != null).map(r => { const x = Math.round((Math.max(50, Math.min(100, r.g)) - 50) / 50 * 12), n = lanes[x] = (lanes[x] || 0) + 1;
    return n > 4 ? "" : `<i class="${r.g < 70 ? "lo" : ""}" style="left:${(x / 12 * 100).toFixed(1)}%;bottom:${(n - 1) * 11}px"></i>`; }).join("");
  const top = Math.max(1, ...owe.map(r => r.m.length)), init = n => String(n).split(/\s+/).map(w => w[0] || "").join("").slice(0, 2);
  const cards = `<div class="ocards"><button class="card ocard" data-act="sheet" data-v="average"><span class="lab">Average</span><b class="big">${cg.grade != null ? Math.round(cg.grade) : "—"}</b>${dots ? `<span class="dots" aria-hidden="true">${dots}</span><span class="ax" aria-hidden="true"><span>50</span><span>100</span></span>` : ""}</button>
    <button class="card ocard" data-act="sheet" data-v="owes"><span class="lab">Missing</span><b class="big${nMiss ? " low" : ""}">${nMiss}</b>${owe.length ? `<span class="mbars" aria-hidden="true">${owe.slice(0, desk() ? 8 : 6).map(r => `<span><i style="height:${Math.max(6, Math.round(44 * r.m.length / top))}px"></i>${esc(init(r.s.name))}</span>`).join("")}</span>` : ""}</button></div>`;
  const wk = weeksOf(c), all = wk.length ? Array.from({ length: wk[wk.length - 1] - wk[0] + 1 }, (_, i) => wk[0] + i) : [], ws = desk() ? all : all.slice(-6);
  const bars = s => ws.map(w => { const b = weekBar(c, s, w);
    return desk() ? `<button class="wb" data-act="cell" data-sid="${s.id}" data-week="${w}" aria-label="${esc(`${s.name}, week ${w}: ${b.say}`)}" title="${esc(`Week ${w}: ${b.say}`)}">${b.html}</button>` : `<span class="wb">${b.html}</span>`; }).join("");
  const gr = r => `<span class="gr${r.g != null && r.g < 70 ? " low" : ""}">${r.g != null ? Math.round(r.g) + "%" : "—"}</span>`;
  if (!desk()) return `<div class="ostack">${cards}<section class="card rows">${rows.map(r => `<button class="grow" data-act="student" data-sid="${r.s.id}"><b>${esc(r.s.name)}</b><span class="wbs" aria-hidden="true">${bars(r.s)}</span>${gr(r)}</button>`).join("")}</section></div>`;
  const n = new Map(owe.map(r => [r.s.id, r.m.length]));
  return `<div class="osplit">${cards}<section class="card rows"><div class="grow gh"><span>Student</span><span class="wbs">${ws.length ? `<span>${ws.length > 1 ? `Weeks ${ws[0]} to ${ws[ws.length - 1]}` : `Week ${ws[0]}`}</span>` : ""}</span><span class="ms">Missing</span><span class="gr">Grade</span></div>
    ${rows.map(r => `<div class="grow"><button class="gn" data-act="student" data-sid="${r.s.id}">${esc(r.s.name)}</button><span class="wbs">${bars(r.s)}</span><span class="ms${n.get(r.s.id) ? " low" : ""}">${n.get(r.s.id) || 0}</span>${gr(r)}</div>`).join("")}</section></div>`;
}
// A week as a bar: its height is the score, a dashed outline is missing work, a tick on the floor is nothing scored.
function weekBar(c, s, w) {
  const cell = weekCell(c, s.id, w), v = parseFloat(weekVal(c, s.id, w, cell)), miss = cell.miss || cell.hw === "notin", has = !isNaN(v);
  const say = [has ? `${Math.round(v)}%` : "", miss ? "work missing" : ""].filter(Boolean).join(", ") || (cell.abs ? "absent" : "nothing scored");
  const fill = has && (v > 0 || !miss) ? `<i class="${v < 70 ? "lo" : ""}" style="height:${Math.round(100 * Math.max(.12, Math.min(1, (v - 40) / 60)))}%"></i>` : "";
  return { say, html: `<span class="bar${miss ? " miss" : fill ? "" : " nil"}">${fill}</span>` };
}
// Every assignment across, every student down: what each one has, and what they still owe.
const AK = { all: ["All", () => true], TEST: ["Tests", col => col.kind === "TEST"], HW: ["Homework", col => col.kind === "HW" || col.kind === "XP"], CW: ["Worksheets", col => ["CW", "SUB"].includes(col.kind)], XT: ["Exit tickets", col => col.kind === "XT"] };
const ABBR = { CW: "WS", HW: "HW", XP: "XP", SUB: "Sub", TEST: "Test", XT: "Exit" };
function asgCell(col, s, sel) {
  const m = mark(col.id, s.id), base = `data-act="wcell" data-sid="${s.id}" data-cid="${col.id}"${sel ? ' aria-current="true"' : ""}`, dia = isClaude(m) ? '<span class="dia"></span>' : "";
  const lab = t => `aria-label="${esc(s.name)}, ${esc(col.title)}: ${esc(t)}" title="${esc(col.title)}: ${esc(t)}"`;
  if (sel && S.buf !== "") return `<button class="ac sc" ${base} ${lab("typing " + S.buf)}>${esc(S.buf)}</button>`;
  if (colX(col)) return `<button class="ac x" ${base} ${lab("excused for the class")}>Ex</button>`;
  if (!m) return `<button class="ac none" ${base} ${lab("no mark")}></button>`;
  if (col.kind === "XP" && m.status === "notin") return `<button class="ac st" ${base} ${lab("not in (extra practice, not owed)")}>✗${dia}</button>`;
  if (m.status === "missing" || m.status === "notin") return `<button class="ac miss" ${base} ${lab(m.status === "notin" ? "not in" : "missing")}>${m.status === "notin" ? "✗" : "M"}${dia}</button>`;
  if (isComp(col)) {
    const x = hwPart(m, col);
    if (x) return `<button class="ac hw${m.status}" ${base} ${lab(LABEL[m.status] + (x.acc != null ? `, ${Math.round(100 * x.acc)}% right` : ""))}>${m.status === "done" ? "✓" : "½"}${x.acc != null ? `<small>${Math.round(100 * x.acc)}</small>` : ""}${dia}</button>`;
  }
  if (isScored(m) && m.pts != null) {
    const p = col.kind === "TEST" ? testPct(m, col) : pct(m, col);
    // Under 70 is bold rust, the 70s amber ink, everything else plain ink: no pale greens that vanish on the card.
    return `<button class="ac sc${p == null ? "" : p < 70 ? " lo" : p < 80 ? " mid" : ""}" ${base} ${lab(Math.round(p ?? 0) + "%")}>${fmt(p)}${dia}</button>`;
  }
  return `<button class="ac st" ${base} ${lab(LABEL[m.status] || m.status)}>${{ absent: "A", excused: "Ex", nopage: "?", scored: "?", late: "?" }[m.status] || "?"}${dia}</button>`;
}
// Columns grouped by week, the type as the label under it. Only tests and homework count toward
// the grade, so everything else is shaded. The name column is solid with an edge shadow and the
// grid snaps to whole columns, so nothing peeks out from under it as a fragment.

const byWeek = c => c.columns.map((col, i) => ({ col, i })).sort((a, b) => (a.col.week ?? 99) - (b.col.week ?? 99) || String(a.col.due || "").localeCompare(String(b.col.due || "")) || a.i - b.i).map(x => x.col);
const marksCols = c => byWeek(c).filter((AK[S.akind] || AK.all)[1]);
const owedIn = (cols, s) => cols.filter(col => !colX(col) && col.kind !== "XP" && col.kind !== "XT" && ["missing", "notin"].includes((mark(col.id, s.id) || {}).status)).length;
const marksRows = (c, cols) => S.amiss ? c.students.filter(s => owedIn(cols, s)) : c.students;
// The one to open on: the newest work already due, not next week's.
function latestCol(cols) {
  const today = new Date().toLocaleDateString("en-CA"), past = cols.filter(x => x.due ? x.due <= today : S.d.week == null || x.week == null || x.week <= S.d.week);
  return past[past.length - 1] || cols[cols.length - 1] || null;
}
const colWhen = col => `${KIND[col.kind] || col.kind}${col.due ? " · " + niceDate(col.due) : col.week != null ? " · Week " + col.week : ""}`;
const restBtn = (c, col) => { const left = c.students.filter(st => !mark(col.id, st.id)).length;
  return isComp(col) && !colX(col) && left && left < c.students.length ? `<button class="btn sunk block" data-act="hwrest" data-v="done" data-cid="${col.id}"${S.save === "ro" ? " disabled" : ""}>Mark the other ${left} done</button>` : ""; };
// Phone: one assignment at a time, every student under it.
function markList(c) {
  const cols = byWeek(c); if (!cols.length) return '<div class="card empty">No assignments yet</div>';
  let i = cols.findIndex(x => x.id === S.mcol); if (i < 0) i = cols.indexOf(latestCol(cols));
  const col = cols[i], ro = S.save === "ro" ? " disabled" : "", quick = [["done", "Done"], ["partial", "Part"], ["notin", "Not in"]];
  const nav = `<div class="mnav"><button class="iconb" data-act="mcol" data-cid="${(cols[i - 1] || {}).id || ""}" aria-label="Earlier assignment"${i > 0 ? "" : " disabled"}>${I.l}</button><button class="mt" data-act="sheet" data-v="pickcol"><b>${esc(col.title)}</b><small>${esc(colWhen(col))}</small></button><button class="iconb" data-act="mcol" data-cid="${(cols[i + 1] || {}).id || ""}" aria-label="Later assignment"${i < cols.length - 1 ? "" : " disabled"}>${I.r}</button></div>`;
  const row = s => { const m = mark(col.id, s.id), st = (m || {}).status, dia = isClaude(m) ? '<span class="dia"></span>' : "";
    const open = `data-act="edit" data-sid="${s.id}" data-cid="${col.id}"`;
    const known = !st || quick.some(([v]) => v === st);
    const right = isComp(col) && !colX(col) && known ? `<div class="mq">${quick.map(([v, t]) => `<button class="${v}" data-act="hwset" data-v="${v}" data-sid="${s.id}" data-cid="${col.id}" aria-pressed="${st === v}" aria-label="${esc(s.name)}: ${t}"${ro}>${t}</button>`).join("")}</div>`
      : `<button class="mv${["missing", "notin"].includes(st) ? " bad" : ""}" ${open}>${colX(col) ? "Excused" : !m ? "—" : isScored(m) && m.pts != null ? `${m.pts}<small>/${esc(m.outOf || col.outOf)}</small>` : esc(LABEL[st] || st)}</button>`;
    return `<div class="mrow"><button class="mn" ${open}>${esc(s.name)}${dia}</button>${right}</div>`; };
  return `${nav}<section class="card rows">${c.students.map(row).join("")}</section>${restBtn(c, col)}`;
}
// Laptop: the whole gradebook. Tests and homework count toward the grade, so everything else is shaded.
// The chosen cell opens in the panel beside it; typing scores it.
const gradeCounts = col => col.kind === "TEST" || col.kind === "HW";
function asgGrid(c) {
  if (!AK[S.akind]) S.akind = "all";
  const cols = marksCols(c), rows = marksRows(c, cols);
  const bar = S.mfilt || S.akind !== "all" || S.amiss ? `<div class="row noprint" style="margin-bottom:12px;justify-content:space-between"><div class="row" style="gap:6px">${Object.entries(AK).map(([k, [t]]) => `<button class="chip" data-act="akind" data-v="${k}" aria-pressed="${S.akind === k}">${t}</button>`).join("")}</div>
    <button class="toggle" data-act="amiss" aria-pressed="${!!S.amiss}"><span class="sw2" aria-hidden="true"></span>Only who owes work</button></div>` : "";
  if (!cols.length) return bar + '<div class="card empty">No assignments</div>';
  if (!rows.length) return bar + '<div class="card empty">Nobody owes work</div>';
  if (!S.sel || !cols.some(x => x.id === S.sel.cid) || !rows.some(s => s.id === S.sel.sid)) { S.sel = { sid: rows[0].id, cid: S.sel && cols.some(x => x.id === S.sel.cid) ? S.sel.cid : latestCol(cols).id }; S.buf = ""; }
  const groups = []; for (const col of cols) { const g = groups[groups.length - 1]; if (g && g.week === col.week) g.n++; else groups.push({ week: col.week, n: 1 }); }
  const extra = (col, i) => `${gradeCounts(col) ? "" : " dim"}${i && cols[i - 1].week !== col.week ? " wk0" : ""}${col.id === S.sel.cid ? " scol" : ""}`;
  const when = col => col.due ? niceDate(col.due).replace(/^\w+\s/, "") : "";
  let g = `<section class="card" style="padding:10px 0 8px"><div class="scroll snap" data-keepx="asg-${S.course}-${S.akind}" data-endx="1"><div class="agrid" style="grid-template-columns:var(--nmw) repeat(${cols.length},56px) 68px">
    <div class="ah nm0" style="grid-row:span 2">Student</div>${groups.map(gr => `<div class="ag" style="grid-column:span ${gr.n}">${gr.week != null ? "Wk " + gr.week : "—"}</div>`).join("")}<div class="ah r colG" style="grid-row:span 2">Grade</div>
    ${cols.map((col, i) => `<button class="ah${extra(col, i)}" data-act="sheetcol" data-cid="${col.id}" title="${esc(col.title)}${gradeCounts(col) ? "" : " · doesn't count"}"><span class="ak ${col.kind}">${ABBR[col.kind] || col.kind}</span>${when(col) ? `<small>${esc(when(col))}</small>` : ""}</button>`).join("")}`;
  for (const s of rows) { const gr = grade(c, s.id).grade;
    g += `<button class="an" data-act="student" data-sid="${s.id}">${esc(s.name)}</button>${cols.map((col, i) => asgCell(col, s, S.sel.sid === s.id && S.sel.cid === col.id).replace('class="ac', `class="ac${extra(col, i)}`)).join("")}<div class="ar colG ${gr != null && gr < 70 ? "low" : ""}">${gr != null ? fmt(gr) + "%" : "—"}</div>`; }
  g += `</div></div></section>`;
  const fc = findCol(S.sel.cid), st = c.students.find(s => s.id === S.sel.sid);
  return bar + `<div class="split"><div class="main">${g}</div><aside class="card inspector" aria-label="Edit mark"><div class="lab">${esc(fc.col.title)}</div><button class="link insn" data-act="student" data-sid="${st.id}">${esc(st.name)}</button>${editorHTML(fc.col, st.id, true)}${restBtn(c, fc.col)}</aside></div>`;
}
// The week column says something for everyone: the sheets' % right, else the homework's share
// done, else Ex when everything that week was excused, else "—" for nothing marked yet.
function weekVal(c, sid, w, cell) {
  if (cell.acc != null) return Math.round(cell.acc) + "%";
  const cols = c.columns.filter(x => x.week === w && !colX(x)), ms = cols.map(col => ({ col, m: mark(col.id, sid) })).filter(x => x.m);
  const hw = ms.map(x => x.col.kind === "HW" ? hwPart(x.m, x.col) : null).filter(Boolean);
  if (hw.length) return Math.round(100 * hw.reduce((a, x) => a + x.score, 0) / hw.length) + "%";
  if (ms.length && ms.every(x => x.m.status === "excused")) return "Ex";
  if (ms.length && ms.every(x => ["excused", "absent"].includes(x.m.status))) return "Absent";
  return "—";
}

/* ---------------------------------------------------------------- the mark editor */
function editorHTML(col, sid, bare) {
  const m = mark(col.id, sid) || {}, comp = isComp(col), out = m.outOf || col.outOf;
  const ro = S.save === "ro" ? " disabled" : "";
  const ed = `data-sid="${sid}" data-cid="${col.id}"`;
  const opts = comp ? [["done", "Done"], ["partial", "Partial"], ["notin", "Not in"], ["absent", "Absent"], ["excused", "Excused"]]
    : [["scored", "Scored"], ["missing", "Missing"], ["absent", "Absent"], ["excused", "Excused"], ["nopage", "Not sorted"]];
  const cur = m.status === "late" ? "scored" : m.status;
  let h = `<div class="ed">`;
  if (!bare) h += `<div class="eh"><button class="link et" style="color:var(--fg)" data-act="sheetcol" data-cid="${col.id}">${esc(col.title)}</button><span class="small muted">${KIND[col.kind] || col.kind}${!comp && col.items ? " · " + col.items.length + " problems" : ""}${colX(col) ? " · excused for the class" : ""}</span></div>`;
  if (isClaude(m)) h += `<div class="claude"><span><span class="dia"></span>Claude scored this${m.scan ? " from the scan" : ""}${m.conf && m.conf !== "high" ? " — not sure" : ""}. Not checked yet.</span><button class="btn inkb" style="min-height:40px" data-act="accept" ${ed}${ro}>Approve</button></div>`;
  if (m.proposed) h += `<div class="claude"><span><span class="dia"></span>Claude suggests ${esc(m.proposed.pts)}/${esc(m.proposed.outOf)}${m.proposed.note ? " — " + esc(m.proposed.note) : ""}</span><button class="btn inkb" style="min-height:40px" data-act="useprop" ${ed}${ro}>Use it</button></div>`;
  h += `<div class="stat">${opts.map(([v, t]) => `<button data-act="status" data-v="${v}" ${ed} aria-pressed="${cur === v}"${ro}>${t}</button>`).join("")}</div>`;
  if (!comp && col.kind !== "XT" && isScored(m)) {
    h += `<div class="ptsrow"><button class="stepb" data-act="ptsstep" data-v="-1" ${ed} aria-label="One point less"${ro}>−</button>
      <div style="flex:1;text-align:center"><label class="k" style="display:block" for="pts-${sid}-${col.id}">Points</label><input id="pts-${sid}-${col.id}" inputmode="decimal" data-f="pts" ${ed} value="${m.pts ?? ""}"${ro}> <span class="of">of</span> <input aria-label="Out of" inputmode="decimal" data-f="outOf" ${ed} value="${out ?? ""}" style="width:64px;font-size:18px"${ro}></div>
      <button class="stepb" data-act="ptsstep" data-v="1" ${ed} aria-label="One point more"${ro}>+</button></div>
      <div class="small muted" style="text-align:center;margin-top:-6px">${m.pts != null && out ? Math.round(100 * m.pts / out) + "% right · " : ""}out of = 2 × problems tried${col.outOf ? " · full packet " + col.outOf : ""}</div>`;
    if (col.items && col.items.length) {
      const codes = (m.r || col.items.map(() => "-").join(" ")).split(" ");
      h += `<div><div class="k" style="margin-bottom:6px">Problem by problem · tap to change</div><div class="codes">${col.items.map((it, i) => { const k = codes[i] || "-";
        return `<button class="${k === "2" ? "c2" : k === "1" ? "c1" : k === "0" ? "c0" : "cb"}" data-act="code" data-v="${i}" ${ed} title="${esc(it)}: ${k === "2" ? "right" : k === "1" ? "method only" : k === "0" ? "wrong" : "blank"}" aria-label="${esc(it)}"${ro}></button>`; }).join("")}</div></div>`;
    }
    h += `<label class="chk"><input type="checkbox" data-f="inc" ${ed} ${m.inc ? "checked" : ""}${ro}> Incomplete (say where they stopped in the note)</label>`;
  }
  if (comp && col.kind === "HW") h += `<div class="ptsrow"><div style="flex:1"><label class="k" style="display:block;margin-bottom:4px" for="pts-${sid}-${col.id}">Accuracy (optional)</label><input id="pts-${sid}-${col.id}" inputmode="decimal" data-f="pts" ${ed} value="${m.pts ?? ""}" placeholder="—"${ro}> <span class="of">of</span> <input aria-label="Out of" inputmode="decimal" data-f="outOf" ${ed} value="${m.outOf ?? ""}" placeholder="10" style="width:64px;font-size:18px"${ro}></div></div>
    <div class="small muted" style="margin-top:-6px">Counts ${weights().accuracy}% of this homework when it's there; done counts ${weights().completion}%.</div>`;
  if (col.kind === "XT" && isScored(m)) h += `<div class="xseg" role="group" aria-label="Exit ticket">${[[2, "✓", "r"], [1, "½", "h"], [0, "✗", "w"]].map(([v, t, c]) => `<button class="${c}" data-act="xt" data-v="${c}" ${ed} aria-pressed="${m.pts === v}"${ro}>${t}</button>`).join("")}</div>`;
  h += `<div><label class="k" style="display:block;margin-bottom:6px" for="note-${sid}-${col.id}">Note</label><textarea id="note-${sid}-${col.id}" data-f="note" ${ed} placeholder="e.g. scaled the bottom but not the top"${ro}>${esc(m.note || "")}</textarea></div>`;
  if (m.scan) h += `<a class="link small" href="api/file?p=${encodeURIComponent(m.scan)}" target="_blank" rel="noopener">Open the scan</a>`;
  return h + `</div>`;
}

/* ---------------------------------------------------------------- students */
function spark(wk, low, ref = 70) {
  if (!wk.length) return "";
  const n = wk.length, y = a => 38 - a * 0.36, x = i => n < 2 ? 110 : i * 220 / (n - 1);
  return `<svg viewBox="0 0 220 40" width="100%" height="40" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="220" y1="${y(ref ?? 70)}" y2="${y(ref ?? 70)}" stroke="var(--line2)" stroke-dasharray="4 4"/><polyline points="${wk.map((a, i) => x(i).toFixed(1) + "," + y(a).toFixed(1)).join(" ")}" fill="none" stroke="${low ? "var(--q5)" : "var(--accent)"}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function viewStudents() {
  const c = courseOf(S.course);
  if (!c) return head({ title: "Students", lede: "No courses in the gradebook folder yet." });
  const nd = new Map(needs(c).map(n => [n.sid, n.txt])), cs = classStats(c);
  let list = c.students.map(s => ({ s, x: stats(c, s.id), g: grade(c, s.id), p: S.d.profiles[s.id] || {} }));
  if (S.filter === "flag") list = list.filter(r => nd.has(r.s.id));
  if (S.sort === "low") list.sort((a, b) => (a.g.grade ?? 999) - (b.g.grade ?? 999));
  if (S.sort === "miss") list.sort((a, b) => missingFor(c, b.s.id).length - missingFor(c, a.s.id).length);
  const hwc = c.columns.filter(col => col.kind === "HW" && !colX(col));
  const sortSel = `<label class="sortl">Sort <select data-sortsel="1" aria-label="Sort students">${[["name", "Name"], ["low", "Lowest grade first"], ["miss", "Most missing"]].map(([v, t]) => `<option value="${v}"${S.sort === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  return head({ eyebrow: `${esc(c.name)} · ${c.students.length} students`, title: "Students", tools: courseSeg() }) +
    `<div class="row noprint" style="margin-bottom:12px;justify-content:space-between"><div class="row" style="gap:6px"><button class="chip" data-act="filter" data-v="all" aria-pressed="${S.filter === "all"}">Everyone · ${c.students.length}</button><button class="chip" data-act="filter" data-v="flag" aria-pressed="${S.filter === "flag"}">Needs a check-in · ${nd.size}</button></div>${sortSel}</div>
    ${cs.acc != null ? `<p class="small muted" style="margin:-4px 0 10px">The dashed line on each graph is the class average, ${fmt(cs.acc)}% right.</p>` : ""}
    <div class="cards">${list.map(({ s, x, g, p }) => { const tt = trendTxt(x.trend), low = g.grade != null && g.grade < 70, why = nd.get(s.id);
      // Only homework that has a mark gets a square; excused and absent are counted in words, never drawn as a gap.
      const hm = hwc.map(col => ({ col, st: (mark(col.id, s.id) || {}).status })), drawn = hm.filter(h => ["done", "partial", "notin"].includes(h.st)), off = hm.filter(h => ["excused", "absent"].includes(h.st)).length;
      const inN = drawn.filter(h => h.st !== "notin").length, part = drawn.filter(h => h.st === "partial").length;
      return `<button class="scard" data-act="student" data-sid="${s.id}">
        <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div style="font-size:18px;font-weight:700">${esc(s.name)}</div><div class="small trend ${x.n >= 4 ? tt[1] : "muted"}" title="${x.n >= 4 ? "Worksheets: the last weeks against the first" : ""}">${x.n >= 4 ? tt[0] : x.n + " sheets scored"}</div></div><div style="text-align:right"><div style="font-size:28px;font-weight:800;line-height:1.1" class="${low ? "low" : ""}">${g.grade != null ? fmt(g.grade) + "%" : "—"}</div><div class="small muted">grade</div></div></div>
        ${why ? `<span class="why">${esc(why)}</span>` : ""}
        <div class="row small muted" style="justify-content:space-between"><span>Worksheets, week by week</span><b style="color:var(--fg2)">${fmt(x.avg)}${x.avg != null ? "% right" : ""}</b></div>
        ${spark(x.weeks, x.trend < -4, cs.acc)}
        <div class="row small muted" style="justify-content:space-between"><span>Finishes the packet</span><b style="color:var(--fg2)">${fmt(x.att)}${x.att != null ? "%" : ""}</b></div><div class="meter" style="margin-top:-6px"><i style="width:${Math.round(x.att || 0)}%"></i></div>
        <div class="row small muted" style="justify-content:space-between"><span>Homework ${drawn.length ? `${inN} of ${drawn.length} in${part ? ` · ${part} partial` : ""}` : "none marked"}${off ? ` · ${off} excused or away` : ""}</span><span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${drawn.map(h => `<span class="sq ${h.st}" title="${esc(h.col.title)}: ${esc(LABEL[h.st])}"></span>`).join("")}</span></div>
        <div style="font-size:14px;color:var(--fg2);border-top:1px solid var(--line);padding-top:10px">${esc(p.focus || (x.miss ? x.miss + " missing sheet" + (x.miss > 1 ? "s" : "") + "." : "No focus note yet."))}</div></button>`; }).join("") ||
    '<div class="card empty" style="grid-column:1/-1">Nobody is flagged. Missing work, a last sheet under 60% or homework not in shows here.</div>'}</div>`;
}
function viewStudent() {
  const f = findStudent(S.sid), c = f.c, st = f.s; S.course = f.cid;
  const i = c.students.findIndex(s => s.id === st.id), prev = c.students[(i - 1 + c.students.length) % c.students.length], next = c.students[(i + 1) % c.students.length];
  const x = stats(c, st.id), g = grade(c, st.id), p = S.d.profiles[st.id] || {}, tt = trendTxt(x.trend), low = x.avg != null && x.avg < 65;
  const ws = weeksOf(c).map(w => ({ w, cell: weekCell(c, st.id, w) }));
  const sh = c.columns.filter(col => !isComp(col) && !colX(col)).map(col => ({ col, m: mark(col.id, st.id) })).filter(r => r.m && r.m.status !== "nopage").reverse();
  const shown = S.showAll ? sh : sh.slice(0, 6);
  const inGroup = (() => { const day = todayKey(); if (!day) return null; const k = dayList(day).find(x => x.c.course === f.cid); return k && needs(c).slice(0, 6).some(n => n.sid === st.id) ? k : null; })();
  const tools = `<button class="btn noprint" data-act="student" data-sid="${prev.id}">← ${esc(first(prev.name))}</button><button class="btn noprint" data-act="student" data-sid="${next.id}">${esc(first(next.name))} →</button>${desk() ? '<button class="btn primary noprint" data-act="print">Print for a conference</button>' : ""}`;
  let h = head({ back: [S.back || "students", S.back === "grades" ? "Grades" : "Students"], eyebrow: esc(c.name), title: esc(st.name), tools,
    lede: `${x.n} sheets scored · homework ${esc(x.hw)}${x.owed ? ` · owes ${x.owed} from absences` : ""}${missingFor(c, st.id).length ? ` · ${missingFor(c, st.id).length} missing` : ""}` });
  const profile = S.editProfile ? `<div class="stack"><label class="k" for="pf">Focus</label><textarea id="pf" data-draft="pf">${esc(p.focus || "")}</textarea><label class="k" for="ps">Solid (comma separated)</label><input type="text" id="ps" data-draft="ps" value="${esc((p.solid || []).join(", "))}"><label class="k" for="pw">Work on (comma separated)</label><input type="text" id="pw" data-draft="pw" value="${esc((p.work || []).join(", "))}"><div class="row"><button class="btn primary" data-act="profsave" data-sid="${st.id}">Save</button><button class="btn sunk" data-act="profcancel">Cancel</button></div></div>`
    : `<div style="font-size:15px">${esc(p.focus || "No focus note yet.")}</div>
       ${(p.solid || []).length ? `<div class="row" style="margin-top:8px;gap:6px"><span class="k" style="color:var(--accent-ink);width:56px">Solid</span>${p.solid.map(t => `<span class="tag good">${esc(t)}</span>`).join("")}</div>` : ""}
       ${(p.work || []).length ? `<div class="row" style="margin-top:6px;gap:6px"><span class="k" style="color:var(--warn-ink);width:56px">Work on</span>${p.work.map(t => `<span class="tag work">${esc(t)}</span>`).join("")}</div>` : ""}
       ${inGroup ? `<button class="btn sunk noprint" style="margin-top:10px;width:100%;justify-content:space-between" data-act="openday" data-day="${todayKey()}" data-cls="${inGroup.k}">In today's plan · ${esc(inGroup.c.short || inGroup.c.name)} small group ${I.r}</button>` : ""}`;
  h += `<div class="kpis three" style="margin-bottom:12px">
    <div class="card kpi"><div class="k">Grade</div><div class="v ${g.grade != null && g.grade < 70 ? "low" : ""}">${g.grade != null ? fmt(g.grade) + "%" : "—"}</div>
      <div class="glrow small"><span>Tests · ${g.nTests}</span><b>${g.tests != null ? fmt(g.tests) + "%" : "none yet"}</b></div>
      <div class="glrow small"><span>Homework · ${g.nHw}</span><b>${g.homework != null ? fmt(g.homework) + "%" : "none yet"}</b></div>
      ${g.nHw ? `<div class="small muted">${fmt(g.comp)}% done${g.nAcc ? ` · ${fmt(g.acc)}% right on ${g.nAcc} scored` : " · no accuracy scores yet"}</div>` : ""}</div>
    <div class="card kpi"><div class="k">Worksheets · don't count</div><div class="v ${low ? "low" : ""}">${fmt(x.avg)}${x.avg != null ? "%" : ""}</div><div class="small ${x.n >= 4 ? tt[1] : "muted"}">${x.n >= 4 ? tt[0] + " · " : ""}${x.last ? Math.round(x.last.p) + "% on the latest sheet" : "No scored sheets yet"}</div>${spark(x.weeks, x.trend < -4)}</div>
    <div class="card kpi"><div class="k">Finishes the packet</div><div class="v">${fmt(x.att)}${x.att != null ? "%" : ""}</div><div class="small muted">average share attempted</div><div class="meter" style="margin-top:10px"><i style="width:${Math.round(x.att || 0)}%"></i></div></div>
    <div class="card" style="grid-column:1/-1;min-width:0"><div class="row" style="justify-content:space-between"><span class="k">Focus and skills</span>${S.editProfile ? "" : '<button class="link small noprint" data-act="profedit">Edit focus and skills</button>'}</div><div style="margin-top:6px">${profile}</div></div></div>`;
  h += `<section class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><h2 class="h2">Week by week</h2><span class="small muted">Column: right, of what was tried · bar: share of the work done</span></div>
    <div class="scroll" style="margin-top:10px" data-keepx="wbw" data-endx="1"><div class="cols">${ws.map(({ w, cell }) => `<button class="wcol" style="border:0;background:none;padding:0" data-act="cell" data-sid="${st.id}" data-week="${w}"><div class="p ${cell.acc != null && cell.acc < 60 ? "low" : "muted"}">${cell.acc != null ? Math.round(cell.acc) + "%" : cell.miss ? "Missing" : cell.abs ? "Absent" : ""}</div><div class="well">${cell.acc != null ? `<i style="height:${Math.max(3, cell.acc)}%;background:var(--q${band(cell.acc)})"></i>` : ""}</div><div class="att"><i style="width:${cell.att != null ? Math.round(cell.att) : 0}%"></i></div><div class="l">Wk ${w}</div></button>`).join("")}</div></div></section>`;
  h += `<section class="card" style="margin-bottom:12px"><h2 class="h2" style="margin-bottom:4px">Sheets, newest first</h2>${shown.map(({ col, m }) => {
    const pc = isScored(m) ? pct(m, col) : null;
    return `<div class="lrow"><div class="w small muted">Week ${col.week ?? ""}</div><button class="link" style="color:var(--fg);display:flex;gap:7px;align-items:center" data-act="sheetcol" data-cid="${col.id}">${esc(col.title)}${col.kind !== "CW" ? ` <span class="stchip">${KIND[col.kind] || col.kind}</span>` : ""}${isClaude(m) ? '<span class="dia"></span>' : ""}</button>
      <div class="sc">${pc != null ? `<div class="meter"><i style="width:${Math.round(pc)}%;background:var(--q${band(pc)})"></i></div><b>${Math.round(pc)}%${m.inc ? '<span style="color:var(--q5)" title="Incomplete">•</span>' : ""}</b>` : `<span class="stchip ${m.status === "missing" ? "bad" : ""}">${esc(LABEL[m.status] || m.status)}</span>`}</div>
      <button class="nt" data-act="edit" data-sid="${st.id}" data-cid="${col.id}" aria-label="Edit ${esc(col.title)}">${esc(m.note || "No note")}</button></div>`; }).join("") || '<div class="small muted">Nothing scored yet.</div>'}
    ${sh.length > 6 ? `<button class="link noprint" data-act="showall" style="padding:12px 0">${S.showAll ? "Show fewer" : "Show all " + sh.length + " sheets"}</button>` : ""}</section>`;
  const hwc = c.columns.filter(col => isComp(col) && !colX(col));
  if (hwc.length) h += `<section class="card"><h2 class="h2">Homework</h2><div class="row" style="gap:6px;margin-top:10px">${hwc.map(col => { const s = (mark(col.id, st.id) || {}).status;
    return `<button class="stchip ${s === "done" || s === "partial" ? "ok" : s === "notin" ? "bad" : ""}" style="min-height:34px" data-act="edit" data-sid="${st.id}" data-cid="${col.id}">Wk ${col.week} · ${esc(short(col.title))}: ${esc(LABEL[s] || "No mark")}</button>`; }).join("")}</div></section>`;
  h += notesSection(c, st);
  return h;
}
// Everything said about one student, newest first: the notes added here and the notes on each
// of their marks. It builds up all year, so report cards start from it.
function notesFor(c, sid) {
  const out = ((S.d.snotes || {})[sid] || {}).items || [];
  const list = out.map(n => ({ own: true, id: n.id, at: n.at, text: n.text, col: n.col ? c.columns.find(x => x.id === n.col) : null }));
  for (const col of c.columns) { const m = mark(col.id, sid); if (m && m.note) list.push({ own: false, at: m.at || col.due || "", text: m.note, col, by: m.by }); }
  return list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function notesSection(c, st) {
  const list = notesFor(c, st.id), ro = S.save === "ro" ? " disabled" : "";
  const when = at => at ? new Date(at).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
  return `<section class="card notes" style="margin-top:12px"><div class="row" style="justify-content:space-between"><h2 class="h2">Notes · for report cards</h2>${list.length ? `<button class="btn sunk noprint" data-act="copynotes" data-sid="${st.id}">${I.copy}Copy all</button>` : ""}</div>
    <div class="addnote noprint"><textarea id="sn-${st.id}" data-draft="sn-${st.id}" placeholder="Anything worth remembering about ${esc(first(st.name))}. Claude reads these too."${ro}></textarea>
      <div class="row"><select id="snc-${st.id}" aria-label="About"><option value="">About: in general</option>${c.columns.slice().reverse().map(col => `<option value="${col.id}">${esc((ABBR[col.kind] || col.kind) + (col.week != null ? " wk " + col.week : "") + " · " + short(col.title))}</option>`).join("")}</select><button class="btn primary" data-act="snadd" data-sid="${st.id}"${ro}>Add note</button></div></div>
    ${(S.allNotes ? list : list.slice(0, 8)).map(n => `<div class="nrow"><div class="small muted">${esc(when(n.at))}</div><div><div>${human(n.text)}</div>${n.col ? `<button class="link small" data-act="sheetcol" data-cid="${n.col.id}">${esc(n.col.title)}</button>` : ""}${!n.own ? ` <span class="small muted">· note on the mark${n.by === "claude" ? ", from Claude" : ""}</span>` : ""}</div>${n.own ? `<button class="iconb mini noprint" data-act="sndel" data-sid="${st.id}" data-v="${n.id}" aria-label="Remove this note"${ro}>${I.x}</button>` : "<span></span>"}</div>`).join("") || '<div class="small muted" style="margin-top:8px">No notes yet.</div>'}
    ${list.length > 8 ? `<button class="link noprint" data-act="allnotes" style="padding:12px 0">${S.allNotes ? "Show the newest 8" : "Show all " + list.length + " notes"}</button>` : ""}</section>`;
}

/* ---------------------------------------------------------------- one assignment */
function viewSheet() {
  const f = findCol(S.cid), c = f.c, col = f.col; S.course = f.cid;
  const md = S.d.marks[col.id] || {}, xd = colX(col), comp = isComp(col);
  const same = c.columns.filter(x => x.week === col.week);
  const rows = c.students.map(s => { const m = mark(col.id, s.id); return { s, m, p: isScored(m) ? (col.kind === "TEST" ? testPct(m, col) : pct(m, col)) : null }; });
  const sc = rows.filter(r => r.p != null), avg = sc.length ? sc.reduce((a, r) => a + r.p, 0) / sc.length : null;
  const tools = `${comp ? `<button class="btn noprint" data-act="hwedit" data-cid="${col.id}">Edit</button>` : ""}${col.kind !== "XT" ? `<button class="btn primary noprint" data-act="qscore" data-cid="${col.id}">${I.check}Score the class</button>` : ""}<button class="btn noprint" data-act="excuse" data-cid="${col.id}">${xd ? "Count this assignment again" : "Excuse for the whole class"}</button>`;
  let h = head({ back: ["grades", "Grades"], eyebrow: `${esc(c.name)} · Week ${col.week ?? ""}`, title: esc(col.title), tools,
    lede: `${KIND[col.kind] || col.kind}${col.due ? " · due " + esc(niceDate(col.due)) : ""}${!comp && col.items ? ` · ${col.items.length} problems` : ""}${!comp ? ` · ${sc.length} of ${c.students.length} scored` : ""}${col.kind === "TEST" ? ` · out of ${esc(col.outOf ?? "?")}, counts toward the grade` : col.kind === "HW" ? " · counts toward the grade" : " · shown, doesn't count"}` });
  if (same.length > 1) h += `<div class="strip noprint" style="margin-bottom:12px">${same.map(x => `<button class="chip" data-act="sheetcol" data-cid="${x.id}" aria-pressed="${x.id === col.id}">${x.kind !== "CW" ? (KIND[x.kind] || x.kind) + " · " : ""}${esc(x.title)}</button>`).join("")}</div>`;
  if (xd) h += `<div class="note-soft" style="margin-bottom:12px">Excused for everyone. It's left out of every average, homework count and missing count. The marks are kept, so counting it again brings them back.</div>`;
  if (col.q) h += `<div class="exit" style="margin-bottom:12px">${rich(col.q)}${col.a ? `<div class="a">${rich(col.a)}</div>` : ""}</div>`;
  h += '<div class="stack">';
  if (!comp && sc.length) {
    const tops = [2, 66, 16, 66];
    h += `<section class="card"><h2 class="h2">How the class did · average ${fmt(avg)}%</h2><div class="dist"><div class="line"></div>${sc.slice().sort((a, b) => a.p - b.p).map((r, i) => {
      const left = `calc(${r.p.toFixed(1)}% * 0.96 + 2%)`;
      return `<span class="pt" style="left:${left};background:var(--q${band(r.p)})"></span><button class="lb" style="left:${left};top:${tops[i % 4]}px" data-act="edit" data-sid="${r.s.id}" data-cid="${col.id}">${esc(first(r.s.name))} <span class="muted">${Math.round(r.p)}%</span></button>`; }).join("")}</div>
      <div class="row small muted" style="justify-content:space-between"><span>0%</span><span>50%</span><span>100%</span></div></section>`;
  }
  const pr = rows.filter(r => r.m && r.m.r);
  if (!comp && col.items && pr.length) {
    const n = col.items.length, tpl = `grid-template-columns:84px repeat(${n},minmax(14px,1fr)) 48px`;
    const sec = col.items.map((it, i) => i === 0 || String(it).replace(/[a-z]+$/i, "") !== String(col.items[i - 1]).replace(/[a-z]+$/i, ""));
    const tally = col.items.map((_, i) => ({ i, tried: pr.filter(r => (r.m.r.split(" ")[i] || "-") !== "-").length, right: pr.filter(r => r.m.r.split(" ")[i] === "2").length }));
    h += `<section class="card"><div class="row" style="justify-content:space-between"><h2 class="h2">Problem by problem</h2><div class="legend" style="margin:0"><span><i class="sq c2"></i>Right</span><span><i class="sq c1"></i>Method only</span><span><i class="sq c0"></i>Wrong</span><span><i class="sq cb"></i>Blank</span></div></div>
      <div class="scroll" style="margin-top:10px"><div style="min-width:${Math.max(560, 140 + n * 20)}px;display:flex;flex-direction:column;gap:4px">
      <div class="pg" style="${tpl}"><span></span>${col.items.map((it, i) => `<span class="h${sec[i] ? " s" : ""}">${esc(it)}</span>`).join("")}<span></span></div>
      ${pr.map(r => `<div class="pg" style="${tpl}"><button class="link small" style="color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-act="edit" data-sid="${r.s.id}" data-cid="${col.id}">${esc(first(r.s.name))}</button>${r.m.r.split(" ").map((k, i) => `<span class="q ${k === "2" ? "c2" : k === "1" ? "c1" : k === "0" ? "c0" : "cb"}" title="${esc(col.items[i] || "")}"></span>`).join("")}<span class="small" style="text-align:right;font-weight:700">${fmt(r.p)}%</span></div>`).join("")}
      <div class="pg" style="${tpl};border-top:1px solid var(--line);padding-top:6px"><span class="small muted">Got it</span>${tally.map(t => `<span class="h ${t.tried && t.right / t.tried < .5 ? "low" : ""}" style="font-weight:700">${t.right}</span>`).join("")}<span></span></div></div></div></section>`;
    const missed = tally.filter(t => t.tried >= 2 && t.right / t.tried < .5), solid = tally.filter(t => t.tried >= 3 && t.right / t.tried >= .85), blanks = tally.filter(t => t.tried <= 1);
    h += `<div class="callouts">${missed.length ? `<div class="callout warn"><div class="k">Reteach</div>Fewer than half got ${missed.map(t => `<b>${esc(col.items[t.i])}</b> (${t.right} of ${t.tried})`).join(", ")}.</div>` : ""}
      ${solid.length ? `<div class="callout good"><div class="k">Solid</div>${solid.length} problems right for nearly everyone who tried them, including ${solid.slice(0, 6).map(t => esc(col.items[t.i])).join(", ")}.</div>` : ""}
      ${blanks.length ? `<div class="callout plain"><div class="k">Barely reached</div>${blanks.length} tried by one student or fewer: ${blanks.slice(0, 8).map(t => esc(col.items[t.i])).join(", ")}${blanks.length > 8 ? "…" : ""}.</div>` : ""}</div>`;
  }
  h += `<section class="card"><label class="h2" for="sheetnote" style="display:block;margin-bottom:8px">Whole-class note</label><textarea id="sheetnote" data-draft="col-${col.id}" data-note="api/column" data-sheetnote="${col.id}" placeholder="What went wrong for most of the class">${esc(md.sheetNote || "")}</textarea><div class="small muted" style="margin-top:4px">Saves when you leave the box.</div></section>`;
  const cnt = {}; rows.forEach(r => { const k = r.m ? r.m.status : "none"; cnt[k] = (cnt[k] || 0) + 1; });
  h += `<section class="card"><h2 class="h2">By student${comp ? ` · ${cnt.done || 0} done, ${cnt.partial || 0} partial, ${cnt.notin || 0} not in` : ""}</h2>${rows.map(r => { const m = r.m || {};
    return `<div class="lrow"><div class="w"></div><button class="link" style="color:var(--fg);display:flex;gap:7px;align-items:center" data-act="student" data-sid="${r.s.id}">${esc(r.s.name)}${isClaude(m) ? '<span class="dia"></span>' : ""}</button>
      <div class="sc">${r.p != null ? `<div class="meter"><i style="width:${Math.round(r.p)}%;background:var(--q${band(r.p)})"></i></div><b>${Math.round(r.p)}%</b>` : `<span class="stchip ${["missing", "notin"].includes(m.status) ? "bad" : m.status === "done" ? "ok" : ""}">${esc(LABEL[m.status] || "No mark")}</span>`}</div>
      <button class="nt" data-act="edit" data-sid="${r.s.id}" data-cid="${col.id}">${esc(m.note || "No note")}${m.scan ? " · scan" : ""}</button></div>`; }).join("")}</section></div>`;
  return h;
}

/* ---------------------------------------------------------------- from Claude */
// Text Claude wrote, made readable: ISO dates become "Thu Nov 19" and assignment ids their titles.
function human(t) {
  let x = esc(t || "").replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (_, d) => { const n = new Date(d + "T12:00:00"); return isNaN(n) ? d : niceDate(d); });
  for (const c of Object.values(S.d.courses || {})) for (const col of c.columns) if (col.id && col.id.length > 3 && x.includes(col.id)) x = x.split(col.id).join(esc(col.title));
  return x;
}
// Claude's marks, reviewed by CHANGE rather than by assignment: the same student excused across
// 26 columns for the same reason is one card and one Approve. Scored marks stay grouped by their
// assignment, since each student's score differs. A mark Claude isn't sure of is always shown on
// its own, inside its assignment's card, with the scan.
function reviewGroups(open) {
  const sure = o => o.m.conf === "high" && o.m.status !== "nopage";
  const byStu = new Map(), byCol = new Map();
  for (const o of open) {
    if (sure(o) && !isScored(o.m)) { const k = [o.course, o.st.id, o.m.status, o.m.note || ""].join("|"); if (!byStu.has(k)) byStu.set(k, []); byStu.get(k).push(o); }
    else { if (!byCol.has(o.col.id)) byCol.set(o.col.id, []); byCol.get(o.col.id).push(o); }
  }
  for (const [k, list] of [...byStu]) if (list.length < 2) { byStu.delete(k); const o = list[0]; if (!byCol.has(o.col.id)) byCol.set(o.col.id, []); byCol.get(o.col.id).push(o); }
  return { sure, stu: [...byStu.entries()].sort((a, b) => b[1].length - a[1].length), col: [...byCol.entries()] };
}
const sureOf = o => o.m.conf === "high" && o.m.status !== "nopage";
const keysOf = list => list.map(o => o.col.id + ":" + o.st.id).join(",");
const claudeVal = o => isScored(o.m) && o.m.pts != null ? `${o.m.pts}/${o.m.outOf || o.col.outOf}` : LABEL[o.m.status] || "—";
// Two piles: what Claude is sure of goes through with one press, the rest is checked one at a time.
function viewReview() {
  const open = claudeOpen(), ready = open.filter(sureOf), check = open.filter(o => !sureOf(o));
  let h = headRow("Review", "", `<button class="iconb" data-act="sheet" data-v="claudelog" aria-label="What Claude did" title="What Claude did">${I.history}</button>`);
  if (!open.length) return h + `<section class="card empty"><b>Nothing to check</b>${S.d.inbox ? `<div class="small muted">${S.d.inbox} scan${S.d.inbox > 1 ? "s" : ""} waiting for Claude</div>` : ""}</section>`;
  const id = o => o.col.id + ":" + o.st.id;
  // Approving one opens the one that took its place, not the top of the list again.
  if (S.rsel !== "" && !check.some(o => id(o) === S.rsel)) S.rsel = check.length ? id(check[Math.min(S.rix || 0, check.length - 1)]) : null;
  if (S.rsel === "" && desk() && check.length) S.rsel = id(check[0]);
  S.rix = Math.max(0, check.findIndex(o => id(o) === S.rsel));
  const readyCard = ready.length ? `<section class="card rdy"><div class="rdyh"><button class="rdyn" data-act="sheet" data-v="ready" aria-label="See the ${ready.length} ready marks"><b>${ready.length}</b><span>Ready</span>${I.r}</button><button class="btn primary" data-act="acceptset" data-keys="${esc(keysOf(ready))}"${S.save === "ro" ? " disabled" : ""}>${I.check}Approve all</button></div>
    ${check.length ? `<div class="share" aria-hidden="true"><i style="flex:${ready.length}"></i><i class="am" style="flex:${check.length}"></i></div>` : ""}</section>` : "";
  const btns = o => `<button class="btn sunk" data-act="edit" data-sid="${o.st.id}" data-cid="${o.col.id}">Change</button><button class="btn primary" data-act="accept" data-sid="${o.st.id}" data-cid="${o.col.id}"${S.save === "ro" ? " disabled" : ""}>Approve</button>`;
  const scan = o => o.m.scan ? `api/file?p=${encodeURIComponent(o.m.scan)}` : "";
  const why = o => o.m.note ? `<p class="why">${human(o.m.note)}</p>` : "";
  const list = check.length ? `<h2 class="h2 tck">To check<span class="nb">${check.length}</span></h2><section class="card rows">${check.map(o => { const on = id(o) === S.rsel;
    return `<div class="ck${on ? " on" : ""}"><button class="ckh" data-act="rsel" data-v="${esc(id(o))}" ${desk() ? `aria-pressed="${on}"` : `aria-expanded="${on}"`}><span><b>${esc(o.st.name)}</b><small>${esc(o.col.title)}</small></span><b class="ckv">${esc(claudeVal(o))}</b></button>
      ${on && !desk() ? `${why(o)}<div class="ckb">${scan(o) ? `<a class="btn sunk" href="${scan(o)}" target="_blank" rel="noopener">Scan</a>` : ""}${btns(o)}</div>` : ""}</div>`; }).join("")}</section>` : "";
  const o = desk() && check.find(x => id(x) === S.rsel);
  const pic = o && scan(o) ? /\.(png|jpe?g|webp|gif)$/i.test(o.m.scan) ? `<a class="rscan" href="${scan(o)}" target="_blank" rel="noopener"><img src="${scan(o)}" alt="${esc(o.st.name)}'s scan"></a>` : `<a class="btn sunk" href="${scan(o)}" target="_blank" rel="noopener">${I.open}Scan</a>` : "";
  const detail = o ? `<section class="card rdet"><div class="rdyh"><div><h2>${esc(o.st.name)}</h2><small>${esc(o.col.title)}</small></div><b class="big">${esc(claudeVal(o))}</b></div>${pic}${why(o)}<div class="ckb">${btns(o)}</div></section>` : "";
  return h + `<div class="rsplit${detail ? "" : " one"}"><div class="rleft">${readyCard}${list}</div>${detail}</div>`;
}
// Everything behind the Ready number, grouped by change, so any of it can still be opened and altered.
function readyGroups() {
  const G = reviewGroups(claudeOpen().filter(sureOf));
  const VERB = { excused: "Excused", absent: "Absent", missing: "Missing", done: "Done", partial: "Partial", notin: "Not in" };
  const group = (gid, kind, title, list, body) => { const isOpen = S.rgopen === gid;
    return `<section class="card rgc"><div class="rgh"><div><div class="kind">${esc(kind)}</div><h2 class="h2">${title}</h2></div><div class="row rga"><button class="btn sunk" data-act="rgopen" data-v="${esc(gid)}" aria-expanded="${isOpen}">${isOpen ? "Hide" : "Show"}</button><button class="btn primary" data-act="acceptset" data-keys="${esc(keysOf(list))}">Approve ${list.length}</button></div></div>${isOpen ? body() : ""}</section>`; };
  return G.stu.map(([k, list]) => { const o = list[0];
    return group("s:" + k, o.c.name, `${esc(o.st.name)} · ${esc(VERB[o.m.status] || LABEL[o.m.status] || o.m.status)} on ${list.length}`, list, () => `${o.m.note ? `<p class="why">${human(o.m.note)}</p>` : ""}<div class="rchips">${list.map(x => `<button class="stchip" data-act="edit" data-sid="${x.st.id}" data-cid="${x.col.id}">${esc(x.col.title)}</button>`).join("")}</div>`); }).join("") +
    G.col.map(([cid, list]) => group("c:" + cid, `${KIND[list[0].col.kind] || list[0].col.kind} · ${list[0].c.name}`, esc(list[0].col.title), list, () => list.map(o => `<div class="rv"><b>${esc(o.st.name)}</b><b>${esc(claudeVal(o))}</b><span class="why small">${human(o.m.note || "")}</span><span class="act row" style="gap:6px;justify-content:flex-end">${o.m.scan ? `<a class="btn sunk mini" href="api/file?p=${encodeURIComponent(o.m.scan)}" target="_blank" rel="noopener">Scan</a>` : ""}<button class="btn sunk mini" data-act="edit" data-sid="${o.st.id}" data-cid="${cid}">Change</button></span></div>`).join(""))).join("");
}
function claudeLog() {
  const did = (S.d.activity || []).filter(a => a.by === "claude" && ["planned", "moved", "scored"].includes(a.did)).slice(-8).reverse(), reqs = (S.d.requests || []).filter(r => r.status !== "done");
  return `${reqs.length ? `<h3 class="h2">Waiting for Claude</h3>${reqs.map(r => `<div class="logr"><div><b>${esc(r.label || r.key)}</b></div><div class="small muted">“${esc(r.text)}”</div></div>`).join("")}` : ""}${S.d.inbox ? `<div class="logr"><b>${S.d.inbox} scan${S.d.inbox > 1 ? "s" : ""} in the inbox</b></div>` : ""}
    <h3 class="h2"${reqs.length || S.d.inbox ? ' style="margin-top:20px"' : ""}>Done</h3>${did.map(a => `<div class="logr"><div><b>${esc(a.did === "planned" ? "Planned" : a.did === "scored" ? "Scored" : "Moved")}</b> · ${human(a.what || "")}</div><div class="small muted">${esc(new Date(a.at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }))}</div></div>`).join("") || '<div class="small muted">Nothing yet</div>'}`;
}

/* ---------------------------------------------------------------- sheets */
function openSheet(s) { S.sheet = s; renderSheet(); setTimeout(() => { const f = document.querySelector("#sheethost .sb button, #sheethost .sb input"); if (f && desk()) f.focus({ preventScroll: true }); }, 30); }
function closeSheet() { S.sheet = null; $("#sheethost").innerHTML = ""; if (S.pending) load(); else render(); }
function sheetFrame(eyebrow, title, body, foot) {
  return `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title.replace(/<[^>]+>/g, ""))}"><div class="grab"></div>
    <div class="sh"><div><div class="eyebrow">${eyebrow}</div><h2>${title}</h2></div><button class="iconb" data-act="close" aria-label="Close">${I.x}</button></div>
    <div class="sb">${body}</div>${foot ? `<div class="sf">${foot}</div>` : ""}</section>`;
}
// The column labels sit in the same grid as the buttons under them.
const segHead = (t, labels) => `<div class="xrow xhead small muted"><span>${t}</span><div class="xseg">${labels.map(l => `<span>${l}</span>`).join("")}</div></div>`;
function renderSheet() {
  const s = S.sheet, host = $("#sheethost");
  if (!s || !S.d || !S.d.ok) { host.innerHTML = ""; return; }
  const top = (host.querySelector(".sb") || {}).scrollTop || 0;
  let html = "";
  if (s.t === "edit") {
    const f = findStudent(s.sid); if (!f) { S.sheet = null; host.innerHTML = ""; return; }
    const cols = s.week != null ? f.c.columns.filter(x => x.week === s.week) : f.c.columns.filter(x => x.id === s.cid);
    const i = f.c.students.findIndex(x => x.id === s.sid), prev = f.c.students[(i - 1 + f.c.students.length) % f.c.students.length], next = f.c.students[(i + 1) % f.c.students.length];
    const nav = `<div class="row" style="margin-bottom:12px"><button class="btn sunk" data-act="editnav" data-sid="${prev.id}">← ${esc(first(prev.name))}</button><button class="btn sunk" data-act="editnav" data-sid="${next.id}">${esc(first(next.name))} →</button><button class="link" style="margin-left:auto" data-act="student" data-sid="${s.sid}">Open ${esc(first(f.s.name))}'s page</button></div>`;
    html = sheetFrame(`${s.week != null ? "Week " + s.week : esc(short(cols[0] && cols[0].title))} · ${esc(f.c.name)}`, esc(f.s.name), nav + savePill() + `<div style="height:12px"></div>` + cols.map(col => editorHTML(col, s.sid)).join(""),
      s.week != null && S.save !== "ro" ? `<button class="btn sunk" style="width:100%" data-act="weekabs" data-sid="${s.sid}" data-week="${s.week}">Mark ${esc(first(f.s.name))} absent for all week ${s.week} work</button>` : "");
  } else if (s.t === "collect" || s.t === "prints" || s.t === "lesson") {
    const it = dayList(S.day).find(x => x.k === s.cls); if (!it) { S.sheet = null; host.innerHTML = ""; return; }
    const d = planDay(s.cls, S.day) || {}, names = !desk() || S.gradesOpen;
    html = s.t === "collect" ? sheetFrame(esc(it.c.name), "Homework", hwBox(s.cls, S.day, names))
      : s.t === "prints" ? sheetFrame(esc(it.c.name), "Print", printList(printsOf(d)) + filesBox(s.cls, handFor(s.cls, S.day), printsOf(d)))
      : sheetFrame(esc(it.c.name), rich(d.focus || it.c.name), `${planUnit(s.cls) ? `<div class="unit">${esc(planUnit(s.cls))}</div>` : ""}${d.sub ? `<p class="sub">${rich(d.sub)}</p>` : ""}${watchList(d)}${noteBox(it)}`);
  } else if (s.t === "add") {
    html = sheetFrame("Grades", "Add", `<div class="addl">${[["newcol", "TEST", I.pencil, "Test"], ["newcol", "HW", I.check, "Homework"], ["scan", "", I.cam, "Scan"]].map(([a, v, i, t]) => `<button class="btn sunk block" data-act="${a}" data-v="${v}">${i}${t}</button>`).join("")}</div>`);
  } else if (["average", "owes", "pickcol"].includes(s.t)) {
    const c = courseOf(S.course); if (!c) { S.sheet = null; host.innerHTML = ""; return; }
    if (s.t === "average") { const cg = classGrade(c), w = weights(), pc = v => v != null ? fmt(v) + "%" : "—";
      html = sheetFrame(esc(c.name), "Average", `<div class="glrow"><span>Grade</span><b>${pc(cg.grade)}</b></div><div class="glrow"><span>Tests, worth ${w.tests}</span><b>${pc(cg.tests)}</b></div><div class="glrow"><span>Homework, worth ${w.homework}</span><b>${pc(cg.homework)}</b></div>
        <p class="policy">Homework is ${w.completion}% done and ${w.accuracy}% right when it has a score, done alone when it doesn't. Tests count over the whole test. Worksheets, sub days, extra practice and exit tickets show here but never count. Absent and excused are left out, never zero.</p>`); }
    else if (s.t === "owes") { const owe = owesOf(c);
      html = sheetFrame(esc(c.name), "Missing", owe.map(r => `<div class="owe"><button class="link" data-act="student" data-sid="${r.s.id}"><b>${esc(r.s.name)}</b><span class="low">${r.m.length}</span></button><div class="rchips">${r.m.map(x => { const col = x.col || x; return `<button class="stchip" data-act="edit" data-sid="${r.s.id}" data-cid="${col.id}">${esc(col.title)}</button>`; }).join("")}</div></div>`).join("") || '<div class="empty">Nothing missing</div>',
        desk() && owe.length ? `<button class="btn primary block" data-act="asgmiss">Open in Marks</button>` : ""); }
    else { const cols = byWeek(c).reverse(), cur = S.mcol || (latestCol(byWeek(c)) || {}).id;
      html = sheetFrame(esc(c.name), "Assignments", `<div class="rows">${cols.map(col => `<button class="srow" data-act="mcol" data-cid="${col.id}" aria-pressed="${col.id === cur}"><b>${esc(col.title)}</b><span class="m">${esc(colWhen(col))}</span></button>`).join("")}</div>`,
        cur ? `<button class="btn sunk block" data-act="sheetcol" data-cid="${cur}">Open the whole sheet</button>` : ""); }
  } else if (s.t === "ready") {
    const g = readyGroups(); if (!g) { S.sheet = null; host.innerHTML = ""; return; }
    html = sheetFrame("Review", "Ready", `<div class="stack">${g}</div>`);
  } else if (s.t === "claudelog") {
    html = sheetFrame("Review", "What Claude did", claudeLog());
  } else if (s.t === "score") {
    const it = dayList(S.day).find(x => x.k === s.cls), d = planDay(s.cls, S.day) || {}, c = courseOf(it.c.course);
    const colId = `xt-${it.c.course}-${(planDays().find(x => x.key === S.day) || {}).iso}`;
    const col = c.columns.find(x => x.id === colId);
    const scored = c.students.filter(st => mark(colId, st.id)).length;
    const body = `${d.exit ? `<div class="exit" style="margin-bottom:12px">${rich(d.exit.q)}${d.exit.a ? `<div class="a">${rich(d.exit.a)}</div>` : ""}</div>` : ""}
      ${segHead("Tap as you read", ["Right", "Half", "Wrong", "Away"])}
      ${c.students.map(st => { const m = col ? mark(col.id, st.id) : null; const v = !m ? "" : m.status === "absent" ? "a" : m.pts === 2 ? "r" : m.pts === 1 ? "h" : m.pts === 0 ? "w" : "";
        return `<div class="xrow"><span style="font-size:15px;font-weight:600">${esc(st.name)}</span><div class="xseg">${[["r", "✓", "Right"], ["h", "½", "Half"], ["w", "✗", "Wrong"], ["a", "–", "Away"]].map(([k, t, l]) => `<button class="${k}" data-act="xtscore" data-v="${k}" data-sid="${st.id}" data-cls="${s.cls}" aria-pressed="${v === k}" aria-label="${esc(st.name)}: ${l}">${t}</button>`).join("")}</div></div>`; }).join("")}`;
    html = sheetFrame(`Exit ticket · ${esc(it.c.name)}`, rich(d.focus || "Exit ticket"), body,
      `<p class="small muted" style="margin:0;text-align:center">${scored} of ${c.students.length} scored. Each tap saves. Unscored tickets stay blank, never zero.</p><button class="btn primary block" data-act="close">Done</button>`);
  } else if (s.t === "hwin") {
    const f = findCol(s.cid); if (!f) { S.sheet = null; host.innerHTML = ""; return; }
    const { c, col } = f, t = hwTally(c, col), left = c.students.length - t.marked;
    const opts = [["done", "✓", "Done"], ["partial", "½", "Partial"], ["notin", "✗", "Not in"], ["absent", "–", "Away"]];
    const body = `${segHead("Tap as they hand it in", opts.map(o => o[2]))}
      ${c.students.map(st => { const m = mark(col.id, st.id) || {};
        return `<div class="xrow"><span style="font-size:15px;font-weight:600">${esc(st.name)}</span><div class="xseg">${opts.map(([v, tx, l]) => `<button class="${v}" data-act="hwset" data-v="${v}" data-sid="${st.id}" data-cid="${col.id}" aria-pressed="${m.status === v}" aria-label="${esc(st.name)}: ${l}">${tx}</button>`).join("")}</div></div>`; }).join("")}`;
    html = sheetFrame(`Homework · ${esc(c.name)} · ${esc(dueTxt(col.due, isoOf()))}`, esc(col.title), body,
      `<p class="small muted" style="margin:0;text-align:center">${t.marked} of ${c.students.length} checked in. Each tap saves. Nobody is marked until you tap.</p>
       ${left ? `<div class="row" style="flex-wrap:nowrap"><button class="btn sunk" style="flex:1" data-act="hwrest" data-v="done" data-cid="${col.id}">${t.marked ? "The other " + left : "All " + left}: done</button><button class="btn sunk" style="flex:1" data-act="hwrest" data-v="notin" data-cid="${col.id}">${t.marked ? "The other " + left : "All " + left}: not in</button></div>` : ""}
       <button class="btn primary block" data-act="close">Done</button>`);
  } else if (s.t === "hwnew") {
    const cl = school().classes[s.cls], iso = dayIso(S.day) || isoOf(), due = nextMeet(s.cls, iso);
    html = sheetFrame(`Homework · ${esc(cl.name)}`, "Set homework",
      `<div class="stack"><label class="k" for="hwt">What it is</label><input type="text" id="hwt" placeholder="e.g. Workbook pg 52–53" maxlength="120" enterkeyhint="done">
        <label class="k" for="hwd">Due</label><input type="date" id="hwd" value="${due}" min="${iso}">
        <p class="small muted" style="margin:0">Handed out ${esc(niceDate(iso))}. It shows on this day as <b>Hand out</b>, and on the due day as <b>Collect</b>, with a check-in list.</p></div>`,
      `<button class="btn primary block" data-act="hwsave" data-cls="${s.cls}">Save homework</button>`);
  } else if (s.t === "warmup") {
    const it = dayList(S.day).find(x => x.k === s.cls), d = planDay(s.cls, S.day) || {}, g = gameFor(s.cls, S.day, d);
    const cur = g && g.g, course = it.c.course;
    const others = Object.entries(school().games || {}).filter(([k, x]) => k !== (g && g.key) && (!x.courses || !course || x.courses.includes(course)));
    html = sheetFrame(`Warm-up · ${clock(it.start)}${cur && cur.mins ? " · " + esc(cur.mins) : ""}`, esc(cur ? cur.name : "Warm-up"),
      `${d.warmNote && !g.swapped ? `<div class="exit" style="margin-bottom:12px"><b>Today:</b> ${rich(d.warmNote)}</div>` : ""}${cur ? gameCard(cur, true) : ""}
       <div class="k" style="margin:16px 0 8px">Swap today's game</div><div class="stack" style="gap:6px">${others.map(([k, x]) => `<button class="btn sunk" style="justify-content:space-between;width:100%" data-act="swap" data-v="${k}" data-cls="${s.cls}"><span>${esc(x.name)}</span><span class="small muted">${esc(x.mins || "")}</span></button>`).join("")}</div>
       ${g && g.swapped ? `<button class="link" style="margin-top:12px" data-act="swap" data-v="" data-cls="${s.cls}">Back to the planned game</button>` : ""}`,
      `<p class="small muted" style="margin:0;text-align:center">A swap saves to this day on every device. Every game is under Week › Library.</p>`);
  } else if (s.t === "handouts") {
    const h = handFor(s.cls, S.day) || { files: [], copies: [] }, c = school().classes[s.cls];
    const files = h.files.length ? `<div class="stack" style="gap:6px">${h.files.map(f => `<a class="btn sunk" style="justify-content:flex-start;width:100%;text-align:left;white-space:normal" href="api/file?p=${encodeURIComponent(h.dir + "/" + f)}" target="_blank" rel="noopener">${I.open}<span style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(f)}</span></a>`).join("")}</div>`
      : `<p class="small muted" style="margin:0">${h.missing ? "This folder isn't there yet." : "No PDFs or pictures in this folder yet."}</p>`;
    const copies = h.copies.map((x, i) => `<div class="row" style="flex-wrap:nowrap;margin-top:8px"><button class="btn sunk" style="flex:none" data-act="copyfolder" data-i="${i}" data-cls="${s.cls}">${I.copy}Copy</button>
      <div style="min-width:0"><div class="small" style="font-weight:600">${esc(x.label)}</div><div class="small muted" style="font-family:var(--mono,ui-monospace,monospace);overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(folderPath(x.dir))}</div></div></div>`).join("");
    html = sheetFrame(esc(h.dir || ""), `Handouts · ${esc(c.name)}`, files + `<div class="k" style="margin:18px 0 0">Folder on the NAS</div>${copies}`,
      `<p class="small muted" style="margin:0;text-align:center">Each file opens in a new tab, to read or print. A copied path pastes into Finder's Go to Folder (⇧⌘G).</p>`);
  } else if (s.t === "qscore") {
    const f = findCol(s.cid); if (!f) { S.sheet = null; host.innerHTML = ""; return; }
    const { c, col } = f, comp = isComp(col), out = qOut(c, col), ro = S.save === "ro" ? " disabled" : "";
    const opts = comp ? [["done", "✓", "Done"], ["partial", "½", "Partial"], ["notin", "✗", "Not in"], ["absent", "–", "Away"]] : [["missing", "M", "Missing"], ["absent", "A", "Absent"]];
    const body = `<div class="qhead"><label class="k" for="qout">${comp ? "Accuracy out of" : "Out of"}</label><input id="qout" data-qs="out" inputmode="decimal" value="${esc(out)}"${ro}>
        <span class="small muted">${comp ? "Leave a score blank to count it on completion alone." : col.kind === "TEST" ? "The whole test, so blanks count against it." : ""}</span></div>
      ${c.students.map((st, i) => { const m = mark(col.id, st.id) || {};
        return `<div class="qrow"><span class="qn">${esc(st.name)}${isClaude(m) ? ' <span class="dia"></span>' : ""}</span>
          <div class="xseg">${opts.map(([v, tx, l]) => `<button class="${v === "missing" ? "notin" : v}" data-act="qstat" data-v="${v}" data-sid="${st.id}" data-cid="${col.id}" aria-pressed="${m.status === v}" aria-label="${esc(st.name)}: ${l}"${ro}>${tx}</button>`).join("")}</div>
          <input class="qp" data-qs="pts" data-i="${i}" data-sid="${st.id}" data-cid="${col.id}" inputmode="decimal" enterkeyhint="next" value="${m.pts ?? ""}" placeholder="—" aria-label="${esc(st.name)}: score out of ${esc(out)}"${ro}>
          <input class="qnote" type="text" data-qs="note" data-sid="${st.id}" data-cid="${col.id}" value="${esc(m.note || "")}" placeholder="Note on ${esc(first(st.name))}'s ${esc(ABBR[col.kind] === "WS" ? "sheet" : (KIND[col.kind] || "work").toLowerCase())}" aria-label="${esc(st.name)}: note"${ro}></div>`; }).join("")}`;
    html = sheetFrame(`${esc(KIND[col.kind] || col.kind)} · ${esc(c.name)}${col.week != null ? " · Week " + col.week : ""}`, esc(col.title), body,
      `<p class="small muted" style="margin:0;text-align:center">Type a score and press Enter for the next student. Each one saves. A blank stays blank, never zero.</p><button class="btn primary block" data-act="close">Done</button>`);
  } else if (s.t === "newcol") {
    const test = s.kind === "TEST", iso = isoOf(), cls = Object.entries(school().classes || {}).find(([, x]) => x.course === S.course);
    html = sheetFrame(`${esc((courseOf(S.course) || {}).name || "")}`, test ? "New test" : "New homework",
      `<div class="stack"><label class="k" for="nct">What it is</label><input type="text" id="nct" maxlength="120" placeholder="${test ? "e.g. Unit 3 test" : "e.g. Workbook pg 52–53"}" enterkeyhint="done">
        ${test ? `<label class="k" for="ncd">Date</label><input type="date" id="ncd" value="${iso}">
          <label class="k" for="nco">Out of</label><input type="text" id="nco" inputmode="decimal" value="100">`
        : `<label class="k" for="nca">Handed out</label><input type="date" id="nca" value="${iso}"><label class="k" for="ncd">Due</label><input type="date" id="ncd" value="${cls ? nextMeet(cls[0], iso) : isoAdd(iso, 1)}">`}
        <p class="small muted" style="margin:0">${test ? "Tests count toward the grade. Next, you score it here, student by student." : "Homework counts on completion, plus accuracy when you give it a score."}</p></div>`,
      `<button class="btn primary block" data-act="colsave" data-v="${test ? "TEST" : "HW"}">Add and score it</button>`);
  } else if (s.t === "hwedit") {
    const f = findCol(s.cid); if (!f) { S.sheet = null; host.innerHTML = ""; return; }
    const { c, col } = f, marked = c.students.filter(st => mark(col.id, st.id)).length, ro = S.save === "ro" ? " disabled" : "";
    html = sheetFrame(`${esc(KIND[col.kind] || "Homework")} · ${esc(c.name)}`, "Edit homework",
      `<div class="stack"><label class="k" for="hwe-t">What it is</label><input type="text" id="hwe-t" maxlength="120" value="${esc(col.title)}"${ro}>
        <label class="k" for="hwe-a">Handed out</label><input type="date" id="hwe-a" value="${esc(col.assigned || "")}"${ro}>
        <label class="k" for="hwe-d">Due</label><input type="date" id="hwe-d" value="${esc(col.due || "")}"${ro}>
        <p class="small muted" style="margin:0">Today shows <b>Hand out</b> on the first date and <b>Collect</b> on the second. ${marked ? `${marked} of ${c.students.length} already checked in; their marks stay as they are.` : "Nobody is checked in yet."}</p></div>`,
      `<button class="btn primary block" data-act="hwesave" data-cid="${col.id}"${ro}>Save</button>
       ${marked ? `<p class="small muted" style="margin:0;text-align:center">It can't be removed once anyone is checked in. Excuse it for the class instead, from its page.</p>` : `<button class="btn sunk block" data-act="hwedel" data-cid="${col.id}"${ro}>Remove this homework</button>`}`);
  } else if (s.t === "snote") {
    const f = findStudent(s.sid); if (!f) { S.sheet = null; host.innerHTML = ""; return; }
    const recent = notesFor(f.c, s.sid).slice(0, 3);
    html = sheetFrame(`Note · ${esc(f.c.name)}`, esc(f.s.name),
      `<textarea id="snq" data-draft="sn-${s.sid}" style="min-height:120px" placeholder="What you're seeing. It's kept for report cards, and Claude reads it."></textarea>
       ${recent.length ? `<div class="k" style="margin:14px 0 4px">Lately</div>${recent.map(n => `<div class="small" style="padding:6px 0;border-top:1px solid var(--line)">${esc(n.text)}${n.col ? ` <span class="muted">· ${esc(short(n.col.title))}</span>` : ""}</div>`).join("")}` : ""}`,
      `<button class="btn primary block" data-act="snsave" data-sid="${s.sid}">Save note</button><button class="link small" style="text-align:center" data-act="student" data-sid="${s.sid}">Open ${esc(first(f.s.name))}'s page</button>`);
  } else if (s.t === "conflict") {
    const cf = S.conflicts[0]; if (!cf) { S.sheet = null; host.innerHTML = ""; return; }
    const f = findStudent(cf.sid), col = findCol(cf.col);
    const show = m => !m ? "no mark" : isScored(m) && m.pts != null ? `${m.pts}/${m.outOf || (col && col.col.outOf)}` : LABEL[m.status] || m.status;
    const mineText = cf.mine && cf.mine.set === null && !Object.keys(cf.mine.patch).length ? "no mark" : show({ ...((cf.mine && "set" in cf.mine ? cf.mine.set : cf.mark) || {}), ...((cf.mine && cf.mine.patch) || {}) });
    html = sheetFrame("Changed elsewhere", esc(f ? f.s.name : cf.sid) + " · " + esc(col ? col.col.title : cf.col),
      `<p class="lede">${cf.mark && cf.mark.by === "claude" ? "Claude" : "Another device"} changed this mark to <b>${esc(show(cf.mark))}</b> while you made it <b>${esc(mineText)}</b>.</p><p class="small muted">Only this one mark is asking. Everything else saved.</p>`,
      `<button class="btn inkb block" data-act="cfmine">Keep mine · ${esc(mineText)}</button><button class="btn sunk block" data-act="cftheirs">Use theirs · ${esc(show(cf.mark))}</button>`);
  }
  host.innerHTML = html; keepDrafts();
  if (s.t === "qscore") { const el = host.querySelector(".sheet"); if (el) el.classList.add("wide"); }
  const sb = host.querySelector(".sb"); if (sb) sb.scrollTop = top;
}

/* ---------------------------------------------------------------- scoring a whole class */
// The "out of" a quick-score sheet writes with: what the teacher typed in the sheet, else the
// column's, else what the marks already carry, else 10 for a homework's accuracy.
function qOut(c, col) {
  if (S.sheet && S.sheet.t === "qscore" && S.sheet.outOf != null) return S.sheet.outOf;
  if (col.outOf) return col.outOf;
  for (const st of c.students) { const m = mark(col.id, st.id); if (m && m.outOf) return m.outOf; }
  return isComp(col) ? 10 : "";
}
function qSave(t) {
  const col = colOf(t.dataset.cid), sid = t.dataset.sid, m = mark(col.id, sid) || {}, f = findCol(col.id);
  if (t.dataset.qs === "note") { if ((m.note || "") !== t.value) writeMark(col, sid, { note: t.value }, { toast: "Note saved" }); return; }
  const v = t.value.trim();
  if (v === "") { if (m.pts != null) writeMark(col, sid, { pts: null }, { toast: "Score cleared" }); return; }
  const n = Number(v), out = Number(qOut(f.c, col));
  if (!(n >= 0) || n > 1000) { toast("That isn't a score"); t.value = m.pts ?? ""; return; }
  if (!(out > 0)) { toast("Fill in “out of” first"); t.value = m.pts ?? ""; return; }
  if (m.pts === n && m.outOf === out) return;
  const patch = isComp(col) ? { pts: n, outOf: out, ...(COMP[m.status] == null || m.status === "notin" ? { status: "done" } : {}) } : { status: "scored", pts: n, outOf: out };
  writeMark(col, sid, patch, { toast: `${first((f.c.students.find(x => x.id === sid) || {}).name)} · ${n}/${out}${n > out ? " (over the top)" : ""} · saved` });
}

/* ---------------------------------------------------------------- actions */
function go(view, extra = {}) {
  Object.assign(S, { view, showAll: false, allNotes: false, editProfile: false, buf: "" }, extra);
  S.sheet = null; $("#sheethost").innerHTML = "";
  render(); window.scrollTo(0, 0);
}
const dropProfile = () => { for (const k of ["pf", "ps", "pw"]) delete S.drafts[k]; };
function colOf(cid) { const f = findCol(cid); return f && f.col; }
function setPts(col, sid, pts) {
  const m = mark(col.id, sid) || {};
  writeMark(col, sid, { pts: Math.max(0, pts), ...(m.outOf || !col.outOf ? {} : { outOf: col.outOf }), ...(isScored(m) ? {} : { status: "scored" }) }, { toast: `${(findStudent(sid) || {}).s?.name || ""} · ${short(col.title)} saved` });
}
async function scoreXT(cls, sid, v) {
  const it = dayList(S.day).find(x => x.k === cls), d = planDay(cls, S.day) || {}, pd = planDays().find(x => x.key === S.day) || {};
  const course = it.c.course, c = courseOf(course), id = `xt-${course}-${pd.iso}`;
  if (!c.columns.some(x => x.id === id)) {
    const j = await post("api/xt", { course, date: pd.iso, week: S.d.week, title: "Exit ticket · " + String(d.focus || it.c.name).replace(/<[^>]+>/g, ""), q: d.exit && d.exit.q, a: d.exit && d.exit.a });
    if (!j) return;
    if (!c.columns.some(x => x.id === id)) c.columns.push({ id, week: S.d.week, kind: "XT", title: "Exit ticket · " + String(d.focus || it.c.name).replace(/<[^>]+>/g, ""), due: pd.iso, outOf: 2 });
  }
  const col = c.columns.find(x => x.id === id);
  const patch = v === "a" ? { status: "absent", pts: null, outOf: null } : { status: "scored", pts: v === "r" ? 2 : v === "h" ? 1 : 0, outOf: 2 };
  writeMark(col, sid, patch, { toast: `${first((c.students.find(s => s.id === sid) || {}).name)} · ${{ r: "Right", h: "Half", w: "Wrong", a: "Away" }[v]} · saved` });
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const a = t.dataset.act, v = t.dataset.v, sid = t.dataset.sid, cid = t.dataset.cid;
  if (t.tagName === "A" && t.getAttribute("href")) return;
  switch (a) {
    case "go": go(v, v === "students" || v === "grades" ? { sid: null, cid: null } : {}); break;
    case "reload": load(); break;
    case "theme": LS.set("btb.theme", THEMES[(THEMES.indexOf(btbTheme.mode()) + 1) % THEMES.length]); btbTheme.apply(); render(); break;
    case "day": S.day = v; S.cls = defaultCls(v); render(); break;
    case "cls": S.cls = v; render(); break;
    case "openday": go("today", { day: t.dataset.day, cls: t.dataset.cls }); break;
    case "grades-toggle": S.gradesOpen = !S.gradesOpen; LS.set("btb.grades", S.gradesOpen ? "1" : "0"); render(); break;
    case "course": S.course = v; S.sel = null; S.mcol = null; render(); break;
    case "gmode": S.gmode = v; S.mcol = null; LS.set("btb.gmode", v); render(); break;
    case "weeknav": if (v !== "") { S.week = +v; load(); } break;
    case "wtab": S.wtab = v; render(); break;
    case "lib": S.lib = v; render(); break;
    case "filter": S.filter = v; render(); break;
    case "showall": S.showAll = !S.showAll; render(); break;
    case "allnotes": S.allNotes = !S.allNotes; render(); break;
    case "student": go("student", { sid, back: S.view === "grades" ? "grades" : S.view === "student" ? S.back : "students" }); break;
    case "sheetcol": if (cid) go("sheet", { cid }); break;
    case "cell": openSheet({ t: "edit", sid, week: +t.dataset.week }); break;
    case "edit": openSheet({ t: "edit", sid, cid }); break;
    case "editnav": S.sheet.sid = sid; renderSheet(); break;
    case "wcell": if (desk()) { S.sel = { sid, cid }; S.buf = ""; render(); } else openSheet({ t: "edit", sid, cid }); break;
    case "status": { const col = colOf(cid), m = mark(cid, sid) || {}; if (m.status === v) break;
      writeMark(col, sid, { status: v }, { toast: `${short(col.title)} · ${LABEL[v]} · saved` }); break; }
    case "ptsstep": { const col = colOf(cid), m = mark(cid, sid) || {}; setPts(col, sid, (m.pts || 0) + +v); break; }
    case "code": { const col = colOf(cid), m = mark(cid, sid) || {}; const codes = (m.r || col.items.map(() => "-").join(" ")).split(" ");
      const i = +v, order = ["2", "1", "0", "-"]; codes[i] = order[(order.indexOf(codes[i] || "-") + 1) % 4];
      const tried = codes.filter(k => k !== "-").length, pts = codes.reduce((s, k) => s + (k === "-" ? 0 : +k), 0);
      writeMark(col, sid, { r: codes.join(" "), pts, outOf: tried * 2, status: "scored" }); break; }
    case "accept": writeMark(colOf(cid), sid, { checked: true }, { toast: "Checked" }); break;
    case "useprop": { const m = mark(cid, sid); writeMark(colOf(cid), sid, { pts: m.proposed.pts, outOf: m.proposed.outOf, status: "scored", ...(m.proposed.note ? { note: m.proposed.note } : {}) }, { toast: "Claude's score used" }); break; }
    case "weekabs": { const f = findStudent(sid), w = +t.dataset.week, blank = f.c.columns.filter(x => x.week === w && !mark(x.id, sid));
      writeMarks(blank.map(col => ({ col, sid, patch: { status: "absent" } })), { toast: `${first(f.s.name)} absent · ${blank.length} mark${blank.length === 1 ? "" : "s"}` }); break; }
    case "xt": { const col = colOf(cid); writeMark(col, sid, { pts: v === "r" ? 2 : v === "h" ? 1 : 0, outOf: 2 }); break; }
    case "xtscore": scoreXT(t.dataset.cls, sid, v); break;
    case "score": openSheet({ t: "score", cls: t.dataset.cls }); break;
    case "hwin": openSheet({ t: "hwin", cid }); break;
    case "hwnew": openSheet({ t: "hwnew", cls: t.dataset.cls }); break;
    case "hwset": { const col = colOf(cid), m = mark(cid, sid) || {}, f = findStudent(sid); if (m.status === v) break;
      writeMark(col, sid, { status: v }, { toast: `${first(f && f.s.name)} · ${LABEL[v]} · saved` }); break; }
    case "hwrest": { const f = findCol(cid), rest = f.c.students.filter(st => !mark(cid, st.id));
      writeMarks(rest.map(st => ({ col: f.col, sid: st.id, patch: { status: v } })), { toast: `${rest.length} marked ${LABEL[v].toLowerCase()}` }); break; }
    case "hwsave": { const cls = t.dataset.cls, cl = school().classes[cls], title = ((document.getElementById("hwt") || {}).value || "").trim(), due = (document.getElementById("hwd") || {}).value || "";
      const assigned = dayIso(S.day) || isoOf();
      if (!title) { toast("Say what the homework is"); break; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < assigned) { toast("Pick a due date on or after today"); break; }
      post("api/hw", { course: cl.course, title, due, assigned, week: S.d.week }, j => { const c = courseOf(cl.course); if (c && !c.columns.some(x => x.id === j.col.id)) c.columns.push(j.col); closeSheet(); toast(`Set · ${dueTxt(due, assigned)}`); }); break; }
    case "warmup": openSheet({ t: "warmup", cls: t.dataset.cls }); break;
    case "handouts": openSheet({ t: "handouts", cls: t.dataset.cls }); break;
    case "copyfolder": { const h = handFor(t.dataset.cls, S.day), x = h && h.copies[+t.dataset.i]; if (!x) break;
      copyText(folderPath(x.dir)).then(ok => toast(ok ? x.label + " copied" : "Couldn't copy. Press and hold the path to select it.")); break; }
    case "swap": post("api/override", { week: S.d.week, cls: t.dataset.cls, day: S.day, warmup: v || null }, j => { S.d.overrides = j.overrides; toast(v ? "Warm-up swapped" : "Back to the planned game"); render(); }); break;
    case "excuse": { const col = colOf(cid), now = !colX(col); post("api/column", { col: cid, excused: now }, () => { (S.d.marks[cid] = S.d.marks[cid] || { students: {} }).excused = now; render(); }); break; }
    case "profedit": dropProfile(); S.editProfile = true; render(); break;
    case "profcancel": S.editProfile = false; render(); break;
    case "profsave": { const val = id => (document.getElementById(id) || {}).value || "", split = s => s.split(",").map(x => x.trim()).filter(Boolean);
      const data = { focus: val("pf").trim(), solid: split(val("ps")), work: split(val("pw")) };
      api("PUT", "api/profile", { sid, data, force: true }).then(j => { S.d.profiles[sid] = j.profile; S.editProfile = false; settle(); render(); }).catch(err => toast("Couldn't save: " + err.message)); break; }
    case "prepfold": S.prepOpen = !S.prepOpen; render(); break;
    case "scrollto": { const el = document.getElementById(v); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); break; }
    case "rgopen": S.rgopen = S.rgopen === v ? null : v; render(); break;
    case "acceptset": { const items = String(t.dataset.keys || "").split(",").filter(Boolean).map(k => { const [c1, s1] = k.split(":"); return { col: colOf(c1), sid: s1, patch: { checked: true } }; }).filter(x => x.col && isClaude(mark(x.col.id, x.sid)));
      writeMarks(items, { toast: `${items.length} approved` }); break; }
    // Hold a step on the card. Tapping it again, or the step running now, lets go.
    case "jump": { const it = dayList(S.day).find(x => x.k === S.cls), li = liveInfo(S.day).live, d = it && planDay(it.k, S.day), off = it ? nowMin() - it.start : 0;
      const now = it && li && li.k === it.k ? rail(it.c, d || {}).find(s => off >= s.from && off < s.to) : null, at = now ? now.k : null;
      S.step = v === at || (S.step && S.step.k === v) ? null : { day: S.day, cls: S.cls, k: v, at }; render(); if (!desk()) window.scrollTo({ top: 0, behavior: "smooth" }); break; }
    case "collect": case "prints": case "lesson": openSheet({ t: t.dataset.act, cls: t.dataset.cls }); break;
    case "add": openSheet({ t: "add" }); break;
    case "sheet": openSheet({ t: v }); break;
    case "mcol": if (cid) { S.mcol = cid; if (S.sheet) closeSheet(); render(); } break;
    case "mfilt": if (S.mfilt || S.akind !== "all" || S.amiss) { S.mfilt = false; S.amiss = false; S.akind = "all"; LS.set("btb.akind", "all"); } else S.mfilt = true; render(); break;
    case "rsel": S.rsel = !desk() && S.rsel === v ? "" : v; render(); break;
    case "akind": S.akind = v; LS.set("btb.akind", v); render(); break;
    case "amiss": S.amiss = !S.amiss; render(); break;
    case "asgmiss": S.gmode = "marks"; S.amiss = true; S.akind = "all"; LS.set("btb.gmode", "marks"); if (S.sheet) closeSheet(); render(); window.scrollTo(0, 0); break;
    case "qscore": openSheet({ t: "qscore", cid }); break;
    case "qstat": { const col = colOf(cid), m = mark(cid, sid) || {}, f = findStudent(sid); if (m.status === v) break;
      writeMark(col, sid, { status: v }, { toast: `${first(f && f.s.name)} · ${LABEL[v]} · saved` }); break; }
    case "newcol": openSheet({ t: "newcol", kind: v }); break;
    case "colsave": { const val = id => ((document.getElementById(id) || {}).value || "").trim(), title = val("nct"), due = val("ncd"), c = courseOf(S.course);
      if (!title) { toast("Say what it is"); break; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) { toast("Pick a date"); break; }
      const wk = (S.d.weeks || []).find(w => w.startsOn && due >= w.startsOn && due <= (w.endsOn || w.startsOn)), week = wk ? wk.week : S.d.week;
      const done = j => { if (c && !c.columns.some(x => x.id === j.col.id)) c.columns.push(j.col); toast("Added"); openSheet({ t: "qscore", cid: j.col.id }); };
      if (v === "TEST") { const outOf = Number(val("nco")); if (!(outOf > 0)) { toast("Out of needs a number"); break; } post("api/test", { course: S.course, title, due, outOf, week }, done); }
      else { const assigned = val("nca"); if (!/^\d{4}-\d{2}-\d{2}$/.test(assigned) || due < assigned) { toast("Due has to be on or after the day it's handed out"); break; } post("api/hw", { course: S.course, title, due, assigned, week }, done); }
      break; }
    case "snote": openSheet({ t: "snote", sid }); break;
    case "hwedit": openSheet({ t: "hwedit", cid }); break;
    case "hwesave": { const f = findCol(cid); if (!f) break;
      const val = id => ((document.getElementById(id) || {}).value || "").trim(), title = val("hwe-t"), assigned = val("hwe-a"), due = val("hwe-d");
      if (!title) { toast("Say what the homework is"); break; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || (assigned && !/^\d{4}-\d{2}-\d{2}$/.test(assigned))) { toast("Pick the dates"); break; }
      if (assigned && due < assigned) { toast("Due has to be on or after the day it's handed out"); break; }
      post("api/hwedit", { course: f.cid, col: cid, title, due, ...(assigned ? { assigned } : {}) }, j => { Object.assign(f.col, j.col); closeSheet(); toast(`Saved · ${dueTxt(j.col.due, isoOf())}`); }); break; }
    case "hwedel": { const f = findCol(cid); if (!f) break;
      post("api/hwedit", { course: f.cid, col: cid, del: true }, () => { f.c.columns = f.c.columns.filter(x => x.id !== cid); closeSheet(); if (S.view === "sheet" && S.cid === cid) go("grades"); toast("Homework removed"); }); break; }
    case "snsave": case "snadd": { const ta = document.getElementById(a === "snsave" ? "snq" : "sn-" + sid), text = ((ta || {}).value || "").trim();
      const col = a === "snadd" ? ((document.getElementById("snc-" + sid) || {}).value || null) : null;
      if (!text) { toast("Write the note first"); break; }
      post("api/snote", { sid, text, col }, j => { delete S.drafts["sn-" + sid]; (S.d.snotes = S.d.snotes || {})[sid] = j.doc; if (a === "snsave") closeSheet(); else render(); toast("Note kept"); }); break; }
    case "sndel": post("api/snote", { sid, id: v, del: true }, j => { (S.d.snotes = S.d.snotes || {})[sid] = j.doc; render(); toast("Note removed"); }); break;
    case "copynotes": { const f = findStudent(sid); if (!f) break;
      const txt = f.s.name + "\n" + notesFor(f.c, sid).map(n => `- ${n.at ? new Date(n.at).toLocaleDateString([], { month: "short", day: "numeric" }) + ": " : ""}${n.text}${n.col ? " (" + n.col.title + ")" : ""}`).join("\n");
      copyText(txt).then(ok => toast(ok ? "Notes copied" : "Couldn't copy")); break; }
    case "print": window.print(); break;
    case "scan": $("#scanin").click(); break;
    case "undo": undo(); break;
    case "close": closeSheet(); break;
    case "cfmine": { const cf = S.conflicts.shift(); const col = colOf(cf.col); if (cf.mine) writeMarks([{ ...cf.mine, col }], { force: true, noUndo: true }); S.conflicts.length ? renderSheet() : closeSheet(); break; }
    case "cftheirs": { const cf = S.conflicts.shift(); const doc = S.d.marks[cf.col] || (S.d.marks[cf.col] = { students: {} }); if (cf.mark) doc.students[cf.sid] = cf.mark; else delete doc.students[cf.sid]; S.conflicts.length ? renderSheet() : closeSheet(); render(); break; }
  }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.f && t.dataset.cid) {
    const col = colOf(t.dataset.cid), sid = t.dataset.sid, f = t.dataset.f;
    if (f === "inc") writeMark(col, sid, { inc: t.checked });
    else if (f === "note") { if ((mark(col.id, sid) || {}).note !== t.value) writeMark(col, sid, { note: t.value }, { toast: "Note saved" }); }
    else { const n = t.value.trim() === "" ? null : Number(t.value); if (n !== null && !(n >= 0)) { toast("That isn't a number"); render(); return; }
      const m = mark(col.id, sid) || {};
      // A homework score is its accuracy; it keeps the homework's done/partial, it never becomes "scored".
      const st = isComp(col) ? (n != null && (COMP[m.status] == null || m.status === "notin") ? { status: "done" } : {}) : isScored(m) ? {} : { status: "scored" };
      writeMark(col, sid, { [f]: n, ...st }, { toast: "Saved" }); }
  } else if (t.dataset.qs) {
    if (t.dataset.qs === "out") { const n = Number(t.value); if (n > 0) { S.sheet.outOf = n; toast("Out of " + n); } else { toast("Out of needs a number"); t.value = qOut(findCol(S.sheet.cid).c, colOf(S.sheet.cid)); } }
    else qSave(t);
  } else if (t.dataset.prep) {
    post("api/prep", { week: S.d.week, id: t.dataset.prep, on: t.checked }, j => { S.d.prep = j.prep; render(); });
  } else if (t.dataset.sortsel) {
    S.sort = t.value; render();
  } else if (t.id === "scanin") {
    const files = [...t.files]; t.value = "";
    (async () => { let n = 0; for (const f of files) { try { await api("POST", "api/scan", await f.arrayBuffer(), { "content-type": f.type || "image/jpeg", "x-course": S.course || "" }); n++; } catch (err) { toast("A scan didn't send: " + err.message); } }
      if (n) { toast(`${n} scan${n > 1 ? "s" : ""} sent to the inbox for Claude`); load(); } })();
  }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.dataset && e.target.dataset.req !== undefined) { e.target.blur(); return; }
  // Quick score: Enter saves this student and moves to the next one's score.
  if (e.key === "Enter" && e.target.dataset && (e.target.dataset.qs === "pts" || e.target.dataset.qs === "out")) {
    e.preventDefault(); const i = e.target.dataset.qs === "out" ? -1 : +e.target.dataset.i; e.target.blur();
    setTimeout(() => { const nx = document.querySelector(`#sheethost [data-qs="pts"][data-i="${i + 1}"]`); if (nx) { nx.focus(); nx.select(); } }, 0); return; }
  if (e.key === "Escape" && S.sheet) { closeSheet(); return; }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); undo(); return; }
  if (typing || S.sheet || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.toLowerCase() === "g" && S.view === "today" && desk()) { S.gradesOpen = !S.gradesOpen; LS.set("btb.grades", S.gradesOpen ? "1" : "0"); render(); return; }
  if (!(S.view === "grades" && S.gmode === "marks" && desk() && S.sel)) return;
  const c = courseOf(S.course); if (!c) return;
  const cols = marksCols(c), rows = marksRows(c, cols);
  let r = rows.findIndex(s => s.id === S.sel.sid), k = cols.findIndex(x => x.id === S.sel.cid);
  if (r < 0 || k < 0) return;
  const col = cols[k], sid = S.sel.sid, m = mark(col.id, sid);
  const move = (dr, dk) => { r = Math.max(0, Math.min(rows.length - 1, r + dr)); k = Math.max(0, Math.min(cols.length - 1, k + dk)); S.sel = { sid: rows[r].id, cid: cols[k].id }; S.buf = ""; render(); };
  const commit = () => { if (S.buf !== "") { const n = Number(S.buf); S.buf = ""; if (n >= 0) { if (isComp(col)) return; setPts(col, sid, n); } } };
  const key = e.key;
  const at = document.activeElement;
  if (/^(Enter|Tab)$/.test(key) && at !== document.body && at.dataset.act !== "wcell") return;   // any other button keeps its own keys
  if (/^[0-9.]$/.test(key) && !isComp(col) && col.kind !== "XT") { e.preventDefault(); S.buf += key; render(); return; }
  if (key === "Backspace" && S.buf) { e.preventDefault(); S.buf = S.buf.slice(0, -1); render(); return; }
  if (key === "Enter") { e.preventDefault(); commit(); move(1, 0); return; }
  if (key === "Tab") { commit(); const d = e.shiftKey ? -1 : 1; if (cols[k + d]) { e.preventDefault(); move(0, d); } else render(); return; }
  if (key === "ArrowDown") { e.preventDefault(); move(1, 0); return; } if (key === "ArrowUp") { e.preventDefault(); move(-1, 0); return; }
  if (key === "ArrowRight") { e.preventDefault(); move(0, 1); return; } if (key === "ArrowLeft") { e.preventDefault(); move(0, -1); return; }
  if (key === "Escape") { S.buf = ""; render(); return; }
  const lk = key.toLowerCase();
  const stat = isComp(col) ? { d: "done", p: "partial", i: "notin", a: "absent", x: "excused" } : { m: "missing", a: "absent", x: "excused" };
  if (stat[lk]) { e.preventDefault(); writeMark(col, sid, { status: stat[lk] }, { toast: `${LABEL[stat[lk]]} · saved` }); move(1, 0); return; }
  if (lk === "c" && isClaude(m)) { e.preventDefault(); writeMark(col, sid, { checked: true }, { toast: "Approved" }); move(1, 0); return; }
  if (lk === "n") { e.preventDefault(); const ta = document.querySelector(".inspector textarea"); if (ta) ta.focus(); }
});
document.addEventListener("focusout", () => setTimeout(() => { if (S.pending && !busyIn("#app") && !sheetBusy()) load(); }, 50));

/* ---------------------------------------------------------------- live */
async function poll() {
  if (document.hidden || !S.d) return;
  try {
    const j = await api("GET", "api/rev");
    if (j.rev == null) { if (S.save !== "ro") { S.d = { ok: false, error: "not_mounted" }; S.save = "ro"; render(); } return; }
    if (!S.d.ok || S.save === "ro") { load(); return; }
    if (j.rev !== S.d.rev && !S.q.length && !S.flushing) {
      if (busyIn("#app") || sheetBusy()) S.pending = true; else load();
    }
  } catch {}
}
function tick() {
  retheme();                                   // sunset passes without a new sun reading
  if (!S.d || !S.d.ok) return;
  const day = todayKey(), live = day ? (liveInfo(day).live || {}).k || null : null;
  if (S.lastLive !== undefined && live && live !== S.lastLive && S.gradesOpen) { S.gradesOpen = false; LS.set("btb.grades", "0"); }  // a new class: grades go away
  S.lastLive = live;
  if (S.view === "today" && !busyIn("#app") && !S.sheet) render();
}
setInterval(poll, 4000); setInterval(tick, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
window.btbTheme?.mq.addEventListener?.("change", retheme);
setInterval(fetchSun, 600e3);
window.matchMedia("(min-width: 900px)").addEventListener?.("change", () => render());

(function start() {
  try { const [v, course, id] = decodeURIComponent(location.hash.slice(1)).split("/");
    if (v) S.view = v; if (course) S.course = course; if (v === "student") S.sid = id; if (v === "sheet") S.cid = id; } catch {}
  fetchSun();
  load().then(tick);
})();

/* house-nav v3 BEGIN — canonical copy lives in purdy-cards/house/house-nav.js.
 * Every house app pastes this block verbatim; edit it there and re-sync
 * (node house/sync.mjs <app file>...). purdy-cards carries it in its bundle.
 *
 * One way around the house. Three pieces, drawn the same in every app and on
 * the dashboard, each in the app's own colours:
 *
 *   PurdyHouse.bar({ root, app, tabs, current, onTab, onHA, hass, ... })
 *       phone: a bar along the bottom, Home on the left (back to the page you
 *       left, at the spot you left it), the app's own tabs, Apps on the right.
 *       wide: a rail down the left, Home, the app's tabs, the other apps,
 *       Home Assistant. Returns { update(o), remove() }.
 *   PurdyHouse.tray({ hass, onHA })   the app drawer on its own.
 *   PurdyHouse.tile(app, fact)        one icon card, for the dashboard's tray.
 *
 * The bar publishes what it covers as --house-l and --house-b on :root, so an
 * app pads its page with them and never restates a size.
 *
 * The list of apps comes from the dashboard, which writes it to localStorage
 * ("purdy-house-nav"); every app is same-origin, so panels and ingress frames
 * both read it. Nothing published yet: Apps opens HA's own menu instead, so
 * the button can never strand anyone.
 */
(function () {
  "use strict";
  var W = typeof window !== "undefined" ? window : null;
  if (!W || (W.PurdyHouse && W.PurdyHouse.v >= 3)) return;
  var KEY = "purdy-house-nav";
  var FRESH_MS = 15 * 60 * 1000;
  var WIDE = 760, DESK = 1100;
  var ICONS = {"mdi:home-variant-outline":"M9,13H15V19H18V10L12,5.5L6,10V19H9V13M4,21V9L12,3L20,9V21H4Z","mdi:weather-night":"M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z","mdi:thermostat":"M16.95,16.95L14.83,14.83C15.55,14.1 16,13.1 16,12C16,11.26 15.79,10.57 15.43,10L17.6,7.81C18.5,9 19,10.43 19,12C19,13.93 18.22,15.68 16.95,16.95M12,5C13.57,5 15,5.5 16.19,6.4L14,8.56C13.43,8.21 12.74,8 12,8A4,4 0 0,0 8,12C8,13.1 8.45,14.1 9.17,14.83L7.05,16.95C5.78,15.68 5,13.93 5,12A7,7 0 0,1 12,5M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,6.47 17.5,2 12,2Z","mdi:play-box-outline":"M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M10,8V16L15,12L10,8Z","mdi:view-grid-outline":"M3 11H11V3H3M5 5H9V9H5M13 21H21V13H13M15 15H19V19H15M3 21H11V13H3M5 15H9V19H5M13 3V11H21V3M19 9H15V5H19Z","mdi:chef-hat":"M12.5,1.5C10.73,1.5 9.17,2.67 8.67,4.37C8.14,4.13 7.58,4 7,4A4,4 0 0,0 3,8C3,9.82 4.24,11.41 6,11.87V19H19V11.87C20.76,11.41 22,9.82 22,8A4,4 0 0,0 18,4C17.42,4 16.86,4.13 16.33,4.37C15.83,2.67 14.27,1.5 12.5,1.5M12,10.5H13V17.5H12V10.5M9,12.5H10V17.5H9V12.5M15,12.5H16V17.5H15V12.5M6,20V21A1,1 0 0,0 7,22H18A1,1 0 0,0 19,21V20H6Z","mdi:car-wrench":"M20.96 16.45C20.97 16.3 21 16.15 21 16V16.5L20.96 16.45M11 16C11 16.71 11.15 17.39 11.42 18H6V19C6 19.55 5.55 20 5 20H4C3.45 20 3 19.55 3 19V11L5.08 5C5.28 4.42 5.84 4 6.5 4H17.5C18.16 4 18.72 4.42 18.92 5L21 11V16C21 13.24 18.76 11 16 11S11 13.24 11 16M8 13.5C8 12.67 7.33 12 6.5 12S5 12.67 5 13.5 5.67 15 6.5 15 8 14.33 8 13.5M19 10L17.5 5.5H6.5L5 10H19M22.87 21.19L18.76 17.08C19.17 16.04 18.94 14.82 18.08 13.97C17.18 13.06 15.83 12.88 14.74 13.38L16.68 15.32L15.33 16.68L13.34 14.73C12.8 15.82 13.05 17.17 13.93 18.08C14.79 18.94 16 19.16 17.05 18.76L21.16 22.86C21.34 23.05 21.61 23.05 21.79 22.86L22.83 21.83C23.05 21.65 23.05 21.33 22.87 21.19Z","mdi:account-voice":"M9,5A4,4 0 0,1 13,9A4,4 0 0,1 9,13A4,4 0 0,1 5,9A4,4 0 0,1 9,5M9,15C11.67,15 17,16.34 17,19V21H1V19C1,16.34 6.33,15 9,15M16.76,5.36C18.78,7.56 18.78,10.61 16.76,12.63L15.08,10.94C15.92,9.76 15.92,8.23 15.08,7.05L16.76,5.36M20.07,2C24,6.05 23.97,12.11 20.07,16L18.44,14.37C21.21,11.19 21.21,6.65 18.44,3.63L20.07,2Z","mdi:bell-ring-outline":"M10,21H14A2,2 0 0,1 12,23A2,2 0 0,1 10,21M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M17,11A5,5 0 0,0 12,6A5,5 0 0,0 7,11V18H17V11M19.75,3.19L18.33,4.61C20.04,6.3 21,8.6 21,11H23C23,8.07 21.84,5.25 19.75,3.19M1,11H3C3,8.6 3.96,6.3 5.67,4.61L4.25,3.19C2.16,5.25 1,8.07 1,11Z","mdi:home-assistant":"M21.8,13H20V21H13V17.67L15.79,14.88L16.5,15C17.66,15 18.6,14.06 18.6,12.9C18.6,11.74 17.66,10.8 16.5,10.8A2.1,2.1 0 0,0 14.4,12.9L14.5,13.61L13,15.13V9.65C13.66,9.29 14.1,8.6 14.1,7.8A2.1,2.1 0 0,0 12,5.7A2.1,2.1 0 0,0 9.9,7.8C9.9,8.6 10.34,9.29 11,9.65V15.13L9.5,13.61L9.6,12.9A2.1,2.1 0 0,0 7.5,10.8A2.1,2.1 0 0,0 5.4,12.9A2.1,2.1 0 0,0 7.5,15L8.21,14.88L11,17.67V21H4V13H2.25C1.83,13 1.42,13 1.42,12.79C1.43,12.57 1.85,12.15 2.28,11.72L11,3C11.33,2.67 11.67,2.33 12,2.33C12.33,2.33 12.67,2.67 13,3L17,7V6H19V9L21.78,11.78C22.18,12.18 22.59,12.59 22.6,12.8C22.6,13 22.2,13 21.8,13M7.5,12A0.9,0.9 0 0,1 8.4,12.9A0.9,0.9 0 0,1 7.5,13.8A0.9,0.9 0 0,1 6.6,12.9A0.9,0.9 0 0,1 7.5,12M16.5,12C17,12 17.4,12.4 17.4,12.9C17.4,13.4 17,13.8 16.5,13.8A0.9,0.9 0 0,1 15.6,12.9A0.9,0.9 0 0,1 16.5,12M12,6.9C12.5,6.9 12.9,7.3 12.9,7.8C12.9,8.3 12.5,8.7 12,8.7C11.5,8.7 11.1,8.3 11.1,7.8C11.1,7.3 11.5,6.9 12,6.9Z","mdi:application-outline":"M21 2H3C1.9 2 1 2.9 1 4V20C1 21.1 1.9 22 3 22H21C22.1 22 23 21.1 23 20V4C23 2.9 22.1 2 21 2M21 20H3V6H21V20Z","mdi:close":"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z","mdi:weather-partly-cloudy":"M12.74,5.47C15.1,6.5 16.35,9.03 15.92,11.46C17.19,12.56 18,14.19 18,16V16.17C18.31,16.06 18.65,16 19,16A3,3 0 0,1 22,19A3,3 0 0,1 19,22H6A4,4 0 0,1 2,18A4,4 0 0,1 6,14H6.27C5,12.45 4.6,10.24 5.5,8.26C6.72,5.5 9.97,4.24 12.74,5.47M11.93,7.3C10.16,6.5 8.09,7.31 7.31,9.07C6.85,10.09 6.93,11.22 7.41,12.13C8.5,10.83 10.16,10 12,10C12.7,10 13.38,10.12 14,10.34C13.94,9.06 13.18,7.86 11.93,7.3M13.55,3.64C13,3.4 12.45,3.23 11.88,3.12L14.37,1.82L15.27,4.71C14.76,4.29 14.19,3.93 13.55,3.64M6.09,4.44C5.6,4.79 5.17,5.19 4.8,5.63L4.91,2.82L7.87,3.5C7.25,3.71 6.65,4.03 6.09,4.44M18,9.71C17.91,9.12 17.78,8.55 17.59,8L19.97,9.5L17.92,11.73C18.03,11.08 18.05,10.4 18,9.71M3.04,11.3C3.11,11.9 3.24,12.47 3.43,13L1.06,11.5L3.1,9.28C3,9.93 2.97,10.61 3.04,11.3M19,18H16V16A4,4 0 0,0 12,12A4,4 0 0,0 8,16H6A2,2 0 0,0 4,18A2,2 0 0,0 6,20H19A1,1 0 0,0 20,19A1,1 0 0,0 19,18Z","mdi:calendar-month-outline":"M7 11H9V13H7V11M21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H6V1H8V3H16V1H18V3H19C20.11 3 21 3.9 21 5M5 7H19V5H5V7M19 19V9H5V19H19M15 13V11H17V13H15M11 13V11H13V13H11M7 15H9V17H7V15M15 17V15H17V17H15M11 17V15H13V17H11Z","mdi:calendar-week":"M6 1H8V3H16V1H18V3H19C20.11 3 21 3.9 21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.89 3.89 3 5 3H6V1M5 8V19H19V8H5M7 10H17V12H7V10Z","mdi:silverware-fork-knife":"M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z","mdi:book-open-variant":"M12 21.5C10.65 20.65 8.2 20 6.5 20C4.85 20 3.15 20.3 1.75 21.05C1.65 21.1 1.6 21.1 1.5 21.1C1.25 21.1 1 20.85 1 20.6V6C1.6 5.55 2.25 5.25 3 5C4.11 4.65 5.33 4.5 6.5 4.5C8.45 4.5 10.55 4.9 12 6C13.45 4.9 15.55 4.5 17.5 4.5C18.67 4.5 19.89 4.65 21 5C21.75 5.25 22.4 5.55 23 6V20.6C23 20.85 22.75 21.1 22.5 21.1C22.4 21.1 22.35 21.1 22.25 21.05C20.85 20.3 19.15 20 17.5 20C15.8 20 13.35 20.65 12 21.5M12 8V19.5C13.35 18.65 15.8 18 17.5 18C18.7 18 19.9 18.15 21 18.5V7C19.9 6.65 18.7 6.5 17.5 6.5C15.8 6.5 13.35 7.15 12 8M13 11.5C14.11 10.82 15.6 10.5 17.5 10.5C18.41 10.5 19.26 10.59 20 10.78V9.23C19.13 9.08 18.29 9 17.5 9C15.73 9 14.23 9.28 13 9.84V11.5M17.5 11.67C15.79 11.67 14.29 11.93 13 12.46V14.15C14.11 13.5 15.6 13.16 17.5 13.16C18.54 13.16 19.38 13.24 20 13.4V11.9C19.13 11.74 18.29 11.67 17.5 11.67M20 14.57C19.13 14.41 18.29 14.33 17.5 14.33C15.67 14.33 14.17 14.6 13 15.13V16.82C14.11 16.16 15.6 15.83 17.5 15.83C18.54 15.83 19.38 15.91 20 16.07V14.57Z","mdi:cart-outline":"M17,18A2,2 0 0,1 19,20A2,2 0 0,1 17,22C15.89,22 15,21.1 15,20C15,18.89 15.89,18 17,18M1,2H4.27L5.21,4H20A1,1 0 0,1 21,5C21,5.17 20.95,5.34 20.88,5.5L17.3,11.97C16.96,12.58 16.3,13 15.55,13H8.1L7.2,14.63L7.17,14.75A0.25,0.25 0 0,0 7.42,15H19V17H7C5.89,17 5,16.1 5,15C5,14.65 5.09,14.32 5.24,14.04L6.6,11.59L3,4H1V2M7,18A2,2 0 0,1 9,20A2,2 0 0,1 7,22C5.89,22 5,21.1 5,20C5,18.89 5.89,18 7,18M16,11L18.78,6H6.14L8.5,11H16Z","mdi:calendar-blank-outline":"M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H19C20.11 21 21 20.11 21 19V5C21 3.9 20.11 3 19 3M19 19H5V9H19V19M19 7H5V5H19V7Z","mdi:history":"M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3","mdi:cog-outline":"M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M10,22C9.75,22 9.54,21.82 9.5,21.58L9.13,18.93C8.5,18.68 7.96,18.34 7.44,17.94L4.95,18.95C4.73,19.03 4.46,18.95 4.34,18.73L2.34,15.27C2.21,15.05 2.27,14.78 2.46,14.63L4.57,12.97L4.5,12L4.57,11L2.46,9.37C2.27,9.22 2.21,8.95 2.34,8.73L4.34,5.27C4.46,5.05 4.73,4.96 4.95,5.05L7.44,6.05C7.96,5.66 8.5,5.32 9.13,5.07L9.5,2.42C9.54,2.18 9.75,2 10,2H14C14.25,2 14.46,2.18 14.5,2.42L14.87,5.07C15.5,5.32 16.04,5.66 16.56,6.05L19.05,5.05C19.27,4.96 19.54,5.05 19.66,5.27L21.66,8.73C21.79,8.95 21.73,9.22 21.54,9.37L19.43,11L19.5,12L19.43,13L21.54,14.63C21.73,14.78 21.79,15.05 21.66,15.27L19.66,18.73C19.54,18.95 19.27,19.04 19.05,18.95L16.56,17.95C16.04,18.34 15.5,18.68 14.87,18.93L14.5,21.58C14.46,21.82 14.25,22 14,22H10M11.25,4L10.88,6.61C9.68,6.86 8.62,7.5 7.85,8.39L5.44,7.35L4.69,8.65L6.8,10.2C6.4,11.37 6.4,12.64 6.8,13.8L4.68,15.36L5.43,16.66L7.86,15.62C8.63,16.5 9.68,17.14 10.87,17.38L11.24,20H12.76L13.13,17.39C14.32,17.14 15.37,16.5 16.14,15.62L18.57,16.66L19.32,15.36L17.2,13.81C17.6,12.64 17.6,11.37 17.2,10.2L19.31,8.65L18.56,7.35L16.15,8.39C15.38,7.5 14.32,6.86 13.12,6.62L12.75,4H11.25Z","mdi:car-pickup":"M16,6H10.5V10H1V15H3A3,3 0 0,0 6,18A3,3 0 0,0 9,15H15A3,3 0 0,0 18,18A3,3 0 0,0 21,15H23V12C23,10.89 22.11,10 21,10H19L16,6M12,7.5H15.5L17.46,10H12V7.5M6,13.5A1.5,1.5 0 0,1 7.5,15A1.5,1.5 0 0,1 6,16.5A1.5,1.5 0 0,1 4.5,15A1.5,1.5 0 0,1 6,13.5M18,13.5A1.5,1.5 0 0,1 19.5,15A1.5,1.5 0 0,1 18,16.5A1.5,1.5 0 0,1 16.5,15A1.5,1.5 0 0,1 18,13.5Z","mdi:car-side":"M16,6L19,10H21C22.11,10 23,10.89 23,12V15H21A3,3 0 0,1 18,18A3,3 0 0,1 15,15H9A3,3 0 0,1 6,18A3,3 0 0,1 3,15H1V12C1,10.89 1.89,10 3,10L6,6H16M10.5,7.5H6.75L4.86,10H10.5V7.5M12,7.5V10H17.14L15.25,7.5H12M6,13.5A1.5,1.5 0 0,0 4.5,15A1.5,1.5 0 0,0 6,16.5A1.5,1.5 0 0,0 7.5,15A1.5,1.5 0 0,0 6,13.5M18,13.5A1.5,1.5 0 0,0 16.5,15A1.5,1.5 0 0,0 18,16.5A1.5,1.5 0 0,0 19.5,15A1.5,1.5 0 0,0 18,13.5Z","mdi:plus":"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z","mdi:format-list-bulleted-square":"M3,4H7V8H3V4M9,5V7H21V5H9M3,10H7V14H3V10M9,11V13H21V11H9M3,16H7V20H3V16M9,17V19H21V17H9","mdi:clipboard-check-outline":"M19,3H14.82C14.4,1.84 13.3,1 12,1C10.7,1 9.6,1.84 9.18,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M12,3A1,1 0 0,1 13,4A1,1 0 0,1 12,5A1,1 0 0,1 11,4A1,1 0 0,1 12,3M7,7H17V5H19V19H5V5H7V7M7.5,13.5L9,12L11,14L15.5,9.5L17,11L11,17L7.5,13.5Z","mdi:account-group-outline":"M12,5A3.5,3.5 0 0,0 8.5,8.5A3.5,3.5 0 0,0 12,12A3.5,3.5 0 0,0 15.5,8.5A3.5,3.5 0 0,0 12,5M12,7A1.5,1.5 0 0,1 13.5,8.5A1.5,1.5 0 0,1 12,10A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 12,7M5.5,8A2.5,2.5 0 0,0 3,10.5C3,11.44 3.53,12.25 4.29,12.68C4.65,12.88 5.06,13 5.5,13C5.94,13 6.35,12.88 6.71,12.68C7.08,12.47 7.39,12.17 7.62,11.81C6.89,10.86 6.5,9.7 6.5,8.5C6.5,8.41 6.5,8.31 6.5,8.22C6.2,8.08 5.86,8 5.5,8M18.5,8C18.14,8 17.8,8.08 17.5,8.22C17.5,8.31 17.5,8.41 17.5,8.5C17.5,9.7 17.11,10.86 16.38,11.81C16.5,12 16.63,12.15 16.78,12.3C16.94,12.45 17.1,12.58 17.29,12.68C17.65,12.88 18.06,13 18.5,13C18.94,13 19.35,12.88 19.71,12.68C20.47,12.25 21,11.44 21,10.5A2.5,2.5 0 0,0 18.5,8M12,14C9.66,14 5,15.17 5,17.5V19H19V17.5C19,15.17 14.34,14 12,14M4.71,14.55C2.78,14.78 0,15.76 0,17.5V19H3V17.07C3,16.06 3.69,15.22 4.71,14.55M19.29,14.55C20.31,15.22 21,16.06 21,17.07V19H24V17.5C24,15.76 21.22,14.78 19.29,14.55M12,16C13.53,16 15.24,16.5 16.23,17H7.77C8.76,16.5 10.47,16 12,16Z","mdi:percent-outline":"M18.5 3.5L20.5 5.5L5.5 20.5L3.5 18.5L18.5 3.5M7 4C8.66 4 10 5.34 10 7C10 8.66 8.66 10 7 10C5.34 10 4 8.66 4 7C4 5.34 5.34 4 7 4M17 14C18.66 14 20 15.34 20 17C20 18.66 18.66 20 17 20C15.34 20 14 18.66 14 17C14 15.34 15.34 14 17 14M7 6C6.45 6 6 6.45 6 7C6 7.55 6.45 8 7 8C7.55 8 8 7.55 8 7C8 6.45 7.55 6 7 6M17 16C16.45 16 16 16.45 16 17C16 17.55 16.45 18 17 18C17.55 18 18 17.55 18 17C18 16.45 17.55 16 17 16Z","mdi:check-decagram-outline":"M23 12L20.6 9.2L20.9 5.5L17.3 4.7L15.4 1.5L12 3L8.6 1.5L6.7 4.7L3.1 5.5L3.4 9.2L1 12L3.4 14.8L3.1 18.5L6.7 19.3L8.6 22.5L12 21L15.4 22.5L17.3 19.3L20.9 18.5L20.6 14.8L23 12M18.7 16.9L16 17.5L14.6 19.9L12 18.8L9.4 19.9L8 17.5L5.3 16.9L5.5 14.1L3.7 12L5.5 9.9L5.3 7.1L8 6.5L9.4 4.1L12 5.2L14.6 4.1L16 6.5L18.7 7.1L18.5 9.9L20.3 12L18.5 14.1L18.7 16.9M16.6 7.6L18 9L10 17L6 13L7.4 11.6L10 14.2L16.6 7.6Z","mdi:magnify":"M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z","mdi:home-thermometer-outline":"M19 8C20.11 8 21 8.9 21 10V16.76C21.61 17.31 22 18.11 22 19C22 20.66 20.66 22 19 22C17.34 22 16 20.66 16 19C16 18.11 16.39 17.31 17 16.76V10C17 8.9 17.9 8 19 8M19 9C18.45 9 18 9.45 18 10V11H20V10C20 9.45 19.55 9 19 9M12 5.69L7 10.19V18H14.1L14 19L14.1 20H5V12H2L12 3L16.4 6.96C15.89 7.4 15.5 7.97 15.25 8.61L12 5.69Z","mdi:calendar-clock-outline":"M6 1V3H5C3.89 3 3 3.89 3 5V19C3 20.1 3.89 21 5 21H11.1C12.36 22.24 14.09 23 16 23C19.87 23 23 19.87 23 16C23 14.09 22.24 12.36 21 11.1V5C21 3.9 20.11 3 19 3H18V1H16V3H8V1M5 5H19V7H5M5 9H19V9.67C18.09 9.24 17.07 9 16 9C12.13 9 9 12.13 9 16C9 17.07 9.24 18.09 9.67 19H5M16 11.15C18.68 11.15 20.85 13.32 20.85 16C20.85 18.68 18.68 20.85 16 20.85C13.32 20.85 11.15 18.68 11.15 16C11.15 13.32 13.32 11.15 16 11.15M15 13V16.69L18.19 18.53L18.94 17.23L16.5 15.82V13Z","mdi:radar":"M19.07,4.93L17.66,6.34C19.1,7.79 20,9.79 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12C4,7.92 7.05,4.56 11,4.07V6.09C8.16,6.57 6,9.03 6,12A6,6 0 0,0 12,18A6,6 0 0,0 18,12C18,10.34 17.33,8.84 16.24,7.76L14.83,9.17C15.55,9.9 16,10.9 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12C8,10.14 9.28,8.59 11,8.14V10.28C10.4,10.63 10,11.26 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12C14,11.26 13.6,10.62 13,10.28V2H12A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,9.24 20.88,6.74 19.07,4.93Z","mdi:waves":"M20,12H22V14H20C18.62,14 17.26,13.65 16,13C13.5,14.3 10.5,14.3 8,13C6.74,13.65 5.37,14 4,14H2V12H4C5.39,12 6.78,11.53 8,10.67C10.44,12.38 13.56,12.38 16,10.67C17.22,11.53 18.61,12 20,12M20,6H22V8H20C18.62,8 17.26,7.65 16,7C13.5,8.3 10.5,8.3 8,7C6.74,7.65 5.37,8 4,8H2V6H4C5.39,6 6.78,5.53 8,4.67C10.44,6.38 13.56,6.38 16,4.67C17.22,5.53 18.61,6 20,6M20,18H22V20H20C18.62,20 17.26,19.65 16,19C13.5,20.3 10.5,20.3 8,19C6.74,19.65 5.37,20 4,20H2V18H4C5.39,18 6.78,17.53 8,16.67C10.44,18.38 13.56,18.38 16,16.67C17.22,17.53 18.61,18 20,18Z","mdi:clock-outline":"M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z","mdi:gamepad-variant-outline":"M6,9H8V11H10V13H8V15H6V13H4V11H6V9M18.5,9A1.5,1.5 0 0,1 20,10.5A1.5,1.5 0 0,1 18.5,12A1.5,1.5 0 0,1 17,10.5A1.5,1.5 0 0,1 18.5,9M15.5,12A1.5,1.5 0 0,1 17,13.5A1.5,1.5 0 0,1 15.5,15A1.5,1.5 0 0,1 14,13.5A1.5,1.5 0 0,1 15.5,12M17,5A7,7 0 0,1 24,12A7,7 0 0,1 17,19C15.04,19 13.27,18.2 12,16.9C10.73,18.2 8.96,19 7,19A7,7 0 0,1 0,12A7,7 0 0,1 7,5H17M7,7A5,5 0 0,0 2,12A5,5 0 0,0 7,17C8.64,17 10.09,16.21 11,15H13C13.91,16.21 15.36,17 17,17A5,5 0 0,0 22,12A5,5 0 0,0 17,7H7Z","mdi:bell-outline":"M10 21H14C14 22.1 13.1 23 12 23S10 22.1 10 21M21 19V20H3V19L5 17V11C5 7.9 7 5.2 10 4.3V4C10 2.9 10.9 2 12 2S14 2.9 14 4V4.3C17 5.2 19 7.9 19 11V17L21 19M17 11C17 8.2 14.8 6 12 6S7 8.2 7 11V18H17V11Z","mdi:chart-line":"M16,11.78L20.24,4.45L21.97,5.45L16.74,14.5L10.23,10.75L5.46,19H22V21H2V3H4V17.54L9.5,8L16,11.78Z","mdi:play-circle-outline":"M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10,16.5L16,12L10,7.5V16.5Z"};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function read() {
    try { var j = JSON.parse(W.localStorage.getItem(KEY)); return j && j.v === 1 && Array.isArray(j.apps) ? j : null; } catch (e) { return null; }
  }
  /* Where Home goes: the dashboard last open in this browser, on the page it
     was left on. The page is dropped after two hours. */
  function homePath() {
    try {
      var j = JSON.parse(W.localStorage.getItem("purdy-house-home"));
      if (j && /^\/[\w-]+(\/[\w-]+)?(#[\w~-]+)?$/.test(j.path)) return Date.now() - j.at < 7200000 ? j.path : j.path.split("#")[0];
    } catch (e) {}
    return "/skylight-phone";
  }
  function topWin() { try { if (W.top && W.top.document) return W.top; } catch (e) {} return W; }
  /* In an ingress frame the parent is same-origin, so HA's live hass is one
     property away: the facts stay live there too. */
  function liveHass(h) {
    if (h && h.states) return h;
    try { var ha = topWin().document.querySelector("home-assistant"); return ha && ha.hass && ha.hass.states ? ha.hass : null; } catch (e) { return null; }
  }
  function live(H, ids) {
    return [].concat(ids || []).map(function (id) { return H && H.states ? H.states[id] : null; }).filter(function (s) { return s && !/^(unknown|unavailable)$/.test(s.state); });
  }
  /* One fact per app: a thermostat's goal, a positive count with its unit, an
     attribute, a temperature, else the state. A missing reading is "". */
  function hint(a, H) {
    if (!a.hint || !H) return null;
    var st = live(H, a.hint);
    if (!st.length) return "";
    if (a.hint_attr) {
      var at = st[0].attributes || {}, ks = [].concat(a.hint_attr);
      for (var i = 0; i < ks.length; i++) { var v = at[ks[i]]; if (v !== null && v !== undefined && String(v).trim() !== "") return String(v).trim(); }
      return "";
    }
    var cl = st.filter(function (s) { return /^(climate|weather)\./.test(s.entity_id); })[0];
    if (/^weather\.|temp/.test(String([].concat(a.hint)[0]))) {
      var t0 = Number(/^weather\./.test(st[0].entity_id) ? st[0].attributes.temperature : st[0].state);
      return isFinite(t0) ? Math.round(t0) + "\u00b0" : "";
    }
    if (cl) { var t = Number(cl.attributes.temperature); return isFinite(t) && cl.attributes.temperature !== null ? Math.round(t) + "\u00b0" + (a.hint_unit || "") : ""; }
    var nums = st.map(function (s) { return Number(s.state); });
    if (nums.every(function (x) { return isFinite(x); })) { var sum = nums.reduce(function (p, x) { return p + x; }, 0); return sum > 0 ? Math.round(sum) + (a.hint_unit || "") : ""; }
    var s = String(st[0].state).trim();
    return /^(none|nothing\b.*|)$/i.test(s) ? "" : s;
  }
  function icon(name, color) {
    if (name && name.charAt(0) === "<") return name;
    var p = ICONS[name] || (/^M[\d\s.,-]/.test(name || "") ? name : "");
    if (p) return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + esc(color || "currentColor") + '" d="' + p + '"></path></svg>';
    if (W.customElements && W.customElements.get("ha-icon")) return '<ha-icon icon="' + esc(name) + '"></ha-icon>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="' + esc(color || "currentColor") + '"></circle></svg>';
  }
  /* Panels move HA's router; an ingress frame moves its parent's. */
  function go(path) {
    var T = topWin();
    try {
      T.history.pushState(null, "", path);
      var ev = new T.Event("location-changed", { bubbles: true, composed: true });
      ev.detail = { replace: false };
      T.dispatchEvent(ev);
    } catch (e) { try { T.location.href = path; } catch (e2) { W.location.href = path; } }
  }
  function here() { try { return topWin().location.pathname; } catch (e) { return W.location.pathname; } }
  function isHere(p) { var h = here(); return h === p || h.indexOf(p + "/") === 0; }

  /* ---- the icon cards ----
     An app's icon IS its live card: the goal on a dial, tonight's dish, the
     sky outside, the newest word. The name sits under it, as on a phone. */
  var ART_OF = { "mdi:thermostat": "climate", "mdi:chef-hat": "kitchen", "mdi:car-wrench": "garage", "mdi:account-voice": "words", "mdi:bell-ring-outline": "bell", "mdi:gamepad-variant-outline": "games", "mdi:weather-partly-cloudy": "weather" };
  var GROUND = {
    climate: ["#FF9457", "#CF4318"], kitchen: ["#8290FF", "#3E49D6"], garage: ["#8C9BB2", "#46546A"], words: ["#FFC25C", "#E07F0C"],
    bell: ["#3FB9A8", "#176F64"], games: ["#B27BF4", "#6C2FC4"], notes: ["#5A677C", "#2A3343"], ha: ["#41C4FA", "#0B86C4"]
  };
  function svg(inner, cls) { return '<svg class="a ' + (cls || "") + '" viewBox="0 0 100 100" aria-hidden="true">' + inner + "</svg>"; }
  function arc(f) { /* a 270 degree dial, f 0..1 */
    var C = 2 * Math.PI * 34, L = C * 0.75;
    var d = function (v, o) { return '<circle cx="50" cy="51" r="34" fill="none" stroke="#fff" stroke-opacity="' + o + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (L * v).toFixed(1) + " " + C.toFixed(1) + '" transform="rotate(135 50 51)"/>'; };
    return d(1, ".3") + (f > 0 ? d(f, "1") : "");
  }
  function sky(cond, night) {
    var wet = /rain|pour|hail|lightning/.test(cond), snow = /snow/.test(cond), cloud = /cloud|fog|wind|exceptional/.test(cond) || wet || snow, part = /partly/.test(cond);
    var g = night ? ["#33508F", "#101B3A"] : wet ? ["#7D93AE", "#3F5672"] : cloud && !part ? ["#93AFCB", "#54708F"] : ["#58ACF2", "#1B6BC4"];
    var orb = night ? '<path d="M72 14a19 19 0 1 0 14 30 16 16 0 0 1-14-30z" fill="#F2F0DA"/><g fill="#fff"><circle cx="22" cy="20" r="1.5"/><circle cx="41" cy="13" r="1.1"/><circle cx="33" cy="34" r="1.1"/></g>'
      : '<circle cx="71" cy="29" r="22" fill="#FFE08A" opacity=".35"/><circle cx="71" cy="29" r="15" fill="#FFD04A"/>';
    var cl = cloud ? '<path d="M37 47a11 11 0 0 1 1-22 15 15 0 0 1 28-2 12.500 12.500 0 0 1 4 24z" fill="#fff" fill-opacity="' + (night ? ".62" : ".94") + '"/>' : "";
    var dr = wet ? '<g stroke="#DDF0FF" stroke-width="3" stroke-linecap="round"><path d="M41 53l-3 7M53 53l-3 7M65 53l-3 7"/></g>' : snow ? '<g fill="#fff"><circle cx="41" cy="56" r="2.300"/><circle cx="53" cy="60" r="2.300"/><circle cx="65" cy="56" r="2.300"/></g>' : "";
    return { g: g, art: svg((cloud && !part ? "" : orb) + cl + dr) };
  }
  var ART = {
    garage: '<path d="M10 62V49c0-3 2-5 5-5h24l9-14c1.500-2.400 3.500-3.500 6.500-3.500H70c3 0 5 1.300 6.300 4L82 45l6 2c2.700 1 4 2.600 4 5.500V62c0 2-1.300 3.300-3.300 3.300h-4.200a10.500 10.500 0 0 0-21 0H38a10.500 10.500 0 0 0-21 0h-3.700C11.300 65.300 10 64 10 62z" fill="#fff"/><path d="M50 44l7-10.500c.6-1 1.400-1.500 2.600-1.500H63v12zM67.500 32h3c1.400 0 2.300.6 2.900 1.900L78 44H67.500z" fill="#5b6a81"/><g><circle cx="27.500" cy="66" r="7.500" fill="#fff"/><circle cx="74" cy="66" r="7.500" fill="#fff"/><circle cx="27.500" cy="66" r="3" fill="#5b6a81"/><circle cx="74" cy="66" r="3" fill="#5b6a81"/></g>',
    games: '<path d="M31 33h38c12 0 18 9 20 22 1.500 10-1 17-8 17-8 0-9-10-17-10H36c-8 0-9 10-17 10-7 0-9.500-7-8-17 2-13 8-22 20-22z" fill="#fff"/><path d="M33 41v12M27 47h12" stroke="#7A3BD0" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="51" r="3.800" fill="#7A3BD0"/><circle cx="72" cy="43" r="3.800" fill="#7A3BD0"/>',
    bell: '<path d="M50 18a5 5 0 0 1 5 5v1.500C66 27 72 35.500 72 47v13l7 8.500V73H21v-4.500L28 60V47c0-11.500 6-20 17-22.500V23a5 5 0 0 1 5-5z" fill="#fff"/><path d="M42 77h16a8 8 0 0 1-16 0z" fill="#fff" opacity=".75"/>',
    kitchen: '<path d="M16 50h68c0 19-13 31-34 31S16 69 16 50z" fill="#fff"/><path d="M37 40c-5-6 5-9 0-16M50 40c-5-6 5-9 0-16M63 40c-5-6 5-9 0-16" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/>',
    words: '<path d="M24 20h52c7 0 12 5 12 12v24c0 7-5 12-12 12H47L31 82V68h-7c-7 0-12-5-12-12V32c0-7 5-12 12-12z" fill="#fff"/>',
    notes: '<path d="M22 26h56c4 0 7 3 7 7v34c0 4-3 7-7 7H22c-4 0-7-3-7-7V33c0-4 3-7 7-7z" fill="#fff"/><path d="M28 40h30M28 50h44M28 60h22" stroke="#46546A" stroke-width="4.500" stroke-linecap="round"/>',
    ha: '<path d="M50 17l34 33v29c0 2.500-1.500 4-4 4H20c-2.500 0-4-1.500-4-4V50z" fill="#fff"/><path d="M50 82V46M50 68L35 55M50 62l14-12" stroke="#1698D6" stroke-width="5" stroke-linecap="round" fill="none"/><g fill="#fff" stroke="#1698D6" stroke-width="4.500"><circle cx="50" cy="42" r="5.500"/><circle cx="33" cy="53" r="5"/><circle cx="66" cy="48" r="5"/></g>'
  };
  function tile(a, H, fresh) {
    var art = a.art || ART_OF[a.icon] || "", f = hint(a, H);
    if (f === null) f = fresh ? a.cached || "" : "";
    var g = GROUND[art] || [a.color || "#6B7A8F", a.color || "#46546A"], inner = "", say = f;
    if (art === "climate") {
      var n = parseFloat(f), cl = live(H, a.hint).filter(function (s) { return /^climate\./.test(s.entity_id); })[0];
      if (cl && cl.state === "cool") g = ["#6AB4FF", "#1D5FD1"];
      inner = svg(arc(isFinite(n) ? Math.max(0.04, Math.min(1, (n - 58) / 24)) : 0)) + '<b class="mid">' + (isFinite(n) ? Math.round(n) + "\u00b0" : "") + "</b>";
    } else if (art === "weather") {
      var we = live(H, a.hint).filter(function (s) { return /^weather\./.test(s.entity_id); })[0], sun = live(H, "sun.sun")[0], hr = new Date().getHours();
      var k = sky(we ? we.state : "", sun ? sun.state === "below_horizon" : hr < 7 || hr > 19);
      g = k.g; inner = k.art + '<b class="low">' + esc(f) + "</b>";
    } else if (art === "kitchen") {
      var ks = live(H, a.hint)[0], dish = ks && ks.attributes && f ? String(ks.attributes.svg || "") : "";
      /* The dish is drawn by the Kitchen app in this same origin; anything
         that is not a plain drawing is refused. */
      if (!/^<svg[\s>]/.test(dish) || /<script|\son\w+\s*=|javascript:|<foreignObject/i.test(dish)) dish = "";
      inner = (dish ? '<span class="dish">' + dish + "</span>" : svg(ART.kitchen, f ? "up" : "")) + (f ? '<span class="say">' + esc(f) + "</span>" : "");
    } else if (art === "words") {
      inner = svg(ART.words) + (f ? '<b class="word" style="font-size:' + (f.length > 9 ? 13 : f.length > 6 ? 16 : 20) + 'px">' + esc(f) + "</b>" : "");
    } else if (ART[art]) {
      inner = svg(ART[art], f && art === "bell" ? "up" : "") + (f && art === "bell" ? '<span class="say one">' + esc(f) + "</span>" : "");
    } else {
      inner = '<span class="gl">' + icon(a.icon || "mdi:application-outline", "#fff") + "</span>";
    }
    var n2 = a.badge ? live(H, a.badge).map(function (s) { return Number(s.state); }).filter(isFinite).reduce(function (p, x) { return p + x; }, 0) : Number(a.count) || 0;
    /* No badge of its own: a count of things due IS the badge. */
    if (!a.badge && art === "garage" && parseInt(f, 10) > 0) n2 = parseInt(f, 10);
    return { say: String(say || "") + (n2 > 0 ? " " + n2 : ""), html: '<span class="hn-t" style="--a:' + esc(g[0]) + ";--b:" + esc(g[1]) + '">' + inner + (n2 > 0 ? '<i class="hn-n">' + (n2 > 99 ? "99+" : n2) + "</i>" : "") + '</span><span class="hn-nm">' + esc(a.name) + "</span>" };
  }
  var TILES = ".hn-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px}"
    + ".hn-c{all:unset;box-sizing:border-box;display:block;min-width:0;cursor:pointer;text-align:center;-webkit-tap-highlight-color:transparent}"
    + ".hn-c:focus-visible .hn-t{outline:3px solid #fff;outline-offset:2px}.hn-c:active .hn-t{transform:scale(.95)}"
    + ".hn-t{position:relative;display:block;aspect-ratio:1;border-radius:26px;background:linear-gradient(165deg,var(--a),var(--b));color:#fff;overflow:visible;transition:transform .16s;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 8px 18px -10px rgba(0,0,0,.55)}"
    + ".hn-t .a{position:absolute;inset:0;width:100%;height:100%;display:block}.hn-t .a.up{inset:-2% 13% 28%;width:74%;height:74%}"
    + ".hn-t b{position:absolute;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1}"
    + ".hn-t .mid{inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;padding:2px 0 0 6px}.hn-t .low{left:12px;bottom:11px;font-size:34px;text-shadow:0 1px 6px rgba(0,20,60,.35)}"
    + ".hn-t .word{left:12%;right:12%;top:20%;height:48%;display:flex;align-items:center;justify-content:center;color:#8A4A00;letter-spacing:-.02em}"
    + ".hn-t .say{position:absolute;left:8px;right:8px;bottom:9px;font-size:12px;line-height:1.15;font-weight:650;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.hn-t .say.one{-webkit-line-clamp:1}"
    + ".hn-t .dish{position:absolute;left:0;right:0;top:-6%;height:80%;display:flex;align-items:center;justify-content:center}.hn-t .dish svg{width:100%;height:100%;display:block}"
    + ".hn-t .gl{position:absolute;inset:26%;display:block;--mdc-icon-size:100%}.hn-t .gl svg,.hn-t .gl ha-icon{width:100%;height:100%;display:block}"
    + ".hn-n{position:absolute;right:-5px;top:-6px;min-width:24px;height:24px;box-sizing:border-box;padding:0 6px;border-radius:12px;background:#FFB547;color:#2a1a00;font-style:normal;font-size:13px;font-weight:750;line-height:24px;text-align:center;box-shadow:0 0 0 3px var(--hn-ground,#161c28)}"
    + ".hn-nm{display:block;margin-top:7px;font-size:13px;font-weight:600;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".hn-c[aria-current] .hn-t{outline:3px solid var(--ink,#fff);outline-offset:3px}";

  /* Every icon card: the apps, the notification log, Home Assistant. */
  function cards(nav, H, tab) {
    var fresh = Date.now() - (Number(nav.at) || 0) < FRESH_MS, ti = tab === undefined ? "" : ' tabindex="' + tab + '"';
    var out = nav.apps.map(function (a) {
      var t = tile(a, H, fresh);
      return '<a class="hn-c" href="' + esc(a.path) + '"' + ti + (isHere(a.path) ? ' aria-current="page"' : "") + ' aria-label="' + esc(a.name + (t.say ? ", " + t.say : "")) + '">' + t.html + "</a>";
    });
    if (nav.notes) {
      var n = tile({ name: "Notifications", art: "notes", badge: nav.notes.entity || null, count: nav.notes.count }, H, fresh);
      out.push('<a class="hn-c" href="' + esc(nav.home + "#notifications") + '"' + ti + ' aria-label="Notifications' + esc(n.say) + '">' + n.html + "</a>");
    }
    out.push('<button class="hn-c" type="button" data-ha' + ti + ">" + tile({ name: "Home Assistant", art: "ha" }, H, fresh).html + "</button>");
    return out.join("");
  }

  /* ---- bar and rail ---- */
  var CSS = ":host{all:initial;font-family:Inter,-apple-system,'SF Pro Text',system-ui,sans-serif;-webkit-font-smoothing:antialiased;position:fixed;z-index:60;box-sizing:border-box;color:var(--ink)}"
    + "*{box-sizing:border-box}button,a{-webkit-tap-highlight-color:transparent}"
    + ".b{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;height:56px;border-radius:22px;font-size:11px;font-weight:600;color:var(--dim);cursor:pointer;text-align:center;line-height:1.15}"
    + ".b svg,.b ha-icon{width:24px;height:24px;--mdc-icon-size:24px;flex:none;display:block}.b span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".b:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}"
    + "svg.ln{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}"
    + ".b[aria-current]{color:var(--acc);background:var(--cur)}"
    + ".b.go{color:var(--gon,var(--on));background:var(--go,var(--acc))}"
    /* An app with one page and one thing to do: the action takes the middle of the bar. */
    + ":host(.phone) .big{grid-auto-columns:auto;grid-template-columns:68px minmax(0,1fr) 68px;gap:4px}:host(.phone) .big .go{flex-direction:row;gap:10px;font-size:15.5px;font-weight:700;border-radius:24px}.b em{font-style:normal}:host(.phone) .big .go b,.b em{display:none}.b b{font-weight:inherit}:host(.phone) .big .go em{display:inline}"
    + ".b i{position:absolute;top:3px;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#FFB547;color:#2a1a00;font-style:normal;font-size:11px;font-weight:750;line-height:18px}"
    + ".bar{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:64px;padding:4px 6px;border-radius:28px;background:var(--bg);box-shadow:0 14px 34px -12px rgba(0,0,0,.45),0 0 0 1px var(--line)}"
    + ":host(.phone){left:12px;right:12px;bottom:calc(10px + var(--sa-bottom,env(safe-area-inset-bottom,0px)))}"
    + ":host(.wide){top:0;bottom:0;width:88px;padding:12px}:host(.desk){width:120px;padding:16px}"
    + ".rail{display:flex;flex-direction:column;justify-content:safe center;height:100%;padding:10px 6px;border-radius:28px;background:var(--bg);box-shadow:0 0 0 1px var(--line);overflow:hidden auto;scrollbar-width:none}.rail::-webkit-scrollbar{display:none}"
    + ".rail .b{flex:0 1 66px;min-height:40px;height:auto}.rail hr{all:unset;display:block;height:1px;flex:none;margin:8px 14px;background:var(--line)}"
    + ":host(.wide) .b{font-size:10.5px;border-radius:18px}.rail .b span{white-space:normal;text-wrap:balance}:host(.desk) .b{font-size:12px;border-radius:20px}"
    + ".scrim{position:fixed;inset:0;background:rgba(8,12,20,.55);opacity:0;pointer-events:none;transition:opacity .18s}"
    + ".tray{position:absolute;left:0;right:0;bottom:76px;padding:20px 18px 18px;border-radius:32px;background:var(--bg);--hn-ground:var(--bg);box-shadow:0 24px 60px rgba(0,0,0,.45);transform:translateY(14px) scale(.98);transform-origin:90% 100%;opacity:0;visibility:hidden;transition:transform .2s cubic-bezier(.2,.8,.3,1),opacity .16s,visibility 0s .2s;max-height:calc(100dvh - 120px);overflow:hidden auto}"
    + ":host(.open) .scrim{opacity:1;pointer-events:auto}:host(.open) .tray{transform:none;opacity:1;visibility:visible;transition-delay:0s}"
    + ":host(.wide) .tray{left:100%;right:auto;bottom:auto;top:50%;width:420px;transform:translate(-14px,-50%);margin-left:4px}:host(.wide.open) .tray{transform:translate(0,-50%)}"
    + ":host(.solo) .bar{display:none}:host(.solo) .tray{bottom:0}"
    + "@media (prefers-reduced-motion:reduce){.tray,.scrim,.hn-t{transition:none}}@media print{:host{display:none!important}}"
    + TILES;
  var HOMEI = ICONS["mdi:home-variant-outline"];
  var APPSI = "M4 4h4v4H4V4zm6 0h4v4h-4V4zm6 0h4v4h-4V4zM4 10h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4zM4 16h4v4H4v-4zm6 0h4v4h-4v-4zm6 0h4v4h-4v-4z";
  var XI = "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";
  function pal(o) {
    var acc = o.accent || "#6b4fe0", dark = !!o.dark;
    /* goInk: the action button keeps the app's own colour, with this on top of it. */
    var go = o.goInk ? ";--go:" + acc + ";--gon:" + o.goInk : "";
    return dark
      ? "--bg:" + (o.surface || "#161c28") + ";--ink:#edf1f7;--dim:#a3aec0;--line:rgba(255,255,255,.07);--cur:color-mix(in srgb," + acc + " 24%,transparent);--acc:color-mix(in srgb," + acc + " 62%,#fff);--on:#10131a" + go
      : "--bg:" + (o.surface || "#fff") + ";--ink:#1d2430;--dim:#5b6577;--line:rgba(20,30,50,.08);--cur:color-mix(in srgb," + acc + " 13%,transparent);--acc:color-mix(in srgb," + acc + " 72%,#000);--on:#fff" + go;
  }
  function bar(o) {
    o = o || {};
    var doc = W.document, host = doc.createElement("purdy-house-bar"), root = host.attachShadow({ mode: "open" });
    var opened = false, sig = "", mode = "", hadFocus = null;
    if (o.solo) host.classList.add("solo");
    if (o.z) host.style.zIndex = o.z;
    (o.root || doc.body).appendChild(host);
    function isDark() { var H = liveHass(o.hass); return o.dark != null ? !!o.dark : !!(H && H.themes && H.themes.darkMode); }
    function btn(k, label, ic, cls, badge, cur, long) {
      return '<button class="b ' + (cls || "") + '" type="button" data-k="' + esc(k) + '"' + (cur ? ' aria-current="page"' : "") + ">" + icon(ic) + "<span>" + (long ? "<b>" + esc(label) + "</b><em>" + esc(long) + "</em>" : esc(label)) + "</span>" + (badge ? "<i>" + esc(badge) + "</i>" : "") + "</button>";
    }
    function draw() {
      var nav = read(), tabs = (o.tabs || []).filter(Boolean), w = mode !== "phone";
      var own = tabs.map(function (t) { return btn("t:" + t.key, t.label, t.icon, t.go ? "go" : "", t.badge, t.key === o.current && !t.go, t.long); }).join("");
      var html = "<style>" + CSS + ":host{" + pal({ accent: o.accent, dark: isDark(), surface: o.surface, goInk: o.goInk }) + "}</style>";
      if (w) {
        html += '<nav class="rail" aria-label="House">' + btn("home", "Home", HOMEI) + (own ? "<hr>" + own : "") + (nav ? "<hr>" + nav.apps.filter(function (a) { return !isHere(a.path); }).map(function (a) { return btn("a:" + a.path, a.name, a.icon || "mdi:application-outline"); }).join("") : "") + "<hr>" + btn("ha", "HA", "mdi:home-assistant") + "</nav>";
      } else {
        html += '<div class="scrim"></div>' + (nav ? '<div class="tray" role="dialog" aria-label="Apps"' + (opened ? "" : " inert") + '><div class="hn-g">' + (opened ? cards(nav, liveHass(o.hass)) : "") + "</div></div>" : "")
          + '<nav class="bar' + (tabs.length === 1 && tabs[0].go ? " big" : "") + '" aria-label="House">' + btn("home", "Home", HOMEI) + own + '<button class="b" type="button" data-k="apps" aria-haspopup="dialog" aria-expanded="' + opened + '">' + icon(opened ? XI : APPSI) + "<span>Apps</span></button></nav>";
      }
      if (html === sig) return;
      sig = html;
      root.innerHTML = html;
    }
    function measure() {
      var ww = W.innerWidth, m = o.solo || (ww < WIDE && !o.wide) ? "phone" : ww < DESK ? "wide" : "wide desk";
      if (m !== mode) { if (mode) host.classList.remove.apply(host.classList, mode.split(" ")); host.classList.add.apply(host.classList, m.split(" ")); mode = m; if (m !== "phone") opened = false; host.classList.toggle("open", opened); draw(); }
      /* HA's own sidebar, when it is docked, pushes a panel right; the rail
         starts where the panel does. */
      var off = 0;
      if (m !== "phone") { var p = (o.root && o.root.host) || (o.root && o.root.parentElement) || host.parentElement; off = p && p.getBoundingClientRect ? Math.max(0, Math.round(p.getBoundingClientRect().left)) : 0; if (off > 400) off = 0; }
      host.style.left = m === "phone" ? "" : off + "px";
      if (o.solo) return;
      var st = doc.documentElement.style;
      st.setProperty("--house-l", m === "phone" ? "0px" : m === "wide" ? "88px" : "120px");
      st.setProperty("--house-b", m === "phone" ? "calc(84px + var(--sa-bottom,env(safe-area-inset-bottom,0px)))" : "0px");
    }
    function setOpen(v) {
      if (v === opened) return;
      opened = v; host.style.zIndex = v ? 90 : o.z || ""; draw(); host.getBoundingClientRect(); host.classList.toggle("open", v);
      if (v) { hadFocus = doc.activeElement; W.addEventListener("keydown", onKey, true); }
      else { W.removeEventListener("keydown", onKey, true); if (o.solo) setTimeout(remove, 220); else { var b = root.querySelector('[data-k="apps"]'); if (b && hadFocus) b.focus({ preventScroll: true }); } }
    }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); } }
    function ha() { setOpen(false); if (o.onHA) o.onHA(); }
    root.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-k],a,[data-ha],.scrim") : null;
      if (!el) return;
      if (el.classList.contains("scrim")) return setOpen(false);
      if (el.hasAttribute("data-ha")) return ha();
      if (el.tagName === "A") {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault(); setOpen(false);
        if (!el.hasAttribute("aria-current")) go(el.getAttribute("href"));
        return;
      }
      var k = el.getAttribute("data-k");
      if (k === "home") return go(homePath());
      if (k === "ha") return ha();
      if (k === "apps") { if (!read()) return ha(); return setOpen(!opened); }
      setOpen(false);
      if (k.slice(0, 2) === "a:") return go(k.slice(2));
      if (o.onTab) o.onTab(k.slice(2));
    });
    W.addEventListener("resize", measure);
    var ro = W.ResizeObserver && host.parentElement ? new W.ResizeObserver(measure) : null;
    if (ro) ro.observe(host.parentElement);
    measure();
    function remove() {
      W.removeEventListener("resize", measure); W.removeEventListener("keydown", onKey, true); if (ro) ro.disconnect();
      if (host.parentNode) host.parentNode.removeChild(host);
    }
    return {
      el: host,
      update: function (n) { for (var k in n) o[k] = n[k]; draw(); measure(); if (!host.isConnected && o.root) o.root.appendChild(host); },
      open: function () { setOpen(true); }, close: function () { setOpen(false); }, remove: remove
    };
  }
  /* The app drawer with no bar under it. */
  function tray(o) {
    if (!read()) return false;
    var b = bar(Object.assign({}, o || {}, { solo: true, root: null }));
    b.open();
    return true;
  }
  W.PurdyHouse = { v: 3, bar: bar, tray: tray, tile: tile, cards: cards, css: TILES, home: homePath, go: go, available: function () { return !!read(); } };
  /* The name the apps knew before v3. */
  W.PurdyHouseDrawer = { v: 3, home: homePath, open: tray, close: function () {}, available: W.PurdyHouse.available };
})();
/* house-nav v3 END */
