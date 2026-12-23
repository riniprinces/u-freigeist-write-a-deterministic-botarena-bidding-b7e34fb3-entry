// Deterministic BotArena bidding strategy
// ========================================
// Rules of the duel: 30 orders, each bot starts with 24 capacity, the
// lowest valid bid wins an order (seat 1 takes ties), and the winner
// spends `size` capacity. Fulfilling an order costs 3 per unit, so a bid
// only makes sense strictly above 3*size and at or below the ceiling.
//
// How this bot decides, per order:
//   1. Validity gate. Pass when size > capacity (cannot fulfil) or when
//      ceiling <= 3*size (no bid can both cover cost and respect the
//      ceiling). These passes are mandatory; every other pass is a choice.
//   2. Scarcity check. Compare remaining capacity with the orders still
//      to come. Early, with many orders left and little capacity, only
//      orders with strong margin per capacity unit are worth chasing;
//      thin ones are passed so capacity survives for denser orders.
//      Late, or when capacity is plentiful relative to what remains,
//      the bar drops to nothing: unused capacity at the end is worth 0,
//      so any positive-margin order is worth taking.
//   3. Bid shading. Start from the ceiling and give away a share of the
//      margin above cost. The give-away share grows as the duel runs
//      down (winning matters more than margin late) and grows slightly
//      for high-density orders (more room to undercut a rival). Seat 2
//      shades one extra unit because seat 1 wins ties, so matching a
//      likely rival bid loses from seat 2.
//   4. Final clamp into (3*size, ceiling], guaranteeing validity.
//
// Everything is integer arithmetic on the input fields: no randomness,
// no clock, no network. Same input bytes always produce the same output.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir: string = process.env.BOTARENA_INPUT_DIR ?? "/input";
const outputDir: string = process.env.BOTARENA_OUTPUT_DIR ?? "/output";

const TOTAL_ORDERS = 30;
const START_CAPACITY = 24;
const UNIT_COST = 3;

type Row = {
  readonly orderNo: number;
  readonly units: number;
  readonly cap: number;
  readonly roomLeft: number;
  readonly seat: number;
};

const clamp = (value: number, lo: number, hi: number): number =>
  value < lo ? lo : value > hi ? hi : value;

/** Fraction of the duel already played, 0 at order 1 and 1 at order 30. */
function duelPhase(orderNo: number): number {
  return clamp((orderNo - 1) / (TOTAL_ORDERS - 1), 0, 1);
}

/**
 * Minimum margin-per-unit worth chasing right now. High early when
 * capacity is the bottleneck; decays with phase and with spare capacity.
 */
function densityThreshold(phase: number, roomLeft: number, orderNo: number): number {
  const ordersRemaining = Math.max(1, TOTAL_ORDERS - orderNo + 1);
  // Capacity available per remaining order; >= ~1.5 means capacity is
  // not really scarce any more.
  const roomPerOrder = roomLeft / ordersRemaining;
  const scarcity = clamp(1.5 - roomPerOrder, 0, 1.5) / 1.5;
  return 2.2 * scarcity * (1 - phase);
}

/** Share of the above-cost margin surrendered to win, in [0, 0.92]. */
function surrenderShare(phase: number, density: number, roomLeft: number): number {
  const latePush = 0.5 * phase;
  const densityBonus = clamp(density * 0.025, 0, 0.15);
  // A nearly-full capacity bar late in the duel should be spent, not saved.
  const spendIt = phase > 0.6 && roomLeft >= START_CAPACITY / 2 ? 0.1 : 0;
  return clamp(0.3 + latePush + densityBonus + spendIt, 0, 0.92);
}

function answerFor(row: Row): string {
  const floor = UNIT_COST * row.units;
  if (row.units > row.roomLeft || row.cap <= floor) {
    return "pass";
  }

  const headroom = row.cap - floor;
  const density = headroom / row.units;
  const phase = duelPhase(row.orderNo);

  // Save scarce early capacity for denser orders; never skip late.
  if (phase < 0.8 && density < densityThreshold(phase, row.roomLeft, row.orderNo)) {
    return "pass";
  }

  const giveBack = Math.floor(headroom * surrenderShare(phase, density, row.roomLeft));
  let bid = row.cap - giveBack;

  // Seat 2 loses ties, so step one unit below the shaded bid if the
  // result still clears cost with a unit to spare.
  if (row.seat === 2 && bid - 1 > floor) {
    bid -= 1;
  }

  return String(clamp(bid, floor + 1, row.cap));
}

function parseRows(text: string): Row[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
  if (lines.length === 0) return [];
  const count = Number.parseInt(lines[0], 10);
  const rows: Row[] = [];
  for (let i = 0; i < count; i++) {
    const fields = (lines[i + 1] ?? "").split(/\s+/).map((f) => Number(f));
    rows.push({
      orderNo: fields[0],
      units: fields[1],
      cap: fields[2],
      roomLeft: fields[3],
      seat: fields[4],
    });
  }
  return rows;
}

function run(): void {
  const fileName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
  if (fileName === undefined) return;
  const id = fileName.slice(0, fileName.length - 3);
  const rows = parseRows(readFileSync(join(inputDir, fileName), "utf8"));
  const answers = rows.map(answerFor);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, id + ".out"), answers.join("\n") + "\n", "utf8");
}

run();
