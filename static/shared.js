/* NagarSeva shared layer (citizen + officer pages):
   Time Machine (Drop 4), mascots + moods (Drop 2), Commentator + runaway button (Drop 1),
   feedback data (Drop 5), Hostile Takeover (Drop 6). Visual-only: never touches app data. */
(() => {
  const NS = window.NS = { ctx: document.body.dataset.ctx || 'citizen' };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* ================= Drop 4: Time Machine ================= */
  const ERAS = [['1999', '1999'], ['2010', '2010'], ['2077', '2077'], ['now', 'Now']];
  function applyEra(e) {
    if (!ERAS.some(x => x[0] === e)) e = 'now';
    html.className = html.className.replace(/\bera-\S+/g, '').trim() + ' era-' + e;
    put('era', e);
    $$('#era-bar [role=tab]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.era === e)));
    NS.era = e;
  }
  NS.setEra = applyEra;
  (function eraBar() {
    const bar = document.createElement('div'); bar.id = 'era-bar';
    bar.innerHTML = `<span class="lbl">⏱ Time Machine</span><div role="tablist" aria-label="Time Machine era" style="display:flex;gap:6px">${ERAS.map(([k, l]) => `<button role="tab" data-era="${k}" aria-selected="false">${l}</button>`).join('')}</div>`;
    document.body.prepend(bar);
    bar.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) applyEra(t.dataset.era); });
    const banner = document.createElement('div'); banner.className = 'retro-only retro-banner';
    banner.innerHTML = '<span>★ Welcome to NagarSeva — the web\'s #1 civic site! ★ Best viewed in Netscape Navigator 4.0 at 800x600 ★ Sign our guestbook! ★</span>';
    bar.after(banner);
    const visits = (+get('visits', 1336)) + 1; put('visits', visits);
    const v = document.createElement('div'); v.className = 'retro-only visitor';
    v.innerHTML = `You are visitor number <b>${String(visits).padStart(6, '0')}</b> — Under construction 🚧`;
    document.body.append(v);
    applyEra(get('era', 'now'));
  })();

  /* ================= Mascots: Civi (blue owl), Groot, FOX ================= */
  NS.civiSVG = (mood = 'HAPPY', ceo = get('ceo', '0') === '1') => {
    if (window.M3D) return M3D.html('owl', mood, { ceo });   // 3D owl (static/mascot3d.js); falls back to the SVG below
    const m = ({ GUARD: 'NEUTRAL', WELCOME: 'HAPPY', SUSPICIOUS: 'ANNOYED' })[mood] || mood, ink = '#1e3a8a';
    const white = m === 'SCARED' ? 12 : 10, pup = m === 'SCARED' ? 2.5 : m === 'ANNOYED' ? 3.5 : 4.5;
    const eyes = [38, 62].map((x, i) => {
      if (m === 'MISSED') return `<circle cx="${x}" cy="44" r="10" fill="#fff"/><path d="M${x} 50c-6-5-9-9-4.5-11 2-1 4 0 4.5 2 .5-2 2.500-3 4.500-2 4.500 2 1.500 6-4.500 11z" fill="#ef4444"/>`;
      return `<circle cx="${x}" cy="44" r="${white}" fill="#fff"/><circle cx="${x + (m === 'BORED' || m === 'SMUG' ? 2 : 0)}" cy="${m === 'BORED' || m === 'SMUG' ? 47 : 45}" r="${pup}" fill="#111"/><circle cx="${x + 1.500}" cy="42.500" r="1.300" fill="#fff"/>`;
    }).join('');
    const lids = m === 'BORED' || m === 'SMUG' ? '<rect x="27" y="32" width="22" height="12" fill="#60a5fa"/><rect x="51" y="32" width="22" height="12" fill="#60a5fa"/>' : '';
    const brows = { SMUG: `<path d="M26 31q11-6 21-1M54 37h19" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`, ANNOYED: `<path d="M27 32 47 40M73 32 53 40" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
      NEUTRAL: `<path d="M29 33h17M54 33h17" stroke="${ink}" stroke-width="2.500" stroke-linecap="round"/>`,
      SAD: `<path d="M28 37 46 31M72 37 54 31" stroke="${ink}" stroke-width="2.500" stroke-linecap="round"/>` }[m] || '';
    const mouth = { SMUG: `<path d="M42 62q9 6 16-4" stroke="${ink}" fill="none" stroke-width="2" stroke-linecap="round"/>`, BORED: `<path d="M44 63h12" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`, NEUTRAL: `<path d="M44 63h12" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
      ANNOYED: `<path d="M43 65q7-5 14 0" stroke="${ink}" fill="none" stroke-width="2" stroke-linecap="round"/>`, SAD: `<path d="M43 65q7-5 14 0" stroke="${ink}" fill="none" stroke-width="2" stroke-linecap="round"/>`,
      SCARED: '<ellipse cx="50" cy="65" rx="4" ry="5" fill="#1e293b"/>' }[m] || `<path d="M43 61q7 7 14 0" stroke="${ink}" fill="none" stroke-width="2" stroke-linecap="round"/>`;
    const extra = { SAD: '<path d="M33 55q-3 6 0 8 3-2 0-8z" fill="#7dd3fc"/>', SCARED: '<path d="M78 28q-4 7 0 9 4-2 0-9z" fill="#7dd3fc"/>',
      ANNOYED: '<path d="M80 22l7-7M80 15l7 7" stroke="#ef4444" stroke-width="2.500" stroke-linecap="round"/>', HAPPY: '<circle cx="28" cy="55" r="4" fill="#fda4af" opacity=".7"/><circle cx="72" cy="55" r="4" fill="#fda4af" opacity=".7"/>' }[m] || '';
    const hat = ceo ? '<rect x="30" y="9" width="40" height="4" rx="1" fill="#111"/><rect x="37" y="-5" width="26" height="15" rx="2" fill="#111"/><rect x="37" y="4" width="26" height="3" fill="#facc15"/>' : '';
    const tie = ceo ? '<path d="M46 66h8l-2 8 4 17-6 4-6-4 4-17z" fill="#7c3aed"/>' : '';
    return `<svg viewBox="0 -8 100 118" role="img" aria-label="Civi the owl, ${m.toLowerCase()}"><ellipse cx="22" cy="68" rx="9" ry="20" fill="#2563eb" transform="rotate(12 22 68)"/><ellipse cx="78" cy="68" rx="9" ry="20" fill="#2563eb" transform="rotate(-12 78 68)"/>
<ellipse cx="50" cy="62" rx="32" ry="38" fill="#3b82f6"/><ellipse cx="50" cy="74" rx="20" ry="24" fill="#bfdbfe"/><path d="M24 34 30 12 42 28zM76 34 70 12 58 28z" fill="#2563eb"/><ellipse cx="50" cy="44" rx="28" ry="24" fill="#60a5fa"/>
${eyes}${lids}${brows}<path d="M45 50h10l-5 10z" fill="#f59e0b"/>${mouth}${extra}
<path d="M30 70 50 80 70 70 74 96Q50 104 26 96z" fill="#facc15"/><path d="M33 78 38 92M67 78 62 92" stroke="#e5e7eb" stroke-width="4"/>${tie}
<rect x="0" y="66" width="24" height="32" rx="3" fill="#a16207" transform="rotate(-10 12 82)"/><rect x="3" y="70" width="18" height="24" fill="#fff" transform="rotate(-10 12 82)"/><path d="M6 76h11M6 81h11M6 86h8" stroke="#94a3b8" stroke-width="1.500" transform="rotate(-10 12 82)"/>
<path d="M38 100v6M62 100v6" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>${hat}</svg>`;
  };
  NS.foxSVG = (expr = 'smug') => {
    const sur = expr === 'surprised', n = '#1e1b4b';
    const eyes = sur ? `<circle cx="36" cy="44" r="8" fill="#fff"/><circle cx="64" cy="44" r="8" fill="#fff"/><circle cx="36" cy="45" r="3" fill="${n}"/><circle cx="64" cy="45" r="3" fill="${n}"/>`
      : `<path d="M26 45Q36 37 46 45Q36 50 26 45zM54 45Q64 37 74 45Q64 50 54 45z" fill="#fbbf24"/><path d="M26 44Q36 40 46 44M54 44Q64 40 74 44" stroke="${n}" stroke-width="3" fill="none"/><circle cx="38" cy="46" r="2.500" fill="${n}"/><circle cx="66" cy="46" r="2.500" fill="${n}"/>`;
    const brows = sur ? `<path d="M26 28 46 30M54 30 74 28" stroke="${n}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M26 38 46 36M54 33 74 29" stroke="${n}" stroke-width="3" stroke-linecap="round"/>`;
    const mouth = sur ? `<ellipse cx="50" cy="76" rx="5" ry="6" fill="${n}"/>` : `<path d="M38 72Q50 80 64 68" stroke="${n}" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 100 110" role="img" aria-label="FOX mascot, ${expr}"><path d="M18 12 42 34 58 34 82 12 90 54Q50 98 10 54z" fill="#f97316"/><path d="M22 20 36 34 26 42zM78 20 64 34 74 42z" fill="${n}"/>
<path d="M28 56Q50 46 72 56Q64 84 50 88Q36 84 28 56z" fill="#fde7c8"/>${eyes}${brows}<ellipse cx="50" cy="63" rx="5" ry="3.500" fill="${n}"/>${mouth}
<path d="M20 90Q50 104 80 90L84 104Q50 116 16 104z" fill="#7c3aed"/><rect x="38" y="96" width="24" height="12" rx="3" fill="${n}"/><text x="50" y="106" font-size="9" font-weight="700" text-anchor="middle" fill="#ff9d3d" font-family="sans-serif">FOX</text></svg>`;
  };
  const GROOT = { HAPPY: 'happy', BORED: 'sad', MISSED: 'calm', ANNOYED: 'happy', NEUTRAL: 'calm', SAD: 'sad', SCARED: 'scared', GUARD: 'calm', SUSPICIOUS: 'sad', WELCOME: 'happy', SMUG: 'sad' };
  NS.grootImg = (mood = 'HAPPY', cls = '') => window.M3D ? M3D.html('groot', mood, { cls }) : `<img class="g ${cls}" data-mood="${mood}" src="/static/img/groot_${GROOT[mood]}.webp" alt="Groot, ${mood.toLowerCase()}">`;

  /* ================= Drop 2: moods ================= */
  const LINES = {
    Civi: { HAPPY: ['All systems civic and cheerful!', 'Potholes beware. I\'m in a great mood.'], BORED: ['Hello? Even the potholes are waiting for you…', 'I\'ve counted the pixels twice now.', '*taps clipboard* Any day now.'],
      MISSED: ['You\'re back! I missed you!', 'Welcome back — I kept your tab warm.'], ANNOYED: ['Seriously?! The button is trying its best.', 'Chasing buttons? Bold strategy.'],
      NEUTRAL: ['Ratings are… fine. Fine is fine.', 'Neutral face engaged.'], SAD: ['Those ratings hurt my feathers.', 'We can do better, citizens.'], SCARED: ['Eek! FOX is here!', 'Groot is trapped — find the leaf!'], GUARD: ['Halt! Civi is on commentary duty.', 'Eyes on the gate.'],
      SUSPICIOUS: ['Hmm. Suspicious answer...', 'My clipboard says that is wrong.'], WELCOME: ['Welcome aboard!', 'Look who passed security!'], SMUG: ['Oh, that is a form crime.', 'I am not mad, just... smug.'] },
    Groot: { HAPPY: ['I am Groot! (All good here.)', 'I am Groot! (Photosynthesis is going great.)'], BORED: ['I am Groot… (So. Bored.)', 'I am Groot. (Waiting. Growing slowly.)'],
      MISSED: ['I am Groot! (You came back!)', 'I am Groot! (Hugs!)'], ANNOYED: ['I AM GROOT! (Not funny.)', 'I am Groot. (Leave the button alone.)'],
      NEUTRAL: ['I am Groot. (Could be better.)', 'I am Groot. (Meh.)'], SAD: ['I am Groot… (Sniff.)', 'I am Groot. (I need sunlight.)'], SCARED: ['I am Groot!! (Help!)', 'I am Groot… (It\'s dark in here.)'], GUARD: ['I am Groot. (Nobody gets past me.)', 'I am Groot! (State your business.)'],
      SUSPICIOUS: ['I am Groot. (Really?)', 'I am Groot. (My leaves are disappointed.)'], WELCOME: ['I am Groot! (Step right in!)', 'I am Groot! (Welcome!)'], SMUG: ['I am Groot. (Unimpressed.)', 'I am Groot. (Fix it, citizen.)'] },
  };
  const ANIM = { HAPPY: 'bounce', BORED: 'fade', MISSED: 'spin', ANNOYED: 'shake', NEUTRAL: 'fade', SAD: 'fade', SCARED: 'tremble', GUARD: 'fade', SUSPICIOUS: 'shake', WELCOME: 'bounce', SMUG: 'smug' };
  const PRI = { HAPPY: 0, NEUTRAL: 0, SAD: 0, GUARD: 0, BORED: 1, MISSED: 2, ANNOYED: 2, SUSPICIOUS: 2, WELCOME: 2, SMUG: 2.5, SCARED: 3 };
  let base = 'HAPPY', cur = 'HAPPY', tmp = null;

  const dock = document.createElement('div'); dock.id = 'dock'; dock.setAttribute('aria-hidden', 'true');
  dock.innerHTML = '<div class="bubble" id="bubG"></div><div class="bubble" id="bubC"></div><div class="row"><div class="mascot groot-box" id="grootDock"></div><div class="mascot civi-box" id="civiDock"></div></div>';
  document.body.append(dock);

  function render(animate) {
    $$('[data-civi]').forEach(e => { e.dataset.mood = cur; e.innerHTML = NS.civiSVG(cur); });
    $$('[data-groot]').forEach(e => { e.dataset.mood = cur; e.innerHTML = NS.grootImg(cur); });
    $('#civiDock').dataset.mood = cur; $('#civiDock').innerHTML = NS.civiSVG(cur);
    $('#grootDock').dataset.mood = cur; $('#grootDock').innerHTML = NS.grootImg(cur);
    $$('[data-mood-label]').forEach(e => e.textContent = cur === 'MISSED' ? 'MISSED YOU' : cur);
    if (animate && !reduce) $$('#civiDock,#grootDock,[data-civi],[data-groot]').forEach(e => { const c = 'anim-' + ANIM[cur]; e.classList.remove('anim-bounce', 'anim-spin', 'anim-fade', 'anim-shake', 'anim-tremble', 'anim-smug'); void e.offsetWidth; e.classList.add(c); });
  }
  const timers = {};
  function say(who, text, ms = 3000) {
    const b = $(who === 'Civi' ? '#bubC' : '#bubG'); b.innerHTML = `<b>${who}</b>${text}`; b.classList.add('show');
    clearTimeout(timers[who]); timers[who] = setTimeout(() => b.classList.remove('show'), ms);
  }
  NS.say = say;
  function setMood(m, { ttl = 0, talk = true } = {}) {
    if (PRI[m] < PRI[cur]) return;              // MISSED/ANNOYED/SCARED outrank the idle timer
    clearTimeout(tmp); const changed = m !== cur; cur = m; render(changed);
    if (talk) { say('Civi', rnd(LINES.Civi[m])); say('Groot', rnd(LINES.Groot[m])); }
    if (ttl) tmp = setTimeout(() => { cur = base; render(true); }, ttl);
  }
  NS.setMood = setMood;
  NS.clearMood = () => { clearTimeout(tmp); cur = base; render(true); };
  NS.setBase = m => { base = m; if (PRI[cur] <= 1) { cur = base; render(true); } };
  NS.mood = () => cur;
  NS.render = render;

  // idle -> BORED after 15s without activity; any activity wakes the mascots up
  let idle; const poke = () => { clearTimeout(idle); if (cur === 'BORED') { cur = base; render(true); } idle = setTimeout(() => setMood('BORED'), 15000); };
  ['mousemove', 'keydown', 'scroll', 'click', 'touchstart', 'pointerdown'].forEach(ev => addEventListener(ev, poke, { passive: true }));
  poke();
  // switching away and coming back -> MISSED YOU
  let away = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = true; else if (away) { away = false; setMood('MISSED', { ttl: 4500 }); } });

  /* ================= Drop 1: the Commentator ================= */
  const TALK = {
    citizen: {
      click: ['Click! Bold move, citizen.', 'Another click for democracy.', 'I felt that click in my feathers.', 'Navigating like a true civic hero.'],
      scrollEnd: ['You reached the bottom! Nothing here but footers.', 'Bottom of the page — the potholes are all above.', 'End of the road. Unlike that pothole.', 'Scrolled all the way down. Dedication!'],
      type: ['Typing… I hope you\'re including the street name.', 'Ooh, a detailed description! Crews love those.', 'Words, words, words. Civic poetry.', 'Typing with purpose, I see.'],
      imgHover: ['Nice photo! Evidence wins arguments.', 'Is that a pothole or a crater with ambition?', 'Photos help crews bring the right tools.', 'Staring at issues won\'t fix them… but upvoting helps.'],
      copy: ['Copying? At least cite NagarSeva.', 'Ctrl+C detected. Sharing is caring.', 'Taking notes? I approve.', 'Copy that. Literally.'],
      dblclick: ['Double-click! Once was enough.', 'Twice the clicks, same speed.'], resize: ['Resizing the window? I\'m getting dizzy.', 'Now with more (or less) pixels.'],
    },
    officer: {
      click: ['Click logged. The queue thanks you.', 'Another decision for the dashboard.', 'Officers click, potholes get fixed.', 'Efficient clicking, Officer.'],
      scrollEnd: ['End of the queue? Doubtful.', 'Bottom reached. SLA clocks keep ticking.', 'Scroll complete. Anything overdue?', 'You\'ve seen it all. Now close some tickets.'],
      type: ['Typing a note? Crews love clear instructions.', 'Writing it down — very official.', 'Documenting like a pro.', 'That\'s some serious paperwork.'],
      imgHover: ['Evidence photo! Let\'s see that damage.', 'That\'s a lot of pothole.', 'Citizens send the best pictures.', 'Zooming in on the problem, I see.'],
      copy: ['Copying a tracking ID? Smart.', 'Copy that, Officer.', 'Forwarding to a colleague?', 'Ctrl+C: the officer\'s best friend.'],
      dblclick: ['Double-click on a ticket? Bold.', 'One click closes tickets. Two just double-closes.'], resize: ['New window size, same pile of tickets.', 'Resizing won\'t shrink the queue.'],
    },
  };
  let lastAt = 0, lastTxt = '';
  function comment(action, force) {
    const now = Date.now(); if (!force && (now - lastAt < 2000 || now < (NS.quietUntil || 0))) return;   // cooldown: one comment per 2 s; roasts/compliments get the stage first
    const pool = (TALK[NS.ctx] || TALK.citizen)[action]; if (!pool) return;
    let t, tries = 0; do { t = rnd(pool); } while (t === lastTxt && pool.length > 1 && ++tries < 8);  // never the same line twice in a row
    lastAt = now; lastTxt = t; say('Civi', t);
  }
  NS.comment = comment;
  document.addEventListener('click', e => { if (e.target.closest('a,button,[role=button],[role=tab]')) comment('click'); }, true);
  document.addEventListener('input', e => { if (e.target.matches('input,textarea')) comment('type'); }, true);
  document.addEventListener('mouseover', e => { const i = e.target.closest('img,video'); if (i && !i.closest('.mascot,#tk')) comment('imgHover'); });
  document.addEventListener('copy', () => comment('copy'));
  document.addEventListener('dblclick', () => comment('dblclick'));
  let atEnd = false;
  addEventListener('scroll', () => { const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 8 && document.documentElement.scrollHeight > innerHeight + 40;
    if (end && !atEnd) comment('scrollEnd'); atEnd = end; }, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => comment('resize'), 600); });

  // Runaway button: dodges the first three mouse approaches; keyboard + touch are never affected
  NS.runaway = el => {
    if (!el || el.dataset.runaway) return; el.dataset.runaway = '1'; el.classList.add('runaway');
    let n = 0, ox = 0, oy = 0;
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return; n++;
      if (n <= 3) {
        const r = el.getBoundingClientRect(); let best = [0, 0];
        for (let i = 0; i < 8; i++) {
          const dx = (Math.random() < .5 ? -1 : 1) * (130 + Math.random() * 130), dy = (Math.random() - .5) * 160;
          if (r.left + dx > 8 && r.right + dx < innerWidth - 8 && r.top + dy > 90 && r.bottom + dy < innerHeight - 8) { best = [dx, dy]; break; }
        }
        ox += best[0]; oy += best[1]; el.style.transform = `translate(${ox}px,${oy}px)`;
        setMood('ANNOYED', { ttl: 4000 });
        say('Civi', ['Whoa, it moved! Not my fault.', 'Missed me! Try again.', 'Third time\'s the charm… or not.'][n - 1], 2800);
      } else if (n === 4) { say('Civi', 'Fine. You win.', 3000); }
    });
  };

  /* ================= Drop 5 data: Feedback Ledger ================= */
  const FEEDBACK = [
    { roman: 'III', ts: 1796235900, photo: 'aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW93bC8xMjA=', comment: 'Used it at 2 AM. It judged me silently. Still useful.' },
    { roman: 'IV', ts: 1795870800, photo: 'aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW1vbS8xMjA=', comment: 'My mom found this site. Now she uses it more than me.' },
    { roman: 'V', ts: 1796262600, photo: 'aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWJvc3MvMTIw', comment: 'Found what I needed faster than my excuses.' },
    { roman: 'II', ts: 1795967100, photo: 'aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLXNwaW4vMTIw', comment: '.won sdneirf tseb era I dna rennips gnidaol ehT', backwards: true },
    { roman: 'V', ts: 1796112600, photo: 'aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWVuZW15LzEyMA==', comment: "Recommended it to my enemies. Now they're productive." },
  ];
  const REACT = { owl: "I wasn't judging. I was monitoring civic activity.", mom: 'Looks like we\'ve gained a power user!', boss: 'Even your excuses couldn\'t slow this one down!',
    spin: 'Okay... maybe we need to improve loading speed.', enemy: 'Turning enemies into productive citizens. Impressive!' };
  const roman = s => { const v = { I: 1, V: 5, X: 10 }; let t = 0; for (let i = 0; i < s.length; i++) t += v[s[i]] < (v[s[i + 1]] || 0) ? -v[s[i]] : v[s[i]]; return t; };
  NS.reviews = () => FEEDBACK.map(f => { const url = atob(f.photo), slug = (url.match(/sns-(\w+)/) || [])[1];
    return { rating: roman(f.roman), ts: f.ts, url, slug, reaction: REACT[slug] || '', comment: f.backwards ? [...f.comment].reverse().join('') : f.comment,
      when: new Date(f.ts * 1000).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) + ' IST' };
  }).sort((a, b) => b.ts - a.ts);
  NS.reviewStats = () => { const r = NS.reviews(), avg = r.reduce((s, x) => s + x.rating, 0) / r.length;
    return { avg, count: r.length, mood: avg >= 4 ? 'HAPPY' : avg >= 3 ? 'NEUTRAL' : 'SAD' }; };
  NS.stars = n => [1, 2, 3, 4, 5].map(i => `<span class="star ${i <= Math.round(n) ? 'on' : ''}" aria-hidden="true">★</span>`).join('');

  /* ================= Drop 6: Hostile Takeover (FOX) — visual only ================= */
  const tk = document.createElement('div'); tk.id = 'tk';
  tk.innerHTML = `<div class="tk-banner" role="region" aria-label="FOX takeover"><div class="tk-title">FOX.EXE has performed an illegal operation</div><div id="tkFox"></div><div><h2 id="tkMsg">Don't worry, we fixed it.</h2><p>Why report problems when we can replace the entire platform?</p></div></div>
<div class="tk-cage" role="region" aria-label="Groot is trapped in a cage"><div class="cage-stage">${window.M3D ? M3D.html('groot', 'SCARED') : '<img src="/static/img/groot_scared.webp" alt="Groot, scared, trapped in a cage">'}</div><p class="whisper">“Psst... help! I think there's a little leaf hiding somewhere on this page. Can you find it?”</p><button type="button" class="rescue-kb" id="tkKb">Rescue Groot (keyboard alternative)</button></div>
<div class="online" role="status">NagarSeva is back online!</div>`;
  document.body.append(tk);
  const live = document.createElement('div'); live.className = 'rescue-kb'; live.setAttribute('aria-live', 'polite'); live.id = 'tkLive'; document.body.append(live);
  const leaf = document.createElement('button'); leaf.id = 'tk-leaf'; leaf.type = 'button'; leaf.setAttribute('aria-label', 'Hidden leaf: free Groot');
  leaf.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 4C9 4 4 9 4 16c0 1.500.3 2.800.8 4l1.600-1.600C6 17.500 6 16.800 6 16c6 0 12-3 14-12zM8 21c0-4 3-8 9-10-3 3-5 7-5 10z"/></svg>';
  (document.querySelector('[data-brand]') || document.querySelector('header')).after(leaf);
  $('#tkFox').innerHTML = NS.foxSVG('smug');

  const TK = NS.takeover = { state: 'idle', timers: [] };
  const later = (fn, ms) => TK.timers.push(setTimeout(fn, ms));
  const done = () => { try { return sessionStorage.getItem('ns_tk_done') === '1'; } catch { return false; } };
  TK.schedule = (ms) => { if (TK.state !== 'idle' || done()) return; clearTimeout(TK.sched); TK.sched = setTimeout(TK.start, ms ?? (30 + Math.random() * 30) * 1000); };
  TK.start = () => {
    if (TK.state !== 'idle' || done()) return;
    if (document.hidden || window.__formBusy || !NS.gateOpen) { TK.sched = setTimeout(TK.start, 3000); return; }   // never interrupt a submit
    TK.state = 'running'; html.classList.add('hostile-takeover', 'tk-p1');
    $$('#stats article, [data-stat]').forEach(e => e.classList.add('tk-crack', 'relative'));
    live.textContent = 'FOX has taken over the page and trapped Groot. Find the hidden leaf near the logo, or press the rescue button.';
    later(() => html.classList.add('tk-p2'), reduce ? 200 : 2000);                      // cracks + panels slide away
    later(() => { tk.classList.add('show-fox'); }, reduce ? 400 : 5000);                 // ~5 s of destruction, then FOX appears
    later(() => { tk.classList.add('show-cage'); setMood('SCARED', { talk: false }); say('Groot', 'Psst... help! Find the little leaf!', 6000); say('Civi', 'Hint: look near the logo…', 6000); }, reduce ? 600 : 5800);
  };
  TK.rescue = () => {
    if (TK.state !== 'running') return; TK.state = 'rescuing'; TK.timers.forEach(clearTimeout);
    $('#tkFox').innerHTML = NS.foxSVG('surprised'); $('#tkMsg').textContent = 'WHAT?! Who found the leaf?!'; tk.classList.add('show-fox');
    later(() => {                                                                           // restore ~3 s, all with transitions
      html.classList.add('tk-restoring'); html.classList.remove('tk-p1', 'tk-p2');
      tk.classList.remove('show-fox', 'show-cage'); NS.clearMood(); setMood('HAPPY', { talk: false, ttl: 6000 });
      say('Groot', 'I am Groot! (Thank you!)', 4000); say('Civi', 'We did it! 🎉 Leaf power!', 4000);
    }, 1000);
    later(() => { tk.classList.add('show-online'); live.textContent = 'NagarSeva is back online! Groot is free.'; }, 2200);
    later(() => {
      html.classList.remove('hostile-takeover', 'tk-restoring'); $$('.tk-crack').forEach(e => e.classList.remove('tk-crack', 'relative'));
      $('#tkMsg').textContent = "Don't worry, we fixed it."; $('#tkFox').innerHTML = NS.foxSVG('smug');
      TK.state = 'done'; try { sessionStorage.setItem('ns_tk_done', '1'); } catch {}
    }, 4200);
    later(() => tk.classList.remove('show-online'), 6500);
  };
  leaf.addEventListener('click', TK.rescue); $('#tkKb').addEventListener('click', TK.rescue);
  
  /* ================= Drop 7: The Bouncer (client-side quiz gate; NOT real auth) ================= */
  const GATE_Q = [
    { q: 'What can citizens report on NagarSeva?', a: 'Potholes, garbage and broken streetlights', w: ['Weather forecasts and movie reviews', 'Lost pets and missing socks', 'Restaurant ratings and recipes'] },
    { q: 'What can users do to an existing civic report?', a: 'Upvote the report', w: ['Delete the report', 'Rename the city', 'Print it on a T-shirt'] },
    { q: 'What does issue tracking help citizens see?', a: 'The current status of their complaint', w: ['Tomorrow\'s lottery numbers', 'Who else is online', 'The mayor\'s lunch menu'] },
    { q: 'Who manages reported civic issues?', a: 'Officers', w: ['Pigeons', 'Random passers-by', 'Nobody, it fixes itself'] },
    { q: 'What happens when a reported issue is resolved?', a: 'Its status changes to Fixed', w: ['It is deleted forever', 'It turns into a pothole', 'Groot plants a tree on it'] },
    { q: 'What does the Time Machine change?', a: 'The website\'s visual theme', w: ['The actual date', 'The speed of the internet', 'Which city you live in'] },
  ];
  const REJECT = ['Access denied! Did you even visit our website?', 'Hmm. My leaves are disappointed.', 'Nice try. The potholes know more about NagarSeva than you do.',
    'That\'s not the answer. Try again, citizen!', 'I\'m a tree, and even I know that one!'];
  const CIVI_GATE = ['Take your time. Groot has all day. Literally.', 'Psst. The answer is on the website you are about to visit.', 'I would help, but Groot is very strict.', 'Clipboard says: read the question twice.'];
  const CAP = '<svg class="gate-cap" viewBox="0 0 110 46" aria-hidden="true"><path d="M10 38Q14 6 55 4Q96 6 100 38Z" fill="#1e1b4b"/><rect x="4" y="34" width="102" height="9" rx="4" fill="#111"/><circle cx="55" cy="21" r="8" fill="#facc15"/><path d="M55 15l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" fill="#92400e"/></svg>';
  const GATE_KEY = 'ns_gate_ok';
  const gateDone = () => { try { return sessionStorage.getItem(GATE_KEY) === '1'; } catch { return false; } };
  const waiting = [];
  NS.gateOpen = gateDone();
  NS.afterGate = fn => NS.gateOpen ? fn() : waiting.push(fn);

  if (!NS.gateOpen) {
    const g = { wrong: 0, lock: null, last: '', used: [], cur: null, locked: false, inerted: [] };
    const gate = document.createElement('div'); gate.id = 'gate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'gate-h');
    gate.innerHTML = `<div class="gate-card"><div class="gate-title retro-only">NAGARSEVA_SECURITY.EXE</div>
      <div class="gate-top"><div class="gate-groot" id="gateGroot"><div class="gate-img" id="gateImg"></div>${CAP}<div class="gate-badge">SECURITY</div></div>
        <div class="gate-civi"><div class="bubble show" id="gateBub"></div><div class="mascot civi-box" id="gateCivi"></div></div></div>
      <h1 id="gate-h">HALT! WHO GOES THERE?</h1>
      <p class="gate-sub">Answer correctly to enter NagarSeva. Groot is on security duty!</p>
      <p id="gateQ" class="gate-q" aria-live="polite"></p><div id="gateA" class="gate-opts" role="group" aria-labelledby="gateQ"></div>
      <p id="gateMsg" class="gate-msg" role="status" aria-live="assertive"></p><p id="gateCount" class="gate-count" aria-live="polite"></p>
      <p class="gate-tries" id="gateTries"></p></div>`;
    document.body.append(gate);
    g.inerted = [...document.body.children].filter(e => e !== gate && e.id !== 'dock' && e.id !== 'era-bar' && e.tagName !== 'SCRIPT'); g.inerted.forEach(e => { e.inert = true; });
    const $g = s => gate.querySelector(s);
    const gMood = (m, anim) => { const box = $g('#gateGroot'); box.dataset.mood = m; $g('#gateImg').innerHTML = NS.grootImg(m); $g('#gateCivi').innerHTML = NS.civiSVG(m === 'SUSPICIOUS' ? 'NEUTRAL' : m === 'WELCOME' ? 'HAPPY' : m);
      if (anim && !reduce) { box.classList.remove('anim-bounce', 'anim-shake', 'anim-fade'); void box.offsetWidth; box.classList.add(m === 'HAPPY' ? 'anim-bounce' : m === 'GUARD' ? 'anim-fade' : 'anim-shake'); } };
    const civiSay = t => { $g('#gateBub').innerHTML = `<b>Civi</b>${t}`; };
    const tries = () => { $g('#gateTries').textContent = `Wrong answers: ${g.wrong} of 3`; };
    function nextQ() {
      if (g.used.length >= GATE_Q.length) g.used = [];                                  // no repeats until every question has been asked
      const pool = GATE_Q.map((_, i) => i).filter(i => !g.used.includes(i)); const i = rnd(pool); g.used.push(i);
      const q = GATE_Q[i]; g.cur = q;
      const opts = [{ t: q.a, ok: true }, ...q.w.map(t => ({ t, ok: false }))].sort(() => Math.random() - .5);   // correct answer stays attached to its option
      $g('#gateQ').textContent = q.q;
      $g('#gateA').innerHTML = opts.map(o => `<button type="button" class="gate-opt" data-ok="${o.ok ? 1 : 0}"></button>`).join('');
      $$('#gateA button', gate).forEach((b, n) => { b.textContent = opts[n].t; b.onclick = () => answer(b); });
      tries(); const f = $g('#gateA button'); if (f && !g.locked) f.focus({ preventScroll: true });
    }
    function answer(btn) {
      if (g.locked || g.lock) return;
      if (btn.dataset.ok === '1') return pass();
      g.wrong++; tries(); let t; do { t = rnd(REJECT); } while (t === g.last && REJECT.length > 1); g.last = t;
      $g('#gateMsg').textContent = t; civiSay(rnd(CIVI_GATE));
      if (g.wrong >= 3) return lockout();
      gMood(g.wrong === 1 ? 'SUSPICIOUS' : 'ANNOYED', true); nextQ();
    }
    function lockout() {
      if (g.lock) return;                                                                // never two intervals at once
      g.locked = true; let s = 15; gMood('ANNOYED', true);
      $$('#gateA button', gate).forEach(b => { b.disabled = true; });
      $g('#gateMsg').textContent = 'SECURITY ALERT! Groot needs a 15-second break from you.';
      const show = () => { $g('#gateCount').textContent = `Try again in ${s} second${s === 1 ? '' : 's'}…`; }; show();
      g.lock = setInterval(() => {
        s--; show();
        if (s <= 0) { clearInterval(g.lock); g.lock = null; g.locked = false; g.wrong = 0; $g('#gateCount').textContent = ''; $g('#gateMsg').textContent = 'Break over. New question!'; gMood('GUARD', true); nextQ(); }
      }, 1000);
    }
    function pass() {
      g.locked = true; $$('#gateA button', gate).forEach(b => { b.disabled = true; });
      $g('#gateMsg').textContent = 'Well, well! You know your NagarSeva. Welcome aboard!'; $g('#gateCount').textContent = '';
      gMood('HAPPY', true); civiSay('We have a winner! 🎉'); try { sessionStorage.setItem(GATE_KEY, '1'); } catch {}
      setTimeout(() => { gMood('WELCOME'); $g('#gateGroot').classList.add('step'); }, reduce ? 0 : 600);        // Groot steps aside
      setTimeout(() => {
        gate.classList.add('leaving');
        setTimeout(() => { gate.remove(); g.inerted.forEach(e => { e.inert = false; }); NS.gateOpen = true;
          setMood('WELCOME', { talk: false, ttl: 4000 }); say('Civi', 'Welcome aboard! 🎉 Groot is off duty.', 4000); say('Groot', 'I am Groot! (Welcome!)', 4000);
          (document.querySelector('[data-brand]') || document.body).focus?.(); waiting.splice(0).forEach(fn => fn()); }, reduce ? 0 : 450);
      }, reduce ? 300 : 2200);
    }
    addEventListener('pagehide', () => { clearInterval(g.lock); g.lock = null; });      // cleanup (the "unmount")
    gMood('GUARD'); civiSay('Groot is on guard duty. Be polite.'); nextQ();
  }
  NS.afterGate(() => NS.takeover.schedule());

  /* ================= Drop 8: Roast My Form ================= */
  const ROAST = {
    required: { roast: ['This field is emptier than a pothole repair promise. Give it something!', '{f}? Blank. Even the potholes have more going on.', 'An empty {f}? Bold. Also, required.'], why: '{f} is required.', fix: 'Type something in {f}.' },
    min: { roast: ['That\'s a little too short to be useful. Give me a bit more!', 'Short and sweet, but crews need details. Expand {f}!', 'Is that all? Even a pothole sign has more words.'], why: '{f} needs at least {n} characters (you typed {len}).', fix: 'Add {d} more character(s).' },
    max: { roast: ['That\'s a novel, not a report. Trim it down!', 'Easy there, Shakespeare. {f} has a limit.', 'Whoa, {f} is running longer than a road repair.'], why: '{f} can have at most {n} characters (you typed {len}).', fix: 'Remove {d} character(s).' },
    email: { roast: ['That\'s not an email, that\'s a cry for help. Try name@example.com.', 'Email? That looks more like a typo with ambitions.'], why: '{f} must look like name@example.com.', fix: 'Use the format name@example.com.' },
    phone: { roast: ['That phone number seems to have lost a few digits. Enter a valid 10-digit number.', 'Phone numbers have 10 digits. Yours is playing hide and seek.'], why: '{f} must be a 10-digit number.', fix: 'Enter exactly 10 digits, e.g. 9876543210.' },
    range: { roast: ['That number is taking things a little too far!', 'Whoa, that number left the building.'], why: '{f} must be between {min} and {max}.', fix: 'Pick a value from {min} to {max}.' },
    past: { roast: ['Time traveller? This date is already in the past!', 'That date has already happened. Try the future.'], why: '{f} cannot be in the past.', fix: 'Choose today or a future date.' },
    filetype: { roast: ['That file type is not on the guest list!', 'I asked for a photo, not a mystery file.'], why: '{f} must be a JPG, PNG, WEBP, GIF, MP4 or WEBM file.', fix: 'Attach a photo or short video instead.' },
    filesize: { roast: ['That file is taking things a little too far!', 'Whoa, that file is heavier than a pothole crater.'], why: '{f} must be {n} MB or smaller (yours is {len} MB).', fix: 'Pick a smaller file or compress it.' },
  };
  const COMPLIMENTS = ['Okay, now THAT is a well-filled form!', 'Look at you, getting everything right!', 'Finally, a form that makes sense. Excellent work!'];
  const lastLine = {};
  const pickNR = (key, arr) => { let t, n = 0; do { t = rnd(arr); } while (t === lastLine[key] && arr.length > 1 && ++n < 8); lastLine[key] = t; return t; };   // never the same line twice in a row
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const R = NS.roast = { errors: new Set(), wired: new WeakSet() };
  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
  function check(rule, el, label) {                                   // returns null if valid, else { roast, why, fix } for the FIRST failed rule
    const isFile = el.type === 'file', v = isFile ? el.files[0] : (el.value || '').trim(); const len = isFile ? 0 : v.length, t = rule.type;
    let bad = false, d = {};
    if (t === 'required') bad = !v;
    else if (t === 'min') { bad = len < rule.n; d = { n: rule.n, len, d: rule.n - len }; }
    else if (t === 'max') { bad = len > rule.n; d = { n: rule.n, len, d: len - rule.n }; }
    else if (t === 'email') bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    else if (t === 'phone') bad = !/^\d{10}$/.test(v.replace(/[\s-]/g, ''));
    else if (t === 'range') { const n = Number(v); bad = Number.isNaN(n) || n < rule.min || n > rule.max; d = { min: rule.min, max: rule.max }; }
    else if (t === 'past') { const dt = new Date(v + 'T00:00:00'), td = new Date(); td.setHours(0, 0, 0, 0); bad = dt < td; }
    else if (t === 'filetype') bad = !ALLOWED.includes(v.type);
    else if (t === 'filesize') { bad = v.size > rule.mb * 1048576; d = { n: rule.mb, len: (v.size / 1048576).toFixed(1) }; }
    if (!bad) return null;
    const P = ROAST[t], vars = { f: label, ...d };
    return { roast: fill(pickNR('roast:' + label + t, P.roast), vars), why: fill(P.why, vars), fix: fill(P.fix, vars) };
  }
  function errEl(item) {
    let e = document.getElementById('err-' + item.el.id);
    if (!e) { e = document.createElement('p'); e.id = 'err-' + item.el.id; e.className = 'fld-err'; e.setAttribute('role', 'alert'); (item.anchor || item.el).after(e); }
    return e;
  }
  function validateOne(item, speak) {
    const empty = item.el.type === 'file' ? !item.el.files[0] : !(item.el.value || '').trim();
    const optional = !item.rules.some(r => r.type === 'required');
    let res = null; if (!(empty && optional)) for (const r of item.rules) { res = check(r, item.el, item.label); if (res) break; }   // rules run in order; first failure wins
    item._res = res; const e = errEl(item), id = item.el.id;
    if (res) {
      e.innerHTML = `<b>${res.roast}</b><br><span>${res.why} ${res.fix}</span>`; e.hidden = false; item.el.setAttribute('aria-invalid', 'true'); item.el.setAttribute('aria-describedby', e.id);
      (item.el.type === 'file' ? item.anchor : item.el)?.classList.add('fld-bad'); R.errors.add(id);
      if (speak) { say('Civi', `${res.roast} ${res.fix}`, 5000); say('Groot', rnd(LINES.Groot.SMUG), 3500); }
    } else { e.hidden = true; e.textContent = ''; item.el.removeAttribute('aria-invalid'); item.el.removeAttribute('aria-describedby'); (item.el.type === 'file' ? item.anchor : item.el)?.classList.remove('fld-bad'); R.errors.delete(id); }
    return !res;
  }
  function mood() {
    if (R.errors.size) setMood('SMUG', { talk: false });                                  // stays SMUG while any error remains
    else { NS.clearMood(); setMood('HAPPY', { talk: false, ttl: 3000 }); }                 // all fixed -> both mascots HAPPY
  }
  R.validateForm = spec => {
    let first = null;
    spec.forEach(item => {
      if (!validateOne(item, false) && !first) first = item;
      if (!R.wired.has(item.el)) { R.wired.add(item.el);                                    // revalidate while editing (wired once, no duplicates)
        item.el.addEventListener(item.el.type === 'file' ? 'change' : 'input', () => { if (!R.touched) return; validateOne(item, true); mood(); });
      }
    });
    R.touched = true; mood();
    if (first) { NS.quietUntil = Date.now() + 6000; say('Civi', `${first._res.roast} ${first._res.fix}`, 6000); say('Groot', rnd(LINES.Groot.SMUG), 4000); first.el.focus?.(); }
    return !first;
  };
  R.success = () => { NS.quietUntil = Date.now() + 6000; R.errors.clear(); R.touched = false; const t = pickNR('compliment', COMPLIMENTS); NS.clearMood(); setMood('HAPPY', { talk: false, ttl: 5000 }); say('Civi', t, 5000); say('Groot', 'I am Groot! (Beautiful form.)', 4000); return t; };
  R.serverError = msg => { NS.quietUntil = Date.now() + 6000; setMood('SAD', { talk: false, ttl: 4500 }); say('Civi', `The server rejected that: ${msg}. Not your fault... probably.`, 5500); say('Groot', 'I am Groot… (Server problems.)', 4000); };

  render(false);
})();
