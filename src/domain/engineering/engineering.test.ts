import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDatasetFromDir } from '../../../scripts/validate-data';
import {
  assessCrudeAssayReadiness,
  evaluateDistillationModel,
  evaluateEconomicsSpreadModel,
  evaluateHydrotreatingDutyModel,
  evaluateLinearBlendFoundation,
  evaluateSpecTrendModel,
  interpolateBoilingTempFromYield,
  resolveCrudeEvidenceClassification,
  resolveSpecEvidenceClassification,
} from './index';

const dataDir = path.resolve(process.cwd(), 'data');

test('crude assay readiness reports TBP basis and explicit unknown density/viscosity/TAN', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;
  const readiness = assessCrudeAssayReadiness(wti);

  assert.equal(readiness.isVerifiedPrimaryAssay, false);
  assert.equal(readiness.distillationMethod, 'Conceptual TBP');
  assert.equal(readiness.yieldBasis, 'wt%');
  assert.equal(readiness.supportsCumulativeYieldCurve, true);
  assert.ok(readiness.availableProperties.includes('api'));
  assert.ok(readiness.availableProperties.includes('sulfur'));
  assert.ok(readiness.unknownProperties.includes('density'));
  assert.ok(readiness.unknownProperties.includes('viscosity'));
  assert.ok(readiness.unknownProperties.includes('tan'));
  assert.equal(resolveCrudeEvidenceClassification(wti), 'unverified');
});

test('distillation model evaluates yields and rejects vol% basis mismatch', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;
  const knob = dataset.knobs[0];

  const okRes = evaluateDistillationModel(wti, 240, knob);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.modelClassification, 'illustrative_conceptual_model');
    assert.equal(okRes.basis, 'wt%');
    assert.equal(okRes.yields.keroJetWt, 14.0);
    assert.equal(okRes.warnings.length >= 1, true);
  }

  const clamped = evaluateDistillationModel(wti, 999, knob);
  assert.equal(clamped.ok, true);
  if (clamped.ok) {
    assert.equal(clamped.yields.isAtRangeEdge, true);
    assert.equal(clamped.yields.edgeWarningSide, 'high');
  }

  const volMismatch = structuredClone(wti);
  volMismatch.provenance!.basis = 'vol%';
  const badRes = evaluateDistillationModel(volMismatch, 240, knob);
  assert.equal(badRes.ok, false);
});

test('inverse TBP interpolation computes temperature within range and returns null outside bounds', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const wti = dataset.crudes.find((c) => c.id === 'wti-light')!;

  const bp = interpolateBoilingTempFromYield(wti.cuts, 51.5);
  assert.equal(bp, 240);
  assert.equal(interpolateBoilingTempFromYield(wti.cuts, 1.0), null);
  assert.equal(interpolateBoilingTempFromYield(wti.cuts, 90.0), null);
});

test('hydrotreating duty never substitutes 0 for missing sulfur', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const missingSulfur = evaluateHydrotreatingDutyModel(null, dataset.rules);
  assert.equal(missingSulfur.ok, false);
  assert.equal(missingSulfur.load, null);

  const highSulfur = evaluateHydrotreatingDutyModel(2.85, dataset.rules);
  assert.equal(highSulfur.ok, true);
  assert.equal(highSulfur.load, 'high');
});

test('spec trend model and economics model return explicit classifications', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const arabHeavy = dataset.crudes.find((c) => c.id === 'arab-heavy')!;
  const trend = evaluateSpecTrendModel(265, arabHeavy, dataset.rules);
  assert.equal(trend.modelClassification, 'qualitative_relationship');
  assert.equal(trend.evaluations['jet-freeze'].status, 'fail');
  assert.equal(trend.evaluations['jet-sulfur'].status, 'warn');

  const econ = evaluateEconomicsSpreadModel(-5, dataset.economics);
  assert.equal(econ.direction, 'diesel');
  assert.equal(econ.modelClassification, 'illustrative_conceptual_model');

  const freezeSpec = dataset.specs.find((s) => s.id === 'jet-freeze')!;
  const naphthaSpec = dataset.specs.find((s) => s.id === 'naphtha-distillation')!;
  assert.equal(resolveSpecEvidenceClassification(freezeSpec), 'source_backed');
  assert.equal(resolveSpecEvidenceClassification(naphthaSpec), 'unverified');
});

test('linear blending foundation permits mass sulfur and matched-ref vol density, rejects nonlinear properties', () => {
  const sulfurBlend = evaluateLinearBlendFoundation('sulfur', [
    { id: 'c1', fraction: 0.4, basis: 'mass', propertyValue: 0.1, unit: 'mass%' },
    { id: 'c2', fraction: 0.6, basis: 'mass', propertyValue: 1.1, unit: 'mass%' },
  ]);
  assert.equal(sulfurBlend.ok, true);
  if (sulfurBlend.ok) assert.ok(Math.abs(sulfurBlend.blendedValue - 0.7) < 1e-9);

  const wrongBasis = evaluateLinearBlendFoundation('sulfur', [
    { id: 'c1', fraction: 0.5, basis: 'vol', propertyValue: 0.1, unit: 'mass%' },
    { id: 'c2', fraction: 0.5, basis: 'vol', propertyValue: 0.2, unit: 'mass%' },
  ]);
  assert.equal(wrongBasis.ok, false);
  if (!wrongBasis.ok) assert.equal(wrongBasis.reason, 'basis_mismatch');

  const missingProp = evaluateLinearBlendFoundation('density', [
    { id: 'c1', fraction: 0.5, basis: 'vol', propertyValue: 780, unit: 'kg/m³', referenceCondition: '15°C' },
    { id: 'c2', fraction: 0.5, basis: 'vol', propertyValue: null, unit: 'kg/m³', referenceCondition: '15°C' },
  ]);
  assert.equal(missingProp.ok, false);
  if (!missingProp.ok) assert.equal(missingProp.reason, 'missing_property');

  const nonlinear = evaluateLinearBlendFoundation('octane_ron', [
    { id: 'r1', fraction: 0.5, basis: 'vol', propertyValue: 95, unit: 'RON' },
    { id: 'r2', fraction: 0.5, basis: 'vol', propertyValue: 85, unit: 'RON' },
  ]);
  assert.equal(nonlinear.ok, false);
  if (!nonlinear.ok) assert.equal(nonlinear.reason, 'nonlinear_property_requires_index');
});
