import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDatasetFromDir } from '../../scripts/validate-data';
import { calculateFractionYields } from './model';
import { buildCduTowerCutGeometry, buildYieldSankeyLayout } from './sankeyModel';

const dataDir = path.resolve(process.cwd(), 'data');

test('buildYieldSankeyLayout preserves exact wt% values from calculateFractionYields and sums to ~100%', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const knob = dataset.knobs[0];
  for (const crude of dataset.crudes) {
    const yields = calculateFractionYields(crude, knob.range.default, knob);
    const layout = buildYieldSankeyLayout(crude, yields, knob.range.default, knob);

    assert.equal(layout.bands.length, 5);
    assert.ok(
      Math.abs(layout.totalWt - 100) <= 0.3,
      `Expected ${crude.id} totalWt ~100, got ${layout.totalWt}`
    );

    const keroBand = layout.bands.find((b) => b.id === 'kero-jet')!;
    const residueBand = layout.bands.find((b) => b.id === 'residue')!;
    assert.equal(keroBand.weightWt, yields.keroJetWt);
    assert.equal(residueBand.weightWt, yields.residueWt);
    assert.equal(residueBand.cutRangeLabel, `>${crude.provenance?.residue_cut_c ?? knob.atm_end_c}°C`);
    assert.ok(keroBand.pathD.startsWith('M '));
    assert.ok(keroBand.pathD.endsWith('Z'));
  }
});

test('raising keroEndPoint reallocates weight from diesel to kero-jet and expands CDU kero draw band', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const knob = dataset.knobs[0];
  const crude = dataset.crudes[0];

  const yLow = calculateFractionYields(crude, knob.range.min, knob);
  const yHigh = calculateFractionYields(crude, knob.range.max, knob);
  const sLow = buildYieldSankeyLayout(crude, yLow, knob.range.min, knob);
  const sHigh = buildYieldSankeyLayout(crude, yHigh, knob.range.max, knob);

  const keroLow = sLow.bands.find((b) => b.id === 'kero-jet')!;
  const keroHigh = sHigh.bands.find((b) => b.id === 'kero-jet')!;
  const dieselLow = sLow.bands.find((b) => b.id === 'diesel')!;
  const dieselHigh = sHigh.bands.find((b) => b.id === 'diesel')!;

  assert.ok(keroHigh.weightWt > keroLow.weightWt);
  assert.ok(dieselHigh.weightWt < dieselLow.weightWt);
  assert.ok(keroHigh.rightY1 - keroHigh.rightY0 > keroLow.rightY1 - keroLow.rightY0);

  const cduLow = buildCduTowerCutGeometry(knob.range.min, knob);
  const cduHigh = buildCduTowerCutGeometry(knob.range.max, knob);
  assert.ok(cduHigh.keroBandHeight > cduLow.keroBandHeight);
  assert.ok(cduHigh.dieselBandHeight < cduLow.dieselBandHeight);
  assert.equal(cduHigh.keroEndC, knob.range.max);
});

test('responsive Sankey layout auto-adjusts cleanly across phone, mid-size, and desktop widths', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const knob = dataset.knobs[0];

  for (const crude of dataset.crudes) {
    const yields = calculateFractionYields(crude, knob.range.default, knob);
    for (const width of [324, 560, 640, 940]) {
      const responsive = buildYieldSankeyLayout(crude, yields, knob.range.default, knob, width);
      assert.equal(responsive.viewBoxWidth, width);
      assert.equal(responsive.showSideFeed, width >= 620);
      assert.ok(responsive.viewBoxHeight <= 270);
      assert.ok(responsive.targetX > responsive.sourceX + responsive.sourceWidth + 60);
      assert.equal(responsive.bands.length, 5);
      for (let i = 1; i < responsive.bands.length; i += 1) {
        const prev = responsive.bands[i - 1];
        const curr = responsive.bands[i];
        assert.ok(
          curr.midYRight - prev.midYRight >= 24,
          `Expected >= 24px label spacing at width ${width} on ${crude.id}, got ${curr.midYRight - prev.midYRight}`
        );
      }
    }
  }
});
