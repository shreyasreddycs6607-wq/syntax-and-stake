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
  NS.grootImg = (mood = 'HAPPY', cls = '') => `<img class="g ${cls}" data-mood="${mood}" src="/static/img/groot_${GROOT[mood]}.webp" alt="Groot, ${mood.toLowerCase()}">`;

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
    const now = Date.now(); if (!force && now - lastAt < 2000) return;            // cooldown: one comment per 2 s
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
<div class="tk-cage" role="region" aria-label="Groot is trapped in a cage"><div class="cage-stage"><img src="/static/img/groot_scared.webp" alt="Groot, scared, trapped in a cage"></div><p class="whisper">“Psst... help! I think there's a little leaf hiding somewhere on this page. Can you find it?”</p><button type="button" class="rescue-kb" id="tkKb">Rescue Groot (keyboard alternative)</button></div>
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
  
  render(false);
})();
