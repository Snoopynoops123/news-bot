import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, group, plan, parse, same, isQuiet, chunk, alertText, clean, nicheText, dueSources } from './bot.mjs';
import { settings as S } from './config.mjs';
const now = Date.now();
const item = (title, o = {}) => ({ title, url: 'https://example.com/a', time: now - 5 * 6e4, source: 'Reuters', trust: 2, ...o });
const urgent = (title, o) => plan(group([judge(item(title, o))]), [], now).urgent.length === 1;
const fast = { source: 'FinancialJuice', trust: 1, fast: true };

test('serious news is urgent', () => {
  for (const t of ['Tanker attacked off Iraq, another in Hormuz, UKMTO says', 'US strikes Cuba', 'OPEC+ agrees surprise output cut of 1 million barrels a day', 'Valero shuts Texas refinery after explosion rocks diesel unit',
    'Fed cuts rates by 50 basis points in emergency meeting', 'Bank of England holds interest rates at 4%', 'US imposes new export controls on advanced chips', 'Siemens Energy issues profit warning', 'Shell agrees to buy BP'])
    assert.ok(urgent(t), t);
});
test('noise is not urgent', () => {
  for (const t of ['LIG Defense & Aerospace Wins KRW116.3 Billion Long-Range Air-to-Air Missile Development Contract', "Pope Leo calls for 'sincere and constructive' US-Cuba talks after airstrikes",
    'The US strike on Cuba sent bonds lower and drew rebukes from allies, including the UK: Evening Briefing Europe', 'Resident investigated after eight killed in German building collapse', 'Capital Access Window - Trading Halt',
    'Wall Street looks for clues on next rate hike', 'Why did oil prices surge after the OPEC cut?', 'SK Hynix to buy $6.9 billion worth of DUV chipmaking tools from ASML', "ECB's Kocher: Cutting deficits is the primary solution to bond jitters", 'Five stocks to buy after the OPEC cut'])
    assert.ok(!urgent(t), t);
});
test('rumours and fast reports are urgent and labelled', () => {
  assert.ok(urgent('Shell in talks to buy BP, sources say'));
  assert.match(alertText(group([judge(item('Shell in talks to buy BP, sources say'))])[0]), /RUMOUR - unconfirmed/);
  assert.ok(urgent('OPEC+ agrees to delay output increase', fast));
  assert.match(alertText(group([judge(item('OPEC+ agrees to delay output increase', fast))])[0]), /EARLY REPORT/);
});
test('no repeats, but a confirmed rumour gets one update', () => {
  const s = group([judge(item('OPEC+ agrees to delay output increase until March'))]);
  const sent = [{ title: 'OPEC+ agrees to delay output increase until March', urgent: true, unconfirmed: false }];
  assert.equal(plan(s, sent, now).urgent.length, 0);
  sent[0].unconfirmed = true;
  assert.equal(plan(s, sent, now).urgent[0].followUp, true);
});
test('old news never alerts', () => assert.ok(!urgent('US strikes Cuba', { time: now - 5 * 36e5 })));
test('one event cannot flood the phone', () => {
  const s = ['US strikes Cuba', 'OPEC+ agrees surprise output cut', 'Valero refinery explosion in Texas', 'Shell agrees to buy BP', 'Siemens Energy issues profit warning', 'Bank of England holds interest rates'].map(t => judge(item(t)));
  const p = plan(group(s), [], now);
  assert.equal(p.urgent.length, S.maxUrgentPerRun);
  assert.equal(p.feed.length, 0, 'extras must wait, not be downgraded');
});
test('same story from two outlets is merged', () => {
  assert.ok(same('Tanker attacked off Iraq, another in Hormuz', 'Tanker attacked near Hormuz and off Iraq'));
  assert.equal(group([judge(item('US strikes Cuba military base')), judge(item('US strikes military base in Cuba', { source: 'AP' }))])[0].outlets.length, 2);
});
test('watchlist raises importance', () => assert.ok(judge(item('BP raises guidance'), ['BP']).score > judge(item('BP raises guidance'), []).score));
test('quiet hours', () => assert.deepEqual([21, 22, 3, 6, 7].map(isQuiet), [false, true, true, true, false]));
test('feed text is made safe', () => {
  assert.equal(clean('<![CDATA[Oil &amp; gas <b>up</b>]]>'), 'Oil & gas up');
  const x = parse({ name: 'X', trust: 1 }, `<item><title>Oil [free](http://bad.test) news today</title><link>javascript:alert(1)</link><pubDate>${new Date()}</pubDate></item>`);
  assert.equal(x.length, 0);
  assert.ok(chunk(Array(50).fill('x'.repeat(300))).every(p => p.length <= 2000));
});

test('niche engineering news goes to the engineering channel', () => {
  for (const [title, name] of [['Saipem secures two contracts in sub-Saharan Africa', 'LNG & subsea engineering'], ['US DOE Proposes Rule Restricting Power Grid Equipment Imports', 'Grid equipment'],
    ['SK Hynix to buy $6.9 billion worth of DUV chipmaking tools from ASML', 'Chipmaking equipment'], ['GE Vernova wins gas turbine order from Texas utility', 'Gas turbines & on-site power'],
    ['Cameco signs uranium supply deal', 'Nuclear & uranium'], ['Hensoldt wins radar contract', 'Defence electronics & drones'], ['Rocket Lab wins satellite launch contract', 'Space'], ['Vertiv expands liquid cooling capacity', 'Data centre cooling & power']]) {
    const p = plan(group([judge(item(title))]), [], now);
    assert.equal(p.niche[0]?.niche.name, name, title);
    assert.equal(p.urgent.length + p.feed.length, 0, title + ' must not appear twice');
    assert.match(nicheText(p.niche[0]), /example\.com/);
  }
});
test('AI news goes to the engineering channel', () => {
  for (const t of ['OpenAI launches GPT-6 for developers', 'Anthropic signs compute deal with chipmaker', 'SpaceX covertly used rival AI models, trained Grok on them']) {
    const p = plan(group([judge(item(t))]), [], now);
    assert.equal(p.niche[0]?.niche.name, 'AI', t);
    assert.equal(p.urgent.length + p.feed.length, 0, t);
  }
  assert.equal(plan(group([judge(item('Introducing GPT-6', { source: 'OpenAI', trust: 0, sector: 'tech' }))]), [], now).niche.length, 1);
});
test('AI chatter and other niches are unaffected', () => {
  for (const t of ['How to turn off AI assistants in your documents', 'AI chip stocks to watch in 2027', 'AI researchers share their hopes for the year'])
    assert.equal(plan(group([judge(item(t))]), [], now).niche.length, 0, t);
  assert.equal(judge(item('Rocket Lab wins satellite launch contract')).niche.name, 'Space');
  assert.equal(judge(item('Vertiv expands liquid cooling for AI chips')).niche.name, 'Data centre cooling & power');
});
test('serious niche news still goes to urgent only', () => {
  const p = plan(group([judge(item('Siemens Energy issues profit warning'))]), [], now);
  assert.equal(p.urgent.length, 1); assert.equal(p.niche.length, 0);
});
test('ordinary stock chatter stays out of engineering', () => {
  for (const x of ['Cameco Corp. stock falls Tuesday, underperforms market', 'Why Oklo stock could soar?', 'European navies expand drone fleets and autonomous units: 2027 preview'])
    assert.equal(plan(group([judge(item(x))]), [], now).niche.length, 0, x);
});

test('engineering accepts slower news that is too old for urgent', () => {
  const p = plan(group([judge(item('Siemens Energy issues profit warning', { time: now - 6 * 36e5 }))]), [], now);
  assert.equal(p.urgent.length, 0); assert.equal(p.niche.length, 1);
});

test('slower sources are only read every 30 minutes', () => {
  const list = [{ url: 'a' }, { url: 'b', every: 30 }];
  assert.equal(dueSources(list, {}, now).length, 2);
  assert.equal(dueSources(list, { b: now - 10 * 6e4 }, now).length, 1);
  assert.equal(dueSources(list, { b: now - 31 * 6e4 }, now).length, 2);
});
