const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const J = { "content-type": "application/json" };
const api = async (u, o) => { const r = await fetch(u, o); const j = await r.json(); if (!r.ok) throw j.error; return j; };
const D = s => new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
const fmt = s => D(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const title = d => { const t = d.split(/[.\n]/)[0]; return t.length > 70 ? t.slice(0, 67) + "…" : t; };
const store = (k, d) => { try { return JSON.parse(localStorage[k] ?? "null") ?? d; } catch { return d; } };
const voter = localStorage.voter || (localStorage.voter = crypto.randomUUID());
let voted = store("voted", []), issues = [], selected = null, departments = [];

const TYPE = { pothole: ["Pothole", "add_road"], streetlight: ["Streetlight", "lightbulb"], garbage: ["Waste", "delete"],
  drainage: ["Drainage", "water_drop"], water_supply: ["Water", "plumbing"], other: ["Other", "category"] };
const STATUS = { reported: ["Reported", "bg-info-container text-on-info-container", "bg-info"],
  in_progress: ["In Progress", "bg-warning-container text-on-warning-container", "bg-warning"],
  fixed: ["Fixed", "bg-primary-container text-on-primary-container", "bg-primary"] };
const SEV = { low: "bg-surface-container-high text-on-surface-variant", medium: "bg-warning-container text-on-warning-container",
  high: "bg-error-container text-on-error-container" };

const badge = s => `<span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline font-label text-label-md ${STATUS[s][1]}"><span class="w-1.5 h-1.5 rounded-full ${STATUS[s][2]}"></span>${STATUS[s][0]}</span>`;
const chip = (t, c = "bg-surface-container text-on-surface-variant") => `<span class="px-2.5 py-0.5 rounded-full border border-outline text-label-md ${c}">${esc(t)}</span>`;
const flags = i => (i.escalated ? chip("Escalated", "bg-error-container text-on-error-container") : "") +
  (i.overdue ? chip("SLA overdue", "bg-error-container text-on-error-container") : "");
function slaText(i) {
  if (i.status === "fixed" || !i.sla_due_at) return "";
  const h = Math.round((D(i.sla_due_at) - Date.now()) / 36e5);
  return h < 0 ? "SLA overdue" : h < 48 ? `SLA: ${h}h left` : `SLA: ${Math.round(h / 24)}d left`;
}
const meta = i => [i.address, i.department, fmt(i.created_at)].filter(Boolean).map(esc).join(" · ");
const upBtn = (i, cls = "") => { const on = voted.includes(i.tracking_id);
  return `<button type="button" data-vote="${i.tracking_id}" aria-pressed="${on}" class="${cls} inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label text-label-md shrink-0 ${on ? "bg-primary text-on-primary" : "bg-surface-container-high border border-outline hover:border-primary"}"><span class="material-symbols-outlined text-[16px]">arrow_upward</span><span class="font-mono text-mono-sm">${i.upvotes}</span></button>`; };

// ---------- routing ----------
const ROUTES = [["#/", "Dashboard", "dash"], ["#/report", "Report an Issue", "report"], ["#/community", "Community Reports", "community"], ["#/game", "Interview Challenge", "game"]];
function route() {
  const h = location.hash || "#/"; const cur = (ROUTES.find(r => r[0] === h) || ROUTES[0])[2];
  $$("[data-view]").forEach(v => v.hidden = v.dataset.view !== cur);
  const link = (r, m) => `<a href="${r[0]}" ${r[2] === cur ? 'aria-current="page"' : ""} class="${m ? "px-3 py-2.5" : "px-3.5 py-2"} rounded-md font-label text-label-lg ${r[2] === cur ? "bg-primary-container text-primary border border-primary/30" : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"}">${r[1]}</a>`;
  $("#nav").innerHTML = ROUTES.map(r => link(r)).join("");
  $("#mnav").innerHTML = ROUTES.map(r => link(r, 1)).join("") + '<a href="/officer" class="px-3 py-2.5 rounded-md text-on-surface-variant font-label text-label-lg">Officer dashboard</a>';
  $("#mnav").hidden = true; $("#menu-btn").setAttribute("aria-expanded", "false");
  if (cur === "game") startGame();
  render(); scrollTo(0, 0);
}
$("#menu-btn").onclick = () => { const m = $("#mnav"); m.hidden = !m.hidden; $("#menu-btn").setAttribute("aria-expanded", String(!m.hidden)); };
addEventListener("hashchange", route);

async function load() { issues = await api("/issues"); render(); }
function render() { dash(); community(); }

// click delegation: upvote + inspect
document.addEventListener("click", async e => {
  const v = e.target.closest("[data-vote]"), s = e.target.closest("[data-select]");
  if (v) {
    try { await api(`/issues/${v.dataset.vote}/upvote`, { method: "POST", headers: J, body: JSON.stringify({ voter }) }); } catch (x) { if (x !== "Already upvoted") return alert(x); }
    if (!voted.includes(v.dataset.vote)) voted.push(v.dataset.vote);
    localStorage.voted = JSON.stringify(voted); await load();
  }
  if (s) { selected = s.dataset.select; community(); }
});

// ---------- dashboard ----------
const MOODS = { Helpful: () => { const f = issues.filter(i => i.status === "fixed").length; return `Hoo-ray! ${f} issue${f === 1 ? "" : "s"} fixed so far and ${issues.length - f} still open. Spot anything on your walk home?`; },
  Focused: () => "Adding a clear cross-street or landmark helps crews arrive twice as fast.",
  Proud: () => `${issues.length} reports and ${voted.length} of your upvotes — your voice keeps the city prioritizing what matters.` };
let mood = "Helpful";
function dash() {
  const open = issues.filter(i => i.status !== "fixed"), fixed = issues.length - open.length;
  const week = issues.filter(i => Date.now() - D(i.created_at) < 6048e5).length, prog = issues.filter(i => i.status === "in_progress").length;
  const mine = voted.filter(t => issues.some(i => i.tracking_id === t)), mineFixed = mine.filter(t => issues.find(i => i.tracking_id === t).status === "fixed").length;
  const card = (h, icon, ic, n, sub) => `<article class="h-full rounded-lg bg-surface-container border border-outline p-gutter-lg flex flex-col justify-between gap-gutter-sm"><header class="flex items-center justify-between"><h2 class="font-label text-label-md text-on-surface-variant">${h}</h2><span class="material-symbols-outlined ${ic} text-[20px]">${icon}</span></header><div><p class="font-headline text-headline-lg tabular-nums">${n}</p><p class="text-body-md text-on-surface-variant">${sub}</p></div></article>`;
  $("#stats").innerHTML = card("Reports submitted", "assignment", "text-primary", issues.length, `${week} added this week`) +
    card("In progress", "engineering", "text-warning", prog, "Crews assigned") +
    card("Fixed", "check_circle", "text-primary", fixed, issues.length ? `${Math.round(fixed / issues.length * 100)}% resolved` : "Nothing yet") +
    card("Your upvotes", "thumb_up", "text-info", mine.length, `${mineFixed} fixed so far`);
  const recent = [...issues].sort((a, b) => D(b.created_at) - D(a.created_at)).slice(0, 4);
  $("#recent").innerHTML = recent.map(i => `<li class="rounded-lg bg-surface-container-low border border-outline p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:border-outline-variant"><div class="flex flex-col gap-1.5"><div class="flex flex-wrap items-center gap-gutter-sm">${badge(i.status)}${chip(TYPE[i.type][0])}${flags(i)}</div><a href="#/community" data-select="${i.tracking_id}" class="font-title text-title-md hover:text-primary">${esc(title(i.description))}</a><p class="text-body-md text-on-surface-variant">${meta(i)}</p></div>${upBtn(i, "self-start sm:self-center")}</li>`).join("") || '<li class="text-on-surface-variant text-body-md">No reports yet — be the first.</li>';
  $("#owl-mood").textContent = "Mood: " + mood; $("#owl-say").textContent = "“" + MOODS[mood]() + "”";
  $("#owl-btns").innerHTML = Object.keys(MOODS).map(m => `<button type="button" data-mood="${m}" class="px-2.5 py-1 rounded-sm font-label text-label-md ${m === mood ? "bg-primary text-on-primary" : "bg-surface-container-low border border-outline text-on-surface-variant hover:text-on-surface"}">${m}</button>`).join("");
  $$("[data-mood]").forEach(b => b.onclick = () => { mood = b.dataset.mood; dash(); });
  const g = store("game", { w: 0, l: 0 }); $("#rec").textContent = `${g.w}W – ${g.l}L`;
}

// ---------- report ----------
const radio = (name, val, label, icon, on) => `<label class="cursor-pointer"><input type="radio" name="${name}" value="${val}" ${on ? "checked" : ""} class="peer sr-only"><span class="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md bg-surface-container-low border border-outline text-on-surface-variant peer-checked:bg-primary-container peer-checked:text-primary peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary font-label text-label-md">${icon ? `<span class="material-symbols-outlined text-[18px]">${icon}</span>` : ""}${label}</span></label>`;
$("#cats").innerHTML = radio("type", "", "Auto (AI)", "auto_awesome", 1) + Object.entries(TYPE).map(([k, [l, ic]]) => radio("type", k, l, ic)).join("");
$("#sevs").innerHTML = radio("severity", "", "Auto (AI)", "", 1) + ["low", "medium", "high"].map(s => radio("severity", s, s[0].toUpperCase() + s.slice(1))).join("");
let pos = {};
$("#geo").onclick = () => navigator.geolocation.getCurrentPosition(p => { pos = { lat: p.coords.latitude, lng: p.coords.longitude };
  $("#geo-l").textContent = "Location attached"; $("#geo-s").hidden = false; $("#geo-s").textContent = `Pinned: ${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`; }, () => alert("Location permission denied"));
$("#file").onchange = e => $("#file-n").textContent = e.target.files[0] ? "Attached: " + e.target.files[0].name : "JPG, PNG, WEBP, GIF, MP4 or WEBM up to 8 MB";
$("#form").onsubmit = async e => {
  e.preventDefault(); $("#err").hidden = true;
  const f = new FormData(e.target), body = { voter, description: $("#desc").value, ...pos };
  const ty = f.get("type"), sv = f.get("severity"), ad = $("#addr").value.trim();
  if (ty) body.type = ty; if (sv) body.severity = sv; if (ad) body.address = ad;
  try {
    const i = await api("/issues", { method: "POST", headers: J, body: JSON.stringify(body) });
    const file = $("#file").files[0];
    if (file) { const m = new FormData(); m.append("file", file); await api(`/issues/${i.tracking_id}/media`, { method: "POST", body: m }); }
    if (!voted.includes(i.tracking_id)) { voted.push(i.tracking_id); localStorage.voted = JSON.stringify(voted); }
    $("#done-title").textContent = i.merged ? `Already reported — vote added to #${i.tracking_id}` : `Report submitted — #${i.tracking_id}`;
    $("#done-text").textContent = i.merged ? "We found a similar open report and counted yours as an upvote, so crews see how many neighbors are affected."
      : `Classified as ${TYPE[i.type][0].toLowerCase()} (${i.severity}) and routed to ${i.department}${i.sla_due_at ? ` — response SLA ${slaText(i).replace("SLA: ", "")}` : ""}.`;
    $("#done").hidden = false; $("#form").hidden = true; e.target.reset(); $("#file-n").textContent = "JPG, PNG, WEBP, GIF, MP4 or WEBM up to 8 MB";
    pos = {}; $("#geo-l").textContent = "Use my location"; $("#geo-s").hidden = true; await load();
  } catch (x) { $("#err").textContent = x; $("#err").hidden = false; }
};
$("#again").onclick = () => { $("#done").hidden = true; $("#form").hidden = false; };

// ---------- community ----------
$("#f-type").innerHTML = '<option value="">All categories</option>' + Object.entries(TYPE).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join("");
["q", "f-type", "f-dept", "f-status", "f-sev"].forEach(id => $("#" + id).addEventListener("input", community));
function community() {
  if ($("[data-view=community]").hidden) return;
  const dd = $("#f-dept"); if (dd.options.length === 1) [...new Set(issues.map(i => i.department).filter(Boolean))].sort().forEach(n => dd.add(new Option(n, n)));
  const q = $("#q").value.toLowerCase();
  const rows = issues.filter(i => (!$("#f-type").value || i.type === $("#f-type").value) && (!dd.value || i.department === dd.value) &&
    (!$("#f-status").value || i.status === $("#f-status").value) && (!$("#f-sev").value || i.severity === $("#f-sev").value) &&
    (i.description + " " + (i.address || "") + " " + i.tracking_id).toLowerCase().includes(q));
  if (!rows.some(i => i.tracking_id === selected)) selected = rows[0]?.tracking_id || null;
  $("#feed").innerHTML = rows.map(i => `<article class="rounded-xl bg-surface-container border ${i.tracking_id === selected ? "border-primary/50" : "border-outline"} p-gutter-lg flex flex-col gap-gutter-md"><header class="flex items-start justify-between gap-gutter-md"><div class="flex flex-col gap-1"><div class="flex flex-wrap items-center gap-gutter-sm">${badge(i.status)}${chip(TYPE[i.type][0])}${chip(i.severity[0].toUpperCase() + i.severity.slice(1), SEV[i.severity])}${flags(i)}</div><h2 class="font-title text-title-lg">${esc(title(i.description))}</h2><p class="text-body-md text-on-surface-variant">${meta(i)}</p></div>${upBtn(i)}</header><p class="text-body-md text-on-surface-variant">${esc(i.description)}</p><footer class="flex items-center justify-between pt-gutter-sm border-t border-outline"><span class="font-mono text-mono-sm text-on-surface-variant">#${i.tracking_id}</span><button type="button" data-select="${i.tracking_id}" class="font-label text-label-lg text-primary hover:text-secondary">Inspect timeline</button></footer></article>`).join("") ||
    `<div class="rounded-xl bg-surface-container border border-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-md"><span class="material-symbols-outlined text-[40px] text-on-surface-variant">search_off</span><h2 class="font-headline text-headline-md">${issues.length ? "No matching reports" : "All clear!"}</h2><p class="text-body-md text-on-surface-variant">${issues.length ? "Try clearing a filter." : "Nothing reported yet. Spot something?"}</p><a href="#/report" class="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg">Report an Issue</a></div>`;
  detail();
}
async function detail() {
  const el = $("#detail"); if (!selected) { el.innerHTML = '<p class="text-body-md text-on-surface-variant">Select a report to see its timeline.</p>'; return; }
  const tid = selected; let i; try { i = await api("/issues/" + tid); } catch { return; } if (tid !== selected) return;
  const photo = i.media.find(u => !/\.(mp4|webm)$/.test(u)), video = i.media.find(u => /\.(mp4|webm)$/.test(u));
  el.innerHTML = `<div class="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline"><span class="font-mono text-mono-md text-primary">#${i.tracking_id}</span>${badge(i.status)}</div>
    <h2 class="font-headline text-headline-md">${esc(title(i.description))}</h2><p class="text-body-md text-on-surface-variant">${meta(i)} · ${TYPE[i.type][0]}</p>
    ${photo ? `<img src="${photo}" alt="Issue photo" class="w-full h-48 object-cover rounded-lg border border-outline">` : ""}${video ? `<video src="${video}" controls class="w-full rounded-lg border border-outline"></video>` : ""}
    <p class="text-body-md">${esc(i.description)}</p>
    <div class="flex flex-wrap gap-gutter-sm">${flags(i)}${i.status !== "fixed" && i.sla_due_at ? chip(slaText(i)) : ""}${chip(i.upvotes + " upvote" + (i.upvotes === 1 ? "" : "s"))}</div>
    <div class="pt-gutter-sm border-t border-outline flex flex-col gap-gutter-sm"><h3 class="font-label text-label-lg">Status timeline &amp; updates</h3>
    <ol class="flex flex-col gap-3 border-l border-outline ml-2 pl-4">${[...i.timeline].reverse().map((t, n) => `<li class="relative"><span class="w-2.5 h-2.5 rounded-full ${n ? "bg-outline-variant" : "bg-primary"} absolute -left-[21px] top-1.5"></span><p class="font-label text-label-md">${STATUS[t.status][0]}${t.note ? " — " + esc(t.note) : ""}</p><p class="text-body-md text-on-surface-variant">${D(t.at).toLocaleString()}${t.by ? " · " + esc(t.by) : ""}</p></li>`).join("")}</ol></div>`;
}

// ---------- Hire or Fire mini-game ----------
const ROUNDS = [
  { q: "At RedTape311, we require 14 PDF forms before fixing a pothole. Why does CivicOwl let residents report one in 20 seconds?", witty: "Because potholes don’t wait for fax machines, sir.", safe: "Fast intake with clear photos helps crews dispatch accurately.", cringe: "Honestly, I just wing it and hope a pigeon delivers the ticket." },
  { q: "Deadlines are more of a suggestion. Why does CivicOwl escalate overdue issues automatically?", witty: "Because deadlines should have teeth, not just feathers.", safe: "Escalation keeps every report accountable to its department.", cringe: "I escalate things when I feel like it. Mostly Tuesdays." },
  { q: "Duplicate reports build character. Why does CivicOwl merge them into upvotes?", witty: "One pothole, one ticket, a hundred voices. The math is on our side.", safe: "Merging duplicates shows crews which problems matter most.", cringe: "Merge? I just close the tab and hope for the best." },
];
const FX = { witty: [20, 15, "Witty", "BureauPigeon chuckled despite himself."], safe: [10, -5, "Safe", "Solid, practical answer."], cringe: [-35, -40, "Cringe", "BureauPigeon stamped “REJECTED” on the clipboard."] };
let G = null, timer = null;
function startGame() { clearInterval(timer); G = { r: 0, c: 75, p: 65 }; round(); }
function meters() {
  const rec = store("game", { w: 0, l: 0 });
  $("#g-c").textContent = G.c + "%"; $("#g-cb").style.width = G.c + "%"; $("#g-p").textContent = G.p + "%"; $("#g-pb").style.width = G.p + "%";
  $("#g-w").textContent = rec.w; $("#g-l").textContent = rec.l;
}
function round() {
  const R = ROUNDS[G.r]; let sec = 18; $("#g-res").hidden = true; $("#g-r").textContent = G.r + 1; $("#g-q").textContent = "“" + R.q + "”";
  $("#g-t").textContent = "00:18";
  $("#g-a").innerHTML = ["witty", "safe", "cringe"].map(k => `<button type="button" data-ans="${k}" class="rounded-xl bg-surface-container-high border border-outline ${k === "cringe" ? "hover:border-error" : "hover:border-primary"} p-gutter-lg text-left flex flex-col gap-2 transition-colors"><span class="self-start px-2.5 py-0.5 rounded-full font-label text-label-md ${k === "witty" ? "bg-primary-container text-primary" : k === "safe" ? "bg-info-container text-on-info-container" : "bg-error-container text-on-error-container"}">${FX[k][2]}</span><span class="font-title text-title-md">“${R[k]}”</span></button>`).join("");
  $$("[data-ans]").forEach(b => b.onclick = () => answer(b.dataset.ans));
  meters(); clearInterval(timer);
  timer = setInterval(() => { sec--; $("#g-t").textContent = "00:" + String(Math.max(sec, 0)).padStart(2, "0"); if (sec <= 0) answer("cringe", true); }, 1000);
}
function answer(k, late) {
  clearInterval(timer); const [dc, dp, , line] = FX[k];
  G.c = Math.max(0, Math.min(100, G.c + dc)); G.p = Math.max(0, Math.min(100, G.p + dp)); meters();
  $$("[data-ans]").forEach(b => b.disabled = true);
  const over = G.p === 0 || G.r === ROUNDS.length - 1, win = G.p > 0 && G.c >= 50;
  $("#g-res").hidden = false; $("#g-rb").textContent = over ? (win ? "HIRED!" : "FIRED!") : "Round " + (G.r + 1);
  $("#g-rt").textContent = (late ? "Time’s up! " : "") + line + (over ? (win ? " CivicOwl wins the contract!" : " CivicOwl is out of the running.") : "");
  if (over) { const rec = store("game", { w: 0, l: 0 }); win ? rec.w++ : rec.l++; localStorage.game = JSON.stringify(rec); meters(); }
  $("#g-next").textContent = over ? "Rematch" : "Next round";
  $("#g-next").onclick = () => { if (over) startGame(); else { G.r++; round(); } };
}

route(); load();
