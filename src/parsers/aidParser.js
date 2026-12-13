// :moneybag: Sender [code#] sent __amount resource__ to Receiver [code]
//
// One shipment can carry up to all five kinds of aid at once:
//   :moneybag: Sender [code#] sent __50,000 gold coins and 100 soldiers__ to Receiver [code]
// which becomes one event per resource, all on the same line; `part` (1, 2,
// … on all but the first) tells them apart (see war/eventLog.js). Only
// two-item shipments have been seen in #aid, so longer ones are read however
// they're joined: "A, B and C", "A, B, and C" or "A and B and C".
const RESOURCE_MAP = {
  'gold coins': 'gold',
  'bushels': 'bushels',
  'soldiers': 'soldiers',
  'runes': 'runes',
  'explore pool acres': 'acres',
};

const AID_REGEX = /:moneybag: (.+?) \[.+?\] sent (.+?) to (.+?) \[/;
const GOOD_REGEX = /^([\d,]+) (.+)$/;

function clean(content) {
  return content.replace(/__/g, '').replace(/\*\*/g, '');
}

// "50,000 gold coins and 100 soldiers" -> [{ resource, amount }, …], or null
// if any part isn't "<number> <resource>".
function parseGoods(text) {
  const goods = [];
  for (const part of text.trim().split(/\s*,\s*and\s+|\s*,\s+|\s+and\s+/)) {
    const m = part.match(GOOD_REGEX);
    if (!m) return null;
    const raw = m[2].trim();
    goods.push({ resource: RESOURCE_MAP[raw] ?? raw, amount: parseInt(m[1].replace(/,/g, ''), 10) });
  }
  return goods.length ? goods : null;
}

function parseAidLine(line) {
  const match = clean(line).match(AID_REGEX);
  if (!match) return [];
  const [, sender, goodsText, receiver] = match;
  const goods = parseGoods(goodsText);
  if (!goods) return [];
  return goods.map(({ resource, amount }, part) => ({
    sender: sender.trim(), receiver: receiver.trim(), resource, amount, ...(part ? { part } : {}),
  }));
}

// `line` is the event's line number within the message, a stable identity
// for the event (see war/eventLog.js).
function parseAidMessage(content, timestamp) {
  const results = [];
  content.split('\n').forEach((line, i) => {
    for (const event of parseAidLine(line.trim())) results.push({ ...event, line: i, timestamp });
  });
  return results;
}

module.exports = { parseAidMessage, parseGoods };
