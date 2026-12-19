import { CONFIG } from "./config.js";
import { CloudKitBridge, MockBridge } from "./bridge.js";

// MARK: Words

const KO = {
  appName: "포토 캘린더",
  signinBody: "iPhone의 일정을 웹에서 보고 고칠 수 있어요. iPhone에서 쓰는 Apple 계정으로 로그인하세요.",
  signinButton: "Apple로 로그인 (체험)",
  signinFine: "일정은 내 iCloud에만 있어요. 개발자를 포함해 누구도 볼 수 없어요. iPhone의 포토 캘린더 › 설정 › 웹에서 일정 보기를 켜야 해요.",
  today: "오늘", signout: "로그아웃",
  demoLabel: "체험 모드 · iPhone 흉내",
  demoWake: "iPhone 깨우기", demoEdit: "iPhone에서 일정 고치기", demoReset: "처음으로",
  fTitle: "제목", fAllDay: "하루 종일", fStart: "시작", fEnd: "종료", fCalendar: "캘린더", fLocation: "장소", fNotes: "메모",
  delete: "일정 삭제", cancel: "취소", save: "저장",
  newEvent: "새로운 일정", editEvent: "일정 편집", viewEvent: "일정 보기", untitled: "새로운 일정",
  allDay: "하루 종일", waiting: "iPhone 대기 중", readOnly: "읽기 전용",
  readOnlyNote: "이 캘린더는 iPhone에서만 바뀌어요 (구독·공휴일·생일).",
  repeatingNote: "반복 일정이에요. 이 일정만 바뀌어요.",
  waitNote: "iPhone이 다음에 포토 캘린더를 깨울 때 캘린더에 반영돼요.",
  sendFailed: (title) => `"${title}"을(를) 보내지 못했어요. 잠시 후 다시 해 주세요.`,
  noEvents: "일정 없음", addHere: "+ 일정 추가",
  updated: (t) => `iPhone에서 ${t} 업데이트`, pending: (n) => `<b>${n}개 대기 중</b>`,
  never: "아직 iPhone에서 받은 일정이 없어요",
  applied: (t) => `‘${t}’ 반영됨`,
  conflict: (t) => `‘${t}’은(는) 그사이 iPhone에서 바뀌어 반영하지 않았어요. 지금 내용을 보고 다시 고쳐 주세요.`,
  failed: (t, why) => `‘${t}’ 반영 못 함: ${why}`,
  reasons: { missing: "일정이 없어졌어요", "read only": "바꿀 수 없는 캘린더예요", incomplete: "시간이 비어 있어요" },
  phoneEdited: (t) => `iPhone에서 ‘${t}’ 제목을 바꿨어요 (아직 웹엔 안 보임). 웹에서 같은 일정을 고친 뒤 iPhone을 깨우면 충돌이 나요.`,
  more: (n) => `+${n}개`,
  ago: (m) => (m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`),
};
const t = KO;
const locale = "ko-KR";
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

// MARK: State

const bridge = CONFIG.apiToken ? new CloudKitBridge(CONFIG) : new MockBridge();
let data = { calendars: [], events: [], requests: [], results: [], publishedAt: null };
let month = startOfMonth(new Date());
let openDay = null;
let editing = null; // { event?, day }
const seenResults = new Set(JSON.parse(localStorage.getItem("photocal-web-seen") ?? "[]"));

const $ = (id) => document.getElementById(id);

// MARK: Dates

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()); }
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function key(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function localInput(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const timeFormat = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", weekday: "long" });
const monthFormat = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" });

// MARK: Events as the web shows them: the iPhone's copy, with the waiting changes laid over it

function shownEvents() {
  const byID = new Map(data.events.map((e) => [e.id, { ...e }]));
  for (const r of data.requests) {
    if (r.kind === "create") {
      byID.set(`pending-${r.id}`, { id: `pending-${r.id}`, calendarID: r.calendarID, title: r.title || t.untitled, start: r.start,
        end: r.end, isAllDay: !!r.isAllDay, location: r.location ?? "", notes: r.notes ?? "", waiting: r.id });
    } else {
      const e = byID.get(r.eventID);
      if (!e) continue;
      if (r.kind === "delete") { e.deleted = true; e.waiting = r.id; continue; }
      for (const k of ["title", "start", "end", "isAllDay", "location", "notes", "calendarID"]) if (r[k] != null) e[k] = r[k];
      e.waiting = r.id;
    }
  }
  return [...byID.values()];
}

function eventsByDay(events) {
  const days = new Map();
  for (const e of events) {
    // All-day events end at midnight after their last day; timed events ending at midnight stay on their day.
    let d = startOfDay(e.start);
    const last = new Date(e.end.getTime() - 1);
    while (d <= last || sameDay(d, e.start)) {
      (days.get(key(d)) ?? days.set(key(d), []).get(key(d))).push(e);
      d = addDays(d, 1);
      if (d > last) break;
    }
  }
  for (const list of days.values()) list.sort((a, b) => (b.isAllDay - a.isAllDay) || (a.start - b.start));
  return days;
}

const calendar = (id) => data.calendars.find((c) => c.id === id) ?? { colorHex: "#8E8E93", title: "", isWritable: false };

// MARK: Drawing

function render() {
  $("title").textContent = monthFormat.format(month);
  $("weekdays").innerHTML = weekdays.map((w) => `<div>${w}</div>`).join("");
  const days = eventsByDay(shownEvents());
  const first = addDays(month, -month.getDay());
  const today = new Date();
  const grid = $("grid");
  grid.innerHTML = "";
  for (let w = 0; w < 6; w++) {
    const weekStart = addDays(first, w * 7);
    if (w > 0 && weekStart.getMonth() !== month.getMonth()) break;
    const week = document.createElement("div");
    week.className = "week";
    let openHere = null;
    for (let i = 0; i < 7; i++) {
      const day = addDays(weekStart, i);
      const list = days.get(key(day)) ?? [];
      const cell = document.createElement("button");
      cell.className = "day";
      if (day.getMonth() !== month.getMonth()) cell.classList.add("other");
      if (i === 0) cell.classList.add("sun");
      if (sameDay(day, today)) cell.classList.add("today");
      if (openDay && sameDay(day, openDay)) { cell.classList.add("open"); openHere = day; }
      cell.setAttribute("aria-label", `${dayFormat.format(day)}, ${list.length}`);
      const shown = 3;
      cell.innerHTML = `<span class="num">${day.getDate()}</span>` + list.slice(0, shown).map((e) =>
        `<span class="chip${e.isAllDay ? " allday" : ""}${e.waiting ? " wait" : ""}${e.deleted ? " gone" : ""}" style="--c:${calendar(e.calendarID).colorHex}">${escape(e.title)}</span>`).join("")
        + (list.length > shown ? `<span class="more">${t.more(list.length - shown)}</span>` : "");
      cell.onclick = () => { openDay = openDay && sameDay(openDay, day) ? null : day; render(); };
      cell.ondblclick = () => openEditor(null, day);
      week.appendChild(cell);
    }
    grid.appendChild(week);
    if (openHere) grid.appendChild(panel(openHere, days.get(key(openHere)) ?? []));
  }
  const waiting = data.requests.length;
  $("status").innerHTML = (data.publishedAt ? t.updated(t.ago(Math.floor((Date.now() - data.publishedAt) / 60000))) : t.never)
    + (waiting ? ` · ${t.pending(waiting)}` : "");
}

function panel(day, list) {
  const p = document.createElement("section");
  p.className = "panel";
  p.innerHTML = `<div class="panel-head"><h2>${dayFormat.format(day)}</h2><div class="spacer"></div><button class="pill" id="addHere">${t.addHere}</button></div>`;
  if (!list.length) p.insertAdjacentHTML("beforeend", `<div class="empty">${t.noEvents}</div>`);
  for (const e of list) {
    const c = calendar(e.calendarID);
    const row = document.createElement("button");
    row.className = "event";
    row.style.setProperty("--c", c.colorHex);
    const when = e.isAllDay ? t.allDay : `${timeFormat.format(e.start)}<br>${timeFormat.format(e.end)}`;
    const sub = [c.title, e.location].filter(Boolean).map(escape).join(" · ");
    row.innerHTML = `<span class="bar"></span><span class="time">${when}</span><span class="what"><div class="t${e.deleted ? " gone" : ""}">${escape(e.title)}`
      + (e.waiting ? `<span class="badge wait">${t.waiting}</span>` : "")
      + (e.isReadOnly || !c.isWritable ? `<span class="badge ro">${t.readOnly}</span>` : "")
      + `</div><div class="s">${sub}</div></span>`;
    if (e.deleted) row.querySelector(".t").style.textDecoration = "line-through";
    row.onclick = () => openEditor(e, day);
    p.appendChild(row);
  }
  p.querySelector("#addHere").onclick = () => openEditor(null, day);
  return p;
}

function escape(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

// MARK: Editing

function openEditor(event, day) {
  if (event?.waiting && event.id.startsWith("pending-")) return; // a new event not on the iPhone yet
  editing = { event, day };
  const f = $("editorForm");
  const writable = data.calendars.filter((c) => c.isWritable);
  const readOnly = event && (event.isReadOnly || !calendar(event.calendarID).isWritable);
  f.calendarID.innerHTML = (readOnly ? [calendar(event.calendarID)] : writable)
    .map((c) => `<option value="${escape(c.id)}">${escape(c.title)} · ${escape(c.sourceTitle)}</option>`).join("");
  const start = event?.start ?? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.min(new Date().getHours() + 1, 23));
  const end = event?.end ?? new Date(start.getTime() + 3600000);
  f.title.value = event?.title ?? "";
  f.isAllDay.checked = event?.isAllDay ?? false;
  f.start.value = localInput(start);
  f.end.value = localInput(event?.isAllDay ? new Date(end.getTime() - 60000) : end);
  f.calendarID.value = event?.calendarID ?? (writable.find((c) => c.isDefault) ?? writable[0])?.id ?? "";
  f.location.value = event?.location ?? "";
  f.notes.value = event?.notes ?? "";
  for (const el of f.elements) if (el.name) el.disabled = !!readOnly || !!event?.deleted;
  $("save").hidden = !!readOnly || !!event?.deleted;
  $("delete").hidden = !event || !!readOnly || !!event?.deleted;
  $("editorTitle").textContent = !event ? t.newEvent : readOnly || event.deleted ? t.viewEvent : t.editEvent;
  $("editorNote").textContent = readOnly ? t.readOnlyNote : [event?.isRepeating ? t.repeatingNote : "", t.waitNote].filter(Boolean).join(" ");
  $("editor").showModal();
  if (!readOnly) f.title.focus();
}

function formValues() {
  const f = $("editorForm");
  const allDay = f.isAllDay.checked;
  let start = new Date(f.start.value), end = new Date(f.end.value);
  if (allDay) { start = startOfDay(start); end = addDays(startOfDay(end), 1); }
  if (end < start) end = new Date(start.getTime() + (allDay ? 86400000 : 3600000));
  return { title: f.title.value.trim(), isAllDay: allDay, start, end, calendarID: f.calendarID.value, location: f.location.value.trim(), notes: f.notes.value.trim() };
}

// The title each request was about, to name it when the answer comes.
const requestTitles = JSON.parse(localStorage.getItem("photocal-web-titles") ?? "{}");

async function submit(request, title) {
  const id = crypto.randomUUID();
  requestTitles[id] = title;
  localStorage.setItem("photocal-web-titles", JSON.stringify(requestTitles));
  try {
    await bridge.submit({ id, createdAt: new Date(), ...request });
  } catch (error) {
    console.error(error);
    toast(t.sendFailed(title), "#ff3b30");
    return;
  }
  await refresh();
}

$("editor").addEventListener("close", async () => {
  if ($("editor").returnValue !== "save" || !editing) return;
  const v = formValues();
  const e = editing.event;
  if (!e) return submit({ kind: "create", ...v, title: v.title || t.untitled }, v.title || t.untitled);
  // Only what changed: the iPhone leaves the rest as it is.
  const change = {};
  for (const k of Object.keys(v)) {
    const a = v[k], b = e[k];
    if (a instanceof Date ? a.getTime() !== b?.getTime() : a !== (b ?? "")) change[k] = a;
  }
  if (!Object.keys(change).length) return;
  await submit({ kind: "update", eventID: e.id, seenModified: e.modified, ...change }, change.title ?? e.title);
});

$("delete").onclick = async () => {
  const e = editing?.event;
  $("editor").close();
  if (e) await submit({ kind: "delete", eventID: e.id, seenModified: e.modified }, e.title);
};

// MARK: Results the iPhone sent back

function announce() {
  for (const r of data.results) {
    if (seenResults.has(r.requestID)) continue;
    seenResults.add(r.requestID);
    const title = requestTitles[r.requestID] ?? data.events.find((e) => e.id === r.eventID)?.title ?? "";
    const why = t.reasons[r.reason] ?? r.reason;
    toast(r.status === "applied" ? t.applied(title) : r.status === "conflict" ? t.conflict(title) : t.failed(title, why),
      r.status === "applied" ? "#34C77B" : r.status === "conflict" ? "#F7C948" : "#FF453A");
  }
  localStorage.setItem("photocal-web-seen", JSON.stringify([...seenResults].slice(-200)));
}

function toast(text, color) {
  const el = document.createElement("div");
  el.className = "toast";
  el.style.setProperty("--c", color);
  el.textContent = text;
  $("toasts").appendChild(el);
  setTimeout(() => el.remove(), 7000);
}

// MARK: Start

async function refresh() {
  data = await bridge.load();
  announce();
  render();
}

function showApp(signedIn) {
  $("signin").hidden = signedIn;
  $("app").hidden = !signedIn;
}

async function start() {
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t[el.dataset.t]; });
  $("prev").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); openDay = null; render(); };
  $("next").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); openDay = null; render(); };
  $("today").onclick = () => { month = startOfMonth(new Date()); openDay = startOfDay(new Date()); render(); };
  document.addEventListener("keydown", (e) => {
    if ($("editor").open || e.target.closest?.("input,textarea,select")) return;
    if (e.key === "ArrowLeft") $("prev").click();
    if (e.key === "ArrowRight") $("next").click();
    if (e.key === "Escape") { openDay = null; render(); }
  });

  if (bridge.kind === "mock") {
    $("mock-signin").hidden = false;
    $("signout").hidden = false;
    $("demo").hidden = false;
    $("mock-signin").onclick = async () => { await bridge.signIn(); showApp(true); await refresh(); };
    $("signout").onclick = async () => { await bridge.signOut(); showApp(false); };
    $("wake").onclick = async () => { bridge.phoneWakes(); await refresh(); };
    $("phoneEdit").onclick = async () => {
      // Changes the first event that can be changed, on the iPhone only.
      const e = Object.values(bridge.state.phone.events).find((x) => !x.isReadOnly && x.start > new Date());
      const old = e?.title.replace(/ \(iPhone\)$/, "");
      if (e && bridge.phoneEdits(e.id, `${old} (iPhone)`)) toast(t.phoneEdited(old), "#4D96FF");
    };
    $("reset").onclick = async () => { bridge.reset(); seenResults.clear(); await refresh(); };
  } else {
    await bridge.init();
  }

  const user = await bridge.user();
  showApp(!!user);
  if (user) await refresh();
  else if (bridge.kind === "cloudkit") bridge.signIn().then(async () => { showApp(true); await refresh(); });
  // The iPhone may answer while the page is open.
  setInterval(() => { if (!$("app").hidden && !$("editor").open) refresh(); }, 60000);
}

start();
