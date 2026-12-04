// The Dragon Stats post Utopia-Automation keeps in the forum's "War Report N:N"
// thread, as its own post below the Thief & Mage and Attacker reports.
//
// Built from a war record's #dragons events: donations (gold and bushels,
// including those from up to 48h before the declaration) and attacks on an
// enemy dragon (troops sent, points weakened). Every province of ours is
// listed, zeros included, so it shows who hasn't helped yet.
//
//   Gold Coins & Food Donated — totals, then by gold, then bushels.
//   Troops Sent & Points Weakened — totals, then by points weakened.
//
// Numbers first, name last, like the Thief & Mage and Attacker reports:
//
//   1,608,689 gc ·  75,000 bu — Dumb and Dumber
//     956,021 gc · 137,172 bu — The 5th Element
//
// The forum's font is proportional but its digits are all one width, so
// padding the numbers in front (regular spaces, pasted as &nbsp; by
// Utopia-Automation) keeps them in columns, and a name of any length at the
// end can't push anything out of line. Rows stay short enough for phones; a
// row that does wrap only drops the end of the name. The first line is how
// Utopia-Automation finds this post again.

const { shortGameDate } = require('./gameTime');


const HEADING = 'Dragon Stats';
const FIELDS = ['goldDonated', 'bushelsDonated', 'troopsSent', 'pointsWeakened'];

const num = (n) => Math.round(n).toLocaleString('en-US');
const key = (name) => (name || '').trim().toLowerCase();

function warTitle(war) {
  const end = war.ended && war.endDate ? shortGameDate(war.endDate) : 'ongoing';
  return `${HEADING} — War vs ${war.opponent} (${shortGameDate(war.startDate)} – ${end})`;
}

function collect(war, knownProvinces) {
  const provinces = new Map();
  const add = (name) => {
    const k = key(name);
    if (!provinces.has(k)) {
      provinces.set(k, { name: name.trim(), ...Object.fromEntries(FIELDS.map((f) => [f, 0])) });
    }
    return provinces.get(k);
  };
  for (const name of knownProvinces) add(name);
  let events = 0;
  for (const e of war.events || []) {
    if (e.kind !== 'dragon' || !e.province) continue;
    events += 1;
    const p = add(e.province);
    for (const f of FIELDS) p[f] += e[f] || 0;
  }
  const rows = [...provinces.values()];
  const totals = Object.fromEntries(FIELDS.map((f) => [f, rows.reduce((s, p) => s + p[f], 0)]));
  return { rows, totals, events };
}

// In the forum's font a space is about half a digit wide (3.9px vs 6.8px)
// and about a comma wide (4.8px), so a number is padded to the widest in its
// column with two spaces per missing digit and one per missing comma: within
// about 1px a digit, where one space per character (padStart) drifts 3px.
function padNumber(text, widest) {
  const count = (t, re) => (t.match(re) || []).length;
  const digits = count(widest, /\d/g) - count(text, /\d/g);
  const commas = count(widest, /,/g) - count(text, /,/g);
  return ' '.repeat(2 * digits + commas) + text;
}

// Rows of [first, second, name]: both numbers padded to their column's widest.
function numberRows(rows) {
  const widest = (i) => rows.map((r) => r[i]).reduce((a, b) => (b.length > a.length ? b : a), '');
  const w0 = widest(0);
  const w1 = widest(1);
  return rows.map(([first, second, name]) => `${padNumber(first, w0)} · ${padNumber(second, w1)} — ${name}`);
}

// knownProvinces: our provinces' names (the bot's provinces.json), so ones
// with nothing recorded still get a line.
function buildDragonReport(war, { knownProvinces = [] } = {}) {
  const { rows, totals, events } = collect(war, knownProvinces);
  const lines = [warTitle(war), war.ended ? 'Full war.' : 'War so far...'];
  if (!events) {
    lines.push('', 'No dragon donations or attacks recorded for this war.');
    return lines.join('\n');
  }

  const byGold = [...rows].sort((a, b) => b.goldDonated - a.goldDonated
    || b.bushelsDonated - a.bushelsDonated || a.name.localeCompare(b.name));
  const byPoints = [...rows].sort((a, b) => b.pointsWeakened - a.pointsWeakened
    || b.troopsSent - a.troopsSent || a.name.localeCompare(b.name));
  const gc = (p) => `${num(p.goldDonated)} gc`;
  const bu = (p) => `${num(p.bushelsDonated)} bu`;
  const pts = (p) => `${num(p.pointsWeakened)} pts`;
  const troops = (p) => `${num(p.troopsSent)} troops`;

  lines.push('', `Gold Coins & Food Donated — ${num(totals.goldDonated)} gc · ${num(totals.bushelsDonated)} bushels`,
    ...numberRows(byGold.map((p) => [gc(p), bu(p), p.name])));
  lines.push('', `Troops Sent & Points Weakened — ${num(totals.pointsWeakened)} pts · ${num(totals.troopsSent)} troops`,
    ...numberRows(byPoints.map((p) => [pts(p), troops(p), p.name])));
  return lines.join('\n');
}

module.exports = { buildDragonReport, warTitle, HEADING };
