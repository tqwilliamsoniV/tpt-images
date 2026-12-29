// Helpers for a filled TPT listing page. Load after tools/fill.js, then call:
//   setStd(['W.9-10.1','RL.11-12.1'])  ticks Common Core codes, presses Done. Progress is in window.STD.
//   addOpt('tags','Lessons')           adds a tag or subject the filler missed.
//   dsc()                              outline of the description: ** = bold, _ = blank line, UL3 = list of 3.
(() => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const S = { W: 'Writing', RL: 'Reading: Literature', RI: 'Reading: Informational Text', SL: 'Speaking & Listening', L: 'Language' };
  const dlg = () => document.querySelector('[role=dialog]');
  const pick = (el, t) => {
    const o = [...el.options].find(o => o.text === t);
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, o.value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  window.setStd = async codes => {
    window.STD = [];
    if (!dlg()) { [...document.querySelectorAll('a,button')].find(x => /CCSS/.test(x.innerText)).click(); await s(2000); }
    let last = '';
    for (const c of codes) {
      const [p, g] = c.split('.');
      if (g + p !== last) {
        pick(dlg().querySelectorAll('select')[0], g.split('-')[0]); await s(900);
        pick(dlg().querySelectorAll('select')[1], S[p]); await s(1300);
        last = g + p;
      }
      const e = [...dlg().querySelectorAll('*')].find(x => x.children.length === 0 && x.textContent.trim().toLowerCase() === c.toLowerCase());
      if (!e) { STD.push('MISSING ' + c); continue; }
      let n = e, cb;
      while (n && !(cb = n.querySelector('input[type=checkbox],[role=checkbox]'))) n = n.parentElement;
      const on = () => cb.checked || cb.getAttribute('aria-checked') === 'true';
      if (!on()) cb.click();
      await s(300); STD.push(c + ' ' + on());
    }
    [...dlg().querySelectorAll('button')].find(b => b.innerText.trim() === 'Done').click();
    STD.push('END');
  };
  window.addOpt = async (id, v) => {
    const i = document.getElementById(id);
    const set = x => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, x); i.dispatchEvent(new Event('input', { bubbles: true })); };
    for (let k = 0; k < 4; k++) {
      i.focus(); set(v); await s(1200);
      const o = [...document.querySelectorAll('[role=option]')].find(o => o.innerText.trim() === v && o.getAttribute('aria-disabled') !== 'true');
      if (o) { o.click(); await s(400); set(''); i.blur(); return 'added ' + v; }
      set(''); await s(300);
    }
    return 'missing ' + v;
  };
  window.dsc = () => {
    const e = document.querySelector('[contenteditable=true][aria-label=Description]') || document.querySelector('[contenteditable=true]');
    return [...e.children].map(c => c.tagName === 'UL' ? 'UL' + c.children.length : c.innerText.trim() ? (c.querySelector('strong,b') || /bold/i.test(c.innerHTML) ? '**' : '') + c.innerText.trim().slice(0, 30) : '_').join(' | ');
  };
})();
