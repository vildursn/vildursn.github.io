const KEY = 'garden-toolbar-collapsed';
const DEV = import.meta.env.DEV;
const PARAMS = ['season', 'weather', 'time', 'date', ...(DEV ? ['lite', 'demo'] : [])];
const q = new URLSearchParams(location.search);

const LIVE = 'Live (Tromsø)';
const hours = Array.from({ length: 12 }, (_, i) => String(i * 2).padStart(2, '0') + ':00');
const named = [['Dawn', '06:00'], ['Morning', '09:00'], ['Noon', '12:00'], ['Afternoon', '15:00'], ['Dusk', '18:00'], ['Evening', '21:00'], ['Night', '23:00']];
const selects = [
  ['🍂', 'Season', 'season', 'Pick a season', [[LIVE, null], ['Spring', 'spring'], ['Summer', 'summer'], ['Autumn', 'autumn'], ['Winter', 'winter']]],
  ['🌦', 'Weather', 'weather', 'Pick the weather', [[LIVE, null], ['Clear', 'none'], ['Sunny', 'sun'], ['Rain', 'rain'], ['Snow', 'snow'], ['Fog', 'fog'], ['Petals', 'petals']]],
  ['🌗', 'Time of day', 'time', 'Pick a time of day', [[LIVE, null], ...named, ['Exact hour', hours.filter((h) => !named.some(([, t]) => t === h)).map((h) => [h, h])]]],
  ['📅', 'Date', 'date', 'Jump to a special day of the year', [[LIVE, null], ['Polar night', '2026-12-21'], ['Midnight sun', '2026-06-21'], ['Spring equinox', '2026-03-20'], ['Autumn equinox', '2026-09-23'], ['Pick a date…', '__pick']]],
];
if (DEV) {
  selects.push(
    ['⚙', 'Quality', 'lite', 'Render quality', [['auto', null], ['full', '0'], ['lite', '1'], ['static', '2']]],
    ['🧪', 'Demo', 'demo', 'Sample content', [['off', null], ['on', '1']]],
  );
}

const WEATHER = { spring: ['none', 'sun', 'rain', 'fog', 'petals'], summer: ['none', 'sun', 'rain', 'fog'], autumn: ['none', 'rain', 'fog', 'petals'], winter: ['none', 'snow', 'fog'] };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function surprise() {
  const season = pick(Object.keys(WEATHER));
  const time = pick([...named.map(([, t]) => t), ...hours]);
  const h = +time.slice(0, 2);
  const weather = pick(WEATHER[season].filter((w) => w !== 'sun' || (h >= 8 && h <= 17)));
  set({ season, weather, time, date: null });
}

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
bar.setAttribute('aria-label', DEV ? 'Garden dev toolbar' : 'Explore the garden');
const inner = el('div', { className: 'gt-inner' });

inner.append(el('span', { className: 'gt-title', textContent: '✦ Explore the garden' }));
if (DEV) {
  const branch = typeof __GARDEN_BRANCH__ === 'string' ? __GARDEN_BRANCH__ : '';
  inner.append(el('span', { className: 'gt-branch', textContent: `⎇ ${branch || '?'} :${location.port || 80}`, title: 'git branch and dev server port' }));
}

for (const [icon, label, key, tip, opts] of selects) {
  const cur = q.get(key);
  const flat = opts.flatMap(([, v]) => (Array.isArray(v) ? v.map(([, x]) => x) : [v]));
  const isDateCustom = key === 'date' && cur !== null && !flat.includes(cur);
  const sel = el('select', { id: `gt-${key}`, title: tip });
  sel.setAttribute('aria-label', label);
  const add = (parent, [name, v]) => {
    const o = el('option', { textContent: name, value: v ?? '' });
    o.selected = isDateCustom ? v === '__pick' : (v === null ? cur === null : v === cur);
    parent.append(o);
  };
  for (const opt of opts) {
    if (Array.isArray(opt[1])) {
      const g = el('optgroup', { label: opt[0] });
      opt[1].forEach((o) => add(g, o));
      sel.append(g);
    } else add(sel, opt);
  }
  if (cur !== null && !flat.includes(cur) && !isDateCustom) sel.append(el('option', { textContent: cur, value: cur, selected: true }));
  sel.classList.toggle('gt-on', cur !== null);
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
  inner.append(el('label', { title: tip }, [el('span', { textContent: `${icon} ${label}` }), sel]));
  if (key === 'date') {
    const d = el('input', { type: 'date', id: 'gt-datepick', hidden: !isDateCustom, value: isDateCustom ? cur : '' });
    d.setAttribute('aria-label', 'Custom date');
    d.addEventListener('change', () => d.value && set({ date: d.value }));
    inner.append(d);
  }
}

const surpriseBtn = el('button', { type: 'button', className: 'gt-surprise', textContent: '🎲 Surprise me', title: 'Random season, weather and time of day' });
surpriseBtn.addEventListener('click', surprise);
const reset = el('button', { type: 'button', className: 'gt-reset', textContent: 'Back to live', title: 'Show the real season, weather and time in Tromsø' });
reset.disabled = !PARAMS.some((k) => q.has(k));
reset.addEventListener('click', () => set(Object.fromEntries(PARAMS.map((k) => [k, null]))));
const hide = el('button', { type: 'button', className: 'gt-hide', textContent: '▲', title: 'Hide' });
hide.setAttribute('aria-label', 'Hide the explore bar');
inner.append(surpriseBtn, reset, hide);

const tab = el('button', { type: 'button', id: 'garden-toolbar-tab', textContent: '✦ Explore', title: 'Explore the garden in other seasons, weather and times of day' });
tab.setAttribute('aria-label', 'Show the explore bar');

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
  (c ? tab : hide).focus({ preventScroll: true });
};
hide.addEventListener('click', () => toggle(true));
tab.addEventListener('click', () => toggle(false));

bar.append(inner);
document.head.append(
  el('style', {
    textContent: `
html{scroll-padding-top:40px}
#garden-toolbar,#garden-toolbar-tab{font:13px/1 ui-rounded,'SF Pro Rounded',var(--font-sans,system-ui),sans-serif}
#garden-toolbar{position:sticky;top:0;z-index:99999;height:40px;box-sizing:border-box;background:rgba(22,30,28,.72);color:#f3efe6;backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);border-bottom:1px solid rgba(255,255,255,.14);color-scheme:dark}
#garden-toolbar[hidden],#garden-toolbar-tab[hidden]{display:none}
#garden-toolbar .gt-inner{display:flex;align-items:center;gap:14px;height:100%;padding:0 14px;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
#garden-toolbar .gt-inner::-webkit-scrollbar{display:none}
#garden-toolbar .gt-title{font-weight:700;color:#f1d98a;flex:none;letter-spacing:.2px}
#garden-toolbar .gt-branch{font:700 11px ui-monospace,monospace;color:#e8c25a;flex:none}
#garden-toolbar label{display:flex;align-items:center;gap:6px;flex:none}
#garden-toolbar label span{opacity:.8}
#garden-toolbar select,#garden-toolbar input,#garden-toolbar button{font:inherit;color:inherit;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:0 10px;height:28px;box-sizing:border-box;cursor:pointer;flex:none}
#garden-toolbar select:hover,#garden-toolbar button:not(:disabled):hover{background:rgba(255,255,255,.18)}
#garden-toolbar select.gt-on{background:rgba(241,217,138,.34);border-color:#f1d98a;color:#fff;font-weight:600}
#garden-toolbar select option,#garden-toolbar select optgroup{background:#1c2422;color:#f3efe6}
#garden-toolbar .gt-surprise{font-weight:600;margin-left:auto}
#garden-toolbar .gt-reset:disabled{opacity:.45;cursor:default}
#garden-toolbar .gt-hide{padding:0 10px}
#garden-toolbar :focus-visible,#garden-toolbar-tab:focus-visible{outline:2px solid #fff;outline-offset:2px}
#garden-toolbar-tab{position:fixed;top:8px;right:8px;z-index:99999;color:#f3efe6;background:rgba(22,30,28,.78);border:1px solid rgba(241,217,138,.6);border-radius:999px;padding:7px 12px;font-weight:600;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}`,
  }),
);
document.body.prepend(bar, tab);
document.documentElement.classList.remove('gt-ph');
