/* Turns the text of an in-depth chapter (js/deep/*.js) into HTML. The format is described in js/deep/foundations.js. */
const readDeep = src => {
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const inline = s => s.split(/~([^~]+)~/).map((t, i) => i % 2 ? `<code>${esc(t)}</code>` : esc(t).replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')).join('');
  /* Running text: a bold opening is a label, any other bold is an important idea and gets the marker pen */
  const GOOD = /^(Good for|Good servers|What helps|Defence|Use both|Trust results)/, BAD = /^(Breaks when|Common bugs|A common mistake|Another one|Warning signs|Smells|Safety|Beware|When the check itself fails)/;
  const prose = (s, item) => { const m = s.match(/^\*\*(.+?)\*\*/), label = m && (item || (m[1].length < 48 && /[:.?]$/.test(m[1])));
    const rest = inline(label ? s.slice(m[0].length) : s).replace(/<b>/g, '<mark>').replace(/<\/b>/g, '</mark>');
    return label ? `<b class="lead${GOOD.test(m[1]) ? ' good' : BAD.test(m[1]) ? ' bad' : ''}">${inline(m[1])}</b>${rest}` : rest; };
  const NOTE = { simple: 'In simple words', watch: 'Common mistake', key: 'Remember' };
  const cells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => inline(c.trim())), parts = (l, n) => l.slice(n).split(' | ').map(s => s.trim());
  const lines = src.trim().split('\n'), out = { heads: [], labs: [], clips: [], quiz: [], src: [], codes: 0, boxes: {}, notes: {}, html: '' }; let h = '', open = false, i = 0;
  const run = test => { const r = []; while (i < lines.length && test.test(lines[i])) r.push(lines[i++]); return r; };
  const BOX = { life: 'In real life', example: 'Worked example', true: 'True story', try: 'Try it yourself', dig: 'Go deeper' }; let shut = '';
  while (i < lines.length) { const l = lines[i];
    if (!l.trim()) i++;
    else if (l === ':::') { if (!shut) throw new Error('Box closed twice, line ' + i); h += shut; shut = ''; i++; }
    else if (l === ':::answer') { if (shut !== '</aside>') throw new Error('Answer outside a box, line ' + i); h += '<details><summary>Show the answer</summary>'; shut = '</details></aside>'; i++; }
    else if (l.startsWith(':::')) { const [, kind, title] = l.match(/^:::(\w+) (.+)$/) || []; if (shut || !BOX[kind]) throw new Error('Bad box: ' + l); h += `<aside class="box ${kind}"><p class="tag">${BOX[kind]}</p><h3>${inline(title)}</h3>`; shut = '</aside>'; out.boxes[kind] = (out.boxes[kind] || 0) + 1; i++; }
    else if (shut && /^(## |@)/.test(l)) throw new Error('Open box before: ' + l);
    else if (l.startsWith('~~~')) { const title = l.slice(3) || 'Example', code = []; i++; while (i < lines.length && !lines[i].startsWith('~~~')) code.push(lines[i++]); if (i >= lines.length) throw new Error('Open code block: ' + title); i++; out.codes++;
      h += `<figure class="code"><figcaption><b>${inline(title)}</b><button type="button" class="btn quiet" data-copy>Copy</button></figcaption><pre tabindex="0"><code>${esc(code.join('\n'))}</code></pre></figure>`; }
    else if (l.startsWith('### ')) { h += `<h3>${inline(l.slice(4))}</h3>`; i++; }
    else if (l.startsWith('## ')) { h += `${open ? '</section>' : ''}<section id="part-${out.heads.length}" tabindex="-1"><h2>${inline(l.slice(3))}</h2>`; open = true; out.heads.push(inline(l.slice(3))); i++; }
    else if (/^@(simple|watch|key) /.test(l)) { const kind = l.slice(1, l.indexOf(' ')); h += `<div class="note ${kind}"><p class="tag">${NOTE[kind]}</p><p>${inline(l.slice(kind.length + 2))}</p></div>`; out.notes[kind] = (out.notes[kind] || 0) + 1; i++; }
    else if (l.startsWith('@flow ')) { const [path, cap] = parts(l, 6); h += `<figure class="route"><ol>${path.split(' > ').map(x => `<li${x[0] === '*' ? ' class="on"' : ''}><span>${inline(x.replace(/^\*/, ''))}</span></li>`).join('')}</ol>${cap ? `<figcaption>${inline(cap)}</figcaption>` : ''}</figure>`; i++; }
    else if (l.startsWith('@lab ')) { const [what, title, intro] = parts(l, 5), [name, arg] = what.split(' '); h += `<div class="panel lab"><h3>${inline(title)}</h3><p>${inline(intro)}</p><div data-lab="${out.labs.length}"></div></div>`; out.labs.push([name, arg]); i++; }
    else if (l.startsWith('@clip ')) { const [what, title] = parts(l, 6), [id, n] = what.split(' '); out.clips.push([id, +n, title]); h += `<!--clip ${id}-->`; i++; }
    else if (l.startsWith('@q ')) { const [q, ...r] = parts(l, 3).map(inline); out.quiz.push([q, r.slice(0, 4), r[4]]); i++; }
    else if (l.startsWith('@src ')) { out.src.push(parts(l, 5)); i++; }
    else if (l.startsWith('|')) { const [head, ...rows] = run(/^\|/).map(cells); h += `<div class="scroll" tabindex="0"><table${head.length > 2 ? ' class="broad"' : ''}><thead><tr>${head.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, j) => j ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`; if (rows.some(r => r.length !== head.length)) throw new Error('Uneven table: ' + l); }
    else if (/^- /.test(l)) h += `<ul>${run(/^- /).map(x => `<li>${prose(x.slice(2), true)}</li>`).join('')}</ul>`;
    else if (/^\d+\. /.test(l)) h += `<ol>${run(/^\d+\. /).map(x => `<li>${prose(x.replace(/^\d+\. /, ''), true)}</li>`).join('')}</ol>`;
    else { h += `<p${/^\*\*Learn from it:/.test(l) ? ' class="learn"' : ''}>${prose(l)}</p>`; i++; } }
  if (shut) throw new Error('Open box at the end');
  out.html = h + (open ? '</section>' : ''); out.words = Math.round(src.split(/\s+/).length / 100) * 100; return out;
};
if (typeof module !== 'undefined') module.exports = readDeep;
