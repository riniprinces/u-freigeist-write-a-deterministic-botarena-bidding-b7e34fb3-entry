# Deterministic BotArena Bidding Strategy

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/riniprinces/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-entry/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/riniprinces/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-entry/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding bot for BotArena duels: 30 orders, 24 starting
capacity, lowest valid bid wins, seat 1 wins ties, and fulfilling an order
costs 3 per unit.

## Strategy

- **Validity first.** Pass when `size > capacity` or `ceiling <= 3*size`,
  since no valid bid exists there. Every bid is clamped into
  `(3*size, ceiling]`, so an invalid bid is impossible.
- **Value density.** Orders are judged by margin per unit of capacity,
  `(ceiling - 3*size) / size`. Early in the duel, when capacity is scarce
  relative to the orders still to come, thin-margin orders are passed so
  capacity survives for denser ones.
- **Capacity-aware shading.** Bids start at the ceiling and give away a
  share of the above-cost margin. That share grows as the duel runs down
  (unused capacity is worthless at the end) and for high-density orders,
  so the bot gets more aggressive late or when capacity would be wasted.
- **Seat-aware ties.** Seat 2 loses ties, so it shades one extra unit
  lower whenever the result still clears cost.
- **Deterministic.** Pure arithmetic on the input fields: no randomness,
  no clock, no network. The same input always yields identical output.

## Run it

Place a single `<id>.in` file in `/input` (first line `N`, then `N` lines
of `order size ceiling capacity seat`), then:

```sh
node /bot/main.ts
```

Answers are written to `/output/<id>.out`, one per line: `pass` or a
whole-number bid. For local testing, `BOTARENA_INPUT_DIR` and
`BOTARENA_OUTPUT_DIR` can override the default `/input` and `/output`
directories. Node 22, built-in modules only.
