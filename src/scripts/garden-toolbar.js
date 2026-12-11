const KEY = 'garden-toolbar-collapsed';
const PARAMS = ['season', 'weather', 'time', 'date', 'lite', 'demo'];
const q = new URLSearchParams(location.search);

const hours = Array.from({ length: 12 }, (_, i) => String(i * 2).padStart(2, '0') + ':00');
const tl = { '06:00': 'dawn 06:00', '12:00': 'noon 12:00', '18:00': 'dusk 18:00' };
const selects = [
  ['Season', 'season', [['auto', null], ['spring'], ['summer'], ['autumn'], ['winter']]],
  ['Weather', 'weather', [['live', null], ['clear', 'none'], ['sunny', 'sun'], ['rain'], ['snow'], ['fog'], ['petals']]],
  ['Time', 'time', [['live', null], ...hours.map((t) => [tl[t] || t, t]), ['night 23:00', '23:00']]],
  ['Date', 'date', [['live', null], ['polar night 21 Dec', '2026-12-21'], ['midnight sun 21 Jun', '2026-06-21'], ['spring equinox 20 Mar', '2026-03-20'], ['autumn equinox 23 Sep', '2026-09-23'], ['pick date…', '__pick']]],
  ['Quality', 'lite', [['auto', null], ['full', '0'], ['lite', '1'], ['static', '2']]],
  ['Demo', 'demo', [['off', null], ['on', '1']]],
];

function set(changes) {
  const u = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(changes)) v == null ? u.delete(k) : u.set(k, v);
  location.search = u.toString();
}
const el = (tag, props = {}, kids = []) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const bar = el('div', { id: 'garden-toolbar' });
bar.setAttribute('role', 'toolbar');
bar.setAttribute('aria-label', 'Garden dev toolbar');
const inner = el('div', { className: 'gt-inner' });

const branch = typeof __GARDEN_BRANCH__ === 'string' ? __GARDEN_BRANCH__ : '';
inner.append(el('span', { className: 'gt-branch', textContent: `⎇ ${branch || '?'} :${location.port || 80}`, title: 'git branch and dev server port' }));

for (const [label, key, opts] of selects) {
  const cur = q.get(key);
  const sel = el('select', { id: `gt-${key}` });
  const list = opts.slice();
  const known = list.some(([, v = list[0][0]]) => v === cur);
  if (cur !== null && !known && !(key === 'date' && /^\d{4}-\d\d-\d\d$/.test(cur))) list.splice(1, 0, [`custom: ${cur}`, cur]);
  const isDateCustom = key === 'date' && cur !== null && !opts.some(([, v]) => v === cur);
  for (const [name, v = name] of list) {
    const o = el('option', { textContent: name, value: v === null ? '' : v });
    o.selected = isDateCustom ? v === '__pick' : (v === null ? cur === null : v === cur);
    sel.append(o);
  }
  sel.addEventListener('change', () => {
    if (sel.value === '__pick') {
      const d = document.getElementById('gt-datepick');
      d.hidden = false;
      d.focus();
      d.showPicker?.();
      return;
    }
    set({ [key]: sel.value || null });
  });
  inner.append(el('label', {}, [el('span', { textContent: label }), sel]));
  if (key === 'date') {
    const d = el('input', { type: 'date', id: 'gt-datepick', hidden: !isDateCustom, value: isDateCustom ? cur : '' });
    d.setAttribute('aria-label', 'Custom date');
    d.addEventListener('change', () => d.value && set({ date: d.value }));
    inner.append(d);
  }
}

const reset = el('button', { type: 'button', className: 'gt-reset', textContent: 'reset', title: 'Clear all overrides' });
reset.disabled = !PARAMS.some((k) => q.has(k));
reset.addEventListener('click', () => set(Object.fromEntries(PARAMS.map((k) => [k, null]))));
const hide = el('button', { type: 'button', className: 'gt-hide', textContent: '▲', title: 'Hide toolbar' });
hide.setAttribute('aria-label', 'Hide toolbar');
inner.append(reset, hide);

const tab = el('button', { type: 'button', id: 'garden-toolbar-tab', textContent: '▼ dev', title: 'Show dev toolbar' });
tab.setAttribute('aria-label', 'Show dev toolbar');

const apply = (c) => {
  bar.hidden = c;
  tab.hidden = !c;
  tab.setAttribute('aria-expanded', String(!c));
  hide.setAttribute('aria-expanded', String(!c));
};
let stored = null;
try { stored = localStorage.getItem(KEY); } catch (e) {}
apply(stored === null ? innerWidth < 700 : stored === '1');
const toggle = (c) => {
  try { localStorage.setItem(KEY, c ? '1' : '0'); } catch (e) {}
  apply(c);
  (c ? tab : hide).focus();
};
hide.addEventListener('click', () => toggle(true));
tab.addEventListener('click', () => toggle(false));

bar.append(inner);
document.head.append(
  el('style', {
    textContent: `
html{scroll-padding-top:34px}
#garden-toolbar{position:sticky;top:0;z-index:99999;height:34px;box-sizing:border-box;background:rgba(18,18,22,.82);color:#eee;font:11px/1 ui-monospace,monospace;backdrop-filter:blur(8px);border-bottom:1px solid rgba(255,255,255,.12);color-scheme:dark}
#garden-toolbar[hidden],#garden-toolbar-tab[hidden]{display:none}
#garden-toolbar .gt-inner{display:flex;align-items:center;gap:10px;height:100%;padding:0 10px;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
#garden-toolbar .gt-inner::-webkit-scrollbar{display:none}
#garden-toolbar .gt-branch{font-weight:700;color:#e8c25a;flex:none}
#garden-toolbar label{display:flex;align-items:center;gap:4px;flex:none}
#garden-toolbar label span{opacity:.65}
#garden-toolbar select,#garden-toolbar input,#garden-toolbar button{font:inherit;color:inherit;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);border-radius:4px;padding:3px 5px;height:22px;box-sizing:border-box;cursor:pointer;flex:none}
#garden-toolbar select option{background:#1c1c22;color:#eee}
#garden-toolbar .gt-reset:disabled{opacity:.4;cursor:default}
#garden-toolbar .gt-hide{margin-left:auto;padding:3px 8px}
#garden-toolbar :focus-visible,#garden-toolbar-tab:focus-visible{outline:2px solid #fff;outline-offset:1px}
#garden-toolbar-tab{position:fixed;top:0;right:8px;z-index:99999;font:11px/1 ui-monospace,monospace;color:#eee;background:rgba(18,18,22,.82);border:1px solid rgba(255,255,255,.2);border-top:0;border-radius:0 0 6px 6px;padding:4px 8px;cursor:pointer;backdrop-filter:blur(8px)}`,
  }),
);
document.body.prepend(bar, tab);
