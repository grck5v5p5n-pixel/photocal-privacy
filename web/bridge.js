// Where the web app's events come from, and where its changes go (see BRIDGE.md).
//
// CloudKitBridge: the person's own iCloud, through CloudKit JS (needs the API token, so it works once the
// paid developer account is active). MockBridge: the same, kept in this browser, with an iPhone that is
// simulated, so the app can be tried now.

export const ZONE = "EventBridge";

// The rules the iPhone follows (EventBridge.apply in Swift), for the simulated iPhone.
export function applyRequest(request, phone, now) {
  const result = (status, reason = "", eventID = request.eventID ?? null) =>
    ({ requestID: request.id, status, reason, eventID, finishedAt: now });
  if (request.kind === "create") {
    if (!request.start || !request.end) return result("failed", "incomplete");
    const id = `web-${request.id}`;
    phone.events[id] = {
      id, externalID: id, calendarID: request.calendarID ?? phone.calendars.find((c) => c.isDefault).id,
      title: request.title?.trim() || "New Event", start: request.start, end: request.end,
      isAllDay: request.isAllDay ?? false, location: request.location ?? "", notes: request.notes ?? "",
      isRepeating: false, isReadOnly: false, modified: now,
    };
    return result("applied", "", id);
  }
  const current = phone.events[request.eventID];
  if (!current) return result("failed", "missing");
  if (request.seenModified && current.modified - request.seenModified > 1000) return result("conflict", "changed on iPhone");
  if (current.isReadOnly) return result("failed", "read only");
  if (request.kind === "delete") {
    delete phone.events[request.eventID];
    return result("applied", "", null);
  }
  for (const key of ["title", "start", "end", "isAllDay", "location", "notes", "calendarID"]) {
    if (request[key] !== undefined && request[key] !== null) current[key] = request[key];
  }
  current.modified = now;
  return result("applied");
}

// MARK: Mock

const KEY = "photocal-web-mock";

function revive(state) {
  const dates = (o, keys) => keys.forEach((k) => { if (o[k] != null) o[k] = new Date(o[k]); });
  Object.values(state.phone.events).forEach((e) => dates(e, ["start", "end", "modified"]));
  state.published?.events.forEach((e) => dates(e, ["start", "end", "modified"]));
  state.requests.forEach((r) => dates(r, ["start", "end", "seenModified", "createdAt"]));
  state.results.forEach((r) => dates(r, ["finishedAt"]));
  dates(state, ["publishedAt"]);
  return state;
}

function seed(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const at = (day, h, min = 0) => new Date(y, m, day, h, min);
  const allDay = (day, days = 1) => [new Date(y, m, day), new Date(y, m, day + days)];
  const long = new Date(now.getTime() - 7 * 86400000);
  const events = {};
  const add = (id, calendarID, title, start, end, extra = {}) => {
    events[id] = { id, externalID: id.split("@")[0], calendarID, title, start, end, isAllDay: false,
      location: "", notes: "", isRepeating: false, isReadOnly: false, modified: long, ...extra };
  };
  add("lunch", "home", "점심 약속", at(d + 2, 12, 30), at(d + 2, 13, 30), { location: "성수동" });
  add("dentist", "home", "치과", at(d + 4, 15), at(d + 4, 16));
  add("movie", "home", "영화", at(d - 3, 19), at(d - 3, 21, 30));
  const [js, je] = allDay(d + 8, 3);
  add("jeju", "home", "제주 여행", js, je, { isAllDay: true });
  for (let w = -2; w <= 4; w++) {
    const day = d + w * 7 - ((new Date(y, m, d).getDay() + 6) % 7); // Mondays
    const start = at(day, 10), end = at(day, 11);
    add(`standup@${Math.floor(start.getTime() / 1000)}`, "work", "주간 회의", start, end, { isRepeating: true });
  }
  add("review", "work", "분기 리뷰", at(d + 1, 14), at(d + 1, 15, 30), { location: "회의실 3" });
  const [hs, he] = allDay(25 > d ? 25 : d + 5);
  add("holiday", "holidays", "공휴일", hs, he, { isAllDay: true, isReadOnly: true });
  return {
    phone: {
      calendars: [
        { id: "home", title: "집", colorHex: "#FF6B61", sourceTitle: "iCloud", isWritable: true, isDefault: true },
        { id: "work", title: "회사", colorHex: "#4D96FF", sourceTitle: "Google", isWritable: true, isDefault: false },
        { id: "holidays", title: "대한민국 공휴일", colorHex: "#34C77B", sourceTitle: "구독", isWritable: false, isDefault: false },
      ],
      events,
    },
    published: null, // what the iPhone last put in iCloud (the web sees only this)
    publishedAt: null,
    requests: [],
    results: [],
  };
}

export class MockBridge {
  kind = "mock";

  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    const saved = storage?.getItem(KEY);
    this.state = saved ? revive(JSON.parse(saved)) : seed();
    if (!this.state.published) this.publish(new Date(Date.now() - 4 * 60000));
  }

  save() { this.storage?.setItem(KEY, JSON.stringify(this.state)); }

  async signIn() { this.state.signedIn = true; this.save(); return this.user(); }
  async signOut() { this.state.signedIn = false; this.save(); }
  async user() { return this.state.signedIn ? { name: "Apple 계정 (체험)" } : null; }

  // What the web sees: the iPhone's last copy, its own waiting requests, and the answers.
  async load() {
    const p = this.state.published;
    return {
      calendars: p.calendars.map((c) => ({ ...c })),
      events: p.events.map((e) => ({ ...e })),
      publishedAt: this.state.publishedAt,
      layout: { firstWeekday: 1, barStart: 6, barEnd: 24 },
      requests: this.state.requests.map((r) => ({ ...r })),
      results: this.state.results.map((r) => ({ ...r })),
    };
  }

  async submit(request) {
    this.state.requests.push(request);
    this.save();
  }

  // MARK: The simulated iPhone

  publish(now = new Date()) {
    const copy = (e) => ({ ...e });
    this.state.published = { calendars: this.state.phone.calendars.map(copy), events: Object.values(this.state.phone.events).map(copy) };
    this.state.publishedAt = now;
    this.save();
  }

  // The iPhone wakes: carries out the requests, oldest first, then publishes.
  phoneWakes(now = new Date()) {
    const done = this.state.requests.sort((a, b) => a.createdAt - b.createdAt).map((r) => applyRequest(r, this.state.phone, now));
    this.state.requests = [];
    this.state.results.push(...done);
    this.publish(now);
    return done;
  }

  // Someone changes an event on the iPhone (to see a conflict), without publishing yet.
  phoneEdits(eventID, title, now = new Date()) {
    const e = this.state.phone.events[eventID];
    if (!e) return false;
    e.title = title;
    e.modified = now;
    this.save();
    return true;
  }

  reset() { this.state = seed(); this.publish(new Date(Date.now() - 4 * 60000)); }
}

// MARK: CloudKit

const value = (v) => (v instanceof Date ? v.getTime() : typeof v === "boolean" ? (v ? 1 : 0) : v);

export class CloudKitBridge {
  kind = "cloudkit";

  constructor(config) { this.config = config; }

  async init() {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.apple-cloudkit.com/ck/2/cloudkit.js";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    CloudKit.configure({
      containers: [{
        containerIdentifier: this.config.containerIdentifier,
        apiTokenAuth: { apiToken: this.config.apiToken, persist: true,
          signInButton: { id: "apple-sign-in-button", theme: "black" }, signOutButton: { id: "apple-sign-out-button" } },
        environment: this.config.environment,
      }],
    });
    this.container = CloudKit.getDefaultContainer();
    this.db = this.container.privateCloudDatabase;
  }

  async user() { return this.container.setUpAuth(); }
  async signIn() { return this.container.whenUserSignsIn(); }
  async signOut() { return this.container.whenUserSignsOut(); }

  // The zone is read as its changes since the last load (everything the first time), never by a
  // query, so the schema needs no indexes. The records are kept here between loads.
  records = new Map();
  syncToken = undefined;

  async fetchChanges() {
    while (true) {
      const response = await this.db.fetchRecordZoneChanges({ zoneID: { zoneName: ZONE }, syncToken: this.syncToken, resultsLimit: 400 });
      if (response.hasErrors) {
        const error = response.errors[0];
        // No zone yet: the switch is off on the iPhone, or it hasn't run once.
        if (error.ckErrorCode === "ZONE_NOT_FOUND") { this.records.clear(); this.syncToken = undefined; return; }
        // A token too old to use: start over from everything.
        if (this.syncToken) { this.records.clear(); this.syncToken = undefined; continue; }
        throw error;
      }
      const zone = response.zones ? response.zones[0] : response;
      for (const r of zone.records ?? []) {
        if (r.deleted) this.records.delete(r.recordName); else this.records.set(r.recordName, r);
      }
      this.syncToken = zone.syncToken;
      if (!zone.moreComing) return;
    }
  }

  ofType(recordType) { return [...this.records.values()].filter((r) => r.recordType === recordType); }

  async load() {
    const f = (r, k) => r.fields[k]?.value;
    const date = (r, k) => (f(r, k) != null ? new Date(f(r, k)) : null);
    await this.fetchChanges();
    const [cals, events, results, states] = ["BridgeCalendar", "BridgeEvent", "BridgeResult", "BridgeState"].map((t) => this.ofType(t));
    const requests = this.ofType("BridgeRequest").sort((a, b) => (f(a, "createdAt") ?? 0) - (f(b, "createdAt") ?? 0));
    return {
      calendars: cals.map((r) => ({ id: f(r, "calendarID"), title: f(r, "title"), colorHex: f(r, "colorHex"),
        sourceTitle: f(r, "sourceTitle"), isWritable: !!f(r, "isWritable"), isDefault: !!f(r, "isDefault") })),
      events: events.map((r) => ({ id: f(r, "eventID"), externalID: f(r, "externalID"), calendarID: f(r, "calendarID"),
        title: f(r, "title") ?? "", start: date(r, "start"), end: date(r, "end"), isAllDay: !!f(r, "isAllDay"),
        location: f(r, "location") ?? "", notes: f(r, "notes") ?? "", isRepeating: !!f(r, "isRepeating"),
        isReadOnly: !!f(r, "isReadOnly"), modified: date(r, "modified") })),
      publishedAt: states[0] ? date(states[0], "publishedAt") : null,
      // How the app draws the month (older iPhones don't send these).
      layout: states[0] ? { firstWeekday: f(states[0], "firstWeekday"), barStart: f(states[0], "barStart"),
        barEnd: f(states[0], "barEnd"), from: date(states[0], "from"), to: date(states[0], "to") } : {},
      requests: requests.map((r) => {
        const out = { id: r.recordName, kind: f(r, "kind") };
        for (const k of ["eventID", "calendarID", "title", "location", "notes"]) if (f(r, k) != null) out[k] = f(r, k);
        for (const k of ["start", "end", "seenModified", "createdAt"]) if (f(r, k) != null) out[k] = date(r, k);
        if (f(r, "isAllDay") != null) out.isAllDay = !!f(r, "isAllDay");
        return out;
      }),
      results: results.map((r) => ({ requestID: f(r, "requestID"), status: f(r, "status"), reason: f(r, "reason") ?? "",
        eventID: f(r, "eventID") ?? null, finishedAt: date(r, "finishedAt") })),
    };
  }

  async submit(request) {
    const fields = {};
    for (const [k, v] of Object.entries(request)) {
      if (k === "id" || v === undefined || v === null) continue;
      fields[k] = { value: value(v) };
    }
    // The zone goes in the options: CloudKit JS ignores a zoneID on the record itself and would save
    // into the default zone, where neither side looks.
    const response = await this.db.saveRecords([{ recordType: "BridgeRequest", recordName: request.id, fields }], { zoneID: { zoneName: ZONE } });
    if (response.hasErrors) throw response.errors[0];
  }
}
