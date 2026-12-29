// DownRiverEDU TPT listing filler. Run on a TPT new or edit listing page.
// Loaded by the bookmarklet; reads <slug>/listing.json and the images from this repo.
(async () => {
  const REPO = 'https://raw.githubusercontent.com/tqwilliamsoniV/tpt-images/main/';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const log = [];
  const note = (ok, msg) => log.push((ok ? 'OK   ' : 'CHECK') + '  ' + msg);
  const setVal = (el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const opts = () => [...document.querySelectorAll('[role=option]')];
  const findOpt = t => opts().find(o => o.innerText.trim().toLowerCase() === t.toLowerCase());

  let slug = window.TPT_SLUG || prompt('Product folder name (for example impromptu-speech-unit):');
  if (!slug) return;
  slug = slug.trim();
  let d;
  try {
    const r = await fetch(REPO + slug + '/listing.json?t=' + Date.now());
    if (!r.ok) throw new Error(r.status);
    d = await r.json();
  } catch (e) { alert('Could not load ' + slug + '/listing.json (' + e.message + ')'); return; }

  // Title
  const title = document.querySelector('[name="data[Item][name]"]');
  if (title) { setVal(title, d.title); note(title.value === d.title, 'Title'); }

  // Description (Lexical editor: paste HTML)
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const parts = [];
  // Blocks are split on any run of blank lines, and a short line on its own with no end punctuation counts as a heading,
  // so extra blank lines in listing.json can't leave a heading unbolded or the spacing off.
  const isHead = l => l.length <= 70 && !/^(- |\d+[.)] )/.test(l) && !/: /.test(l) && !/[.!:;,)]$/.test(l);
  const blks = d.description.replace(/\r/g, '').trim().split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).filter(L => L.length);
  // Bullets separated by blank lines are one list
  for (let k = blks.length - 1; k > 0; k--) {
    if (blks[k].every(l => l.startsWith('- ')) && blks[k - 1].every(l => l.startsWith('- '))) blks[k - 1].push(...blks.splice(k, 1)[0]);
  }
  for (const L of blks) {
    let i = 0;
    if (L.length === 1 && isHead(L[0])) { parts.push('<p><b>' + esc(L[0]) + '</b></p>'); continue; }
    if (L.length > 1 && !L[0].startsWith('- ')) { parts.push('<p><b>' + esc(L[0]) + '</b></p>'); i = 1; }
    const rest = L.slice(i);
    if (rest.every(l => l.startsWith('- '))) parts.push('<ul>' + rest.map(l => '<li>' + esc(l.slice(2)) + '</li>').join('') + '</ul>');
    else rest.forEach(l => parts.push('<p>' + esc(l) + '</p>'));
  }
  const findEd = () => document.querySelector('[contenteditable=true][aria-label=Description]') || document.querySelector('[contenteditable=true]');
  let ed = findEd();
  // The editor can load a few seconds after the page does
  for (let t = 0; t < 40 && !ed; t++) { await sleep(300); ed = findEd(); if (ed) await sleep(500); }
  if (ed) {
    ed.focus(); getSelection().selectAllChildren(ed);
    // Give the editor time to see the selection, then paste over it. Deleting right away left the old text below the new.
    await sleep(400);
    const dt = new DataTransfer();
    dt.setData('text/html', parts.join('<p><br></p>')); dt.setData('text/plain', d.description);
    ed.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    await sleep(300);
    note(ed.innerText.length > 100, 'Description');
    // Check the layout: every heading bold, and a blank paragraph between every two parts
    const kids = [...ed.children], txt = c => c.innerText.trim();
    const heads = parts.filter(p => p.startsWith('<p><b>')).length;
    const bold = kids.filter(c => { const b = c.querySelector('strong,b'); return b && txt(c) && txt(b) === txt(c); }).length;
    const tight = kids.some((c, k) => k && txt(c) && txt(kids[k - 1]));
    const loose = kids.some((c, k) => k && !txt(c) && !txt(kids[k - 1]));
    note(bold === heads && !tight && !loose, 'Description layout: ' + bold + ' of ' + heads + ' headings bold, spacing ' + (tight || loose ? 'off' : 'even'));
  } else note(false, 'Description box not found');

  // Price
  const price = document.getElementById('item-price') || document.querySelector('[name="data[Item][price]"]');
  if (price && d.price) { setVal(price, d.price); note(price.value === d.price, 'Price ' + d.price); }
  // Free resource: TPT has its own checkbox for it
  if (d.price && Number(d.price) === 0) {
    const free = document.querySelector('[name="data[Item][free]"][type=checkbox]');
    if (free && !free.checked) { free.click(); await sleep(200); }
    note(!!free && free.checked, 'Free Resource is checked');
  }

  // Text-only draft for a listing that already exists: leave images, tags and status alone (price changes only if listing.json has one)
  if (d.textOnly) {
    if (ed) note(ed.innerText.length < d.description.length * 1.3, 'Old description is gone (not left below the draft)');
    if (window.TPT_NO_ALERT) { window.TPT_LOG = log; return; }
    alert('TPT filler (text and price only): ' + d.title + '\n\n' + log.join('\n') +
      '\n\nLook it over, then Submit.' + (d.handChecklist ? '\n\n' + d.handChecklist : ''));
    return;
  }

  // Tax code (dropdown)
  if (d.taxCode) {
    const tog = document.getElementById('taxCode-toggle-button');
    if (tog && !tog.innerText.includes(d.taxCode)) {
      tog.click(); await sleep(300);
      const o = [...document.querySelectorAll('#taxCode-menu [role=option]')].find(x => x.innerText.trim() === d.taxCode);
      if (o) o.click();
      await sleep(200);
    }
    note(tog && tog.innerText.includes(d.taxCode), 'Tax code');
  }

  // Single-choice dropdowns: tax code style (Downshift)
  const pick = async (key, value, label) => {
    if (!value) return;
    const tog = document.getElementById(key + '-toggle-button');
    if (!tog) { note(false, label + ' dropdown not found'); return; }
    if (tog.innerText.trim() !== value) {
      tog.click(); await sleep(300);
      const o = [...document.querySelectorAll('#' + key + '-menu [role=option]')].find(x => x.innerText.trim() === value);
      if (o) o.click(); else document.body.click();
      await sleep(200);
    }
    note(tog.innerText.trim() === value, label + ': ' + value);
  };
  await pick('teachingDuration', d.teachingDuration, 'Teaching duration');
  await pick('answerKey', d.answerKey, 'Answer key');

  // Grades (up to 4)
  for (const g of d.grades || []) {
    const b = document.querySelector(`button[role=checkbox][aria-label="${g}"]`);
    if (!b) { note(false, 'Grade not found: ' + g); continue; }
    if (b.getAttribute('aria-checked') !== 'true') { b.click(); await sleep(120); }
    note(b.getAttribute('aria-checked') === 'true', 'Grade ' + g);
  }

  // Multi-select boxes: subjects, tags, formats, custom category
  const multi = async (id, values, label) => {
    const inp = document.getElementById(id);
    if (!inp) { note(false, label + ' box not found'); return; }
    for (const v of values || []) {
      const box = inp.closest('[class*="Select__control"]') || inp.parentElement;
      if (box && box.innerText.split('\n').map(s => s.trim()).includes(v)) { note(true, label + ': ' + v + ' (already there)'); continue; }
      inp.focus(); setVal(inp, v); await sleep(500);
      const o = findOpt(v);
      if (o) { o.click(); await sleep(250); note(true, label + ': ' + v); }
      else note(false, label + ': no option called "' + v + '"');
      setVal(inp, '');
    }
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    inp.blur();
  };
  await multi('subject-areas', d.subjects, 'Subject');
  await multi('tags', d.tags, 'Tag');
  await multi('formats', d.formats, 'Format');
  await multi('custom-categories', d.categories, 'Category');

  // Page count
  const pc = document.querySelector('[placeholder="Total pages or slides"]');
  if (pc && d.pages) { setVal(pc, String(d.pages)); note(pc.value === String(d.pages), 'Pages ' + d.pages); }

  // Images: cover, thumbs, preview
  const thumbRadio = document.querySelector('input[name="data[Item][generate_thumbnail]"][value="2"]');
  if (thumbRadio && !thumbRadio.checked) { thumbRadio.click(); await sleep(800); }
  const files = [['ItemDigitalPreview', 'preview.pdf', 'application/pdf'], ['ItemDigitalThumb1', 'cover.png', 'image/png'],
    ['ItemDigitalThumb2', 'thumb-2.png', 'image/png'], ['ItemDigitalThumb3', 'thumb-3.png', 'image/png'], ['ItemDigitalThumb4', 'thumb-4.png', 'image/png']];
  for (const [id, f, type] of files) {
    const inp = document.getElementById(id);
    const key = id.replace('ItemDigital', '').toLowerCase();
    const flag = () => document.querySelector(`[name="data[ItemsProperty][${key}_uploaded]"]`);
    if (!inp) { note(false, f + ': upload slot not found'); continue; }
    const del = inp.parentElement.querySelector('.delete-btn');
    if (flag()?.value === '1' && del) { del.click(); await sleep(600); }
    try {
      const r = await fetch(REPO + slug + '/' + f + '?t=' + Date.now());
      if (!r.ok) { note(false, f + ': not in the repo'); continue; }
      const b = await r.blob();
      const dt = new DataTransfer(); dt.items.add(new File([b], f, { type }));
      inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
      let ok = false;
      for (let j = 0; j < 60; j++) { await sleep(500); if (flag()?.value === '1') { ok = true; break; } }
      note(ok, f);
    } catch (e) { note(false, f + ': ' + e.message); }
  }

  // Common Core standards: d.ccss is a list of codes such as "W.9-10.1" (grades 9-10 and 11-12)
  if (d.ccss && d.ccss.length) {
    const open = [...document.querySelectorAll('button')].find(b => /Select CCSS/i.test(b.innerText));
    if (!open) note(false, 'CCSS button not found');
    else {
      open.click(); await sleep(1500);
      const strands = { RI: 'Reading: Informational Text', RL: 'Reading: Literature', W: 'Writing', SL: 'Speaking & Listening', L: 'Language' };
      const has = t => [...document.querySelectorAll('select')].find(s => [...s.options].some(o => o.text.trim() === t));
      const choose = (s, t) => {
        const o = [...s.options].find(x => x.text.trim() === t);
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, o.value);
        s.dispatchEvent(new Event('change', { bubbles: true }));
      };
      let last = '';
      for (const c of d.ccss) {
        const [st, band] = c.split('.'), g = band.split('-')[0];
        try {
          if (last !== g + st) { choose(has('Kindergarten'), g); await sleep(400); choose(has('Language'), strands[st]); await sleep(1300); last = g + st; }
          const find = () => [...document.querySelectorAll('label,span,p,div,strong')].find(x => !x.children.length && x.offsetParent && x.innerText.trim() === c);
          let e = find(), box = null;
          for (let t = 0; t < 20 && !e; t++) {
            if (t === 8) { choose(has('Kindergarten'), g); await sleep(400); choose(has('Language'), strands[st]); }
            await sleep(300); e = find();
          }
          for (let i = 0; i < 6 && e && !box; i++) { box = e.querySelector('[role=checkbox],input[type=checkbox]'); e = e.parentElement; }
          const on = () => box && (box.checked === true || box.getAttribute('aria-checked') === 'true');
          if (box && !on()) { box.click(); await sleep(200); }
          note(on(), 'CCSS ' + c);
        } catch (e) { note(false, 'CCSS ' + c + ': ' + e.message); }
      }
      const done = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Done' && b.offsetParent);
      if (done) done.click();
      await sleep(500);
    }
  }

  // Keep it a draft. The box is a button with role=checkbox, so read aria-checked.
  const active = document.getElementById('makeProductActive') || document.querySelector('[name="data[Item][status_user]"][type=checkbox]');
  const isOn = () => active.getAttribute('aria-checked') === 'true' || active.checked === true;
  if (active && isOn() && d.keepDraft !== false) { active.click(); await sleep(400); }
  if (d.keepDraft !== false) note(active && !isOn(), 'Make Listing Active is unchecked (draft)');

  if (window.TPT_NO_ALERT) { window.TPT_LOG = log; return; }
  alert('TPT filler: ' + d.title + '\n\n' + log.join('\n') +
    '\n\nStill yours: drag in the product file, look it over, then Submit.');
})();
