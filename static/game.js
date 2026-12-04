/* Drop 3: Hire or Fire — Interview Showdown. FOX interviews Groot (NagarSeva). Entertainment only. */
(() => {
  const root = document.getElementById('game-root'); if (!root) return;
  const $ = (s, r = root) => r.querySelector(s), rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  const DIFF = { easy: 15, normal: 10, hard: 7 };
  const DMG = { witty: 25, wittyCombo: 50, safe: 10, cringe: 20, timeout: 15, counter: 20 };
  const Q = [
    { q: 'At FOX we need 14 PDF forms to fix a pothole. Why does NagarSeva let residents report one in 20 seconds?', witty: 'Because potholes don’t wait for fax machines.', safe: 'A fast report with a photo and location helps crews respond sooner.', cringe: 'Honestly? I just wing it and hope a pigeon delivers the ticket.' },
    { q: 'A broken streetlight is hardly an emergency. Why track those at all?', witty: 'Tell that to the guy who just walked into a lamp post.', safe: 'Dark streets are a safety risk, so each streetlight report gets a department and a deadline.', cringe: 'I like the dark. It matches my vibe.' },
    { q: 'Overflowing bins? Let the garbage sort itself out. Why does NagarSeva care?', witty: 'Because “the smell will fix itself” is not an SLA.', safe: 'Bin reports go straight to Sanitation so overflow gets cleared before it spreads.', cringe: 'Garbage is just compost with commitment issues.' },
    { q: 'Why make citizens choose a location and severity for every issue?', witty: 'Because “somewhere in the city, kinda bad” isn’t a work order.', safe: 'Location tells crews where to go and severity tells them what to fix first.', cringe: 'Severity? I rate everything “spicy”.' },
    { q: 'Upvotes? How is a popularity contest supposed to fix roads?', witty: 'One pothole, a hundred voices. Math beats memos.', safe: 'Upvotes show crews which problems affect the most neighbors.', cringe: 'Upvotes are just participation trophies for roads.' },
    { q: 'Duplicate reports at FOX are filed and forgotten. What does NagarSeva do with them?', witty: 'We merge them into one ticket and a louder vote. You should try it.', safe: 'Similar reports merge into one issue so crews don’t chase the same problem twice.', cringe: 'Duplicates? I delete them. All of them. Even the originals.' },
    { q: 'How would a resident ever know their issue is being handled?', witty: 'Unlike your inbox, our status actually changes.', safe: 'Every issue shows its status from Reported to Fixed, with a full timeline.', cringe: 'They can just guess. Guessing builds character.' },
    { q: 'And when the work is done, why trust it was really fixed?', witty: 'Because we have receipts. And a timeline. And Civi.', safe: 'Officers mark issues Fixed, and neighbors can see the whole history.', cringe: 'I trust the vibes. The vibes never lie.' },
  ];
  const COUNTER = { q: 'Counter-question: FOX, how many forms does it take to fix a single streetlight?', a: '…Fourteen. And a stamp. Fine, you made your point.' };
  const FOX = { witty: ['Hah! Okay, that one stung.', 'Clever… annoyingly clever.', 'I almost laughed. Almost.'], safe: ['Boring, but acceptable.', 'Textbook answer. Yawn.', 'Fine. Safe. Corporate.'],
    cringe: ['Did you just say that out loud?', 'Oof. My ears.', 'I’ll pretend I didn’t hear that.'], timeout: ['Silence? Bold interview strategy.', 'Time’s up. Cat got your root?'] };

  let G = null, tw = null, tick = null, paused = false;
  const clear = () => { clearInterval(tw); clearInterval(tick); };

  function setup() {
    clear(); G = null; const rec = get('game', { w: 0, l: 0 }), diff = get('diff', 'normal');
    root.innerHTML = `
    <section class="rounded-xl bg-surface-container border border-primary/40 p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
      <div class="flex flex-col gap-1"><span class="self-start inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-primary-container text-primary font-label text-label-md"><span class="material-symbols-outlined text-[16px]">sports_esports</span>Playable bonus mode</span>
        <h1 class="font-headline text-display-lg-mobile md:text-display-lg">Hire or Fire — Interview Showdown</h1>
        <p class="text-body-md text-on-surface-variant">FOX interviews <strong>Groot</strong>, NagarSeva’s candidate. Civi coaches from the sidelines. Win by wearing FOX’s patience down before Groot’s confidence runs out. Just for fun — not real recruitment.</p></div>
      <div class="flex items-center gap-gutter-md rounded-lg bg-surface-container-low border border-outline px-5 py-3 shrink-0">
        <div class="text-center"><span class="block font-label text-label-md text-on-surface-variant">Wins</span><span class="font-mono text-headline-md text-primary">${rec.w}</span></div>
        <div class="w-px h-8 bg-outline"></div>
        <div class="text-center"><span class="block font-label text-label-md text-on-surface-variant">Losses</span><span class="font-mono text-headline-md text-error">${rec.l}</span></div></div>
    </section>
    <section class="rounded-xl bg-surface-container border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg items-center text-center">
      <div class="flex items-center gap-gutter-lg"><div class="w-24 h-24 rounded-full overflow-hidden border-2 border-primary mascot">${NS.grootImg('HAPPY', 'w-full h-full object-cover')}</div><span class="font-headline text-headline-md">VS</span><div class="w-24 h-24 mascot">${NS.foxSVG('smug')}</div></div>
      <div role="radiogroup" aria-label="Difficulty" class="inline-flex p-1 rounded-md bg-surface-container-low border border-outline gap-1">
        ${Object.entries(DIFF).map(([k, s]) => `<button type="button" role="radio" aria-checked="${k === diff}" data-diff="${k}" class="px-4 py-2 rounded-sm font-label text-label-md ${k === diff ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}">${k[0].toUpperCase() + k.slice(1)} · ${s}s</button>`).join('')}</div>
      <div class="flex flex-wrap justify-center gap-gutter-sm text-label-md">${get('badge', 0) ? '<span class="px-3 py-1 rounded-full bg-primary-container text-primary">🏅 Employee of the Month</span>' : '<span class="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-on-surface-variant">🔒 Win once to unlock the Employee of the Month badge and Civi’s CEO outfit</span>'}${get('ceo', 0) ? '<span class="px-3 py-1 rounded-full bg-primary-container text-primary">👔 Civi CEO outfit unlocked</span>' : ''}</div>
      <button id="gstart" type="button" class="px-8 py-3.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-secondary shadow-[0_0_20px_rgba(183,255,42,0.14)]">Start interview</button>
    </section>`;
    root.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { put('diff', b.dataset.diff); setup(); });
    $('#gstart').onclick = start;
  }

  function start() {
    G = { diff: get('diff', 'normal'), conf: 100, pat: 100, order: shuffle(Q.map((_, i) => i)), qi: 0, streak: 0, wittys: 0, counterUsed: false, left: 0, locked: true, over: false, cur: null };
    root.innerHTML = `
    <section class="rounded-xl bg-surface-container border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-center">
        <div class="rounded-lg bg-surface-container-low border border-outline p-gutter-md flex items-center gap-gutter-md">
          <div id="gg" class="w-16 h-16 rounded-full overflow-hidden border-2 border-primary shrink-0 mascot"></div>
          <div class="flex-1 flex flex-col gap-1.5"><div class="flex justify-between"><span class="font-headline text-title-md">Groot</span><span id="cv" class="font-mono text-mono-sm text-primary"></span></div>
            <span class="text-label-md text-on-surface-variant">Candidate Confidence · <span id="gmood"></span></span>
            <div id="cm" class="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden" role="progressbar" aria-label="Candidate confidence" aria-valuemin="0" aria-valuemax="100"><div id="cb" class="h-full bg-primary transition-all duration-surface-enter"></div></div></div></div>
        <div class="flex flex-col items-center gap-1 py-2"><span class="font-label text-label-md text-on-surface-variant uppercase tracking-wider">Question <span id="gn">1</span> · ${G.diff}</span>
          <div class="px-5 py-2 rounded-full bg-surface-container-high border border-primary/40 flex items-center gap-2"><span class="material-symbols-outlined text-primary text-[20px]">timer</span><span id="gt" class="font-mono text-headline-md">--</span></div>
          <span id="combo" class="text-label-md text-primary h-4"></span></div>
        <div class="rounded-lg bg-surface-container-low border border-outline p-gutter-md flex items-center gap-gutter-md">
          <div id="gf" class="w-16 h-16 shrink-0 mascot"></div>
          <div class="flex-1 flex flex-col gap-1.5"><div class="flex justify-between"><span class="font-headline text-title-md">FOX</span><span id="pv" class="font-mono text-mono-sm text-warning"></span></div>
            <span class="text-label-md text-on-surface-variant">Interviewer Patience</span>
            <div id="pm" class="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden" role="progressbar" aria-label="Interviewer patience" aria-valuemin="0" aria-valuemax="100"><div id="pb" class="h-full bg-warning transition-all duration-surface-enter"></div></div></div></div>
      </div>
      <div class="rounded-xl bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-sm"><span class="font-label text-label-md text-primary">FOX asks:</span>
        <p id="gq" class="font-headline text-headline-md min-h-[3.5rem]" aria-live="polite"></p></div>
      <div id="ga" class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"></div>
      <div class="flex flex-wrap items-center justify-between gap-gutter-sm"><button id="gc" type="button" class="px-4 py-2 rounded-md bg-surface-container-high border border-outline font-label text-label-md disabled:opacity-40 disabled:cursor-not-allowed hover:border-primary"></button>
        <span class="text-label-md text-on-surface-variant">Witty −25 patience · Safe −10 · Cringe −20 confidence · Timeout −15 confidence</span></div>
      <div id="gres" role="status" hidden class="rounded-xl bg-primary-container border border-primary/40 p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div class="flex items-center gap-gutter-md"><div id="gfr" class="w-14 h-14 shrink-0 mascot"></div><p id="grt" class="font-title text-title-lg text-on-primary-container"></p></div>
        <button id="gnext" type="button" class="px-5 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-secondary shrink-0">Next question</button></div>
      <div id="gend" hidden class="rounded-xl border-2 border-primary p-gutter-xl text-center flex flex-col items-center gap-gutter-md bg-surface-container-high">
        <div id="gendfox" class="w-20 h-20 mascot"></div><h2 id="gendh" class="font-headline text-display-lg-mobile md:text-display-lg"></h2><p id="gendp" class="text-body-lg text-on-surface-variant"></p><div id="gendb" class="flex flex-wrap justify-center gap-gutter-sm"></div>
        <button id="grematch" type="button" class="px-6 py-3 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-secondary">Rematch</button></div>
    </section>`;
    $('#gc').onclick = counter; $('#gnext').onclick = ask; $('#grematch').onclick = start;
    meters(); ask();
  }

  function grootMood() { return G.conf > 60 ? 'HAPPY' : G.conf > 30 ? 'NEUTRAL' : 'SCARED'; }   // confident -> nervous -> panicking
  const MOODNAME = { HAPPY: 'confident', NEUTRAL: 'nervous', SCARED: 'panicking' };
  function meters() {
    $('#cb').style.width = G.conf + '%'; $('#pb').style.width = G.pat + '%'; $('#cv').textContent = G.conf + '%'; $('#pv').textContent = G.pat + '%';
    $('#cm').setAttribute('aria-valuenow', G.conf); $('#pm').setAttribute('aria-valuenow', G.pat);
    const gm = grootMood(); $('#gg').innerHTML = NS.grootImg(gm, 'w-full h-full object-cover'); $('#gmood').textContent = MOODNAME[gm];
    $('#gf').innerHTML = NS.foxSVG(G.pat < 30 ? 'surprised' : 'smug');
    $('#combo').textContent = G.streak >= 3 ? '🔥 Combo! Next witty = double damage' : G.streak ? `Witty streak: ${G.streak}` : '';
    const c = $('#gc'); c.disabled = G.counterUsed || G.wittys < 2 || G.locked || G.over;
    c.textContent = G.counterUsed ? 'Counter-Question used' : G.wittys < 2 ? `Counter-Question 🔒 (${G.wittys}/2 witty)` : 'Ask a Counter-Question (−20 patience)';
  }
  const hit = id => { const e = $(id); if (reduce) return; e.classList.remove('meter-hit'); void e.offsetWidth; e.classList.add('meter-hit'); };

  function ask() {
    clear(); $('#gres').hidden = true; if (G.over) return;
    if (G.qi >= G.order.length) { G.order = shuffle(G.order); G.qi = 0; }
    const q = Q[G.order[G.qi++]]; G.cur = q; G.locked = true; G.left = DIFF[G.diff];
    $('#gn').textContent = G.qi; $('#gt').textContent = '--'; $('#gt').classList.remove('text-error');
    const answers = shuffle([['witty', q.witty], ['safe', q.safe], ['cringe', q.cringe]]);        // order randomised, each effect stays with its answer
    const tag = { witty: ['Witty', 'bg-primary-container text-primary'], safe: ['Safe', 'bg-info-container text-on-info-container'], cringe: ['Cringe', 'bg-error-container text-on-error-container'] };
    $('#ga').innerHTML = answers.map(([k, t]) => `<button type="button" data-k="${k}" disabled class="rounded-xl bg-surface-container-high border border-outline ${k === 'cringe' ? 'hover:border-error' : 'hover:border-primary'} p-gutter-lg text-left flex flex-col gap-2 transition-colors disabled:opacity-60"><span class="self-start px-2.5 py-0.5 rounded-full font-label text-label-md ${tag[k][1]}">${tag[k][0]}</span><span class="font-title text-title-md">“${esc(t)}”</span></button>`).join('');
    $('#ga').querySelectorAll('[data-k]').forEach(b => b.onclick = () => answer(b.dataset.k));
    meters(); typewrite(q.q, () => { G.locked = false; $('#ga').querySelectorAll('button').forEach(b => b.disabled = false); meters(); startTimer(); });
  }
  function typewrite(text, cb) {
    const el = $('#gq'); if (reduce) { el.textContent = '“' + text + '”'; return cb(); }
    el.textContent = ''; let i = 0; clearInterval(tw);
    tw = setInterval(() => { el.textContent = '“' + text.slice(0, ++i) + (i < text.length ? '' : '”'); if (i >= text.length) { clearInterval(tw); cb(); } }, 22);
  }
  function startTimer() {
    clearInterval(tick); const show = () => { $('#gt').textContent = '00:' + String(Math.max(G.left, 0)).padStart(2, '0'); $('#gt').classList.toggle('text-error', G.left <= 3); }; show();
    tick = setInterval(() => { if (paused) return; G.left--; show(); if (G.left <= 0) answer('timeout'); }, 1000);
  }

  function answer(kind) {
    if (G.locked || G.over) return; G.locked = true; clear();
    $('#ga').querySelectorAll('button').forEach(b => b.disabled = true);
    let line = rnd(FOX[kind]);
    if (kind === 'witty') {
      const dmg = G.streak >= 3 ? DMG.wittyCombo : DMG.witty; if (G.streak >= 3) { line += ' (COMBO! Double damage!)'; G.streak = 0; } else G.streak++;
      G.pat = Math.max(0, G.pat - dmg); G.wittys++; hit('#pm');
    } else if (kind === 'safe') { G.pat = Math.max(0, G.pat - DMG.safe); G.streak = 0; hit('#pm'); }
    else { G.conf = Math.max(0, G.conf - (kind === 'cringe' ? DMG.cringe : DMG.timeout)); G.streak = 0; hit('#cm'); }
    meters(); $('#grt').textContent = line; $('#gfr').innerHTML = NS.foxSVG(kind === 'witty' ? 'surprised' : 'smug'); $('#gres').hidden = false;
    if (!check()) $('#gnext').focus({ preventScroll: true });
  }
  function counter() {
    if (G.counterUsed || G.wittys < 2 || G.locked || G.over) return;
    G.counterUsed = true; G.locked = true; paused = true; clearInterval(tw);                                   // pauses the timer
    G.pat = Math.max(0, G.pat - DMG.counter); hit('#pm'); meters();
    $('#gres').hidden = false; $('#gfr').innerHTML = NS.foxSVG('surprised'); $('#grt').textContent = COUNTER.q + '  FOX: “' + COUNTER.a + '”';
    $('#ga').querySelectorAll('button').forEach(b => b.disabled = true);
    if (check()) return;
    $('#gnext').textContent = 'Back to the question'; $('#gnext').onclick = () => { $('#gres').hidden = true; paused = false; G.locked = false; $('#ga').querySelectorAll('button').forEach(b => b.disabled = false); $('#gnext').textContent = 'Next question'; $('#gnext').onclick = ask; meters(); };
  }

  function check() {
    const won = G.pat <= 0, lost = G.conf <= 0; if (!won && !lost) return false;
    G.over = true; clear(); paused = false; const rec = get('game', { w: 0, l: 0 }); won ? rec.w++ : rec.l++; put('game', rec);
    $('#gres').hidden = true; $('#ga').innerHTML = ''; $('#gend').hidden = false;
    $('#gendh').textContent = won ? 'YOU’RE HIRED!' : 'We’ll get back to you…'; $('#gendh').className = 'font-headline text-display-lg-mobile md:text-display-lg ' + (won ? 'text-primary' : 'text-error');
    $('#gendp').textContent = won ? 'FOX is out of patience and out of objections. Groot starts Monday!' : 'FOX checks the clock and slides your CV into the shredder.';
    $('#gendfox').innerHTML = NS.foxSVG(won ? 'surprised' : 'smug');
    $('#gendb').innerHTML = won ? '<span class="px-3 py-1 rounded-full bg-primary-container text-primary">🏅 Employee of the Month</span><span class="px-3 py-1 rounded-full bg-primary-container text-primary">👔 Civi CEO outfit unlocked</span>' : '';
    if (won) { put('badge', 1); put('ceo', '1'); try { localStorage.setItem('ceo', '1'); } catch {} NS.render(true); NS.say('Civi', 'CEO Civi reporting for duty! 👔', 4000); }
    NS.setMood(won ? 'HAPPY' : 'SAD', { ttl: 5000 }); $('#grematch').focus({ preventScroll: true }); return true;
  }

  // Leaving the game page pauses the clock; coming back resumes it. Era changes never touch game state.
  const sync = () => { paused = !!G && !G.over && location.hash !== '#/game' ? true : false; };
  addEventListener('hashchange', sync);
  NS.game = { reset: setup };
  setup();
})();
