// Shared sample data and renderers for the three mockups. Static, for looks only.
const STAGES = [
  { key: 'new', name: 'New', prob: 10, fill: 'var(--info)', tint: 'var(--tint-info)' },
  { key: 'qualified', name: 'Qualified', prob: 25, fill: 'var(--tertiary)', tint: 'var(--tint-tertiary)' },
  { key: 'proposal', name: 'Proposal', prob: 50, fill: 'var(--secondary)', tint: 'var(--tint-secondary)' },
  { key: 'negotiation', name: 'Negotiation', prob: 75, fill: 'var(--primary)', tint: 'var(--tint-primary)' },
  { key: 'won', name: 'Won', prob: 100, fill: 'var(--primary-ink)', tint: 'var(--primary)' },
  { key: 'lost', name: 'Lost', prob: 0, fill: 'var(--surface-sunken)', tint: 'var(--surface-sunken)' },
];
const OPEN = ['new', 'qualified', 'proposal', 'negotiation'];

const DEALS = [
  { s: 'new', name: 'Fleet analytics pilot', org: 'Northwind Logistics', v: 18000, close: '20 Jan 2027' },
  { s: 'new', name: 'Patient portal discovery', org: 'Halcyon Health', v: 12500, close: '15 Feb 2027' },
  { s: 'new', name: 'Loyalty app audit', org: 'Brightline Retail', v: 8000, close: '28 Nov 2026', late: '6 days late' },
  { s: 'qualified', name: 'Risk dashboard build', org: 'Corvid Finance', v: 64000, close: '30 Jan 2027' },
  { s: 'qualified', name: 'MES integration', org: 'Ardent Manufacturing', v: 95000, close: '12 Mar 2027' },
  { s: 'qualified', name: 'Ordering portal', org: 'Juniper Foods', v: 27500, close: '1 Dec 2026', late: '3 days late' },
  { s: 'proposal', name: 'Data platform retainer', org: 'Halcyon Health', v: 120000, close: '15 Jan 2027' },
  { s: 'proposal', name: 'Claims workflow', org: 'Meridian Insurance', v: 48000, close: '22 Dec 2026' },
  { s: 'proposal', name: 'Design system', org: 'Tessellate Studio', v: 22000, close: '10 Jan 2027' },
  { s: 'negotiation', name: 'Route optimization rollout', org: 'Northwind Logistics', v: 145000, close: '18 Dec 2026', p: 80 },
  { s: 'negotiation', name: 'Support retainer 2027', org: 'Corvid Finance', v: 36000, close: '30 Nov 2026', late: '4 days late' },
  { s: 'negotiation', name: 'LMS migration', org: 'Pinecrest Schools', v: 54000, close: '9 Jan 2027' },
  { s: 'won', name: 'POS integration', org: 'Brightline Retail', v: 38000, close: '2 Dec 2026' },
  { s: 'won', name: 'Quality analytics', org: 'Ardent Manufacturing', v: 72000, close: '21 Nov 2026' },
  { s: 'lost', name: 'Warehouse app', org: 'Juniper Foods', v: 41000, close: '14 Nov 2026' },
  { s: 'lost', name: 'Broker portal', org: 'Meridian Insurance', v: 26000, close: '3 Nov 2026' },
];
DEALS.forEach(d => { d.p = d.p ?? STAGES.find(s => s.key === d.s).prob; });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = [42000, 58000, 35000, 71000, 64500, 88000, 52000, 96000, 110400, 84000, 122500, 38000];
const WON = [2, 3, 2, 3, 3, 4, 2, 4, 5, 3, 5, 1];
const LOST = [1, 1, 2, 0, 1, 2, 1, 1, 2, 1, 1, 0];
const FUNNEL = [
  { s: 'new', v: 1642000 }, { s: 'qualified', v: 1404500 }, { s: 'proposal', v: 1196000 },
  { s: 'negotiation', v: 1047400 }, { s: 'won', v: 861400 },
];

const FOLLOWUPS = [
  { icon: 'phone', text: 'Call Dana Whitfield about the claims workflow proposal', rec: 'Claims workflow', due: '2 days overdue', over: true },
  { icon: 'mail', text: 'Send the revised MES integration quote', rec: 'Ardent Manufacturing', due: '1 day overdue', over: true },
  { icon: 'mail', text: 'Email Priya Nair the retainer terms', rec: 'Priya Nair', due: 'Today' },
  { icon: 'phone', text: 'Check in with Marcus Lee after the pilot demo', rec: 'Fleet analytics pilot', due: 'In 3 days' },
  { icon: 'file-text', text: 'Prepare discovery agenda for Halcyon Health', rec: 'Patient portal discovery', due: 'In 6 days' },
];
const ACTIVITY = [
  { icon: 'arrow-right-left', text: 'Moved from Proposal to Negotiation', rec: 'Route optimization rollout', when: '2 hours ago' },
  { icon: 'phone', text: 'Call with Priya Nair: agreed scope for phase one', rec: 'Data platform retainer', when: 'Yesterday' },
  { icon: 'trophy', text: 'Moved from Negotiation to Won', rec: 'POS integration', when: '2 Dec 2026' },
  { icon: 'mail', text: 'Sent the proposal to Dana Whitfield', rec: 'Claims workflow', when: '1 Dec 2026' },
  { icon: 'file-text', text: 'Budget frozen until the first quarter', rec: 'Juniper Foods', when: '30 Nov 2026' },
];

const usd = v => '$' + Math.round(v).toLocaleString('en-US');
const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(v % 1e6 ? 2 : 0).replace(/\.?0+$/, '') + 'M'
  : v >= 1000 ? '$' + (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : '$' + v;
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const openDeals = DEALS.filter(d => OPEN.includes(d.s));
const TOTALS = {
  open: sum(openDeals, d => d.v),
  expected: sum(openDeals, d => d.v * d.p / 100),
  revenue: sum(REVENUE, x => x),
  won: sum(WON, x => x),
  overdue: FOLLOWUPS.filter(f => f.over).length,
};

const NAV = [
  ['layout-dashboard', 'Dashboard'], ['building-2', 'Organizations'], ['users', 'Contacts'],
  ['handshake', 'Deals'], ['kanban', 'Pipeline'],
];
function sidebar(active) {
  return `<nav class="sidebar"><div class="brandmark"><span class="mark"><i data-lucide="check"></i></span>Accountable</div>` +
    NAV.map(([ic, n]) => `<a class="navlink${n === active ? ' active' : ''}" href="#"><i data-lucide="${ic}"></i>${n}</a>`).join('') + `</nav>`;
}
const stage = k => STAGES.find(s => s.key === k);
const badge = k => `<span class="badge b-${k}">${stage(k).name}</span>`;
const lateBadge = (txt = 'Overdue') => `<span class="badge b-late"><i data-lucide="clock"></i>${txt}</span>`;

// Charts: plain SVG sized to their container.
function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p / 2) * 2 * p; }

function lineChart(el, { height = 240 } = {}) {
  const w = el.clientWidth, h = height, l = 48, r = 16, t = 8, b = 28;
  const max = niceMax(Math.max(...REVENUE));
  const x = i => l + i * (w - l - r) / (REVENUE.length - 1);
  const y = v => t + (h - t - b) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * max);
  const pts = REVENUE.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Revenue won per month">
    <defs><linearGradient id="fade-${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06D6A0" stop-opacity="0.28"/><stop offset="1" stop-color="#06D6A0" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(v => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--divider)"/>
      <text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="var(--ink-muted)">${short(v)}</text>`).join('')}
    ${MONTHS.map((m, i) => `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" font-size="13" fill="var(--ink-muted)">${m}</text>`).join('')}
    <polygon points="${x(0)},${y(0)} ${pts} ${x(REVENUE.length - 1)},${y(0)}" fill="url(#fade-${el.id})"/>
    <polyline points="${pts}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linejoin="round"/>
    ${REVENUE.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === 10 ? 5 : 3}" fill="var(--surface)" stroke="var(--primary-ink)" stroke-width="2"/>`).join('')}
    <g transform="translate(${x(10)},${y(REVENUE[10]) - 14})"><text text-anchor="middle" font-size="13" font-family="JetBrains Mono" fill="var(--ink)">${short(REVENUE[10])}</text></g>
  </svg>`;
}

function barChart(el, { height = 240 } = {}) {
  const w = el.clientWidth, h = height, l = 28, r = 4, t = 8, b = 28;
  const max = 6, gw = (w - l - r) / MONTHS.length, bw = Math.max(4, Math.min(10, gw / 3));
  const y = v => t + (h - t - b) * (1 - v / max);
  el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Deals won and lost per month">
    ${[0, 2, 4, 6].map(v => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--divider)"/>
      <text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="var(--ink-muted)">${v}</text>`).join('')}
    ${MONTHS.map((m, i) => {
      const cx = l + gw * i + gw / 2;
      return `<rect x="${cx - bw - 1}" y="${y(WON[i])}" width="${bw}" height="${y(0) - y(WON[i])}" rx="2" fill="var(--primary)"/>
        <rect x="${cx + 1}" y="${y(LOST[i])}" width="${bw}" height="${y(0) - y(LOST[i])}" rx="2" fill="var(--tertiary)"/>
        <text x="${cx}" y="${h - 6}" text-anchor="middle" font-size="13" fill="var(--ink-muted)">${m[0]}</text>`;
    }).join('')}
  </svg>`;
}

function funnel(el) {
  const max = FUNNEL[0].v;
  el.innerHTML = FUNNEL.map(f => `<div class="funnel-row">
      <span class="funnel-name">${stage(f.s).name}</span>
      <span class="funnel-track"><span class="funnel-bar" style="width:${f.v / max * 100}%;background:${stage(f.s).fill}"></span></span>
      <span class="funnel-val num">${short(f.v)}</span></div>`).join('');
}

function followups(el, { compact = false } = {}) {
  el.innerHTML = `<ul class="list">${FOLLOWUPS.map(f => `<li>
    <span class="icon"><i data-lucide="${f.icon}"></i></span>
    <div class="body"><div>${f.text}</div>
      <div class="meta t-small"><a class="link" href="#">${f.rec}</a>${f.over ? lateBadge(f.due) : `<span>${f.due}</span>`}</div></div>
    <div class="end"><button class="btn btn-ghost btn-compact"><i data-lucide="check"></i>${compact ? '' : 'Mark done'}</button></div></li>`).join('')}</ul>`;
}

function activity(el) {
  el.innerHTML = `<ul class="list">${ACTIVITY.map(a => `<li>
    <span class="icon"><i data-lucide="${a.icon}"></i></span>
    <div class="body"><div>${a.text}</div><div class="meta t-small"><a class="link" href="#">${a.rec}</a></div></div>
    <div class="end t-small muted">${a.when}</div></li>`).join('')}</ul>`;
}

function card(d, { showProb = false, dragging = false } = {}) {
  return `<div class="card${d.late ? ' late' : ''}${dragging ? ' dragging' : ''}">
    <div class="name">${d.name}</div>
    <div class="t-small muted">${d.org}</div>
    <div class="num">${short(d.v)}${showProb ? `<span class="t-small muted"> at ${d.p}%</span>` : ''}</div>
    <div class="foot"><span class="t-small ${d.late ? '' : 'muted'}">${d.close}</span>${d.late ? lateBadge() : ''}</div></div>`;
}
function columnTotals(k) {
  const ds = DEALS.filter(d => d.s === k);
  return { n: ds.length, v: sum(ds, d => d.v), e: sum(ds, d => d.v * d.p / 100) };
}

function done() { if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.75 } }); }
