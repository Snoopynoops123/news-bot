// ============ YOUR SETTINGS - safe to edit ============
export const settings = {
  timezone: 'UTC',            // GMT all year. Use 'Europe/London' to follow UK clock changes.
  briefingHour: 7,            // 7 = 7am
  quietStart: 22,             // from 10pm alerts still arrive, but silently...
  quietEnd: 7,                // ...until 7am
  urgentScore: 8,             // lower = more urgent alerts, higher = fewer
  feedScore: 5,               // same, for the optional silent channels
  maxUrgentPerRun: 4,         // stops one big event flooding your phone
  urgentMaxAgeMinutes: 180,   // never alert on news older than this
  briefingCounts: { energy: 8, tech: 5, markets: 5 },
};

// Companies or tickers you care about. News naming these scores higher.
// Example: ['Shell', 'BP', 'Siemens Energy', 'GE Vernova']
export const watchlist = [];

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
  { name: 'Google News', type: 'google', trust: 1, url: google('site:reuters.com (oil OR gas OR energy OR OPEC OR power)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('("in talks" OR "sources say" OR "people familiar" OR "considering a bid") (oil OR gas OR energy OR utility OR chipmaker OR engineering)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('(site:londonstockexchange.com OR site:investegate.co.uk) (energy OR oil OR gas OR power OR engineering) (acquisition OR offer OR "trading update" OR results)') },
  { name: 'Google News', type: 'google', trust: 1, url: google('(semiconductor OR robotics OR aerospace OR "grid equipment") (acquire OR "export controls" OR "profit warning" OR contract)') },
];

// Google News also carries low-quality sites, so only these publishers are accepted.
export const googlePublishers = /^(reuters|bloomberg|financial times|ft\.com|bbc|cnbc|wsj|the wall street journal|associated press|ap news|the guardian|the times|the telegraph|sky news|city am|marketwatch|barron|investegate|london stock exchange|s&p global|argus|upstream|energynow|world oil|offshore|proactive|politico|axios|nikkei|fortune|the information|marketscreener|www\.marketscreener)/i;
