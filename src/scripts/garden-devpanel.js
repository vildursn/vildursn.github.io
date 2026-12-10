const KEY = 'garden-devpanel-collapsed';
const q = new URLSearchParams(location.search);

const groups = [
  ['Season', 'season', [['auto', null], ['spring'], ['summer'], ['autumn'], ['winter']]],
  ['Weather', 'weather', [['live', null], ['none'], ['sun'], ['rain'], ['snow'], ['fog'], ['petals']]],
  ['Time', 'time', [['live', null], ...['06:00', '09:00', '12:00', '15:00', '18:00', '21:00', '00:00'].map((t) => [t])]],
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
const btn = (label, key, value, active) => {
  const b = el('button', { type: 'button', textContent: label });
  b.setAttribute('aria-pressed', String(active));
  b.addEventListener('click', () => set({ [key]: value }));
  return b;
};
const row = (label, kids) => el('div', { className: 'dp-row' }, [el('span', { textContent: label }), ...kids]);

const root = el('aside', { id: 'garden-devpanel' });
root.setAttribute('aria-label', 'Garden dev panel');
const body = el('div', { className: 'dp-body' });
const head = el('button', { type: 'button', className: 'dp-head', textContent: 'dev' });
head.setAttribute('aria-controls', 'dp-body');
body.id = 'dp-body';

for (const [label, key, opts] of groups) {
  const cur = q.get(key);
  body.append(row(label, opts.map(([name, v = name]) => btn(name, key, v, v === null ? cur === null : cur === v))));
}

const timeIn = el('input', { type: 'time', value: /^\d\d:\d\d$/.test(q.get('time') || '') ? q.get('time') : '' });
timeIn.setAttribute('aria-label', 'Custom time');
timeIn.addEventListener('change', () => timeIn.value && set({ time: timeIn.value }));
body.lastChild.append(timeIn);

const dates = [['polar night', '2026-12-21'], ['midnight sun', '2026-06-21']];
body.append(
  row('Date', [
    btn('live', 'date', null, q.get('date') === null),
    ...dates.map(([n, d]) => btn(n, 'date', d, q.get('date') === d)),
  ]),
  row('Demo', [btn(q.get('demo') === '1' ? 'on' : 'off', 'demo', q.get('demo') === '1' ? null : '1', q.get('demo') === '1')]),
);

const apply = (c) => {
  root.classList.toggle('collapsed', c);
  head.setAttribute('aria-expanded', String(!c));
};
const stored = localStorage.getItem(KEY);
apply(stored === null ? innerWidth < 700 : stored === '1');
head.addEventListener('click', () => {
  const c = !root.classList.contains('collapsed');
  localStorage.setItem(KEY, c ? '1' : '0');
  apply(c);
});

root.append(head, body);
document.head.append(
  el('style', {
    textContent: `
#garden-devpanel{position:fixed;right:8px;bottom:8px;z-index:9999;max-width:calc(100vw - 16px);background:rgba(20,20,20,.72);color:#eee;font:11px/1.3 ui-monospace,monospace;border-radius:6px;padding:6px;backdrop-filter:blur(4px)}
#garden-devpanel button,#garden-devpanel input{font:inherit;color:inherit;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);border-radius:3px;padding:1px 5px;cursor:pointer}
#garden-devpanel button[aria-pressed=true]{background:#e8c25a;color:#111;border-color:#e8c25a}
#garden-devpanel button:focus-visible,#garden-devpanel input:focus-visible{outline:2px solid #fff;outline-offset:1px}
#garden-devpanel .dp-head{border:0;background:none;font-weight:700;padding:0 2px}
#garden-devpanel .dp-row{display:flex;flex-wrap:wrap;gap:3px;align-items:center;margin-top:4px}
#garden-devpanel .dp-row>span{width:50px;opacity:.7}
#garden-devpanel.collapsed .dp-body{display:none}`,
  }),
);
document.body.append(root);
