# Duskwater — a fishing day

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yangzhid2020-ai/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yangzhid2020-ai/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for make.fun's "Make the best fishing game" bounty: a complete
browser fishing game at a dusk lake — cast, strike, fight the fish on a
tension meter, fill the creel, sell at the dock shop, upgrade your gear,
and see what each three-minute day was worth.

## How to play

- **Aim** with the mouse. **Hold** mouse or SPACE to charge the cast,
  **release** to throw. The power bar marks where open and deep water begin.
- Watch the bobber. Nibbles ripple; a real bite dives it with a **!** —
  **click / SPACE** to strike, quickly.
- **Hold to reel.** The fish rests and runs; a shake telegraphs each run.
  Ease off while it runs — tension past the snap point breaks the line.
- Land the fish, then **keep** it in the creel, **sell** it on the spot,
  or **release** it.
- **S** opens the dock shop (rod, line, bait, creel upgrades), **L** the
  day's log, **C** the fish codex, **P** pauses, **M** mutes.

Twelve species across four rarities live in the reed shallows, open water
and the deep far water — cast distance and bait decide what bites. A day
lasts three minutes of fading light and ends with a market tally; money,
upgrades and the codex carry into the next day.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Static files only, no build step, no network: `game/index.html` plus the
ES modules in `game/src/` (scene, fish art, mechanics, HUD, shop, audio —
all hand-drawn Canvas 2D and synthesised WebAudio, no libraries).

Screenshot scenes: `?shot=start|play|catch|shop&seed=N` stages a frozen,
deterministic frame of each moment.

MIT licensed — see [LICENSE](LICENSE).
