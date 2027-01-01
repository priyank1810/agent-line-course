/* Routing, progress, quizzes and the project runner. */
{
const main = document.getElementById('main'), KEY = 'agent-line';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let state = { quiz: {}, exam: {}, project: {}, code: {}, steps: {}, deep: {}, name: '' };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

const lessonDone = l => (state.quiz[l.id] || 0) >= 2, examDone = id => (state.exam[id] || 0) >= 4, projDone = id => !!state.project[id];
const ALL = LESSONS.length + LEVELS.length + PROJECTS.length + 1;
const doneCount = () => LESSONS.filter(lessonDone).length + LEVELS.filter(l => examDone(l.id)).length + PROJECTS.filter(p => projDone(p.id)).length + (projDone('capstone') ? 1 : 0);
/* The route through the course, in order */
const ROUTE = LEVELS.flatMap(v => [
  ...LESSONS.filter(l => l.level === v.id).flatMap(l => [
    { hash: 'lesson-' + l.id, title: l.short, kind: l.mins + ' min', done: () => lessonDone(l), level: v.id },
    ...PROJECTS.filter(p => p.after === l.id).map(p => ({ hash: 'project-' + p.id, title: p.title, kind: 'Project', done: () => projDone(p.id), level: v.id }))]),
  { hash: 'exam-' + v.id, title: 'Checkpoint', kind: 'Assessment', done: () => examDone(v.id), level: v.id }
]).concat({ hash: 'project-capstone', title: 'Capstone agent', kind: 'Project', done: () => projDone('capstone'), level: 'advanced' });
const nextStop = () => ROUTE.find(r => !r.done()) || ROUTE[0];

const stops = v => `<ol class="line">${ROUTE.filter(r => r.level === v).map(r => `<li class="${r.done() ? 'done' : ''}${r === nextStop() ? ' next' : ''} ${r.kind === 'Project' ? 'proj' : r.kind === 'Assessment' ? 'exam' : ''}"><a href="#${r.hash}"><i aria-hidden="true"></i><b>${r.title}</b><small>${r.done() ? 'Done' : r.kind}</small></a></li>`).join('')}</ol>`;

/* ---------- pages ---------- */
const home = () => {
  const n = nextStop(), d = doneCount();
  main.innerHTML = `<section class="hero band"><div class="wrap"><div class="pitch"><h1 tabindex="-1">Learn agentic AI by running it</h1>
    <p>Eighteen short lessons from first principles to production. Each has a simulator, a video and a quiz, and an in-depth chapter with labs behind it. You also build four small projects.</p>
    <p class="row"><a class="btn inv" href="#${n.hash}">${d ? 'Continue: ' + n.title : 'Start the first lesson'}</a><a class="btn ghost" href="#deep">Browse the in-depth chapters</a></p></div>
    <div class="panel" id="hero-sim"></div></div></section>${course(true)}`;
  return SIMS.agent(document.getElementById('hero-sim'));
};
const course = inner => {
  const d = doneCount(), html = `<section class="band" id="map"><div class="wrap"><div class="head">${inner ? '<h2>The course line</h2>' : '<h1 tabindex="-1">The course line</h1>'}<p>${d} of ${ALL} stops complete. Take them in order, or jump to what you need.</p></div>
    ${LEVELS.map(v => `<div class="level"><div><h3>${v.name}</h3><p>${v.blurb}</p></div>${stops(v.id)}</div>`).join('')}</div></section>`;
  if (inner) return html; main.innerHTML = html;
};
const videoCard = ([id, title, by, len], primary) => `<div class="video${primary ? '' : ' slim'}" data-v="${id}"><div><b>${title}</b><span>${by}, ${len}</span></div><p class="row">${canEmbed && primary ? '<button type="button" class="btn inv" data-play>Play video</button>' : ''}<a class="btn ghost" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Watch on YouTube</a></p></div>`;
/* YouTube refuses to play inside file:// pages and sandboxed frames, so those get the link only */
const canEmbed = /^https?:$/.test(location.protocol) && self === top;
const mins = s => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
/* One part of a detailed series, inside its section of the chapter */
const clip = ([id, n, name]) => { const x = typeof EXPLAINERS !== 'undefined' && EXPLAINERS[id]; if (!x) return '';
  return `<div class="part" id="clip-${id}" tabindex="-1"><h3>Watch part ${n}: ${name}</h3><video class="explainer" controls playsinline preload="none" poster="video/${id}.jpg" aria-label="Part ${n}: ${name}"><source src="video/${id}.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="video/${id}.vtt"></video>
    <p class="small">${mins(x.secs)}</p><details><summary>Read the transcript</summary>${x.text.map(t => `<p>${t}</p>`).join('')}</details></div>`; };
const series = (l, clips) => { const c = clips.filter(q => typeof EXPLAINERS !== 'undefined' && EXPLAINERS[q[0]]).sort((a, b) => a[1] - b[1]); if (!c.length) return '';
  return `<section class="series"><h2>${l.short} in detail: ${c.length} videos</h2><p>Each part has a worked example, common mistakes and a question for you, and most show the code. In total ${Math.round(c.reduce((s, q) => s + EXPLAINERS[q[0]].secs, 0) / 60)} minutes.</p><ol>${c.map(([id, , name]) => `<li><a href="#deep-${l.id}" data-jump="clip-${id}">${name}</a> <span>${mins(EXPLAINERS[id].secs)}</span></li>`).join('')}</ol></section>`; };
const explainer = (id, name) => { const x = typeof EXPLAINERS !== 'undefined' && EXPLAINERS[id]; if (!x) return '';
  return `<section><h2>Watch the story</h2><video class="explainer" controls playsinline preload="metadata" poster="video/${id}.jpg" aria-label="Explainer: ${name}"><source src="video/${id}.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="video/${id}.vtt"></video>
    <p class="small">${mins(x.secs)}, made for this course with a computer voice. The words also appear on screen.</p>
    <details><summary>Read the transcript</summary>${x.text.map(t => `<p>${t}</p>`).join('')}</details></section>`; };
const codeBlock = ([title, src]) => `<figure class="code"><figcaption><b>${title}</b><button type="button" class="btn quiet" data-copy>Copy</button></figcaption><pre tabindex="0"><code>${esc(src)}</code></pre></figure>`;
const pager = hash => { const i = ROUTE.findIndex(r => r.hash === hash), a = ROUTE[i - 1], b = ROUTE[i + 1];
  return `<nav class="pager" aria-label="Previous and next">${a ? `<a href="#${a.hash}"><small>Previous</small>${a.title}</a>` : '<span></span>'}${b ? `<a href="#${b.hash}"><small>Next</small>${b.title}</a>` : '<a href="#progress"><small>Next</small>Your progress</a>'}</nav>`; };
const rail = hash => `<aside class="rail" aria-label="Course contents">${LEVELS.map(v => { const s = ROUTE.filter(r => r.level === v.id); return `<b>${v.name} <small>${s.filter(r => r.done()).length} of ${s.length}</small></b><div class="stops">${s.map(r => `<a href="#${r.hash}" class="${r.kind === 'Project' ? 'proj' : r.kind === 'Assessment' ? 'exam' : ''}${r.done() ? ' done' : ''}" ${r.hash === hash ? 'aria-current="page"' : ''}>${r.title}</a>`).join('')}</div>`; }).join('')}</aside>`;
const shell = (hash, title, sub, body) => { main.innerHTML = `<header class="band title"><div class="wrap"><h1 tabindex="-1">${title}</h1><p>${sub}</p></div></header><div class="band"><div class="wrap split">${rail(hash)}<article>${body}${pager(hash)}</article></div></div>`; };

/* ---------- in-depth chapters ---------- */
const DEEPS = Object.fromEntries(LESSONS.map(l => [l.id, readDeep(DEEP[l.id])]));
const about = l => { const d = DEEPS[l.id], n = d.labs.length; return `${d.heads.length} sections${n ? `, ${n} lab${n > 1 ? 's' : ''}` : ''}, about ${d.words.toLocaleString('en-US')} words`; };
const deepCall = l => `<a class="deeper" href="#deep-${l.id}"><span><b>In depth: ${l.short}</b>${about(l)}</span><span class="btn">Open the chapter</span></a>`;
const stopLinks = (l, d) => d.heads.map((h, j) => `<a href="#deep-${l.id}" data-jump="part-${j}"${h.startsWith('Case study') ? ' class="proj"' : ''}>${h}</a>`).join('') + `<a href="#deep-${l.id}" data-jump="quiz" class="exam">Test yourself</a>`;
/* Scrolls only the sidebar, so that the current stop stays in sight */
const keepInView = a => { const r = a?.closest('.rail'); if (!r || !r.offsetParent) return; const y = a.getBoundingClientRect().top - r.getBoundingClientRect().top; if (y < 50 || y > r.clientHeight - 70) r.scrollTop += y - r.clientHeight / 2; };
const deep = l => {
  const d = DEEPS[l.id], i = LESSONS.indexOf(l), a = LESSONS[i - 1], b = LESSONS[i + 1];
  main.innerHTML = `<header class="band title"><div class="wrap"><h1 tabindex="-1">${l.short} in depth</h1><p>${DEEP[l.id].trim().split('\n')[0]}</p></div></header><div class="band"><div class="wrap split">
    <aside class="rail" aria-label="In this chapter"><div class="where"><b>In this chapter</b><small data-at></small><i class="track" aria-hidden="true"><i></i></i><div class="seg" role="group" aria-label="Reading length"><button type="button" data-read="full" aria-pressed="true">Full</button><button type="button" data-read="quick" aria-pressed="false">Quick read</button></div></div><div class="stops">${stopLinks(l, d)}</div>
      <details class="switch"><summary>All chapters</summary>${LEVELS.map(v => `<b>${v.name}</b>${LESSONS.filter(x => x.level === v.id).map(x => `<a href="#deep-${x.id}"${x === l ? ' aria-current="page"' : ''}>${x.short}${(state.deep[x.id] || 0) >= DEEPS[x.id].quiz.length - 1 ? ' <small>passed</small>' : ''}</a>`).join('')}`).join('')}</details></aside>
    <article class="deep"><details class="toc"><summary><span data-at></span> <b data-name></b></summary><div class="stops">${stopLinks(l, d)}</div></details><div class="guide"><h2>How to read this chapter</h2><p>Each colour has one job. Short on time? The quick read shows only the simple words, route diagrams, mistakes and points to remember.</p>
    <ul class="legend">${[['simple', 'In simple words'], ['key', 'Remember'], ['example', 'Worked example'], ['life', 'In real life'], ['dig', 'Go deeper'], ['watch', 'Common mistake, true story'], ['try', 'Try it yourself']].map(([k, t]) => `<li class="${k}">${t}</li>`).join('')}</ul>
    <div class="seg" role="group" aria-label="Reading length"><button type="button" data-read="full" aria-pressed="true">Full chapter</button><button type="button" data-read="quick" aria-pressed="false">Quick read</button></div></div><p class="small">${about(l)}. New to this topic? <a href="#lesson-${l.id}">Take the short lesson first</a>. The people, companies and numbers under “In real life” and “Worked example” are made up for teaching. Each “True story” really happened, and its source is at the end.</p>
    ${explainer('deep-' + l.id, l.short + ' in depth')}${series(l, d.clips)}${d.html.replace(/^<p>.*?<\/p>/, '').replace(/<!--clip (\S+)-->/g, (_, id) => clip(d.clips.find(c => c[0] === id)))}<section id="quiz" tabindex="-1"></section>
    <section><h2>Sources and further reading</h2><ul>${d.src.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul></section>
    <nav class="pager" aria-label="Previous and next">${a ? `<a href="#deep-${a.id}"><small>Previous chapter</small>${a.short}</a>` : '<span></span>'}${b ? `<a href="#deep-${b.id}"><small>Next chapter</small>${b.short}</a>` : '<a href="#deep"><small>Back to</small>All chapters</a>'}</nav></article></div></div>`;
  quiz(document.getElementById('quiz'), 'Test yourself', d.quiz, d.quiz.length - 1, state.deep, l.id, 'pass this chapter');
  const stops = d.labs.map(([n, arg], j) => LABS[n](main.querySelector(`[data-lab="${j}"]`), arg)).filter(f => typeof f === 'function'); 
  /* The rail shows which section is on screen */
  const lists = [...main.querySelectorAll('.stops')].map(x => [...x.children]), parts = lists[0].map(a => document.getElementById(a.dataset.jump)); let was;
  const spy = () => { const at = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .35); if (at === was) return; was = at;
    lists.forEach(links => links.forEach((a, j) => { a.classList.toggle('done', j < at); j === at ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); }));
    main.querySelectorAll('[data-at]').forEach(e => e.textContent = at < 0 ? `${parts.length} stops` : `Stop ${at + 1} of ${parts.length}`); main.querySelector('[data-name]').textContent = at < 0 ? 'In this chapter' : lists[0][at].textContent;
    main.querySelector('.track i').style.width = `${(at + 1) / parts.length * 100}%`; keepInView(lists[0][at]); };
  addEventListener('scroll', spy, { passive: true }); spy();
  return () => { removeEventListener('scroll', spy); stops.forEach(f => f()); };
};
const reading = mode => {
  /* Keep the reader in the same section when the page gets shorter or longer */
  const here = [...main.querySelectorAll('.deep > section[id]')].findLast(p => p.getBoundingClientRect().top < innerHeight * .35);
  main.querySelector('.deep').classList.toggle('quick', mode === 'quick'); if (here) here.scrollIntoView();
  main.querySelectorAll('[data-read]').forEach(b => b.setAttribute('aria-pressed', b.dataset.read === mode)); };
const deepIndex = () => { main.innerHTML = `<section class="band"><div class="wrap"><div class="head"><h1 tabindex="-1">In depth</h1><p>One full chapter for each lesson, with a story video, tables, code, sources and interactive labs. They do not count towards the course line.</p></div>${LEVELS.map(v => `<div class="level"><h2>${v.name}</h2><div class="shelf">${LESSONS.filter(l => l.level === v.id).map(l => `<a href="#deep-${l.id}"><h3>${l.short}</h3><p>${DEEP[l.id].trim().split('\n')[0]}</p><small>${about(l)}${state.deep[l.id] === undefined ? '' : `. Best score ${state.deep[l.id]} of ${DEEPS[l.id].quiz.length}`}</small></a>`).join('')}</div></div>`).join('')}</div></section>`; };

const lesson = l => {
  const [first, ...rest] = l.body, sec = ([h, b]) => `<section><h2>${h}</h2>${b}</section>`;
  shell('lesson-' + l.id, l.title, `${LEVELS.find(v => v.id === l.level).name}, about ${l.mins} minutes. By the end you can: ${l.goal[0].toLowerCase() + l.goal.slice(1)}`,
    `${deepCall(l)}${explainer(l.id, l.title)}<section><h2>Hear it from an expert</h2>${videoCard(l.video, true)}${l.more ? `<p class="small">Want to go deeper?</p>${videoCard(l.more)}` : ''}</section>${sec(first)}<section class="sim"><h2>${l.simTitle}</h2><p>${l.simIntro}</p><div class="panel" id="sim"></div>${l.simNote ? `<p class="small">${l.simNote}</p>` : ''}</section>
    ${rest.map(sec).join('')}${l.code ? codeBlock(l.code) : ''}
    <section><h2>Remember</h2><ul class="keep">${l.takeaways.map(t => `<li>${t}</li>`).join('')}</ul></section>
    <section id="quiz"></section>${deepCall(l)}`);
  quiz(document.getElementById('quiz'), 'Check your understanding', l.quiz, 2, state.quiz, l.id);
  return SIMS[l.id](document.getElementById('sim'));
};
const exam = v => { shell('exam-' + v.id, v.name + ' checkpoint', 'Five scenario questions. Get four right to pass. You can retake it as often as you like.', '<section id="quiz"></section>');
  quiz(document.getElementById('quiz'), 'Assessment', EXAMS[v.id], 4, state.exam, v.id); };

function quiz(el, title, qs, need, store, id, goal = 'complete this stop') {
  const set = qs.map(([q, opts, why]) => ({ q, why, right: opts[0], opts: shuffle(opts) })), best = store[id];
  el.innerHTML = `<h2>${title}</h2><p>${best === undefined ? `Get ${need} of ${qs.length} right to ${goal}.` : `Your best score is ${best} of ${qs.length}.`}</p><form class="quiz">${set.map((s, i) => `<fieldset><legend>${s.q}</legend>${s.opts.map((o, j) => `<label for="q${i}-${j}"><input type="radio" id="q${i}-${j}" name="q${i}" value="${j}"><span>${o}</span></label>`).join('')}<p class="why" hidden></p></fieldset>`).join('')}
    <div class="row"><button class="btn">Check answers</button></div><p class="result" role="status"></p></form>`;
  const form = el.querySelector('form'), out = el.querySelector('.result');
  form.onsubmit = e => { e.preventDefault();
    const picks = set.map((s, i) => form.elements['q' + i].value), miss = picks.findIndex(p => p === '');
    if (miss >= 0) { out.textContent = 'Answer every question first.'; form.querySelectorAll('fieldset')[miss].querySelector('input').focus(); return; }
    let score = 0;
    form.querySelectorAll('fieldset').forEach((f, i) => { const s = set[i], ok = s.opts[picks[i]] === s.right; score += ok;
      f.querySelectorAll('label').forEach((l, j) => { const r = s.opts[j] === s.right; l.classList.toggle('right', r); l.classList.toggle('wrong', !r && j == picks[i]); l.querySelector('input').disabled = true; });
      const w = f.querySelector('.why'); w.hidden = false; w.innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${s.why}`; });
    store[id] = Math.max(store[id] || 0, score); save(); refresh();
    out.innerHTML = `<b>${score} of ${qs.length}.</b> ${score >= need ? goal === 'complete this stop' ? 'Stop complete.' : 'Chapter passed.' : `You need ${need}. Read the notes above, then try again.`}`;
    const b = form.querySelector('.row .btn'); b.type = 'button'; b.textContent = 'Try again';
    b.onclick = ev => { ev.preventDefault(); quiz(el, title, qs, need, store, id, goal); el.querySelector('input').focus(); };
  };
}

/* ---------- projects ---------- */
const runTests = (code, tests) => new Promise(res => {
  const src = `${code}
;(async()=>{const out=[];let list;try{list=${tests}}catch(e){postMessage({error:e.message});return}
for(const [name,fn] of list){try{await fn((ok,msg)=>{if(!ok)throw new Error(msg)});out.push([name,true])}catch(e){out.push([name,false,String(e&&e.message||e)])}}
postMessage({out})})();`;
  let url, w, t; const end = r => { clearTimeout(t); w && w.terminate(); URL.revokeObjectURL(url); res(r); };
  try { url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); w = new Worker(url); } catch (e) { return end({ error: 'This browser blocked the code runner: ' + e.message }); }
  w.onmessage = e => end(e.data); w.onerror = e => { e.preventDefault(); end({ error: (e.message || 'Your code could not start') + (e.lineno ? ` (line ${e.lineno})` : '') }); };
  t = setTimeout(() => end({ error: 'Stopped after 4 seconds. Is there an endless loop?' }), 4000);
});
const project = p => {
  shell('project-' + p.id, p.title, `${p.intro} About ${p.mins} minutes.`, `${explainer('project-' + p.id, p.title)}<section><h2>What to build</h2><ol class="steps">${p.steps.map(s => `<li>${s}</li>`).join('')}</ol></section>
    <section><h2>Your code</h2><p class="small">JavaScript, running in your browser. Your work is saved on this device. Press Escape, then Tab, to leave the editor.</p>
    <textarea id="editor" class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code editor"></textarea>
    <div class="row"><button type="button" class="btn" id="run">Run the tests</button><button type="button" class="btn quiet" id="reset">Restore starter code</button></div>
    <ul class="tests" id="tests" role="status"><li>${projDone(p.id) ? 'You have already passed this project.' : 'No tests run yet.'}</li></ul>
    <details><summary>Show one solution</summary>${codeBlock(['A working version', p.solution])}</details></section>`);
  const ed = document.getElementById('editor'), list = document.getElementById('tests'), run = document.getElementById('run'), reset = document.getElementById('reset');
  ed.value = state.code[p.id] ?? p.starter; let free = false, undo = null;
  const keep = () => { state.code[p.id] = ed.value; save(); };
  ed.oninput = () => { undo = null; reset.textContent = 'Restore starter code'; keep(); };
  ed.onkeydown = e => { if (e.key === 'Escape') { free = true; return; }
    if (e.key === 'Tab' && !e.shiftKey && !free) { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); keep(); } if (e.key !== 'Tab') free = false; };
  reset.onclick = () => { if (undo !== null) { ed.value = undo; undo = null; reset.textContent = 'Restore starter code'; } else { undo = ed.value; ed.value = p.starter; reset.textContent = 'Undo restore'; } keep(); };
  run.onclick = async () => { run.disabled = true; list.innerHTML = '<li>Running…</li>'; const r = await runTests(ed.value, p.tests); run.disabled = false;
    if (r.error) { list.innerHTML = `<li class="no"><b>Could not run</b>${esc(r.error)}</li>`; return; }
    const ok = r.out.filter(x => x[1]).length;
    list.innerHTML = r.out.map(([n, y, m]) => `<li class="${y ? 'ok' : 'no'}"><b>${y ? 'Pass' : 'Fail'}</b>${esc(n)}${m ? `<small>${esc(m)}</small>` : ''}</li>`).join('') + `<li class="sum">${ok} of ${r.out.length} tests passed.${ok === r.out.length ? ' Project complete.' : ''}</li>`;
    if (ok === r.out.length) { state.project[p.id] = true; save(); refresh(); } };
};
const capstone = () => {
  const steps = ['Copy <b>agent.py</b> into a new folder, and add a <code>notes</code> folder with a few <code>.txt</code> or <code>.md</code> files about a subject you know.',
    'Run <code>python3 agent.py --demo "refund policy"</code>. This uses a scripted model, so it is free and needs no key.',
    'Install the SDK with <code>pip install anthropic</code> (Python 3.10 or later), then sign in with <code>ant auth login</code> or set <code>ANTHROPIC_API_KEY</code>. API use is billed to your account.',
    'Ask a real question: <code>python3 agent.py "What do my notes say about refunds?"</code>',
    'Extend it: add one new tool of your own, with a clear description and useful errors.',
    'Write five test questions with known answers. Run each three times and record how many pass.'], got = state.steps.capstone ||= {};
  shell('project-capstone', 'Capstone: a notes research agent', 'A real agent on your own computer. It searches your notes, answers with sources, and asks before it writes a file. About 2 hours.',
    `${explainer('project-capstone', 'Notes research agent')}<section><h2>Your checklist</h2><p>Tick each step as you go. Ticking all six completes the course line.</p><div class="checks">${steps.map((s, i) => `<label for="cap${i}"><input type="checkbox" id="cap${i}" ${got[i] ? 'checked' : ''}><span>${s}</span></label>`).join('')}</div></section>
    <section><h2>How it fits together</h2><ul><li><b>Three tools:</b> <code>search_notes</code>, <code>read_note</code> and <code>save_summary</code>.</li><li><b>A loop</b> with a step limit, and errors returned to the model.</li><li><b>A permission gate:</b> saving asks you first.</li><li><b>A boundary in code:</b> the agent cannot read or write outside its own folders.</li></ul></section>
    ${codeBlock(['agent.py', CAPSTONE])}`);
  main.querySelectorAll('.checks input').forEach((c, i) => c.onchange = () => { got[i] = c.checked; state.project.capstone = steps.every((_, j) => got[j]); save(); refresh(); });
};
const projects = () => { main.innerHTML = `<section class="band"><div class="wrap"><div class="head"><h1 tabindex="-1">Projects</h1><p>Three run in your browser with automatic tests. The capstone runs on your computer with a real model.</p></div><div class="cards">${[...PROJECTS, { id: 'capstone', title: 'Capstone: a notes research agent', level: 'advanced', mins: 120, intro: 'Build a Python agent that searches your own notes, cites its sources and asks before it saves.' }].map(p => `<a href="#project-${p.id}"><small>${LEVELS.find(v => v.id === p.level).name}, ${p.mins} min</small><h2>${p.title}</h2><p>${p.intro}</p><b>${projDone(p.id) ? 'Completed' : state.code[p.id] ? 'Continue' : 'Start'}</b></a>`).join('')}</div></div></section>`; };

const progress = () => {
  const d = doneCount(), full = d === ALL, n = nextStop();
  main.innerHTML = `<section class="band"><div class="wrap"><div class="head"><h1 tabindex="-1">Your progress</h1><p>Saved in this browser only. Clearing your browser data removes it.</p></div>
    <div class="ticket"><div><p>${full ? 'Course completed by' : 'Learner'}</p><input id="learner" aria-label="Your name" placeholder="Your name" maxlength="40"><p>${full ? 'All eighteen lessons, three assessments and four projects. This is a personal record, not an accredited certificate.' : `Next stop: <a href="#${n.hash}">${n.title}</a>`}</p></div><div class="big"><b>${d}</b><span>of ${ALL} stops</span></div></div>
    <table><thead><tr><th>Level</th><th>Lessons</th><th>Checkpoint</th><th>Projects</th></tr></thead><tbody>${LEVELS.map(v => { const L = LESSONS.filter(l => l.level === v.id), P = [...PROJECTS.filter(p => p.level === v.id).map(p => p.id), ...(v.id === 'advanced' ? ['capstone'] : [])];
      return `<tr><td>${v.name}</td><td>${L.filter(lessonDone).length} of ${L.length}</td><td>${state.exam[v.id] === undefined ? 'Not taken' : state.exam[v.id] + ' of 5'}</td><td>${P.filter(projDone).length} of ${P.length}</td></tr>`; }).join('')}</tbody></table>
    <div class="row"><button type="button" class="btn quiet" id="wipe">Reset all progress</button><span id="wipe-note" role="status"></span></div></div></section>`;
  const name = document.getElementById('learner'), w = document.getElementById('wipe'); name.value = state.name; name.oninput = () => { state.name = name.value; save(); };
  let sure = false; w.onclick = () => { if (!sure) { sure = true; w.textContent = 'Yes, erase everything'; document.getElementById('wipe-note').textContent = 'This also erases your saved code, and cannot be undone.'; return; }
    state = { quiz: {}, exam: {}, project: {}, code: {}, steps: {}, deep: {}, name: '' }; save(); refresh(); progress(); };
};

/* ---------- shared ---------- */
const refresh = () => { const d = doneCount(); document.getElementById('meter').innerHTML = `<i style="width:${d / ALL * 100}%"></i>`; document.getElementById('count').textContent = `${d}/${ALL}`;
  const at = location.hash.slice(1); document.querySelectorAll('.rail a:not([data-jump])').forEach(a => a.classList.toggle('done', !!ROUTE.find(r => '#' + r.hash === a.getAttribute('href'))?.done()));
  document.querySelectorAll('.top nav a').forEach(a => { const h = a.getAttribute('href').slice(1), on = h === at || (h === 'course' && /^(lesson|exam)-/.test(at)) || (h === 'deep' && at.startsWith('deep-')) || (h === 'projects' && at.startsWith('project-')); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); };
main.addEventListener('click', async e => {
  const c = e.target.closest('[data-copy]'), p = e.target.closest('[data-play]');
  const j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); const t = document.getElementById(j.dataset.jump); if (!t.offsetParent && t.closest('.quick')) reading('full'); j.closest('.toc')?.removeAttribute('open'); t.scrollIntoView(); t.focus({ preventScroll: true }); }
  const r = e.target.closest('[data-read]'); if (r) reading(r.dataset.read);
  if (c) { try { await navigator.clipboard.writeText(c.closest('figure').querySelector('code').textContent); c.textContent = 'Copied'; } catch { c.textContent = 'Select and copy'; } setTimeout(() => c.textContent = 'Copy', 1800); }
  if (p) { const v = p.closest('.video'), f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.v}?autoplay=1`; f.title = v.querySelector('b').textContent; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; v.before(f); p.remove(); }
});
let stop, first = true;
const route = () => {
  const h = location.hash.slice(1), [kind, id] = h.split('-'); if (stop) stop(); stop = null;
  const l = kind === 'lesson' && LESSONS.find(x => x.id === id), v = kind === 'exam' && LEVELS.find(x => x.id === id), p = kind === 'project' && PROJECTS.find(x => x.id === id), z = kind === 'deep' && LESSONS.find(x => x.id === id);
  stop = l ? lesson(l) : z ? deep(z) : h === 'deep' ? deepIndex() : v ? exam(v) : p ? project(p) : h === 'project-capstone' ? capstone() : h === 'projects' ? projects() : h === 'progress' ? progress() : h === 'course' ? course() : home();
  if (typeof stop !== 'function') stop = null;
  refresh(); if (!first) { scrollTo(0, 0); main.querySelector('h1').focus({ preventScroll: true }); } first = false;
  keepInView(main.querySelector('.rail .stops [aria-current]'));
};
addEventListener('hashchange', route); route();
}
