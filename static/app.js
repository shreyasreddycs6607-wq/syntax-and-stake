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
const ROUTES = [["#/", "Dashboard", "dash"], ["#/report", "Report an Issue", "report"], ["#/community", "Community Reports", "community"], ["#/feedback", "Feedback", "feedback"], ["#/game", "Interview Challenge", "game"]];
function route() {
  const h = location.hash || "#/"; const cur = (ROUTES.find(r => r[0] === h) || ROUTES[0])[2];
  $$("[data-view]").forEach(v => v.hidden = v.dataset.view !== cur);
  const link = (r, m) => `<a href="${r[0]}" ${r[2] === cur ? 'aria-current="page"' : ""} class="${m ? "px-3 py-2.5" : "px-3.5 py-2"} rounded-md font-label text-label-lg ${r[2] === cur ? "bg-primary-container text-primary border border-primary/30" : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"}">${r[1]}</a>`;
  $("#nav").innerHTML = ROUTES.map(r => link(r)).join("");
  $("#mnav").innerHTML = ROUTES.map(r => link(r, 1)).join("") + '<a href="/officer" class="px-3 py-2.5 rounded-md text-on-surface-variant font-label text-label-lg">Officer dashboard</a>';
  $("#mnav").hidden = true; $("#menu-btn").setAttribute("aria-expanded", "false");
  NS.setBase(cur === "feedback" ? NS.reviewStats().mood : "HAPPY");
  if (cur === "feedback") feedback();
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
  $("#owl-btns").innerHTML = ["HAPPY", "BORED", "NEUTRAL", "SAD"].map(m => `<button type="button" data-mood="${m}" class="px-2.5 py-1 rounded-sm font-label text-label-md bg-surface-container-low border border-outline text-on-surface-variant hover:text-on-surface">${m[0] + m.slice(1).toLowerCase()}</button>`).join("");
  $$("[data-mood]").forEach(b => b.onclick = () => NS.setMood(b.dataset.mood, { ttl: 5000 }));
  const st = NS.reviewStats(); $("#rating-preview").innerHTML = `<span class="flex items-center gap-2"><span class="font-headline text-title-lg">${st.avg.toFixed(1)}</span><span class="flex">${NS.stars(st.avg)}</span></span><span class="text-body-md text-on-surface-variant">${st.count} reviews · Open Feedback Ledger →</span>`;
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
  const spec = [{ el: $("#desc"), label: "Description", rules: [{ type: "required" }, { type: "min", n: 10 }, { type: "max", n: 1000 }] },
    { el: $("#addr"), label: "Location", rules: [{ type: "max", n: 120 }] },
    { el: $("#contact"), label: "Contact", get rules() { return [{ type: ($("#contact").value || "").includes("@") ? "email" : "phone" }]; } },   // optional: only checked when filled in
    { el: $("#file"), label: "Photo or video", anchor: $("#file-drop"), rules: [{ type: "filetype" }, { type: "filesize", mb: 8 }] }];
  if (!NS.roast.validateForm(spec)) return;                      // invalid input never reaches the backend
  window.__formBusy = true;
  const f = new FormData(e.target), body = { voter, description: $("#desc").value, ...pos };
  const ty = f.get("type"), sv = f.get("severity"), ad = $("#addr").value.trim();
  const ct = $("#contact").value.trim();
  if (ty) body.type = ty; if (sv) body.severity = sv; if (ad) body.address = ad; if (ct) body.contact = ct;
  try {
    const i = await api("/issues", { method: "POST", headers: J, body: JSON.stringify(body) });
    const file = $("#file").files[0];
    if (file) { const m = new FormData(); m.append("file", file); await api(`/issues/${i.tracking_id}/media`, { method: "POST", body: m }); }
    if (!voted.includes(i.tracking_id)) { voted.push(i.tracking_id); localStorage.voted = JSON.stringify(voted); }
    $("#done-title").textContent = i.merged ? `Already reported — vote added to #${i.tracking_id}` : `Report submitted — #${i.tracking_id}`;
    $("#done-text").textContent = i.merged ? "We found a similar open report and counted yours as an upvote, so crews see how many neighbors are affected."
      : `Classified as ${TYPE[i.type][0].toLowerCase()} (${i.severity}) and routed to ${i.department}${i.sla_due_at ? ` — response SLA ${slaText(i).replace("SLA: ", "")}` : ""}.`;
    $("#done").hidden = false; $("#form").hidden = true; e.target.reset(); $("#file-n").textContent = "JPG, PNG, WEBP, GIF, MP4 or WEBM up to 8 MB";
    pos = {}; $("#geo-l").textContent = "Use my location"; $("#geo-s").hidden = true; await load(); $("#done-text").textContent += " " + NS.roast.success();
  } catch (x) { $("#err").textContent = x; $("#err").hidden = false; NS.roast.serverError(x); }
  window.__formBusy = false;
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

// ---------- Feedback Ledger (one shared page) ----------
window.NS_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#3b4a3b"/><circle cx="20" cy="15" r="7" fill="#b7ff2a"/><path d="M6 38c2-10 26-10 28 0z" fill="#b7ff2a"/></svg>');
function feedback() {
  const r = NS.reviews(), st = NS.reviewStats(), a = st.avg.toFixed(1);
  const say = st.mood === "HAPPY" ? "Citizens love us! Keep the momentum going." : st.mood === "NEUTRAL" ? `An average of ${a} — solid, and we can still do better.` : "Ouch. Time to listen and improve.";
  const gsay = st.mood === "HAPPY" ? "I am Groot! (Blooming!)" : st.mood === "NEUTRAL" ? "I am Groot. (Neutral, but hopeful.)" : "I am Groot… (Sad leaves.)";
  $("#fb-summary").innerHTML = `<article class="lg:col-span-5 rounded-xl bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md">
      <h2 class="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Average rating</h2>
      <p class="font-headline text-display-lg tabular-nums"><span id="fb-avg">${a}</span><span class="text-title-lg text-on-surface-variant"> / 5</span></p>
      <div class="flex gap-1" role="img" aria-label="${a} out of 5 stars">${NS.stars(st.avg)}</div>
      <div class="bar" role="progressbar" aria-label="Average rating" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${a}"><i style="width:${st.avg / 5 * 100}%"></i></div>
      <p class="text-body-md text-on-surface-variant"><span id="fb-count">${st.count}</span> reviews · mascot mood: <strong data-mood-label>${st.mood}</strong></p></article>
    <article class="lg:col-span-7 rounded-xl bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md mood-card">
      <h2 class="font-headline text-title-lg">Civi &amp; Groot react</h2>
      <div class="flex items-end gap-gutter-lg flex-wrap"><div class="mascot groot-box" data-groot></div><div class="mascot civi-box" data-civi></div>
        <div class="flex-1 min-w-[200px] flex flex-col gap-2"><p class="rounded-lg bg-surface-container-high border border-outline p-3 text-body-md"><b class="text-primary">Civi:</b> “${esc(say)}”</p>
          <p class="rounded-lg bg-surface-container-high border border-outline p-3 text-body-md"><b class="text-primary">Groot:</b> ${esc(gsay)}</p></div></div></article>`;
  $("#fb-list").innerHTML = r.map(x => `<article class="rounded-xl bg-surface-container border border-outline p-gutter-lg flex gap-gutter-md">
      <img src="${esc(x.url)}" alt="Reviewer photo" loading="lazy" onerror="this.onerror=null;this.src=NS_FALLBACK" class="w-14 h-14 rounded-full object-cover border border-outline shrink-0">
      <div class="flex-1 flex flex-col gap-2"><div class="flex flex-wrap items-center gap-gutter-sm"><span class="flex gap-0.5" role="img" aria-label="${x.rating} out of 5 stars">${NS.stars(x.rating)}</span><time class="font-mono text-mono-sm text-on-surface-variant" datetime="${new Date(x.ts * 1000).toISOString()}">${esc(x.when)}</time></div>
        <p class="text-body-lg">“${esc(x.comment)}”</p>
        <div class="flex items-start gap-2 rounded-lg bg-surface-container-high border border-outline p-3"><span class="material-symbols-outlined text-primary text-[20px]">owl</span><p class="text-body-md"><b>Civi:</b> ${esc(x.reaction)}</p></div></div></article>`).join("");
  NS.render(false);
}

NS.runaway($("#hero-report"));
route(); load();
