# Imposter

A zero-backend party game for family get-togethers. One secret word, one (or more) Imposters, and just enough chaos for a 10–20 minute round.

Play on **synced phones** or **pass one phone** around the table. No accounts, no database, no WebSockets.

## How to play

1. Choose **Synced Phones** or **Pass One Phone**.
2. Set the player count (3 or more), Imposter count, category, and whether the Imposter gets a category hint.
3. Each player privately peeks at their card:
   - Crew sees the secret word and category.
   - The Imposter sees **IMPOSTER**, plus the category hint if that toggle is on.
4. Hide the card. The starter gives a one-word clue, then everyone else follows.
5. Discuss, vote, then tap **Reveal Answer** to check the word and Imposter.
6. **Next Round** deals a fresh word and a new Imposter.

Custom words accept commas or new lines, which is handy for family inside jokes.

## Zero-backend sync

The host creates a 4-letter game code and a shareable URL. That URL encodes the code, player count, Imposter count, category, hint toggle, round number, and any custom words.

Every phone runs the same deterministic engine:

- A PRNG is seeded from the game code, round number, and setup.
- The word deck is shuffled once per game, so consecutive rounds do not immediately repeat.
- Imposter seats and the “Starts first” player are derived from the same seed.

Same link + same round = same word, same Imposters, same starter. Refreshing a phone does not reshuffle the round.

## Local development

```bash
npm install
npm run dev
npm test
npm run build
```

`npm run build` writes the static site to `dist/`.

## Deploy on Cloudflare Pages

This app is a static Vite site. In Cloudflare Pages:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` |
| Node.js version | `22` (optional `NODE_VERSION=22`) |

Cloudflare Pages will rebuild on every push to `main` and create preview deployments for pull requests.

## Stack

Vite, React, TypeScript, and a tiny client-side QR helper. The game logic lives in `src/engine` and is covered by unit tests.
