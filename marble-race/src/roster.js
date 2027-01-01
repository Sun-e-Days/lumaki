export const MAX_MARBLES = 4000;

const MENTION = /^<@!?(\d+)>$/;
const DISCORD_TAG = /^@?(.+?)(?:#\d{4})?$/;

export function cleanName(raw) {
  if (raw == null) return '';
  let name = String(raw).trim();
  if (!name) return '';
  name = name.replace(/^["'`]+|["'`]+$/g, '').trim();
  if (MENTION.test(name)) return '';
  name = name.replace(/^@+/, '').trim();
  const tagged = name.match(DISCORD_TAG);
  if (tagged) name = tagged[1].trim();
  name = name.replace(/\s+/g, ' ');
  if (name.length > 32) name = name.slice(0, 32).trim();
  return name;
}

export function parseRoster(text, { max = MAX_MARBLES } = {}) {
  const source = String(text ?? '');
  const chunks = source
    .split(/[\n,;]+/)
    .map(cleanName)
    .filter(Boolean);

  const seen = new Set();
  const names = [];
  let duplicates = 0;
  let overflow = 0;

  for (const name of chunks) {
    const key = name.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    if (names.length >= max) {
      overflow += 1;
      continue;
    }
    seen.add(key);
    names.push(name);
  }

  return {
    names,
    duplicates,
    overflow,
    truncated: overflow > 0,
    count: names.length
  };
}

export function colorForName(name, index = 0) {
  let hash = 2166136261;
  const text = `${name}:${index}`;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hue = (hash >>> 0) % 360;
  const sat = 62 + ((hash >>> 8) % 28);
  const lit = 48 + ((hash >>> 16) % 16);
  return hslToHex(hue, sat, lit);
}

function hslToHex(h, s, l) {
  const sat = s / 100;
  const lit = l / 100;
  const a = sat * Math.min(lit, 1 - lit);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = lit - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function shuffleInPlace(list, random = Math.random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const SAMPLE_NAMES = [
  'Nova', 'Pixel', 'Rin', 'Jules', 'Mika', 'Ash', 'Koa', 'Vesper',
  'Lumen', 'Pax', 'Sable', 'Oki', 'Nia', 'Rex', 'Ivy', 'Theo',
  'Zed', 'Hana', 'Omar', 'Quinn', 'Bea', 'Cass', 'Dax', 'Elio',
  'Faye', 'Gus', 'Hex', 'Indi', 'Jo', 'Kit', 'Lux', 'Moss',
  'Nyx', 'Ori', 'Pip', 'Remy'
];
