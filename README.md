# Discord news bot

Sends a 7am GMT briefing and urgent alerts for energy, engineering/tech and wider markets.
It runs free on GitHub, so your PC can be off.

## Setup (about 10 minutes)

### 1. Discord
1. Click **+** in Discord, then **Create My Own** and **For me and my friends**.
2. Make two text channels: `urgent` and `morning-briefing`.
3. For each one: **Edit Channel > Integrations > Webhooks > New Webhook > Copy Webhook URL**.

Treat webhook links like passwords. Anyone who has one can post in your channel.

### 2. GitHub
1. Create a free account at github.com, then a new **public** repository called `news-bot`, left empty.
   Public matters: GitHub's scheduler is only free without a minutes limit for public projects.
   People can see the code and settings, but not your webhook links.
2. In the repository: **Settings > Secrets and variables > Actions > New repository secret**. Add:
   - `DISCORD_URGENT` - the urgent channel's link
   - `DISCORD_BRIEFING` - the briefing channel's link
3. Upload everything in this folder, including the `.github` folder.
4. Open **Actions > News bot > Run workflow**. A "connected" message and a briefing should arrive within a couple of minutes.

### 3. Phone
1. Install Discord and sign in.
2. Set both channels to notify for **All Messages**.
3. In Discord's notification settings, set the push notification inactive timeout to 1 minute, so alerts reach your phone when your PC is on.

Alerts from 10pm to 7am are sent silently. For extra certainty, use your phone's Do Not Disturb as well.

## Labels
- 🔴 **URGENT** - reported by an established outlet
- 🟡 **EARLY REPORT** - fast source, not yet verified
- 🟠 **RUMOUR** - the headline itself relies on unnamed sources or speculation
- 🔵 **UPDATE** - an earlier unconfirmed report now carried by an established outlet

## Changing things
Edit `config.mjs`:
- `watchlist` - companies you follow, e.g. `['Shell', 'BP', 'Siemens Energy']`
- `urgentScore` - 7 gives more alerts, 9 gives fewer
- `timezone` - `UTC` is GMT all year. `Europe/London` keeps 7am UK time in summer.

Engineering channel: add a secret called `DISCORD_ENGINEERING` and niche stories (grid equipment, gas turbines, nuclear,
data centre cooling, chipmaking equipment, LNG/subsea, AI, space, defence electronics) are posted there silently.
Truly urgent ones still go to `urgent`. Edit `niches` and `nicheScore` in `config.mjs` to tune it.

Optional silent live-feed channels: add secrets `DISCORD_ENERGY`, `DISCORD_TECH` or `DISCORD_MARKETS`.

## Limits
- Checks are scheduled every 5 minutes, but GitHub can run them late or skip some when busy. The briefing can be late too.
- Ranking uses keyword rules, not AI. It will sometimes miss things or over-alert.
- X, Reddit and SEC filings are not included.
- It gives information, not trading advice. Check the source before acting.

## Test on this PC
    node bot.mjs --preview --briefing
    node --test
