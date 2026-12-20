import { CONFIG } from "./config.js";
import { CloudKitBridge, MockBridge } from "./bridge.js";

// Photo Calendar on the web: a month grid made for a big screen. The months run one under another; a day
// draws its events as the app does, a line in the calendar's colour with the event's hours solid and its
// start time on the line; an all-day event's line is solid from end to end. The
// calendars are at the side, to show or hide. On a wide page the day is at the other side, its hours from
// top to bottom, and an event is changed there; otherwise, or with that folded away, the open day is an hour
// timeline under its week (PhotoCalendar/Views/Calendar/DayTimelineView).

// MARK: Words

const KO = {
  appName: "포토 캘린더",
  signinBody: "iPhone의 일정을 웹에서 보고 고칠 수 있어요. iPhone에서 쓰는 Apple 계정으로 로그인하세요.",
  signinButton: "Apple로 로그인 (체험)",
  signinFine: "일정은 내 iCloud에만 있어요. 개발자를 포함해 누구도 볼 수 없어요. iPhone의 포토 캘린더 › 설정 › 웹에서 일정 보기를 켜야 해요.",
  today: "오늘", signout: "로그아웃",
  demoLabel: "체험 모드 · iPhone 흉내",
  demoWake: "iPhone 깨우기", demoEdit: "iPhone에서 일정 고치기", demoReset: "처음으로",
  fTitle: "제목", fAllDay: "하루 종일", fStart: "시작", fEnd: "종료", fCalendar: "캘린더", fLocation: "위치", fNotes: "메모",
  delete: "일정 삭제", cancel: "취소", save: "추가", done: "완료",
  newEvent: "새로운 일정", editEvent: "일정 편집", viewEvent: "일정", untitled: "새로운 일정",
  allDay: "하루 종일", waiting: "iPhone 대기 중", readOnly: "읽기 전용",
  readOnlyNote: "이 캘린더는 iPhone에서만 바뀌어요 (구독·공휴일·생일).",
  repeatingNote: "반복 일정이에요. 이 일정만 바뀌어요.",
  waitNote: "iPhone이 다음에 포토 캘린더를 깨울 때 캘린더에 반영돼요.",
  sendFailed: (title) => `"${title}"을(를) 보내지 못했어요. 잠시 후 다시 해 주세요.`,
  loadFailed: "iCloud에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.", retry: "다시 시도",
  addEvent: "일정 추가", timelineHint: "시간을 누르거나 끌어서 일정을 만들어요.",
  updated: (t) => `iPhone에서 ${t} 업데이트`, pending: (n) => `<b>${n}개 대기 중</b>`,
  never: "아직 iPhone에서 받은 일정이 없어요",
  menuWho: (name) => `<b>${name}</b>`,
  applied: (t) => `‘${t}’ 반영됨`,
  conflict: (t) => `‘${t}’은(는) 그사이 iPhone에서 바뀌어 반영하지 않았어요. 지금 내용을 보고 다시 고쳐 주세요.`,
  failed: (t, why) => `‘${t}’ 반영 못 함: ${why}`,
  reasons: { missing: "일정이 없어졌어요", "read only": "바꿀 수 없는 캘린더예요", incomplete: "시간이 비어 있어요" },
  phoneEdited: (t) => `iPhone에서 ‘${t}’ 제목을 바꿨어요 (아직 웹엔 안 보임). 웹에서 같은 일정을 고친 뒤 iPhone을 깨우면 충돌이 나요.`,
  ago: (m) => (m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`),
  calendars: "캘린더", lunar: "음력 날짜", sidebar: "캘린더 목록", otherSource: "기타",
  newOn: (d) => `새로운 일정 · ${d}`, dayCount: (n) => `${n}일`,
  theme: "화면 모양", themes: { system: "자동", light: "라이트", dark: "다크" },
  dayPane: "하루 패널", close: "닫기", yesterday: "어제", tomorrow: "내일", lunarDay: (l) => `음력 ${l.month}월 ${l.day}일`,
  upcoming: "다가오는 일정", noUpcoming: "앞으로 7일 동안 일정이 없어요.", ongoing: "진행 중",
  inTime: (m) => (m < 1 ? "곧" : m < 60 ? `${m}분 뒤` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""} 뒤`),
  unsaved: "고치던 일정이 있어요. 먼저 저장하거나 취소해 주세요.",
  year: (y) => `${y}년`, month: (m) => `${m + 1}월`, shortMonth: (m) => `${m + 1}월`,
  weekdays: ["일", "월", "화", "수", "목", "금", "토"],
  day: (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${KO.weekdays[d.getDay()]})`,
  longDay: (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${KO.weekdays[d.getDay()]}요일`,
  nearDay: (d) => `${d.getDate()}일 (${KO.weekdays[d.getDay()]})`,
  leap: "윤", count: (n) => `일정 ${n}개`, menu: "메뉴", prevYear: "이전 해", nextYear: "다음 해",
  language: "언어", systemLanguage: "자동",
};
const enDay = (options) => { const f = new Intl.DateTimeFormat("en-US", options); return (d) => f.format(d); };
const enMonth = (month) => (m) => enDay({ month })(new Date(2000, m, 1));
const EN = {
  appName: "Photo Calendar",
  signinBody: "See and change your iPhone’s events on the web. Sign in with the Apple Account you use on your iPhone.",
  signinButton: "Sign in with Apple (demo)",
  signinFine: "Your events are only in your own iCloud. Nobody else can see them, not even the developer. Turn on Events on the Web first, in Photo Calendar › Settings on your iPhone.",
  today: "Today", signout: "Sign Out",
  demoLabel: "Demo · simulated iPhone",
  demoWake: "Wake iPhone", demoEdit: "Change an event on iPhone", demoReset: "Start over",
  fTitle: "Title", fAllDay: "All-day", fStart: "Starts", fEnd: "Ends", fCalendar: "Calendar", fLocation: "Location", fNotes: "Notes",
  delete: "Delete Event", cancel: "Cancel", save: "Add", done: "Done",
  newEvent: "New Event", editEvent: "Edit Event", viewEvent: "Event", untitled: "New Event",
  allDay: "All-day", waiting: "Waiting for iPhone", readOnly: "Read-only",
  readOnlyNote: "This calendar can only be changed on your iPhone (subscriptions, holidays, birthdays).",
  repeatingNote: "This event repeats. Only this one changes.",
  waitNote: "It reaches your calendar the next time your iPhone wakes Photo Calendar.",
  sendFailed: (title) => `“${title}” couldn’t be sent. Try again in a moment.`,
  loadFailed: "Couldn’t connect to iCloud. Check your internet connection and try again.", retry: "Try Again",
  addEvent: "Add event", timelineHint: "Click or drag over the hours to add an event.",
  updated: (t) => `Updated ${t}`, pending: (n) => `<b>${n} waiting</b>`,
  never: "No events from your iPhone yet",
  menuWho: (name) => `<b>${name}</b>`,
  applied: (t) => `“${t}” is on your calendar`,
  conflict: (t) => `“${t}” was changed on your iPhone in the meantime, so your change wasn’t made. Look at it as it is now and change it again.`,
  failed: (t, why) => `“${t}” couldn’t be changed: ${why}`,
  reasons: { missing: "the event is gone", "read only": "its calendar can’t be changed", incomplete: "it has no time" },
  phoneEdited: (t) => `Renamed “${t}” on the iPhone (not on the web yet). Change the same event here, then wake the iPhone, to see a conflict.`,
  ago: (m) => (m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : m < 2880 ? "1 day ago" : `${Math.floor(m / 1440)} days ago`),
  calendars: "Calendars", lunar: "Lunar dates", sidebar: "Calendar list", otherSource: "Other",
  newOn: (d) => `New Event · ${d}`, dayCount: (n) => (n === 1 ? "1 day" : `${n} days`),
  theme: "Appearance", themes: { system: "Auto", light: "Light", dark: "Dark" },
  dayPane: "Day panel", close: "Close", yesterday: "Yesterday", tomorrow: "Tomorrow", lunarDay: (l) => `Lunar ${l.month}/${l.day}`,
  upcoming: "Upcoming", noUpcoming: "No events in the next 7 days.", ongoing: "Now",
  inTime: (m) => (m < 1 ? "soon" : m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`),
  unsaved: "You have an event with unsaved changes. Save or cancel it first.",
  year: (y) => String(y), month: enMonth("long"), shortMonth: enMonth("short"),
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  day: enDay({ weekday: "short", month: "short", day: "numeric" }),
  longDay: enDay({ weekday: "long", month: "short", day: "numeric" }),
  nearDay: (d) => `${EN.weekdays[d.getDay()]} ${d.getDate()}`,
  leap: "leap ", count: (n) => (n === 1 ? "1 event" : `${n} events`), menu: "Menu", prevYear: "Previous year", nextYear: "Next year",
  language: "Language", systemLanguage: "Auto",
};
// index.html puts the language on the page before it is drawn: the menu's choice, or else the browser's.
const korean = document.documentElement.lang === "ko";
const t = korean ? KO : EN;
const locale = korean ? "ko-KR" : /^en\b/i.test(navigator.language) ? navigator.language : "en-US";
const weekdayNames = t.weekdays;

// MARK: State

// `?demo` shows sample events with a simulated iPhone (also what Web/tests runs on).
const demo = new URLSearchParams(location.search).has("demo");
const bridge = CONFIG.apiToken && !demo ? new CloudKitBridge(CONFIG) : new MockBridge(undefined, korean ? "ko" : "en");
let data = { calendars: [], events: [], requests: [], results: [], publishedAt: null, layout: {} };
let openDay = null;
let editing = null; // { event?, day }
let shownMonth = startOfMonth(new Date());
let firstRender = true;
const timelineScroll = new Map(); // where each open day's timeline was scrolled to
const seenResults = new Set(JSON.parse(localStorage.getItem("photocal-web-seen") ?? "[]"));
const narrow = matchMedia("(max-width: 760px)");
const wide = matchMedia("(min-width: 1200px)"); // room for the day at the side

// How this browser shows the calendar: calendars turned off, account groups folded up, lunar dates (null: as the
// language has it, on in Korean), the side list, the day.
const prefs = { hidden: [], folded: [], lunar: null, side: true, day: true, theme: "system", lang: "system", ...JSON.parse(localStorage.getItem("photocal-web-prefs") ?? "{}") };
function setPrefs(change) {
  Object.assign(prefs, change);
  localStorage.setItem("photocal-web-prefs", JSON.stringify(prefs));
}
const lunarOn = () => prefs.lunar ?? korean;
const toggled = (list, item) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
let drawer = false; // on a phone the side list slides over the calendar

const $ = (id) => document.getElementById(id);

// MARK: Dates

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()); }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function sameDay(a, b) { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function key(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
const p2 = (n) => String(n).padStart(2, "0");
function localInput(d) { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; }
function dateInput(d) { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
function parseInput(v) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d); }
  return new Date(v);
}
const lunarFormat = new Intl.DateTimeFormat("en-u-ca-dangi", { month: "numeric", day: "numeric" });
/** The Korean lunar date ("11.15", "윤6.1") on its 1st and every fifth day, as paper calendars have it. */
function lunarLabel(d) {
  const l = lunarDate(d);
  return !l || (l.day !== 1 && l.day % 5) ? "" : `${l.month}.${l.day}`;
}
function lunarDate(d) {
  if (lunarFormat.resolvedOptions().calendar !== "dangi") return null;
  const part = Object.fromEntries(lunarFormat.formatToParts(d).map((x) => [x.type, x.value]));
  return { month: `${/bis/.test(part.month) ? t.leap : ""}${parseInt(part.month)}`, day: Number(part.day) };
}
const timeFormat = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
const hourFormat = new Intl.DateTimeFormat(locale, { hour: "numeric" });
const dayTitle = t.day;
const monthName = (m) => (narrow.matches ? t.shortMonth : t.month)(m); // "September" has no room on a phone

/** The week's first day, as the iPhone has it (1 Sunday … 7 Saturday), as a JavaScript weekday. */
function firstWeekday() {
  const fw = data.layout?.firstWeekday;
  return fw >= 1 && fw <= 7 ? fw - 1 : 0;
}
function weekStartOf(d) { return addDays(startOfDay(d), -((d.getDay() - firstWeekday() + 7) % 7)); }

/** The months the iPhone's copy covers (a month back to a year ahead). */
function monthRange() {
  const now = startOfMonth(new Date());
  const from = data.layout?.from ? startOfMonth(data.layout.from) : addMonths(now, -1);
  const to = data.layout?.to ? startOfMonth(data.layout.to) : addMonths(now, 12);
  return { from: from < now ? from : addMonths(now, -1), to: to > now ? to : addMonths(now, 12) };
}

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
  return [...byID.values()].filter((e) => e.start && e.end && !prefs.hidden.includes(e.calendarID));
}

/** Each day's events. All-day events end at midnight after their last day; timed ones ending at midnight stay on their day. */
function eventsByDay(events) {
  const days = new Map();
  for (const e of events) {
    let d = startOfDay(e.start);
    const last = new Date(Math.max(e.end.getTime() - 1, e.start.getTime()));
    while (d <= last) {
      (days.get(key(d)) ?? days.set(key(d), []).get(key(d))).push(e);
      d = addDays(d, 1);
    }
  }
  for (const list of days.values()) list.sort(order);
  return days;
}
const order = (a, b) => (b.isAllDay - a.isAllDay) || (a.start - b.start) || (b.end - a.end);
const lastDay = (e) => startOfDay(new Date(Math.max(e.end.getTime() - 1, e.start.getTime())));

const calendar = (id) => data.calendars.find((c) => c.id === id) ?? { colorHex: "#8E8E93", title: "", isWritable: false };
const color = (e) => calendar(e.calendarID).colorHex || "#8E8E93";

/** Where an event's bar sits in a day, as fractions of its width, on the app's hour scale (EventBarScale). */
function span(e, day) {
  let a = data.layout?.barStart ?? 6, b = data.layout?.barEnd ?? 24;
  a = Math.min(Math.max(a, 0), 20); b = Math.min(Math.max(b, a + 4), 24);
  const dayStart = startOfDay(day), next = addDays(dayStart, 1);
  if (e.isAllDay) return { lo: 0, hi: 1, outside: false };
  const hours = (d) => d.getHours() + d.getMinutes() / 60;
  const s = e.start > dayStart ? hours(e.start) : null;
  const en = e.end < next ? hours(e.end) : null;
  const f = (h) => Math.min(Math.max((h - a) / (b - a), 0), 1);
  if (s != null && s >= b) return { lo: 1, hi: 1, outside: true };
  if (en != null && en <= a) return { lo: 0, hi: 0, outside: true };
  return { lo: s == null ? 0 : f(s), hi: en == null ? 1 : f(en), outside: false };
}
/** "19" or "9:30": a timed event's start, on the day it starts. */
function startLabel(e, day) {
  if (e.isAllDay || !sameDay(e.start, day)) return null;
  const h = e.start.getHours(), m = e.start.getMinutes();
  return m ? `${h}:${p2(m)}` : `${h}`;
}

/** Black or white, whichever reads better on a calendar's colour. */
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#111113" : "#ffffff";
}
/** "19:00": a timed event's start. */
const clock = (d) => `${d.getHours()}:${p2(d.getMinutes())}`;

// MARK: Drawing the months

function render() {
  if (draw?.down) { draw.stale = true; return; } // days or hours are being drawn over: once it's let go
  const fw = firstWeekday();
  $("weekdays").innerHTML = Array.from({ length: 7 }, (_, i) => `<div${(fw + i) % 7 ? "" : ` class="sun"`}>${weekdayNames[(fw + i) % 7]}</div>`).join("");
  renderSide();
  if (paneOn()) openDay ??= startOfDay(new Date());
  const days = eventsByDay(shownEvents());
  const { from, to } = monthRange();
  const grid = $("grid");
  const scrollY = window.scrollY;
  grid.innerHTML = "";
  for (let m = from; m <= to; m = addMonths(m, 1)) grid.appendChild(monthBlock(m, days));
  if (firstRender) {
    firstRender = false;
    scrollToMonth(startOfMonth(new Date()), false);
  } else {
    window.scrollTo({ top: scrollY, behavior: "instant" });
  }
  renderDay(days);
  updateHeader();
  renderStatus();
  paintDraw();
}

function monthBlock(month, days) {
  const block = document.createElement("section");
  block.className = "month-block";
  block.dataset.month = `${month.getFullYear()}-${month.getMonth()}`;
  const first = weekStartOf(month);
  const col = Math.round((month - first) / 86400000);
  const label = document.createElement("div");
  label.className = "month-label";
  label.innerHTML = `<span style="grid-column:${col + 1}">${monthName(month.getMonth())}${month.getMonth() === 0 ? `<small>${t.year(month.getFullYear())}</small>` : ""}</span>`;
  block.appendChild(label);
  const today = new Date();
  for (let weekStart = first; weekStart.getMonth() === month.getMonth() || weekStart < month; weekStart = addDays(weekStart, 7)) {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    const inMonth = dates.map((d) => d.getMonth() === month.getMonth());
    const week = document.createElement("div");
    week.className = "week";
    let openHere = null;
    dates.forEach((day, i) => {
      const cell = document.createElement("div");
      cell.style.gridColumn = i + 1;
      week.appendChild(cell);
      if (!inMonth[i]) { cell.className = "day blank"; cell.setAttribute("aria-hidden", "true"); return; }
      const list = days.get(key(day)) ?? [];
      cell.className = `day${day.getDay() ? "" : " sun"}`;
      cell.tabIndex = 0;
      cell.dataset.day = dateInput(day);
      cell.setAttribute("role", "button");
      if (sameDay(day, today)) cell.classList.add("today");
      if (sameDay(day, openDay)) { cell.classList.add("open"); openHere = day; }
      cell.setAttribute("aria-label", `${sameDay(day, today) ? `${t.today}, ` : ""}${dayTitle(day)}${list.length ? `, ${list.map((e) => e.title).join(", ")}` : ""}`);
      const lunar = lunarOn() ? lunarLabel(day) : "";
      cell.innerHTML = `<div class="date">${lunar ? `<small>${lunar}</small>` : ""}<span>${day.getDate()}</span></div>`;
      cell.onclick = () => toggleDay(day);
      cell.ondblclick = () => openEditor(null, day);
      cell.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleDay(day); } };
    });
    week.appendChild(weekEvents(dates, inMonth, days, today));
    block.appendChild(week);
    if (openHere && !paneOn()) block.appendChild(panel(openHere, days.get(key(openHere)) ?? []));
  }
  return block;
}

/** A week's events, over its days: each in one row, as wide as the days it covers. A click between them reaches the day. */
function weekEvents(dates, inMonth, days, today) {
  const layer = document.createElement("div");
  layer.className = "events";
  const seen = new Map();
  dates.forEach((d, i) => {
    if (inMonth[i]) for (const e of days.get(key(d)) ?? []) (seen.get(e.id) ?? seen.set(e.id, { e, from: i }).get(e.id)).to = i;
  });
  const items = [...seen.values()].sort((a, b) => (b.to > b.from) - (a.to > a.from) || order(a.e, b.e));
  const maxRows = narrow.matches ? 5 : 8;
  const taken = [], hidden = Array(7).fill(0);
  for (const { e, from, to } of items) {
    const cols = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    let row = 0;
    while (cols.some((c) => taken[row]?.[c])) row++;
    for (const c of cols) (taken[row] ??= [])[c] = true;
    if (row >= maxRows) { for (const c of cols) hidden[c]++; continue; }
    layer.appendChild(chip(e, dates, from, to, row, today));
  }
  hidden.forEach((n, c) => {
    if (n) layer.insertAdjacentHTML("beforeend", `<div class="more${sameDay(dates[c], today) ? " on-today" : ""}" data-from="${c}" data-to="${c}" style="grid-area:${maxRows + 1}/${c + 1}">+${n}</div>`);
  });
  return layer;
}

/** One event in a week: its line over the days it covers, and its name under it. */
function chip(e, dates, from, to, row, today) {
  const b = document.createElement("button");
  const starts = sameDay(e.start, dates[from]), ends = sameDay(lastDay(e), dates[to]);
  b.className = `ev ${e.isAllDay ? "allday-ev" : "timed"}${starts ? "" : " jl"}${ends ? "" : " jr"}${e.waiting ? " wait" : ""}${e.deleted ? " gone" : ""}`
    + (from === to && sameDay(dates[from], today) ? " on-today" : "");
  b.tabIndex = -1; // by keyboard: open the day, its events are there
  b.dataset.from = from;
  b.dataset.to = to;
  b.style.cssText = `--c:${color(e)};grid-area:${row + 1}/${from + 1}/auto/span ${to - from + 1}`;
  b.innerHTML = `${track(e, dates, from, to)}<span class="tt">${escape(e.title)}</span>`;
  b.title = [e.title, e.isAllDay ? t.allDay : `${clock(e.start)} – ${clock(e.end)}`, e.location, calendar(e.calendarID).title, e.waiting ? t.waiting : ""].filter(Boolean).join("\n");
  // A new event the iPhone doesn't have yet can't be opened: its day is.
  b.onclick = () => {
    if (e.id.startsWith("pending-")) return toggleDay(dates[from]);
    if (!paneOn() || selectDay(dates[from])) openEditor(e, dates[from]);
  };
  return b;
}

/** The app's line: each day's hours from side to side, the event's own solid, its start time where it starts. All-day, all of it is solid. */
function track(e, dates, from, to) {
  const n = to - from + 1;
  const first = span(e, dates[from]), last = span(e, dates[to]);
  const s = { lo: first.lo / n, hi: (n - 1 + last.hi) / n, outside: n === 1 && first.outside };
  const label = startLabel(e, dates[from]);
  const pct = (x) => `${(x * 100).toFixed(2)}%`;
  const solid = `solid${s.outside ? " outside" : ""}`;
  if (!label) {
    return `<div class="track"><span class="faint" style="left:0;right:0"></span>`
      + `<span class="${solid}" style="left:${pct(Math.min(s.lo, 0.97))};right:${pct(1 - Math.max(s.hi, s.lo))}"></span></div>`;
  }
  const half = label.length * 2.9 + (label.includes(":") ? -0.6 : 0.4);
  const at = `clamp(${half}px, ${pct(s.lo)}, calc(100% - ${half + 10}px))`; // with room for the solid part after it
  const gap = half + 1.5;
  return `<div class="track">${s.lo > 0.05 / n ? `<span class="faint" style="left:0;width:max(0px, calc(${at} - ${gap}px))"></span>` : ""}`
    + (s.lo < 1 - 0.05 / n ? `<span class="faint" style="left:calc(${at} + ${gap}px);right:0"></span>` : "")
    + `<span class="${solid}" style="left:max(min(${pct(s.lo)}, calc(100% - 8px)), calc(${at} + ${gap}px));right:${pct(1 - s.hi)};min-width:8px"></span>`
    + `<b style="left:${at}">${label}</b></div>`;
}

// MARK: The side: calendars to show or hide, by account

function renderSide() {
  document.body.classList.toggle("side-on", narrow.matches ? drawer : prefs.side);
  $("sideBtn").setAttribute("aria-expanded", narrow.matches ? drawer : prefs.side);
  const groups = new Map();
  for (const c of data.calendars) {
    const name = c.sourceTitle || t.otherSource;
    (groups.get(name) ?? groups.set(name, []).get(name)).push(c);
  }
  const list = $("calendars");
  const focused = list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  list.innerHTML = "";
  for (const [name, cals] of [...groups].sort((a, b) => a[0].localeCompare(b[0], locale))) {
    const folded = prefs.folded.includes(name);
    const head = document.createElement("button");
    head.className = "source";
    head.dataset.id = `source-${name}`;
    head.setAttribute("aria-expanded", !folded);
    head.innerHTML = `<span>${escape(name)}</span><i class="chev"></i>`;
    head.onclick = () => { setPrefs({ folded: toggled(prefs.folded, name) }); renderSide(); };
    list.appendChild(head);
    if (folded) continue;
    for (const c of cals.sort((a, b) => a.title.localeCompare(b.title, locale))) {
      const row = document.createElement("label");
      row.className = "cal";
      row.style.setProperty("--c", c.colorHex || "#8E8E93");
      row.innerHTML = `<input type="checkbox"><span>${escape(c.title)}</span>`;
      const box = row.firstChild;
      box.style.setProperty("--on", inkOn(c.colorHex || "#8E8E93"));
      box.dataset.id = c.id;
      box.checked = !prefs.hidden.includes(c.id);
      box.onchange = () => { setPrefs({ hidden: toggled(prefs.hidden, c.id) }); render(); };
      list.appendChild(row);
    }
  }
  if (focused) [...list.querySelectorAll("[data-id]")].find((x) => x.dataset.id === focused)?.focus();
  $("lunar").checked = lunarOn();
}

function toggleSide() {
  if (narrow.matches) drawer = !drawer; else setPrefs({ side: !prefs.side });
  renderSide();
  updateHeader();
}
function closeDrawer() { if (drawer) { drawer = false; renderSide(); } }

function toggleDay(day) {
  if (paneOn()) return selectDay(day);
  openDay = sameDay(openDay, day) ? null : day;
  render();
  if (openDay) document.querySelector(".panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// MARK: The day at the side: what comes next, its hours from top to bottom, the days after

const paneOn = () => wide.matches && prefs.day;
const ROW = 44; // an hour
let dayScroll = { key: null, top: 0, next: 0 };

/** Shows a day at the side. False if an event being changed there is in the way. */
function selectDay(day) {
  if (!leaveEditor()) return false;
  if (!sameDay(day, openDay)) {
    if (!cellFor(day)) return false; // past the months there are
    openDay = startOfDay(day);
    render();
  }
  cellFor(day)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  return true;
}
/** The day, and the hours, of what was just saved. */
function showAtSide({ start, isAllDay }) {
  const day = startOfDay(start);
  if (!paneOn() || !cellFor(day)) return;
  const box = document.querySelector(".dtimeline"), y = (start.getHours() + start.getMinutes() / 60) * ROW;
  const seen = sameDay(day, openDay) && box && y >= box.scrollTop && y + ROW / 2 <= box.scrollTop + box.clientHeight;
  openDay = day;
  if (!isAllDay && !seen) dayScroll = { key: key(day), top: Math.max(0, y - ROW), next: 0 };
  render();
}
const cellFor = (day) => document.querySelector(`.day[data-day="${dateInput(day)}"]`);

function toggleDayPane() {
  if (!leaveEditor()) return;
  setPrefs({ day: !prefs.day });
  openDay = null;
  render();
}

function renderDay(days) {
  const pane = $("dayPane"), on = paneOn();
  document.body.classList.toggle("day-on", on);
  $("dayBtn").setAttribute("aria-expanded", on);
  const focused = pane.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  pane.innerHTML = "";
  if (!on) return;
  openDay ??= startOfDay(new Date()); // the page can widen in the middle of drawing itself
  const day = openDay, k = key(day), now = new Date(), today = startOfDay(now);
  const list = days.get(k) ?? [];

  const away = Math.round((day - today) / 86400000);
  const lunar = lunarOn() && lunarDate(day);
  const sub = [{ "-1": t.yesterday, 0: t.today, 1: t.tomorrow }[away], lunar && t.lunarDay(lunar)].filter(Boolean).join(" · ");
  pane.insertAdjacentHTML("beforeend", `<div class="dp-head"><div><h2>${t.longDay(day)}</h2><small>${sub}</small></div>`
    + `<button class="round small" data-id="add" aria-label="${t.addEvent}">＋</button><button class="round small" data-id="close" aria-label="${t.close}"><i class="cross"></i></button></div>`
    + `<div id="dpNext"></div>`);
  pane.querySelector("[data-id=add]").onclick = () => openEditor(null, day);
  pane.querySelector("[data-id=close]").onclick = toggleDayPane;

  const allDay = list.filter((e) => e.isAllDay);
  if (allDay.length) {
    const box = document.createElement("div");
    box.className = "dp-allday";
    for (const e of allDay) box.appendChild(dayButton(e, day, "", `<span>${escape(e.title)}</span>${badges(e)}`));
    pane.appendChild(box);
  }

  const scroller = document.createElement("div");
  scroller.className = "dtimeline";
  const tl = document.createElement("div");
  tl.className = "dtl";
  tl.style.height = `${24 * ROW}px`;
  for (let h = 0; h <= 24; h++) tl.insertAdjacentHTML("beforeend", `<div class="hour" style="top:${h * ROW}px">${h && h < 24 ? `<span>${hourFormat.format(new Date(2000, 0, 1, h))}</span>` : ""}</div>`);
  const blocks = document.createElement("div");
  blocks.className = "blocks";
  const placed = columns(list.filter((e) => !e.isAllDay), day);
  for (const { e, y0, y1, col, cols } of placed) {
    const b = dayButton(e, day, "dev", `<b>${escape(e.title)}</b> <small>${e.start < day ? "" : timeFormat.format(e.start)}${e.location ? ` · ${escape(e.location)}` : ""}</small>${badges(e)}`);
    b.classList.toggle("short", y1 - y0 < 40);
    b.style.cssText += `top:${y0}px;height:${y1 - y0 - 2}px;left:${col / cols * 100}%;width:calc(${100 / cols}% - 2px)`;
    blocks.appendChild(b);
  }
  tl.appendChild(blocks);
  tl.onclick = (ev) => {
    const minutes = Math.max(0, Math.min(23 * 60 + 30, Math.floor((ev.clientY - tl.getBoundingClientRect().top) / ROW * 2) * 30));
    openEditor(null, day, { start: timeOn(day, minutes) });
  };
  scroller.appendChild(tl);
  pane.appendChild(scroller);

  const next = document.createElement("div");
  next.className = "dp-upcoming";
  next.innerHTML = `<h3>${t.upcoming}</h3>`;
  const from = addDays(day > today ? day : today, 1), to = addDays(from, 7);
  const coming = shownEvents().filter((e) => !e.deleted && e.start >= from && e.start < to).sort((a, b) => a.start - b.start || order(a, b));
  for (const e of coming) {
    const b = document.createElement("button");
    b.dataset.id = `next-${e.id}`;
    b.style.setProperty("--c", color(e));
    b.innerHTML = `<span>${escape(e.title)}</span><small>${t.nearDay(e.start)} ${e.isAllDay ? t.allDay : timeFormat.format(e.start)}</small>`;
    b.onclick = () => selectDay(startOfDay(e.start));
    next.appendChild(b);
  }
  if (!coming.length) next.insertAdjacentHTML("beforeend", `<p class="hint">${t.noUpcoming}</p>`);
  pane.appendChild(next);

  // Opens a little before the hour now, or the day's first event, or in the morning; then stays where it was scrolled to.
  if (dayScroll.key !== k) {
    const first = sameDay(day, now) ? (now.getHours() - 1) * ROW : placed.length ? Math.min(...placed.map((p) => p.y0)) - ROW / 2 : 8 * ROW;
    dayScroll = { key: k, top: Math.max(0, first), next: 0 };
  }
  scroller.scrollTop = dayScroll.top;
  next.scrollTop = dayScroll.next;
  scroller.onscroll = () => { dayScroll.top = scroller.scrollTop; };
  next.onscroll = () => { dayScroll.next = next.scrollTop; };
  updateNow();
  if (focused) [...pane.querySelectorAll("[data-id]")].find((x) => x.dataset.id === focused)?.focus();
}

function dayButton(e, day, name, html) {
  const b = document.createElement("button");
  b.className = `${name}${e.waiting ? " wait" : ""}${e.deleted ? " gone" : ""}`;
  b.dataset.id = e.id;
  b.style.cssText = `--c:${color(e)};--on:${inkOn(color(e))};`;
  b.innerHTML = html;
  b.onclick = (ev) => { ev.stopPropagation(); openEditor(e, day); };
  return b;
}

/** Events that overlap stand side by side: each group of them shares the width. By the clock, as the hours are drawn. */
function columns(list, day) {
  const next = addDays(day, 1);
  const y = (d) => (d <= day ? 0 : d >= next ? 24 : d.getHours() + d.getMinutes() / 60) * ROW;
  const out = [];
  let group = [], ends = [], bottom = -1;
  const close = () => { for (const p of group) p.cols = ends.length; group = []; ends = []; };
  for (const e of list) {
    const y0 = Math.min(y(e.start), 24 * ROW - 24), y1 = Math.max(y(e.end), y0 + 24);
    if (y0 >= bottom) close();
    let col = ends.findIndex((end) => end <= y0);
    if (col < 0) col = ends.length;
    ends[col] = y1;
    bottom = Math.max(group.length ? bottom : -1, y1);
    const p = { e, y0, y1, col };
    group.push(p);
    out.push(p);
  }
  close();
  return out;
}

/** The line at the time now, and today's next event with the time left until it. */
function updateNow() {
  const box = $("dpNext"), tl = document.querySelector(".dtl");
  if (!box || !tl) return;
  const now = new Date();
  tl.querySelector(".now")?.remove();
  box.innerHTML = "";
  if (!sameDay(openDay, now)) return;
  tl.insertAdjacentHTML("beforeend", `<div class="now" style="top:${(now.getHours() + now.getMinutes() / 60) * ROW}px"></div>`);
  const timed = shownEvents().filter((e) => !e.isAllDay && !e.deleted && e.end > now).sort(order);
  const e = timed.find((x) => x.start > now && sameDay(x.start, now)) ?? timed.find((x) => x.start <= now);
  if (!e) return;
  const left = e.start > now ? t.inTime(Math.round((e.start - now) / 60000)) : t.ongoing;
  const b = dayButton(e, openDay, "dp-next", `<span><b>${escape(e.title)}</b><small>${timeFormat.format(e.start)}${e.location ? ` · ${escape(e.location)}` : ""}</small></span><em>${left}</em>`);
  b.dataset.id = "next";
  box.appendChild(b);
}

// MARK: The open day under its week: all-day events, then the day as an hour timeline

const HOUR = 64;
const LANE = 74;

function panel(day, list) {
  const p = document.createElement("section");
  p.className = "panel glass";
  p.innerHTML = `<div class="panel-head"><h2>${dayTitle(day)}</h2><div class="spacer"></div>`
    + `<button class="pill glass" data-add>＋ ${t.addEvent}</button></div>`;
  p.querySelector("[data-add]").onclick = () => openEditor(null, day);

  const dayStart = startOfDay(day), next = addDays(dayStart, 1);
  const allDay = list.filter((e) => e.isAllDay);
  const timed = list.filter((e) => !e.isAllDay);
  if (allDay.length) {
    const row = document.createElement("div");
    row.className = "allday";
    for (const e of allDay) {
      const b = document.createElement("button");
      b.className = e.deleted ? "gone" : "";
      b.style.setProperty("--c", color(e));
      b.innerHTML = `<i></i><span>${escape(e.title)}${badges(e)}</span><small>${escape(calendar(e.calendarID).title)}</small>`;
      if (e.deleted) b.querySelector("span").style.textDecoration = "line-through";
      b.onclick = () => openEditor(e, day);
      row.appendChild(b);
    }
    p.appendChild(row);
  }

  // Lanes: an event goes in the first lane where it, and its words, fit after the one before.
  // By the clock, not by time passed: a day clocks change on has 23 or 25 hours.
  const x = (d) => (d <= dayStart ? 0 : d >= next ? 24 : d.getHours() + d.getMinutes() / 60) * HOUR;
  const lanes = [];
  const placed = timed.map((e) => {
    const x0 = x(e.start), x1 = Math.max(x(e.end), x0 + 6);
    const reach = x0 + Math.max(x1 - x0, 150);
    let lane = lanes.findIndex((end) => end <= x0 - 4);
    if (lane < 0) { lane = lanes.length; lanes.push(0); }
    lanes[lane] = reach;
    return { e, x0, x1, lane };
  });
  const height = 22 + Math.max(lanes.length, 1) * LANE;
  const scroller = document.createElement("div");
  scroller.className = "timeline";
  const tl = document.createElement("div");
  tl.className = "tl";
  tl.style.width = `${24 * HOUR + 12}px`;
  tl.style.setProperty("--h", `${height}px`);
  let html = "";
  for (let h = 0; h < 24; h++) html += `<div class="hour" style="left:${h * HOUR}px"><span>${hourFormat.format(new Date(2000, 0, 1, h))}</span></div>`;
  if (sameDay(day, new Date())) html += `<div class="now" style="left:${x(new Date())}px"></div>`;
  tl.innerHTML = html;
  for (const { e, x0, x1, lane } of placed) {
    const b = document.createElement("button");
    b.className = `tev${e.waiting ? " wait" : ""}${e.deleted ? " gone" : ""}`;
    b.style.cssText = `left:${x0 - 3}px;top:${20 + lane * LANE}px;width:${Math.max(x1 - x0, 150) + 6}px;--c:${color(e)}`;
    const until = e.end > next ? "" : ` – ${timeFormat.format(e.end)}`;
    const from = e.start < dayStart ? "" : timeFormat.format(e.start);
    b.innerHTML = `<i style="width:${x1 - x0}px"></i><small>${from}${until}</small><span>${escape(e.title)}${badges(e)}</span>`
      + (e.location ? `<em>${escape(e.location)}</em>` : "");
    b.onclick = (ev) => { ev.stopPropagation(); openEditor(e, day); };
    tl.appendChild(b);
  }
  tl.onclick = (ev) => {
    const minutes = Math.max(0, Math.min(23 * 60 + 30, Math.floor(ev.offsetX / HOUR * 2) * 30));
    openEditor(null, day, { start: timeOn(day, minutes) });
  };
  scroller.appendChild(tl);
  p.appendChild(scroller);
  if (!list.length) p.insertAdjacentHTML("beforeend", `<div class="hint">${t.timelineHint}</div>`);

  // Opens at the day's first event, or at the hour now on today, or in the morning.
  const k = key(day);
  const first = placed.length ? Math.min(...placed.map((q) => q.x0)) - HOUR / 2
    : sameDay(day, new Date()) ? x(new Date()) - 2 * HOUR : 8 * HOUR;
  requestAnimationFrame(() => { scroller.scrollLeft = timelineScroll.get(k) ?? first; });
  scroller.onscroll = () => timelineScroll.set(k, scroller.scrollLeft);
  return p;
}

function badges(e) {
  return (e.waiting ? `<span class="badge wait">${t.waiting}</span>` : "")
    + (e.isReadOnly || !calendar(e.calendarID).isWritable ? `<span class="badge ro">${t.readOnly}</span>` : "");
}

function escape(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

// MARK: Drawing a new event, as in the app: across days in the months, along the hours in the open day.
// A mouse drags at once; a finger holds first, so that a swipe still scrolls. Holding a day makes an event on it.

const HOLD = 400;
const SNAP = 15; // minutes
let draw = null; // { hours, down, on, day, anchor, current, x, y, … }, kept until the new event's sheet closes
let drawTimer = null, drawFrame = null, swallowClick = false;

const timeOn = (day, minutes) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);

function watchDrawing() {
  for (const el of [$("grid"), $("dayPane")]) watchDrawingOn(el);
  addEventListener("pointermove", (ev) => {
    if (!draw?.down || ev.pointerId !== draw.id) return;
    draw.x = ev.clientX;
    draw.y = ev.clientY;
    const moved = Math.hypot(draw.x - draw.x0, draw.y - draw.y0);
    if (!draw.on) {
      if (moved <= 8) return;
      clearTimeout(drawTimer);
      if (draw.touch) { draw = null; return; } // a swipe
      // A click that slips a little is still a click: it takes another day, or a stretch of time.
      if (!draw.hours && sameDay(dayAt(draw.x, draw.y) ?? draw.day, draw.day)) return;
      beginDraw();
    }
    if (moved > 8) draw.moved = true;
    extendDraw();
  });
  addEventListener("pointerup", (ev) => { if (draw?.down && ev.pointerId === draw.id) endDraw(true); });
  addEventListener("pointercancel", (ev) => { if (draw?.down && ev.pointerId === draw.id) endDraw(false); });
  addEventListener("blur", () => { if (draw?.down) endDraw(false); });
  // The click a browser makes of the press that drew.
  document.addEventListener("click", (ev) => { if (swallowClick) { swallowClick = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
}

function watchDrawingOn(grid) {
  grid.addEventListener("pointerdown", (ev) => {
    swallowClick = false;
    if (draw?.down) return endDraw(false); // a second finger
    if (ev.button || ev.ctrlKey || !ev.isPrimary) return;
    if (unsaved()) return; // the click says so
    const tl = ev.target.closest(".tl, .dtl");
    // In the open day an event is its own button; over the months a hold or a drag goes for the day under it.
    if (tl ? ev.target.closest(".tev, .dev") : ev.target.closest(".panel, .day-pane")) return;
    const day = tl ? openDay : dayAt(ev.clientX, ev.clientY);
    if (!day) return;
    draw = { hours: !!tl, down: true, on: false, touch: ev.pointerType !== "mouse", id: ev.pointerId, day, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY };
    draw.anchor = tl ? Math.min(minutesAt(ev.clientX, ev.clientY, Math.floor), 24 * 60 - SNAP) : day;
    clearTimeout(drawTimer);
    drawTimer = setTimeout(() => { if (draw?.down && !draw.on) beginDraw(); }, HOLD);
  });
  // Once a finger has held, the page stays still under it.
  grid.addEventListener("touchmove", (ev) => { if (draw?.on) ev.preventDefault(); }, { passive: false });
  grid.addEventListener("contextmenu", (ev) => { if (draw?.touch) ev.preventDefault(); });
}

function dayAt(x, y) {
  const cell = document.elementsFromPoint(x, y).find((el) => el.matches(".day[data-day]"));
  return cell ? parseInput(cell.dataset.day) : null;
}
/** The minutes after midnight under the pointer, in quarter hours. */
function minutesAt(x, y, round = Math.round) {
  const tl = hoursNow(), r = tl.getBoundingClientRect();
  const hours = tl.matches(".dtl") ? (y - r.top) / ROW : (x - r.left) / HOUR;
  return Math.min(Math.max(round(hours * 60 / SNAP) * SNAP, 0), 24 * 60);
}
/** The open day's hours: at the side from top to bottom, or under its week from left to right. */
const hoursNow = () => document.querySelector(".dtl, .tl");

function beginDraw() {
  draw.on = true;
  closePopovers();
  leaveEditor();
  if (draw.touch) navigator.vibrate?.(12);
  cancelAnimationFrame(drawFrame);
  drawFrame = requestAnimationFrame(scrollDraw);
  paintDraw();
}

function extendDraw() {
  if (draw.hours) { if (draw.moved) draw.current = minutesAt(draw.x, draw.y); } else {
    const day = dayAt(draw.x, draw.y);
    if (day) draw.current = day;
    if (!sameDay(draw.current ?? draw.anchor, draw.anchor)) draw.spread = true;
  }
  paintDraw();
}

/** Near an edge the page, or the day's hours, go on under the pointer. */
function scrollDraw() {
  if (!draw?.down) return;
  const past = (v, lo, hi) => Math.max(-14, Math.min(14, v < lo ? (v - lo) / 4 : v > hi ? (v - hi) / 4 : 0));
  if (draw.moved || draw.spread) {
    if (draw.hours) {
      const box = hoursNow().parentNode, r = box.getBoundingClientRect(), down = box.matches(".dtimeline");
      const by = down ? past(draw.y, r.top + 24, r.bottom - 24) : past(draw.x, r.left + 36, r.right - 36);
      if (by) { box[down ? "scrollTop" : "scrollLeft"] += by; extendDraw(); }
    } else {
      const by = past(draw.y, document.querySelector(".top").getBoundingClientRect().bottom + 24, innerHeight - 48);
      if (by) { scrollBy({ top: by, behavior: "instant" }); extendDraw(); }
    }
  }
  drawFrame = requestAnimationFrame(scrollDraw);
}

/** What is drawn: the first and last day, or the first and last minute (an hour until it is dragged). */
function drawn() {
  if (draw.hours) {
    if (draw.current == null) { const a = Math.min(draw.anchor, 23 * 60); return [a, a + 60]; }
    const [a, b] = [Math.min(draw.anchor, draw.current), Math.max(draw.anchor, draw.current)];
    return b - a >= SNAP ? [a, b] : [Math.min(a, 24 * 60 - SNAP), Math.min(a, 24 * 60 - SNAP) + SNAP];
  }
  const to = draw.current ?? draw.anchor;
  return to < draw.anchor ? [to, draw.anchor] : [draw.anchor, to];
}

function endDraw(done) {
  clearTimeout(drawTimer);
  const { on, hours, day, spread, stale } = draw;
  draw.down = false;
  if (on) { swallowClick = true; setTimeout(() => { swallowClick = false; }, 100); }
  const [a, b] = drawn();
  // Dragged out and back to the day it began on: never mind.
  const make = done && on && (hours || !spread || !sameDay(a, b));
  if (!make) draw = null;
  if (stale) render(); else paintDraw();
  if (!make) return;
  if (hours) openEditor(null, day, { start: timeOn(day, a), end: timeOn(day, b) });
  else if (sameDay(a, b)) openEditor(null, a);
  else openEditor(null, a, { start: a, end: b, allDay: true });
}

function paintDraw() {
  document.querySelectorAll(".drawn").forEach((el) => el.remove());
  const label = $("drawLabel");
  label.hidden = true;
  if (!draw?.on) return;
  const writable = data.calendars.filter((c) => c.isWritable);
  const c = (writable.find((x) => x.isDefault) ?? writable[0])?.colorHex ?? "#4D96FF";
  const [a, b] = drawn();
  const box = (parent, css, text = "") => {
    const el = document.createElement("div");
    el.className = "drawn";
    el.style.cssText = `--c:${c};${css}`;
    if (text) el.innerHTML = `<span>${text}</span>`;
    parent.appendChild(el);
  };
  if (draw.hours) {
    const tl = sameDay(openDay, draw.day) && hoursNow();
    if (tl) box(tl, tl.matches(".dtl") ? `top:${a / 60 * ROW}px;height:${(b - a) / 60 * ROW}px` : `left:${a / 60 * HOUR}px;width:${(b - a) / 60 * HOUR}px`, timeFormat.formatRange(timeOn(draw.day, a), timeOn(draw.day, b)));
    return;
  }
  for (const week of document.querySelectorAll(".week")) {
    const cols = [...week.querySelectorAll(".day")].flatMap((cell, i) => {
      const d = cell.dataset.day && parseInput(cell.dataset.day);
      return d && d >= a && d <= b ? [i + 1] : [];
    });
    if (cols.length) box(week, `grid-area:1/${cols[0]}/auto/${cols.at(-1) + 1}`);
  }
  if (!draw.down || sameDay(a, b)) return;
  label.hidden = false;
  label.style.setProperty("--c", c);
  label.textContent = t.newOn(`${dayTitle(a)} – ${dayTitle(b)}, ${t.dayCount(Math.round((b - a) / 86400000) + 1)}`);
  const w = label.offsetWidth;
  label.style.left = `${Math.min(Math.max(draw.x - w / 2, 8), innerWidth - w - 8)}px`;
  label.style.top = `${Math.max(draw.y - 64, 8)}px`;
}

// MARK: Header: the month in view

function blocks() { return [...document.querySelectorAll(".month-block")]; }

function updateHeader() {
  const top = document.querySelector(".top").getBoundingClientRect().bottom + 40;
  let current = blocks()[0];
  for (const b of blocks()) if (b.getBoundingClientRect().top <= top) current = b;
  if (!current) return;
  const [y, m] = current.dataset.month.split("-").map(Number);
  shownMonth = new Date(y, m, 1);
  $("yearText").textContent = t.year(y);
  $("monthText").textContent = monthName(m);
  const start = shownMonth, end = addMonths(shownMonth, 1);
  const n = new Set(shownEvents().filter((e) => !e.deleted && e.start < end && e.end > start).map((e) => e.id)).size;
  $("count").textContent = n;
  $("count").setAttribute("aria-label", t.count(n));
}

function scrollToMonth(month, smooth = true) {
  const b = document.querySelector(`[data-month="${month.getFullYear()}-${month.getMonth()}"]`);
  if (!b) return;
  const top = b.getBoundingClientRect().top + window.scrollY - document.querySelector(".top").offsetHeight + 4;
  window.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
}

function renderStatus() {
  const waiting = data.requests.length;
  const text = (data.publishedAt ? t.updated(t.ago(Math.floor((Date.now() - data.publishedAt) / 60000))) : t.never)
    + (waiting ? ` · ${t.pending(waiting)}` : "");
  $("status").innerHTML = text;
  $("menuInfo").innerHTML = text;
}

// MARK: Popovers: the menu and the month picker

function showPopover(el, anchor, align = "center") {
  closePopovers();
  el.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = el.offsetWidth;
  let left = align === "right" ? r.right - w : r.left + r.width / 2 - w / 2;
  left = Math.min(Math.max(8, left), innerWidth - w - 8);
  el.style.left = `${left}px`;
  el.style.top = `${r.bottom + 8}px`;
}
function closePopovers() { $("menu").hidden = true; $("picker").hidden = true; }

let pickYear = new Date().getFullYear();
function openPicker(anchor) {
  pickYear = shownMonth.getFullYear();
  drawPicker();
  showPopover($("picker"), anchor);
}
function drawPicker() {
  const { from, to } = monthRange();
  $("pickYear").textContent = t.year(pickYear);
  $("pickPrev").disabled = pickYear <= from.getFullYear();
  $("pickNext").disabled = pickYear >= to.getFullYear();
  $("pickMonths").innerHTML = "";
  for (let m = 0; m < 12; m++) {
    const month = new Date(pickYear, m, 1);
    const b = document.createElement("button");
    b.textContent = t.shortMonth(m);
    b.disabled = month < from || month > to;
    if (month.getTime() === shownMonth.getTime()) b.className = "on";
    b.onclick = () => { closePopovers(); scrollToMonth(month); };
    $("pickMonths").appendChild(b);
  }
}

// MARK: Editing

/** `want`: a new event's start, its end, and whether it is all-day (then `end` is its last day). */
function openEditor(event, day, want = {}) {
  if (event?.waiting && event.id.startsWith("pending-")) return; // a new event not on the iPhone yet
  if (!leaveEditor()) return;
  closePopovers();
  editing = { event, day };
  const f = $("editorForm");
  const writable = data.calendars.filter((c) => c.isWritable);
  const readOnly = !!event && (event.isReadOnly || !calendar(event.calendarID).isWritable);
  f.calendarID.innerHTML = (readOnly ? [calendar(event.calendarID)] : writable)
    .map((c) => `<option value="${escape(c.id)}">${escape(c.title)}${c.sourceTitle ? ` · ${escape(c.sourceTitle)}` : ""}</option>`).join("");
  const now = new Date();
  const start = event?.start ?? want.start ?? new Date(day.getFullYear(), day.getMonth(), day.getDate(),
    sameDay(day, now) ? Math.min(now.getHours() + 1, 23) : 9);
  const end = event?.end ?? want.end ?? new Date(start.getTime() + 3600000);
  f.title.value = event?.title ?? "";
  f.isAllDay.checked = event?.isAllDay ?? !!want.allDay;
  setAllDay(f.isAllDay.checked, start, event?.isAllDay ? lastDay(event) : end);
  f.calendarID.value = event?.calendarID ?? (writable.find((c) => c.isDefault) ?? writable[0])?.id ?? "";
  updateDot();
  f.location.value = event?.location ?? "";
  f.notes.value = event?.notes ?? "";
  const locked = readOnly || !!event?.deleted;
  for (const el of f.elements) if (el.name) el.disabled = locked;
  $("save").hidden = locked;
  $("save").textContent = event ? t.done : t.save;
  $("deleteGroup").hidden = !event || locked;
  $("editorTitle").textContent = !event ? t.newEvent : locked ? t.viewEvent : t.editEvent;
  $("editorNote").textContent = readOnly ? t.readOnlyNote : [event?.isRepeating ? t.repeatingNote : "", t.waitNote].filter(Boolean).join(" ");
  editing.before = locked ? null : JSON.stringify(formValues());
  $("editor").returnValue = ""; // Escape leaves it as it is: not an earlier event's "save"
  presentEditor();
  if (!locked && !event) f.title.focus();
}

/** With the day at the side the event takes its place there, and the calendar stays in reach; otherwise it is a sheet. */
function presentEditor() {
  const ed = $("editor");
  ed.classList.toggle("in-pane", paneOn());
  if (paneOn()) ed.show(); else ed.showModal();
}

const unsaved = () => $("editor").open && editing?.before != null && editing.before !== JSON.stringify(formValues());

/** Puts away the event at the side to make room for something else. What was changed in it isn't thrown away: false, and it says so. */
function leaveEditor() {
  const ed = $("editor");
  if (!ed.open) return true;
  if (unsaved()) {
    document.querySelectorAll(".toast.unsaved").forEach((x) => x.remove());
    toast(t.unsaved, "#F7C948").classList.add("unsaved");
    return false;
  }
  ed.close("cancel");
  return true;
}

const tidy = (s) => String(s ?? "").replace(/\r\n?/g, "\n").trim();

function setAllDay(allDay, start, end) {
  const f = $("editorForm");
  for (const [input, d] of [[f.start, start], [f.end, end]]) {
    input.type = allDay ? "date" : "datetime-local";
    input.value = allDay ? dateInput(d) : localInput(d);
  }
  f.lastStart = parseInput(f.start.value);
}

function updateDot() { $("calDot").style.setProperty("--c", calendar($("editorForm").calendarID.value).colorHex); }

function formValues() {
  const f = $("editorForm");
  const allDay = f.isAllDay.checked;
  let start = parseInput(f.start.value), end = parseInput(f.end.value);
  // A cleared date: as it was.
  if (isNaN(start)) start = new Date(f.lastStart);
  if (isNaN(end)) end = new Date(start);
  if (allDay) { start = startOfDay(start); end = addDays(startOfDay(end), 1); }
  if (!(end > start)) end = allDay ? addDays(start, 1) : new Date(start.getTime() + 3600000);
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
  if (loading) await loading; // one that began before the request was saved
  await refresh();
  if (data.requests.length) pollSoon();
}

// While the iPhone has something to carry out, its answer is looked for every few seconds.
let polls = 0, pollTimer = null;
function pollSoon() { polls = 0; schedulePoll(); }
function schedulePoll() {
  clearTimeout(pollTimer);
  if (polls >= 24) return; // two minutes; then once a minute again
  pollTimer = setTimeout(async () => {
    polls++;
    if (!$("app").hidden && !$("editor").open) await refresh();
    if (data.requests.length) schedulePoll();
  }, 5000);
}

$("editor").addEventListener("close", async () => {
  if ($("editor").open) return; // another event is already in its place
  if (!draw?.down) { draw = null; paintDraw(); }
  if ($("editor").returnValue !== "save" || !editing) return;
  const v = formValues();
  const e = editing.event;
  // Not into a calendar that is hidden here: the event would seem lost.
  if (prefs.hidden.includes(v.calendarID)) setPrefs({ hidden: toggled(prefs.hidden, v.calendarID) });
  showAtSide(v);
  if (!e) return submit({ kind: "create", ...v, title: v.title || t.untitled }, v.title || t.untitled);
  // Only what changed: the iPhone leaves the rest as it is.
  const change = {};
  for (const k of Object.keys(v)) {
    const a = v[k], b = e[k];
    // As the form shows them: it has no seconds, trims, and ends lines its own way.
    if (a instanceof Date ? !b || localInput(a) !== localInput(b) : typeof a === "string" ? a !== tidy(b) : a !== !!b) change[k] = a;
  }
  if (!Object.keys(change).length) return;
  await submit({ kind: "update", eventID: e.id, seenModified: e.modified, ...change }, change.title ?? e.title);
});

$("delete").onclick = async () => {
  const e = editing?.event;
  $("editor").close("delete");
  if (e) await submit({ kind: "delete", eventID: e.id, seenModified: e.modified }, e.title);
};

$("cancel").onclick = () => $("editor").close("cancel");

$("editorForm").isAllDay.onchange = () => {
  const f = $("editorForm");
  const allDay = f.isAllDay.checked;
  let start = parseInput(f.start.value), end = parseInput(f.end.value);
  if (isNaN(start)) start = new Date(f.lastStart);
  if (isNaN(end)) end = new Date(start);
  if (!allDay) { start.setHours(9); end = new Date(start.getTime() + 3600000); }
  setAllDay(allDay, start, end);
};
$("editorForm").calendarID.onchange = updateDot;
$("editorForm").start.onchange = () => {
  // The end moves with the start, keeping the length, as on iPhone.
  const f = $("editorForm");
  const start = parseInput(f.start.value), end = parseInput(f.end.value);
  if (isNaN(start)) return; // cleared, or half typed
  const length = Math.max(end - (f.lastStart ?? start), 0);
  setAllDay(f.isAllDay.checked, start, f.isAllDay.checked ? addDays(start, Math.round(length / 86400000)) : new Date(start.getTime() + (length || 3600000)));
};

// MARK: Results the iPhone sent back

function announce() {
  for (const r of data.results) {
    if (seenResults.has(r.requestID)) continue;
    seenResults.add(r.requestID);
    // Only answers to what was asked here: a browser signed in for the first time would otherwise
    // show a week of them at once.
    const title = requestTitles[r.requestID];
    if (title === undefined) continue;
    delete requestTitles[r.requestID];
    const why = t.reasons[r.reason] ?? r.reason;
    toast(r.status === "applied" ? t.applied(title) : r.status === "conflict" ? t.conflict(title) : t.failed(title, why),
      r.status === "applied" ? "#34C759" : r.status === "conflict" ? "#F7C948" : "#FF453A");
  }
  localStorage.setItem("photocal-web-seen", JSON.stringify([...seenResults].slice(-500)));
  localStorage.setItem("photocal-web-titles", JSON.stringify(requestTitles));
}

function toast(text, c) {
  const el = document.createElement("div");
  el.className = "toast glass";
  el.style.setProperty("--c", c);
  el.textContent = text;
  $("toasts").appendChild(el);
  setTimeout(() => el.remove(), 7000);
  return el;
}

// MARK: Start

let loading = null;

/** Loads what is there now. One at a time: two at once would both read the same changes. */
function refresh() {
  loading ??= (async () => {
    try {
      const fresh = await bridge.load();
      data = { ...fresh, layout: fresh.layout ?? {} };
      $("problem").hidden = true;
    } catch (error) {
      console.error(error);
      showProblem();
      return;
    } finally {
      loading = null;
    }
    announce();
    render();
  })();
  return loading;
}

/** What was loaded before stays; the bar says the connection failed and offers to try again. */
function showProblem() { $("problem").hidden = false; }

function showApp(signedIn) {
  $("signin").hidden = signedIn;
  $("app").hidden = !signedIn;
  if (!signedIn) { closePopovers(); if ($("editor").open) $("editor").close("cancel"); }
}

function waitForSignIn() {
  bridge.signIn().then(async () => {
    showApp(true);
    await refresh();
    bridge.signOut().then(() => { showApp(false); waitForSignIn(); });
  });
}

/** A row in the menu to choose one of `names` (value: name) for a pref. `choose` returns false if it can't be now. */
function choices(pref, label, names, choose) {
  $(pref).setAttribute("aria-label", label);
  for (const [value, name] of Object.entries(names)) {
    const row = document.createElement("label");
    row.innerHTML = `<input type="radio" name="${pref}" value="${value}"><span>${name}</span>`;
    const input = row.firstChild;
    input.checked = prefs[pref] === value;
    input.onchange = () => { if (choose(value) === false) document.querySelector(`#${pref} [value="${prefs[pref]}"]`).checked = true; };
    $(pref).append(row);
  }
}

async function start() {
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t[el.dataset.t]; });
  document.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = t[el.dataset.ph]; });
  document.querySelectorAll("[data-label]").forEach((el) => { el.setAttribute("aria-label", t[el.dataset.label]); });
  document.title = t.appName;
  $("today").onclick = () => {
    if (!leaveEditor()) return;
    openDay = startOfDay(new Date());
    render();
    document.querySelector(".day.today")?.closest(".week")?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  $("monthBtn").onclick = (ev) => { ev.stopPropagation(); openPicker($("monthBtn")); };
  $("yearBtn").onclick = (ev) => { ev.stopPropagation(); openPicker($("monthBtn")); };
  $("pickPrev").onclick = () => { pickYear--; drawPicker(); };
  $("pickNext").onclick = () => { pickYear++; drawPicker(); };
  $("menuBtn").onclick = (ev) => { ev.stopPropagation(); $("menu").hidden ? showPopover($("menu"), $("menuBtn"), "right") : closePopovers(); };
  for (const id of ["menu", "picker"]) $(id).onclick = (ev) => ev.stopPropagation();
  document.addEventListener("click", () => { closePopovers(); closeDrawer(); });
  $("sideBtn").onclick = (ev) => { ev.stopPropagation(); closePopovers(); toggleSide(); };
  $("sideBtn").setAttribute("aria-label", t.sidebar);
  $("side").onclick = (ev) => { ev.stopPropagation(); closePopovers(); };
  $("lunar").onchange = () => { setPrefs({ lunar: $("lunar").checked }); render(); };
  choices("theme", t.theme, t.themes, (theme) => { setPrefs({ theme }); applyTheme(); });
  // The page starts again in the other language.
  choices("lang", t.language, { system: t.systemLanguage, ko: "한국어", en: "English" }, (lang) => {
    if (!leaveEditor()) return false;
    setPrefs({ lang });
    location.reload();
  });
  $("dayBtn").onclick = toggleDayPane;
  $("dayBtn").setAttribute("aria-label", t.dayPane);
  $("dayPane").setAttribute("aria-label", t.dayPane);
  narrow.addEventListener("change", () => { drawer = false; render(); });
  wide.addEventListener("change", () => {
    if (!prefs.day) return;
    if (!wide.matches) openDay = null;
    render();
    if ($("editor").open) { $("editor").close(); presentEditor(); } // the same event, where there is room for it
  });
  addEventListener("scroll", () => { closePopovers(); updateHeader(); }, { passive: true });
  addEventListener("resize", () => { closePopovers(); updateHeader(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !e.isComposing && !draw?.down && $("editor").matches(".in-pane[open]")) return $("editor").close("cancel");
    if ($("editor").open || e.target.closest?.("input,textarea,select")) return;
    if (e.key === "Escape") { closePopovers(); if (draw) return endDraw(false); if (drawer) return closeDrawer(); if (openDay && !paneOn()) { openDay = null; render(); } }
    if (openDay && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      toggleDay(addDays(openDay, e.key === "ArrowLeft" ? -1 : 1));
    } else if (!openDay && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      scrollToMonth(addMonths(shownMonth, e.key === "ArrowLeft" ? -1 : 1));
    }
  });

  watchDrawing();

  $("retry").onclick = () => refresh();
  if (bridge.kind === "mock") {
    $("mock-signin").hidden = false;
    $("signout").hidden = false;
    $("demo").hidden = false;
    $("mock-signin").onclick = async () => { await bridge.signIn(); showApp(true); firstRender = true; await refresh(); };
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
    $("retry").onclick = () => location.reload();
    try {
      await bridge.init();
    } catch (error) {
      // Offline, or the page can't reach Apple: say so rather than stay blank.
      console.error(error);
      showProblem();
      return;
    }
  }

  let user;
  try {
    user = await bridge.user();
  } catch (error) {
    console.error(error);
    showProblem();
    return;
  }
  showApp(!!user);
  if (user) {
    await refresh();
    if (bridge.kind === "cloudkit") bridge.signOut().then(() => { showApp(false); waitForSignIn(); });
  } else if (bridge.kind === "cloudkit") {
    waitForSignIn();
  }
  // The iPhone may answer while the page is open.
  setInterval(() => { if (!$("app").hidden && !$("editor").open) refresh(); }, 60000);
  setInterval(() => { renderStatus(); if (!draw?.down) updateNow(); }, 30000);
}

start();
