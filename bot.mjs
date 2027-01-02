import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { settings as S, watchlist, sources, googlePublishers, niches } from './config.mjs';

const UA = 'Mozilla/5.0 (compatible; personal-news-reader/1.0)';
const HOUR = 36e5;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- text ----------
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', pound: '£', euro: '€' };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
export const clean = s => decode(decode(s.replace(/<!\[CDATA\[|\]\]>/g, '')).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href.replace(/[()]/g, c => (c === '(' ? '%28' : '%29')) : ''; } catch { return ''; } };
const escapeMd = s => s.replace(/https?:\/\//g, '').replace(/([\\*_~`|>\[\]()#])/g, '\\$1');

// ---------- reading sources ----------
const tag = (x, ...names) => { for (const n of names) { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')); if (m) return m[1]; } return ''; };

export function parse(src, body) {
  let out = [];
  if (src.type === 'bluesky') {
    out = (JSON.parse(body).feed ?? []).filter(f => !f.reason).map(({ post: p }) => ({
      title: clean(p.record.text.replace(/\b(?:https?:\/\/)?[\w.-]+\.[a-z]{2,}\/\S+/gi, '')),
      url: p.embed?.external?.uri ?? `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`,
      time: Date.parse(p.indexedAt),
    }));
  } else if (src.type === 'telegram') {
    out = body.split('tgme_widget_message_wrap').slice(1).map(b => ({
      title: clean((b.match(/js-message_text"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '').replace(/<br\s*\/?>/gi, ' ')).replace(/\s*\|\s*FJ\s*$/, ''),
      url: 'https://t.me/' + (b.match(/data-post="([^"]+)"/)?.[1] ?? ''),
      time: Date.parse(b.match(/<time[^>]*datetime="([^"]+)"/)?.[1] ?? ''),
    }));
  } else {
    out = (body.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? []).map(b => ({
      title: clean(tag(b, 'title')),
      url: clean(tag(b, 'link')) || decode(b.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? ''),
      time: Date.parse(clean(tag(b, 'pubDate', 'published', 'updated', 'dc:date'))),
      publisher: clean(tag(b, 'source')),
    }));
  }
  return out.map(i => {
    const source = (src.type === 'google' && i.publisher) || src.name;
    let title = i.title;
    if (src.type === 'google' && title.endsWith(' - ' + source)) title = title.slice(0, -source.length - 3);
    const trust = src.type === 'google' && /^(reuters|bloomberg|financial times|bbc|cnbc|wsj|the wall street journal|associated press)/i.test(source) ? 2 : src.trust;
    return { title: title.slice(0, 280), url: safeUrl(i.url), time: i.time, source, trust, fast: !!src.fast, sector: src.sector };
  }).filter(i => i.title.length > 14 && i.url && (src.type !== 'google' || googlePublishers.test(i.source)) && Number.isFinite(i.time));
}

// Sources with `every` are read less often, to stay within what the site allows.
export function dueSources(list, checked, now, all = false) {
  return list.filter(s => all || !s.every || now - (checked[s.url] ?? 0) >= s.every * 6e4);
}
async function collect(checked, all) {
  const failed = [], list = dueSources(sources, checked, Date.now(), all);
  let googles = 0;
  const lists = await Promise.all(list.map(async src => {
    if (src.every) checked[src.url] = Date.now();
    try {
      if (src.type === 'google') await sleep(700 * googles++);
      const r = await fetch(src.url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = parse(src, await r.text());
      if (!items.length) throw new Error('nothing readable');
      return items;
    } catch (e) { failed.push(src.name); console.log(`source failed: ${src.name} (${e.message})`); return []; }
  }));
  return { items: lists.flat(), failed };
}

// ---------- judging importance ----------
const SECTORS = {
  energy: /\b(oil|crude|brent|wti|opec\+?|gas(?!p)|lng|gasoline|diesel|refiner(?:y|ies|s)?|pipelines?|energy|power (?:grid|plants?|prices?|stations?|supply)|electricity|utilit(?:y|ies)|nuclear (?:power|plants?|reactors?|energy|fuel)|reactors?|uranium|solar|wind (?:farms?|power|turbines?)|offshore wind|batter(?:y|ies)|hydrogen|coal|drill(?:ing|ers?)|hormuz|shell|bp|exxon(?:mobil)?|chevron|totalenergies|equinor|aramco|gazprom|ge vernova|siemens energy|centrica|sse|national grid|nextera|constellation energy|schlumberger|slb|halliburton|cameco|vistra)\b/i,
  tech: /\b(chips?|chipmakers?|semiconductors?|foundry|wafers?|robots?|robotics|automation|aerospace|satellites?|rockets?|engineering|data cent(?:er|re)s?|quantum|nvidia|tsmc|asml|intel|amd|arm holdings|qualcomm|micron|broadcom|siemens|abb|honeywell|rolls-royce|bae systems|boeing|airbus|spacex|lockheed|caterpillar|schneider electric|artificial intelligence|ai)\b/i,
  markets: /\b(fed|fomc|federal reserve|ecb|boe|boj|bank of england|interest rates?|rate (?:cuts?|hikes?|decision)|inflation|cpi|ppi|payrolls|gdp|tariffs?|sanctions?|treasur(?:y|ies)|yields?|bonds?|gilts?|stocks?|shares|equities|ftse|s&p|nasdaq|dow|futures|gold|silver|copper|dollar|sterling|pound|euro|yen|forex|recession|central banks?)\b/i,
};

// [points, pattern, label, what it commonly affects]
const EVENTS = [
  [7, /\b(emergency|surprise|unscheduled|unexpected(?:ly)?)\b.{0,40}\b(rate|cut|hike|meeting|fed|ecb|boe)\b/i, 'Surprise central bank move', 'currencies, bonds, share indices, gold'],
  [7, /\b(market crash|circuit breakers?|(?:market|exchange|nyse|nasdaq|lse)[- ]?(?:wide)? (?:trading )?halt(?:ed|s)?|limit[- ]down|bank run|stocks? (?:crash|plunge)\w*)\b/i, 'Market shock', 'share indices, safe havens'],
  [8, /^\W*(?:(?:breaking|just in|urgent)\W+)?(?:the )?(?:u\.?s\.?|china|iran|israel|nato|north korea|saudi arabia|trump)\b.{0,30}\b(?:strikes|attacks|invades|bombs|declares war|launches (?:air ?strikes?|strikes?|attacks?|missiles?|invasion))\b(?! (?:deal|agreement|a deal|raise))/i, 'Conflict escalation', 'oil, gas, gold, defence shares, share indices'],
  [6, /\b(?:tankers?|cargo ships?|oil (?:facility|facilities|infrastructure|terminals?|depots?)|energy (?:facility|facilities|infrastructure))\b.{0,50}\b(?:attack\w*|hit|struck|seiz\w+|ablaze|on fire|drones?|missiles?)\b|\b(?:attacks?|strikes?|drones?|missiles?|seizes?)\b.{0,50}\b(?:tankers?|oil (?:facility|facilities|infrastructure|terminals?|depots?)|energy (?:facility|facilities|infrastructure))\b/i, 'Attack on energy supply', 'crude oil, gas, tanker shares'],
  [3, /\b(declares? war|invasion|invades?|air ?strikes?|missiles?|military strikes?|strikes? (?:on|against)|drone (?:attack|strike)s?|bomb(?:s|ed|ing)|blockade|ceasefire|coup|assassinat\w+)\b(?!.*\bcontract\b)/i, 'Conflict', 'oil, gas, gold, defence shares'],
  [7, /\b(hormuz|suez|red sea|bab[- ]el[- ]mandeb)\b.{0,60}\b(clos\w+|block\w*|attack\w*|halt\w*|seiz\w+)|\b(clos\w+|block\w*|attack\w*|seiz\w+)\b.{0,60}\b(hormuz|suez|red sea)\b/i, 'Shipping chokepoint', 'crude oil, LNG, tanker shares'],
  [6, /\bopec\+?.{0,60}\b(cut\w*|hik\w+|increas\w+|rais\w+|boost\w*|agree\w*|delay\w*|output|quota\w*)\b/i, 'OPEC supply', 'Brent, WTI, oil producers'],
  [6, /\b(pipeline|refinery|oil ?fields?|gas ?fields?|lng (?:plant|terminal)|power plant|reactor|platform)\b.{0,50}\b(explo\w+|fire|blast|shut\w*|outage|halt\w*|attack\w*|leak\w*|force majeure)\b|\b(explosion|fire|blast|outage|attack|force majeure)\b.{0,50}\b(pipeline|refinery|lng|oil ?field|power plant|reactor)\b|\bforce majeure\b/i, 'Supply disruption', 'oil, gas, power prices and the operator'],
  [6, /\b(blackout|grid (?:failure|collapse|emergency))\b/i, 'Power grid event', 'utilities, power prices, grid equipment makers'],
  [5, /\b(imposes?|announces?|new|raises?|slaps?|threatens?|lifts?|eases?|expands?|tightens?)\b.{0,40}\b(tariffs?|sanctions?|export (?:controls?|bans?|curbs?)|embargo|price cap)\b|\b(export|import)s? (?:bans?|curbs?|controls?)\b/i, 'Trade restriction', 'exporters, commodities, chipmakers'],
  [6, /^\W*(?:(?:breaking|just in)\W+)?(?:the |us |u\.s\. )?(?:fed|federal reserve|fomc|ecb|european central bank|boe|bank of england)\b(?!['’]s \w+(?: \w+)?:).{0,30}\b(?:cuts?|hikes?|raises?|lifts?|lowers?|holds?|keeps?|leaves?)\b.{0,30}\brates?\b/i, 'Interest rate decision', 'currencies, bonds, banks, utilities'],
  [3, /\b(rate (?:cuts?|hikes?|decision)|interest rates?)\b/i, 'Interest rates', 'currencies, bonds, banks, utilities'],
  [5, /\b(acquir(?:es?|ing)|acquisition of|takeover|merger|buyout|to buy|agrees? to (?:buy|sell)|bid for|offer for)\b(?!.*\bworth of\b)/i, 'Takeover', 'the target usually moves most'],
  [6, /\b(bankruptcy|insolven\w+|chapter 11|administration filing|defaults? on|collapses? into administration|files for administration)\b/i, 'Company failure', 'the company, lenders, competitors'],
  [6, /\b(profit warning|cuts? (?:guidance|forecast|outlook|dividend)|slashes? (?:guidance|forecast|outlook)|suspends? dividend)\b/i, 'Profit warning', 'the company and close peers'],
  [4, /\b(raises? (?:guidance|forecast|outlook)|beats? (?:estimates|expectations|forecasts?)|misses? (?:estimates|expectations|forecasts?)|record (?:profit|loss))\b/i, 'Results surprise', 'the company and close peers'],
  [4, /\b(cyber ?attack|ransomware|recall(?:s|ed)?|fraud|investigation|antitrust|sues?|lawsuit|ceo (?:resigns|steps down|ousted|fired))\b/i, 'Company risk', 'the company'],
  [4, /\b(cpi|ppi|inflation|payrolls|gdp|crude inventories|gas storage|crude stocks)\b.{0,60}\b(actual|rose|rises|fell|falls|jumps?|drops?|unexpectedly)\b/i, 'Economic data', 'currencies, bonds, commodities'],
  [3, /\b(oil|crude|brent|wti|gas|gold|stocks|shares|uranium|power prices|pound|dollar)\b.{0,40}\b(surg\w+|soar\w*|plung\w+|tumbl\w+|spik\w+|slump\w*|jump\w*|crash\w*)\b/i, 'Big price move', ''],
  [3, /\b(contract|order|approv\w+|licen[cs]e|investment decision|partnership|deal|mou|wins|secures|awarded|backlog|clearance|funding|financing|expan(?:ds?|sion)|proposes rule|worth of)\b/i, 'Deal or approval', 'the companies named'],
];
const RUMOUR = /\b(rumou?rs?|reportedly|sources?(?: say| said| told|:)|sources familiar|people familiar|in talks|explor(?:es|ing) (?:a )?(?:sale|bid|takeover|merger)|considering|weighs?|mulls?|said to|unconfirmed|speculation|could (?:buy|sell|bid)|may (?:buy|sell|bid)|leaked?)\b/i;
const FLUFF = /\?|^(why|how|what|when|who|where|here'?s|inside|meet|watch|opinion|analysis|column|podcast|video|photos?|in pictures|week ahead)\b|\b(explained|things to know|(?:morning|evening) briefing|explore how|roundup|20\d\d preview|top stories|looking back|\w+ stock:|(?:under|out)performs (?:the )?market|shares soar as|calls for .{0,40}talks|already priced|stocks to (?:buy|watch)|best .{0,20}(?:stocks|deals)|in (?:maps|charts|\w+ charts)|recap|review|years? ago|anniversary|price target|market size|cagr|forecast to 20\d\d|shareholder alert|class action|investors? (?:who|with) losses|law firm|transaction in own shares|holding\(s\) in company)\b/i;

const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, '')));
const STOP = new Set('the and for with from that this after over into says said will has have are was were its his her their but not new amid about than more out off per how why who what'.split(' '));
export function same(a, b) {
  const A = words(a), B = words(b); let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n >= 3 && n / Math.min(A.size, B.size) >= 0.6;
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function judge(i, watch = watchlist) {
  const niche = niches.find(n => n.match.test(i.title));
  const sector = SECTORS.energy.test(i.title) ? 'energy' : SECTORS.tech.test(i.title) ? 'tech' : SECTORS.markets.test(i.title) ? 'markets' : i.sector ?? (niche ? 'tech' : null);
  const hits = EVENTS.filter(e => e[1].test(i.title)).sort((a, b) => b[0] - a[0]);
  if (!hits.length && niche?.news?.test(i.title)) hits.push([3, null, 'Launch or development', 'the companies named']);   // never adds to another event, so it cannot cause an urgent alert
  const watched = watch.find(w => new RegExp(`(?<![\\p{L}\\p{N}])${esc(w)}(?![\\p{L}\\p{N}])`, w.length <= 4 ? 'u' : 'iu').test(i.title));
  const big = (hits[0]?.[0] ?? 0) >= 6;
  let score = (hits[0]?.[0] ?? 0) + (hits[1] ? 1 : 0) + i.trust;
  score += { energy: 2, tech: 1, markets: 1 }[sector] ?? (big ? 0 : -3);
  if (watched) score += 3;
  if (/^\W*(breaking|just in|urgent|alert)\b/i.test(i.title)) score += 1;
  const fluff = FLUFF.test(i.title);
  if (fluff) score -= 6;
  return { ...i, sector: sector ?? (big ? 'markets' : null), score, fluff, watched, weight: hits[0]?.[0] ?? 0, niche, event: hits[0]?.[2], affects: hits[0]?.[3], rumour: RUMOUR.test(i.title), unverified: !!i.fast };
}

// Merge the same story from several outlets; independent coverage adds confidence.
export function group(items) {
  const out = [];
  for (const i of [...items].sort((a, b) => b.score - a.score || a.time - b.time)) {
    const g = out.find(x => same(x.title, i.title));
    if (!g) { out.push({ ...i, outlets: [i.source], titles: [i.title] }); continue; }
    g.titles.push(i.title);
    if (!g.outlets.includes(i.source)) { g.outlets.push(i.source); if (g.outlets.length <= 3) g.score++; }
    if (!i.fast) g.unverified = false;
    if (i.trust === 2 && !i.rumour) g.rumour = false;
  }
  return out.sort((a, b) => b.score - a.score);
}

// ---------- time ----------
export function clock(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: S.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, minute: +p.minute, hm: `${p.hour}:${p.minute}` };
}
export const isQuiet = h => S.quietStart > S.quietEnd ? h >= S.quietStart || h < S.quietEnd : h >= S.quietStart && h < S.quietEnd;

// ---------- Discord ----------
const DRY = process.argv.includes('--preview');
const hooks = { urgent: process.env.DISCORD_URGENT, briefing: process.env.DISCORD_BRIEFING, engineering: process.env.DISCORD_ENGINEERING, energy: process.env.DISCORD_ENERGY, tech: process.env.DISCORD_TECH, markets: process.env.DISCORD_MARKETS };

async function post(channel, content, { silent = false } = {}) {
  if (DRY) { console.log(`\n--- #${channel}${silent ? ' (silent)' : ''} ---\n${content}`); return true; }
  if (!hooks[channel]) return false;
  const body = JSON.stringify({ content, allowed_mentions: { parse: [] }, flags: 4 | (silent ? 4096 : 0) });
  for (let n = 0; n < 4; n++) {
    try {
      const r = await fetch(hooks[channel], { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(15000) });
      if (r.ok) { await sleep(500); return true; }
      if (r.status !== 429 && r.status < 500) { console.log(`Discord refused #${channel}: HTTP ${r.status}`); return false; }
      const wait = Number(r.headers.get('retry-after')) || 2 ** n;
      await sleep(Math.min(wait, 30) * 1000);
    } catch { await sleep(2 ** n * 1000); }   // never log the error: it could contain the private link
  }
  return false;
}

const ICON = { energy: '⚡', tech: '⚙️', markets: '🌍' };
const label = i => i.rumour ? '🟠 RUMOUR - unconfirmed' : i.unverified ? '🟡 EARLY REPORT - not yet verified' : '🔴 URGENT';
const outlets = i => i.outlets.slice(0, 3).join(', ');
export function alertText(i, followUp) {
  return [`**${followUp ? '🔵 UPDATE to an earlier unconfirmed report' : label(i)}** · ${ICON[i.sector] ?? '🌍'} ${i.event ?? 'News'}`,
    `**[${escapeMd(i.title)}](${i.url})**`,
    `${escapeMd(outlets(i))} · ${clock(i.time).hm}`,
    i.affects && `Often affects: ${i.affects}`].filter(Boolean).join('\n');
}

export function nicheText(i) {
  const flag = i.rumour ? ' · 🟠 RUMOUR - unconfirmed' : i.unverified ? ' · 🟡 EARLY REPORT - not yet verified' : '';
  return [`${i.niche.icon} **${i.niche.name}**${i.event ? ' · ' + i.event : ''}${flag}`, `**[${escapeMd(i.title)}](${i.url})**`, `${escapeMd(outlets(i))} · ${clock(i.time).hm}`].join('\n');
}

async function calendar(day) {
  try {
    const r = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    return (await r.json()).filter(e => ['USD', 'GBP', 'EUR'].includes(e.country) && (e.impact === 'High' || /crude|natural gas|opec/i.test(e.title)) && clock(Date.parse(e.date)).day === day)
      .map(e => `• ${clock(Date.parse(e.date)).hm} ${e.country} ${escapeMd(e.title)}${e.forecast ? ` (forecast ${escapeMd(e.forecast)})` : ''}`);
  } catch { return null; }
}

function briefing(stories, events, failed, now) {
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: S.timezone, weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const parts = [`# ☀️ Morning briefing - ${date}`];
  for (const [k, title] of [['energy', '⚡ Energy'], ['tech', '⚙️ Engineering & tech'], ['markets', '🌍 Wider markets']]) {
    const seen = {};
    const list = stories.filter(i => i.sector === k && !i.fluff && (seen[i.source] = (seen[i.source] ?? 0) + 1) <= 3).slice(0, S.briefingCounts[k]);
    parts.push(`## ${title}`, ...(list.length ? list.map(i => `• ${i.rumour ? '🟠 *Rumour:* ' : i.unverified ? '🟡 *Unverified:* ' : ''}[${escapeMd(i.title)}](${i.url}) - ${escapeMd(outlets(i))}`) : ['Nothing significant found.']));
  }
  parts.push('## 📅 Today\'s key events', ...(events === null ? ['Calendar unavailable today.'] : events.length ? events : ['No high-impact US, UK or euro zone events listed.']));
  if (failed.length) parts.push(`-# Sources unavailable this morning: ${[...new Set(failed)].join(', ')}`);
  parts.push('-# Headlines are picked automatically. Check the source before trading.');
  return parts;
}
export function chunk(lines, max = 1900) {
  const out = ['']; 
  for (const l of lines) { if (out.at(-1) && (out.at(-1) + '\n' + l).length > max) out.push(''); out[out.length - 1] += (out.at(-1) ? '\n' : '') + l.slice(0, max); }
  return out;
}

// ---------- main ----------
const STATE = 'state/state.json';
export function plan(stories, sent, now) {
  const fresh = i => now - i.time < S.urgentMaxAgeMinutes * 6e4;
  const recent = stories.filter(i => !i.fluff && (fresh(i) || (i.niche && now - i.time < S.nicheMaxAgeHours * HOUR)) && i.time < now + 10 * 6e4);
  const before = i => sent.find(s => i.titles.some(t => same(s.title, t)));
  const urgent = [], feed = [], niche = [];
  for (const i of recent) {
    const old = before(i);
    const confirmed = old?.unconfirmed && old.urgent && !i.rumour && !i.unverified;
    if (old && !confirmed) continue;
    if (fresh(i) && i.score >= S.urgentScore && (i.weight >= 4 || i.watched)) { if (urgent.length < S.maxUrgentPerRun) urgent.push({ i, followUp: !!confirmed }); }   // any extra wait for the next check
    else if (!old && i.niche && i.score >= S.nicheScore) { if (niche.length < S.maxNichePerRun) niche.push(i); }
    else if (!old && i.score >= S.feedScore && i.sector && feed.length < 10) feed.push(i);
  }
  return { urgent, feed, niche };
}

async function main() {
  const force = process.argv.includes('--briefing') || process.env.FORCE_BRIEFING === 'true';
  if (!DRY && !(hooks.urgent && hooks.briefing)) { console.error('Missing DISCORD_URGENT or DISCORD_BRIEFING secret. See README.md.'); process.exit(process.env.GITHUB_EVENT_NAME === 'schedule' ? 0 : 1); }   // scheduled runs wait quietly until set up
  let state = null;
  try { state = JSON.parse(await readFile(STATE, 'utf8')); } catch {}
  const first = !state;
  state ??= { sent: [], lastBriefing: '' };
  let ok = true;

  // Starting slightly early and waiting is what makes the briefing land on time.
  let c = clock(Date.now());
  const minutesLeft = S.briefingHour * 60 - (c.hour * 60 + c.minute);
  if (!DRY && !force && state.lastBriefing !== c.day && minutesLeft > 0 && minutesLeft <= 15) { console.log(`waiting ${minutesLeft} min for briefing`); await sleep(minutesLeft * 6e4); }

  const { items, failed } = await collect(state.checked ??= {}, DRY || force);
  const now = Date.now(); c = clock(now);
  if (failed.length > sources.length / 2) { console.error('Most sources failed.'); ok = false; }
  const stories = group(items.filter(i => now - i.time < 24 * HOUR && i.time < now + 10 * 6e4).map(i => judge(i)));
  state.sent = state.sent.filter(s => now - s.at < 36 * HOUR);
  const remember = (i, urgent) => state.sent.push({ title: i.title, at: now, urgent, unconfirmed: i.rumour || i.unverified });
  const { urgent, feed, niche } = plan(stories, state.sent, now);

  if (first && !DRY) {
    ok = await post('urgent', '✅ **Your news bot is connected.** Urgent alerts will appear here.') && ok;
    for (const { i } of urgent) remember(i, true);
    for (const i of feed) remember(i, false);
  } else {
    for (const { i, followUp } of urgent) {
      if (await post('urgent', alertText(i, followUp), { silent: isQuiet(c.hour) })) {
        if (followUp) for (const s of state.sent) if (i.titles.some(t => same(s.title, t))) s.unconfirmed = false;
        remember(i, true);
      } else ok = false;
    }
    for (const i of feed) if (DRY || hooks[i.sector]) { if (await post(i.sector, alertText(i).replace('🔴 URGENT', '📰 News'), { silent: true })) remember(i, false); else ok = false; }
  }

  // Separate from the first-run check above, so adding this channel later still works.
  if (DRY || hooks.engineering) for (const i of niche) {
    if (await post('engineering', nicheText(i), { silent: true })) remember(i, false); else ok = false;
  }

  const due = c.hour >= S.briefingHour && c.hour < 12 && state.lastBriefing !== c.day;
  if (due || force) {
    let sent = true, loud = true;   // one buzz for the whole briefing
    for (const part of chunk(briefing(stories, await calendar(c.day), failed, now))) sent = await post('briefing', part, { silent: !loud }) && sent, loud = false;
    if (sent) state.lastBriefing = c.day; else ok = false;
  }
  console.log(`\n${items.length} items, ${stories.length} stories, ${urgent.length} urgent, ${niche.length} engineering, ${feed.length} feed, ${failed.length} failed sources`);
  if (!DRY) { await mkdir('state', { recursive: true }); await writeFile(STATE, JSON.stringify(state)); }
  if (!ok) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
