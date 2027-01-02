// ============ YOUR SETTINGS - safe to edit ============
export const settings = {
  timezone: 'UTC',            // GMT all year. Use 'Europe/London' to follow UK clock changes.
  briefingHour: 7,            // 7 = 7am
  quietStart: 22,             // from 10pm alerts still arrive, but silently...
  quietEnd: 7,                // ...until 7am
  urgentScore: 8,             // lower = more urgent alerts, higher = fewer
  feedScore: 5,               // same, for the optional silent channels
  nicheScore: 4,              // same, for the engineering channel
  nicheMaxAgeHours: 12,
  maxNichePerRun: 5,
  maxUrgentPerRun: 4,         // stops one big event flooding your phone
  urgentMaxAgeMinutes: 180,   // never alert on news older than this
  briefingCounts: { energy: 8, tech: 5, markets: 5 },
};

// Companies or tickers you care about. News naming these scores higher.
// Example: ['Shell', 'BP', 'Siemens Energy', 'GE Vernova']
export const watchlist = [];

// Stories matching these go to the engineering channel, labelled with the niche.
// The first match wins. Edit the words between the | signs to tune a niche.
// `news` is optional: extra words that make a story in that niche worth sending.
export const niches = [
  { name: 'Nuclear & uranium', icon: '☢️', match: /\b(uranium|small modular reactors?|smrs?|nuclear (?:power|plants?|reactors?|energy|fuel)|cameco|bwx technologies|bwxt|oklo|nuscale|kazatomprom)\b/i },
  { name: 'Gas turbines & on-site power', icon: '🔥', match: /\b(gas turbines?|turbine orders?|ge vernova|siemens energy|bloom energy|fuel cells?|on-?site power|behind-the-meter)\b/i },
  { name: 'Grid equipment', icon: '🔌', match: /\b(transformers?(?! (?:model|architecture))|switchgear|substations?|transmission lines?|power grid|grid equipment|electric grid|high-voltage|hvdc|subsea cables?|prysmian|nexans|hubbell|hitachi energy|eaton)\b/i },
  { name: 'Data centre cooling & power', icon: '❄️', match: /\b(liquid cooling|vertiv|modine|nvent|data cent(?:er|re)s?.{0,60}(?:power|cooling|grid|electricity|megawatts?|gigawatts?|[mg]w)|(?:power|cooling|grid|electricity|megawatts?|gigawatts?).{0,60}data cent(?:er|re)s?)\b/i },
  { name: 'Chipmaking equipment', icon: '🔬', match: /\b(asml|asm international|be semiconductor|besi|applied materials|lam research|tokyo electron|kla|lithography|euv|duv|chip(?:making)? (?:equipment|tools?|gear)|advanced packaging|chip packaging)\b/i },
  { name: 'LNG & subsea engineering', icon: '🚢', match: /\b(technip energies|technipfmc|subsea ?7|saipem|lng (?:projects?|terminals?|plants?|export)|subsea|fpso|offshore (?:contract|project|field))\b/i },
  { name: 'AI', icon: '🤖', match: /\b(openai|chatgpt|gpt-?\d[\w.]*|anthropic|claude (?:opus|sonnet|haiku|fable|code|ai|\d)|deepmind|gemini (?:ai|\d|pro|flash|ultra)|google['’]s gemini|mistral ai|deepseek|qwen|xai|grok|hugging ?face|artificial intelligence|(?:generative|agentic) ai|large language models?|llms?|(?:ai|foundation|frontier|reasoning|world|open-weight) models?|ai (?:agents?|labs?|chips?|start-?ups?|research(?:ers)?|safety|systems?|assistants?|compute|infrastructure|regulations?|rules|laws?|act|bill))\b/i,
    news: /\b(launch(?:es|ed)?|releas(?:es|ed)|unveil(?:s|ed)?|introduc(?:es|ed|ing)|debuts?|open-sourc(?:es|ed)|rolls? out|trained|breach(?:ed)?|hack(?:ed)?|stolen|theft|bans?|banned|blocks?|restricts?|limits|ipo|raises?|valuation|breakthrough|outage)\b/i },
  { name: 'Space', icon: '🛰️', match: /\b(rocket lab|planet labs|spacex|satellites?|rocket launch|launch vehicle|orbital)\b/i },
  { name: 'Defence electronics & drones', icon: '🛡️', match: /\b(hensoldt|kratos|aerovironment|anduril|thales|leonardo|saab|radars?|(?:drones?|missiles?|air[- ]defen[cs]e|defen[cs]e).{0,60}(?:contracts?|orders?|procurement|production|deal)|(?:contracts?|orders?|procurement|deal).{0,60}(?:drones?|missiles?|air[- ]defen[cs]e))\b/i },
];

const google = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:1d')}&hl=en-GB&gl=GB&ceid=GB:en`;
const bluesky = a => `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${a}&limit=30&filter=posts_no_replies`;

// trust: 2 = official or major outlet, 1 = trade press, 0 = company press releases
// fast: true = very quick but unverified, so its alerts are labelled EARLY REPORT
export const sources = [
  { name: 'FinancialJuice', type: 'telegram', trust: 1, fast: true, url: 'https://t.me/s/financialjuice' },
  { name: 'Reuters', type: 'bluesky', trust: 2, url: bluesky('reuters.com') },
  { name: 'Bloomberg', type: 'bluesky', trust: 2, url: bluesky('bloomberg.com') },
  { name: 'AP', type: 'bluesky', trust: 2, url: bluesky('apnews.com') },
  { name: 'Axios', type: 'bluesky', trust: 2, url: bluesky('axios.com') },
  { name: 'CNBC', trust: 2, url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { name: 'CNBC', trust: 2, url: 'https://www.cnbc.com/id/19836768/device/rss/rss.html' },
  { name: 'CNBC', trust: 2, url: 'https://www.cnbc.com/id/19854910/device/rss/rss.html' },
  { name: 'BBC', trust: 2, url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { name: 'BBC', trust: 2, url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { name: 'MarketWatch', trust: 2, url: 'https://feeds.content.dowjones.io/public/rss/mw_bulletins' },
  { name: 'Federal Reserve', trust: 2, url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { name: 'ECB', trust: 2, url: 'https://www.ecb.europa.eu/rss/press.html' },
  { name: 'Bank of England', trust: 2, url: 'https://www.bankofengland.co.uk/rss/news' },
  { name: 'investingLive', trust: 1, url: 'https://investinglive.com/feed/news' },
  { name: 'FXStreet', trust: 1, url: 'https://www.fxstreet.com/rss/news' },
  { name: 'OilPrice', trust: 1, sector: 'energy', url: 'https://oilprice.com/rss/main' },
  { name: 'Rigzone', trust: 1, sector: 'energy', url: 'https://www.rigzone.com/news/rss/rigzone_latest.aspx' },
  { name: 'EIA', trust: 2, sector: 'energy', url: 'https://www.eia.gov/rss/todayinenergy.xml' },
  { name: 'Utility Dive', trust: 1, sector: 'energy', url: 'https://www.utilitydive.com/feeds/news/' },
  { name: 'World Nuclear News', trust: 1, sector: 'energy', url: 'https://www.world-nuclear-news.org/rss' },
  { name: 'PR Newswire', trust: 0, sector: 'energy', url: 'https://www.prnewswire.com/rss/energy-latest-news/energy-latest-news-list.rss' },
  { name: 'The Register', trust: 1, sector: 'tech', url: 'https://www.theregister.com/headlines.atom' },
  { name: 'IEEE Spectrum', trust: 1, sector: 'tech', url: 'https://spectrum.ieee.org/feeds/feed.rss' },
  { name: 'EE Times', trust: 1, sector: 'tech', url: 'https://www.eetimes.com/feed/' },
  { name: 'Semiconductor Engineering', trust: 1, sector: 'tech', url: 'https://semiengineering.com/feed/' },
  { name: 'The Robot Report', trust: 1, sector: 'tech', url: 'https://www.therobotreport.com/feed/' },
  { name: 'POWER Magazine', trust: 1, sector: 'energy', url: 'https://www.powermag.com/feed/' },
  { name: 'T&D World', trust: 1, sector: 'energy', url: 'https://www.tdworld.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D' },
  { name: 'Data Center Dynamics', trust: 1, sector: 'tech', url: 'https://www.datacenterdynamics.com/en/rss/' },
  { name: 'Data Center Knowledge', trust: 1, sector: 'tech', url: 'https://www.datacenterknowledge.com/rss.xml' },
  { name: 'Breaking Defense', trust: 1, sector: 'tech', url: 'https://breakingdefense.com/feed/' },
  { name: 'Defense News', trust: 1, sector: 'tech', url: 'https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml' },
  { name: 'DigiTimes', trust: 1, sector: 'tech', url: 'https://www.digitimes.com/rss/daily.xml' },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('(transformers OR switchgear OR "grid equipment" OR Prysmian OR Hubbell OR "Siemens Energy" OR "Hitachi Energy" OR "GE Vernova" OR "gas turbine" OR "Bloom Energy")') },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('(uranium OR "small modular reactor" OR Cameco OR Oklo OR "BWX Technologies")') },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('(ASML OR "ASM International" OR "BE Semiconductor" OR Vertiv OR Modine OR nVent OR "liquid cooling")') },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('("Technip Energies" OR "Subsea 7" OR Subsea7 OR TechnipFMC OR Saipem OR "LNG project")') },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('(Hensoldt OR Kratos OR AeroVironment OR "Rocket Lab" OR "Planet Labs")') },
  { name: 'OpenAI', trust: 0, sector: 'tech', every: 30, url: 'https://openai.com/news/rss.xml' },
  { name: 'Google DeepMind', trust: 0, sector: 'tech', every: 30, url: 'https://deepmind.google/blog/rss.xml' },
  { name: 'TechCrunch', trust: 1, sector: 'tech', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { name: 'The Verge', trust: 1, sector: 'tech', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml' },
  { name: 'The Decoder', trust: 1, sector: 'tech', url: 'https://the-decoder.com/feed/' },
  { name: 'Google News', type: 'google', trust: 1, every: 30, url: google('(OpenAI OR Anthropic OR DeepMind OR "Mistral AI" OR DeepSeek OR xAI OR "AI model" OR "AI chip")') },
  { name: 'Google News', type: 'google', trust: 1, url: google('site:reuters.com (oil OR gas OR energy OR OPEC OR power)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('("in talks" OR "sources say" OR "people familiar" OR "considering a bid") (oil OR gas OR energy OR utility OR chipmaker OR engineering)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('(site:londonstockexchange.com OR site:investegate.co.uk) (energy OR oil OR gas OR power OR engineering) (acquisition OR offer OR "trading update" OR results)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('(semiconductor OR robotics OR aerospace OR "grid equipment") (acquire OR "export controls" OR "profit warning" OR contract)') },
];

// Google News also carries low-quality sites, so only these publishers are accepted.
export const googlePublishers = /^(reuters|bloomberg|financial times|ft\.com|bbc|cnbc|wsj|the wall street journal|associated press|ap news|the guardian|the times|the telegraph|sky news|city am|marketwatch|barron|investegate|london stock exchange|s&p global|argus|upstream|energynow|world oil|offshore|proactive|politico|axios|nikkei|fortune|the information|spacenews|mining\.com|gcaptain|marketscreener|www\.marketscreener)/i;
