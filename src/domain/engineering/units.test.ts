import test from 'node:test';
import assert from 'node:assert/strict';
import {
  apiToSpecificGravity60F,
  convertFlow,
  convertPressure,
  convertSulfur,
  convertTemperature,
  convertViscosity,
  convertVolume,
  isCanonicalUnit,
  normalizeUnitSymbol,
  sg60FToDensityAt15_56C,
  specificGravity60FToApi,
} from './units';

test('temperature conversions and absolute zero guard', () => {
  const cToK = convertTemperature(0, '°C', 'K');
  assert.equal(cToK.ok, true);
  if (cToK.ok) assert.equal(cToK.value, 273.15);

  const kToC = convertTemperature(311.15, 'K', '°C');
  assert.equal(kToC.ok, true);
  if (kToC.ok) assert.ok(Math.abs(kToC.value - 38) < 1e-9);

  const subZero = convertTemperature(-300, '°C', 'K');
  assert.equal(subZero.ok, false);

  const missing = convertTemperature(null, '°C', 'K');
  assert.equal(missing.ok, false);
});

test('pressure conversions and negative absolute pressure guard', () => {
  const res = convertPressure(2.5, 'MPa', 'bar', 'absolute');
  assert.equal(res.ok, true);
  if (res.ok) assert.equal(res.value, 25);

  const negAbs = convertPressure(-1, 'kPa', 'bar', 'absolute');
  assert.equal(negAbs.ok, false);
});

test('API gravity, SG(60°F/60°F), and density@15.56°C round-trip with explicit reference conditions', () => {
  const sgRes = apiToSpecificGravity60F(47.4);
  assert.equal(sgRes.ok, true);
  if (sgRes.ok) {
    assert.ok(Math.abs(sgRes.value - 0.79094466) < 1e-5);
    assert.ok(sgRes.referenceCondition?.includes('60°F'));

    const backApi = specificGravity60FToApi(sgRes.value);
    assert.equal(backApi.ok, true);
    if (backApi.ok) assert.ok(Math.abs(backApi.value - 47.4) < 1e-6);

    const dens = sg60FToDensityAt15_56C(sgRes.value);
    assert.equal(dens.ok, true);
    if (dens.ok) {
      assert.ok(dens.value > 785 && dens.value < 795);
      assert.ok(dens.referenceCondition?.includes('15.56°C'));
    }
  }

  assert.equal(apiToSpecificGravity60F(null).ok, false);
  assert.equal(apiToSpecificGravity60F(150).ok, false);
});

test('sulfur mass% <-> mass ppm conversions enforce mass basis and bounds', () => {
  const toPpm = convertSulfur(0.008, 'mass%', 'mass ppm');
  assert.equal(toPpm.ok, true);
  if (toPpm.ok) assert.equal(toPpm.value, 80);

  const toPct = convertSulfur(10, 'mass ppm', 'mass%');
  assert.equal(toPct.ok, true);
  if (toPct.ok) assert.equal(toPct.value, 0.001);

  assert.equal(convertSulfur(-0.1, 'mass%', 'mass ppm').ok, false);
  assert.equal(convertSulfur(120, 'mass%', 'mass ppm').ok, false);
  assert.equal(convertSulfur(undefined, 'mass%', 'mass ppm').ok, false);
});

test('volume and flow conversions guard cross-basis mass vs volume conversion without density', () => {
  const bblToM3 = convertVolume(1000, 'bbl', 'm³');
  assert.equal(bblToM3.ok, true);
  if (bblToM3.ok) assert.ok(Math.abs(bblToM3.value - 158.9872949) < 1e-4);

  const sameBasisFlow = convertFlow(100, 'kBD', 'm³/h');
  assert.equal(sameBasisFlow.ok, true);

  const missingDensity = convertFlow(100, 't/h', 'bbl/d');
  assert.equal(missingDensity.ok, false);

  const withDensity = convertFlow(100, 't/h', 'm³/h', {
    densityKgM3: 800,
    referenceCondition: '15°C',
  });
  assert.equal(withDensity.ok, true);
  if (withDensity.ok) assert.equal(withDensity.value, 125);
});

test('viscosity conversion enforces explicit temperature and density for kinematic<->dynamic', () => {
  assert.equal(convertViscosity(4.5, 'mm²/s', 'cSt', null).ok, false);
  assert.equal(convertViscosity(4.5, 'mm²/s', 'mPa·s', 40).ok, false);

  const dyn = convertViscosity(4.5, 'mm²/s', 'mPa·s', 40, 820);
  assert.equal(dyn.ok, true);
  if (dyn.ok) assert.ok(Math.abs(dyn.value - 3.69) < 1e-6);
});

test('unit symbol normalization and canonical validator', () => {
  assert.equal(normalizeUnitSymbol('C'), '°C');
  assert.equal(normalizeUnitSymbol('1/10 mm'), '0.1 mm');
  assert.equal(normalizeUnitSymbol('ppm'), 'mass ppm');
  assert.equal(isCanonicalUnit('°C'), true);
  assert.equal(isCanonicalUnit('C'), false);
  assert.equal(isCanonicalUnit('1/10 mm'), false);
});
