# FlanticMC Multi-Page Website + Separate Paper Plugin

The site is split into independent pages, closely following the supplied reference videos (bold typography, thick black outlines, offset shadows, compact navigation, large hero panels, stacked vote/rule cards, and a dark footer):
- `index.html` — Home
- `leaderboard.html` — Leaderboard
- `players.html` — Searchable player directory and detailed player inspector
- `patrons.html` — Patrons
- `vote.html` — Vote
- `rules.html` — Rules
- `contact.html` — Contact

Each page has shared navigation and footer links. The layout adapts to phones and desktop screens. Theme: dark-gray background with FlanticMC light-blue (#46ADFF) accents. Phone and desktop layouts are separately responsive. No trailer/video is included.

## Publish on GitHub Pages
1. Create a GitHub repository.
2. Upload the contents of this folder to the repository root (not the outer ZIP folder).
3. Open repository Settings → Pages.
4. Deploy from branch `main`, folder `/ (root)`.

## Live server data and player inspection
The Paper plugin source is in `plugin/`. It publishes a live server snapshot to `data/stats.json` through the GitHub Contents API. The website uses this same JSON feed for the live player count, kills/deaths/playtime leaderboards, searchable player profiles, individual player statistics, and server details. Profiles include UUID, first/last seen, aggregate vanilla statistics, and live details (game mode, ping, health, experience, world and coordinates while online).

Build using Java 21 or newer and Maven:
```bash
cd plugin
mvn clean package
```
JAR: `plugin/target/FlanticStats-1.0.0.jar`

Install the JAR in the server `plugins/` folder, restart, then edit `plugins/FlanticStats/config.yml` with:
- GitHub owner
- Repository name
- Branch (normally `main`)
- Fine-grained GitHub token with Contents read/write access to this repository

Keep the token only in the plugin config, never in website files or public GitHub commits. Run `/flanticstats sync` to publish.

The plugin synchronizes every five minutes by default. Change `sync-interval-seconds` in `plugins/FlanticStats/config.yml`, or set it to `0` for manual-only syncing. The public profile includes player UUIDs and online coordinates by default; set `player-details.include-location: false` to omit coordinates. Keep the GitHub token out of `data/stats.json` and website code. The server needs outbound HTTPS access to `api.github.com`; GitHub Pages serves the committed snapshot as static JSON.

## Server details
- Server: FlanticMC
- Gamemode: Practice
- Java IP: `play.flanticmc.space`
- Bedrock IP: `play.flanticmc.space`
- Bedrock port: `25568`
- Discord: `https://discord.gg/bsjFa4ZJfn`
- Store: `https://store.flanticmc.space`

## Before launch
- Vote buttons are placeholders until you provide actual vote-site URLs.
- Starter server rules should be replaced with your final official rules.
- Contact form opens the visitor's email app; it does not pretend to submit to a website backend.
- Live stats and player profiles remain blank until the plugin is installed, configured and has completed its first sync.
