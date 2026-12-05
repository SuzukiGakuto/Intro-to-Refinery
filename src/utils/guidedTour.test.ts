import assert from 'node:assert/strict';
import test from 'node:test';
import { loadDatasetFromDir } from '../../scripts/validate-data';
import {
  clampTourIndex,
  getTourProgressPercent,
  getTourStepCopy,
  GUIDED_TOUR_STEPS,
  parseInitialTourState,
  TOTAL_TOUR_STEPS,
} from './guidedTour';

test('guidedTour has 6 steps matching existing refinery node and concept IDs', () => {
  const ds = loadDatasetFromDir(`${process.cwd()}/data`);
  const nodeIds = new Set(ds.nodes.map((n) => n.id));
  const conceptIds = new Set(ds.concepts.map((c) => c.id));

  assert.equal(GUIDED_TOUR_STEPS.length, 6);
  assert.equal(TOTAL_TOUR_STEPS, 6);

  for (let i = 0; i < GUIDED_TOUR_STEPS.length; i++) {
    const step = GUIDED_TOUR_STEPS[i];
    assert.equal(step.stepNumber, i + 1);
    if (step.focusUnitId !== undefined) {
      assert.ok(nodeIds.has(step.focusUnitId), `Missing focus unit ${step.focusUnitId}`);
    }
    for (const id of step.highlightUnits) {
      assert.ok(nodeIds.has(id), `Missing highlight unit ${id}`);
    }
    for (const id of step.relatedUnitIds) {
      assert.ok(nodeIds.has(id), `Missing related unit ${id}`);
    }
    for (const cid of step.relatedConcepts ?? []) {
      assert.ok(conceptIds.has(cid), `Missing concept ${cid}`);
    }

    const jaCopy = getTourStepCopy(ds.i18nJa.ui.home, step.id);
    const enCopy = getTourStepCopy(ds.i18nEn.ui.home, step.id);
    assert.ok(jaCopy.headline.length > 0 && enCopy.headline.length > 0);
    assert.equal(jaCopy.points.length, 3);
    assert.equal(enCopy.points.length, 3);
  }
});

test('clampTourIndex, progress percentage, and parseInitialTourState behave deterministically', () => {
  assert.equal(clampTourIndex(-3), 0);
  assert.equal(clampTourIndex(99), 5);
  assert.equal(clampTourIndex(Number.NaN), 0);

  assert.equal(getTourProgressPercent(0), 17);
  assert.equal(getTourProgressPercent(2), 50);
  assert.equal(getTourProgressPercent(5), 100);

  assert.deepEqual(parseInitialTourState(''), { active: false, stepIndex: 0 });
  assert.deepEqual(parseInitialTourState('?tour=1'), { active: true, stepIndex: 0 });
  assert.deepEqual(parseInitialTourState('?tour=step-4'), { active: true, stepIndex: 3 });
  assert.deepEqual(parseInitialTourState('?tour=6'), { active: true, stepIndex: 5 });

  // Steps 1, 2, 4, 5, and 6 should not single out an arbitrary unit in an active focus box.
  for (const idx of [0, 1, 3, 4, 5]) {
    assert.equal(GUIDED_TOUR_STEPS[idx].focusUnitId, undefined);
  }
  // Step 2 (Crude Arrival) highlights only crude-tank; Desalter belongs to Step 3 (Separation).
  assert.deepEqual(GUIDED_TOUR_STEPS[1].highlightUnits, ['crude-tank']);
  assert.deepEqual(GUIDED_TOUR_STEPS[2].highlightUnits, ['desalter', 'cdu']);
  assert.equal(GUIDED_TOUR_STEPS[2].focusUnitId, 'cdu');
});
