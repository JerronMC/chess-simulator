# Chess Simulator (by Ron)

2D competitive chess for phones. Owner and admin: **Jerron**.

## How it works
GitHub Pages only serves files. It cannot store accounts. So there are two parts:

| Part | Where it runs |
|---|---|
| The game (HTML, CSS, JS) | GitHub Pages |
| Accounts, saves, matches, chat, bans (`worker.js`, `hub.js`) | Your own Cloudflare Worker with a Durable Object (no Supabase, no Firebase) |

Cloudflare has a free plan with usage limits. Check the current limits on their site.

## Setup

### 1. Put the files on GitHub
Create a repository. Upload everything **inside** the `Chess-Simulator` folder to the top level of the repository. All files sit side by side, with no subfolders.

### 2. Deploy the server
**With the Cloudflare website:** Workers & Pages > Create > import your GitHub repository.
- Project name: `chess-simulator`
- Root directory: leave as the repository root
- Build command: leave empty
- Deploy command: `npx wrangler deploy`

**Or with a computer that has Node.js:**
```
npx wrangler login
npx wrangler deploy
```

### 3. Set the owner key (do this before anyone plays)
In the Worker: Settings > Variables and Secrets > add a **Secret** named `OWNER_KEY` with a long private value.
(Command line: `npx wrangler secret put OWNER_KEY`)
Never put this key in GitHub.

### 4. Connect the game to the server
Edit `config.json` and use your Worker address, starting with `wss://`:
```json
{"server":"wss://chess-simulator.YOURNAME.workers.dev"}
```

### 5. Turn on GitHub Pages
Repository Settings > Pages > Deploy from a branch > `main` > `/ (root)`.

Optional: add a Worker variable `ALLOWED_ORIGIN` = `https://YOURNAME.github.io` (no path, no final slash) so other websites cannot use your server.

### 6. Create the owner account
Open your game, tap **Create account**, enter the username `Jerron`. An **Owner key** box appears. Enter your `OWNER_KEY`. Nobody can register `Jerron` without it.

## Test on a computer first (optional)
```
OWNER_KEY=mytestkey node local.js
```
Windows PowerShell: `$env:OWNER_KEY="mytestkey"; node local.js`
Open http://localhost:8080. Saves go to `save.db`. **Do not upload `save.db` to GitHub.** It holds account data.
Voice chat needs HTTPS or localhost.

## Features
- **Chess:** all legal moves, check, checkmate, stalemate, castling, en passant, promotion, resign, draw offer, threefold and 50-move claims, automatic draws (dead position, fivefold, 75-move), timeout. Tap or drag.
- **Mate names announced:** Fool's, Scholar's, Smothered, Back-Rank, Arabian (simple pattern detection).
- **Modes:** online matchmaking, ranked, 7 bot levels (relative strengths, not rated), friend code room, friend duel, rematch, spectate.
- **Social:** friend requests, online status, give Checoin, private chat, global chat, match chat, files up to 1 MB, voice chat, profiles, history.
- **Progression:** XP, levels, ranks, Checoin, Diamond, shop, inventory, daily and weekly missions, achievements, daily reward, capped offline earnings, 6 leaderboards with Refresh, redeem codes.
- **Server-side checks:** the server validates every move and calculates every reward. Also: hashed passwords, login attempt limit, daily limits on repeat-opponent rewards, 60-second disconnect forfeit, illegal move and disconnect counters.

## Admin Panel (Jerron only, enforced by the server)
Ban, Unban, Announcement, Create Code, Command Terminal (type `help`), plus: kick, mute/unmute, give or remove currency, give item, set level, set rank points, reset stats, reset password, delete account, view all accounts and account details, live matches (watch or end), delete/clear global chat, gameplay editor (time, increment, rewards, multiplier, ranked K, offline and gift limits, maintenance, registration, chat), end season, audit log.

"View account" shows account data, including match history and flags. It does not show passwords or private messages.

## Cheat Mode (Jerron only)
Match screen > gear > Cheat Mode. Green = checkmate in one. Red = captures. Blue = suggested move (computer estimate, not guaranteed best).
It works in bot games and private friend duels only, so tell your friend when you use it. It is disabled in ranked, random matchmaking and spectating.

## Limits to know
- Live matches, room codes and queues are held in memory. A server restart or redeploy ends them. Accounts and saves remain.
- Voice uses free STUN servers only. Some mobile networks block direct connections; fixing that needs a TURN server (add it in `voice.js`).
- iPhone Safari may not allow fullscreen. Use Share > Add to Home Screen.
- Notifications only work while the game is still running in the background, and not on every browser.
- Filipino language covers the main menu and screen titles.
- There is no email password recovery. The owner can reset player passwords. Keep Jerron's password safe.
- One server object serves everyone. It suits a small community, not thousands of players at once.
- Anti-cheat cannot detect a player using an outside chess engine.
- Not included yet: the "future features" from your design (tournaments, puzzles, academy, replay viewer, and so on).

## Season 2 additions
- **Global chat:** polls, reactions, edit, hold a message to open its menu (react, edit, delete, pin for owner), voice messages, mentions, code blocks (triple backticks) and tap-to-copy snippets (double backticks), slow mode, owner-only chat. Admin commands: `ownerchat on|off`, `slow <seconds>`.
- **Admins:** the owner can run `addadmin <user>` / `deladmin <user>`. Admins can moderate (ban, kick, mute, announce, chat tools) but cannot change economy or settings. No number limits on admin values.
- **New tabs:** Chess Book, Puzzles, Coaches, Community (groups with chat), Add Friends (player list), Notifications, Invite, Fix (voice check + TURN settings), Cheat (owner).
- **Also:** gamemode presets, 50+ new shop items, social links in bio, uncapped levels and ranks, glass and blur beta toggles in Settings (off by default).

## Season 2 part 2
- **No owner key:** the first account registered as `Jerron` becomes the owner. Register it yourself right after deploying, before sharing the link. `OWNER_KEY` is no longer used.
- **Buy Coins/Diamonds:** set a store link in Admin Panel > Economy (Ko-fi, Patreon, your shop). Players pay there, you send them a redeem code (Create Code), and they redeem it in the Buy screen. The game does not process payments itself.
- **Bots:** two new levels, Legend and Immortal (Immortal thinks for about 2 seconds per move).
- **Missions and achievements:** more daily, weekly and achievement goals. Rank screen shows the full ladder.
