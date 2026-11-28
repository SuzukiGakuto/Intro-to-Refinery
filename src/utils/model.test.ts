import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDatasetFromDir } from '../../scripts/validate-data';
import {
  calculateFractionYields,
  cumulativeYield,
  evaluateEconomicsDirection,
  evaluateHydrotreatingLoad,
  evaluateSpecFlags,
} from './model';

const dataset = loadDatasetFromDir(path.resolve(process.cwd(), 'data'));

test('cumulativeYield interpolates linearly and clamps endpoints', () => {
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;
  assert.equal(cumulativeYield(wti.cuts, 10), wti.cuts[0].cum_wt);
  assert.equal(cumulativeYield(wti.cuts, 500), wti.cuts[wti.cuts.length - 1].cum_wt);
  // Halfway between 175 (37.5) and 240 (51.5) is 207.5 -> 44.5
  assert.equal(cumulativeYield(wti.cuts, 207.5), 44.5);
});

test('switching from light sweet to heavy sour raises residual load substantially', () => {
  const knob = dataset.knobs[0];
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;
  const heavy = dataset.crudes.find((c) => c.id === 'arab-heavy')!;

  const wtiYields = calculateFractionYields(wti, 240, knob);
  const heavyYields = calculateFractionYields(heavy, 240, knob);

  assert.ok(heavyYields.residueWt > wtiYields.residueWt + 25);
  assert.equal(wtiYields.isAtRangeEdge, false);
});

test('cut slider triggers range-end warnings and spec flag transitions', () => {
  const knob = dataset.knobs[0];
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;

  const lowYields = calculateFractionYields(wti, knob.range.min, knob);
  assert.equal(lowYields.isAtRangeEdge, true);
  assert.equal(lowYields.edgeWarningSide, 'low');

  const highFlags = evaluateSpecFlags(270, wti, dataset.rules);
  assert.equal(highFlags['jet-freeze'].status, 'fail');
  assert.equal(highFlags['jet-flash'].status, 'ok');

  const lowFlags = evaluateSpecFlags(205, wti, dataset.rules);
  assert.equal(lowFlags['jet-flash'].status, 'fail');
  assert.equal(lowFlags['jet-freeze'].status, 'ok');
});

test('hydrotreating load scales with crude sulfur content', () => {
  assert.equal(evaluateHydrotreatingLoad(0.15, dataset.rules), 'low');
  assert.equal(evaluateHydrotreatingLoad(1.75, dataset.rules), 'medium');
  assert.equal(evaluateHydrotreatingLoad(2.85, dataset.rules), 'high');
});

test('economics spread direction updates cleanly', () => {
  assert.equal(evaluateEconomicsDirection(5, dataset.economics), 'jet');
  assert.equal(evaluateEconomicsDirection(0, dataset.economics), 'balanced');
  assert.equal(evaluateEconomicsDirection(-5, dataset.economics), 'diesel');
});
