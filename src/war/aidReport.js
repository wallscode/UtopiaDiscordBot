// The Aid Report post Utopia-Automation keeps in the forum's "War Report N:N"
// thread, as its own post below the other reports.
//
// Built from a war record's #aid events (sent from the declaration until the
// war ends). The total of each resource sent all war comes first, across
// every province; then the top 10 senders and the top 10 receivers of gold,
// soldiers, runes and food. Provinces that sent (or got) none of a resource
// aren't listed under it. Aid only moves between our own provinces, so the
// totals received are the totals sent and are given once.
//
// Numbers first, name last, padded like the Dragon Stats post (see
// dragonReport.js's padNumber) so they line up in the forum's font.

const { warSpan } = require('./gameTime');
const { padNumber } = require('./dragonReport');

const HEADING = 'Aid Report';
const TOP = 10;
// [resource, list title, unit]
const RESOURCES = [
  ['gold', 'Gold Coins', 'gc'],
  ['soldiers', 'Soldiers', 'soldiers'],
  ['runes', 'Runes', 'runes'],
  ['bushels', 'Food', 'bushels'],
];

const num = (n) => Math.round(n).toLocaleString('en-US');
const key = (name) => (name || '').trim().toLowerCase();

function warTitle(war) {
  return `${HEADING} — War vs ${war.opponent} (${warSpan(war)})`;
}

// Per resource, the top `TOP` provinces on one side ('sender' or
// 'receiver') by amount, then name.
function topLists(aid, side) {
  const lines = [];
  for (const [resource, title, unit] of RESOURCES) {
    const by = new Map();
    for (const e of aid) {
      if (e.resource !== resource || !(e.amount > 0) || !e[side]) continue;
      const k = key(e[side]);
      const p = by.get(k) || { name: e[side].trim(), amount: 0 };
      p.amount += e.amount;
      by.set(k, p);
    }
    if (!by.size) continue;
    const rows = [...by.values()]
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
      .slice(0, TOP);
    const texts = rows.map((p) => `${num(p.amount)} ${unit}`);
    const widest = texts.reduce((a, b) => (b.length > a.length ? b : a), '');
    lines.push('', title, ...rows.map((p, i) => `${padNumber(texts[i], widest)} — ${p.name}`));
  }
  return lines;
}

function buildAidReport(war) {
  const aid = (war.events || []).filter((e) => e.kind === 'aid');
  const lines = [warTitle(war), war.ended ? 'Full war.' : 'War so far...'];
  const total = (resource) => aid.filter((e) => e.resource === resource)
    .reduce((s, e) => s + (e.amount || 0), 0);
  if (!RESOURCES.some(([r]) => total(r) > 0)) {
    lines.push('', 'No aid sent during this war.');
    return lines.join('\n');
  }
  lines.push('', `Total aid sent — ${RESOURCES.map(([r, , unit]) => `${num(total(r))} ${unit}`).join(' · ')}`);
  lines.push('', `TOP ${TOP} AID SENDERS`, ...topLists(aid, 'sender'));
  lines.push('', `TOP ${TOP} AID RECEIVERS`, ...topLists(aid, 'receiver'));
  return lines.join('\n');
}

module.exports = { buildAidReport, warTitle, HEADING };
