import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStepNodeStatus,
  getConnectorEnergyStatus,
  detectTriggeredSurgeSegment,
} from '../src/utils/stepperState';

test('getStepNodeStatus returns completed, active, and upcoming accurately', () => {
  assert.equal(getStepNodeStatus(1, 1), 'active');
  assert.equal(getStepNodeStatus(2, 1), 'upcoming');
  assert.equal(getStepNodeStatus(3, 1), 'upcoming');

  assert.equal(getStepNodeStatus(1, 2), 'completed');
  assert.equal(getStepNodeStatus(2, 2), 'active');
  assert.equal(getStepNodeStatus(3, 2), 'upcoming');

  assert.equal(getStepNodeStatus(1, 3), 'completed');
  assert.equal(getStepNodeStatus(2, 3), 'completed');
  assert.equal(getStepNodeStatus(3, 3), 'active');
});

test('getConnectorEnergyStatus reflects idle, ready, surging, and energized states', () => {
  // On Step 1 before KTP uploaded -> idle
  assert.equal(
    getConnectorEnergyStatus({
      segmentIndex: 1,
      currentStep: 1,
      isSurgingSegment: false,
      isSourceStepReady: false,
    }),
    'idle'
  );

  // On Step 1 after KTP uploaded -> ready pre-charge
  assert.equal(
    getConnectorEnergyStatus({
      segmentIndex: 1,
      currentStep: 1,
      isSurgingSegment: false,
      isSourceStepReady: true,
    }),
    'ready'
  );

  // Just moved to Step 2 while surge active -> surging
  assert.equal(
    getConnectorEnergyStatus({
      segmentIndex: 1,
      currentStep: 2,
      isSurgingSegment: true,
      isSourceStepReady: true,
    }),
    'surging'
  );

  // Settled on Step 2 -> energized continuous flow
  assert.equal(
    getConnectorEnergyStatus({
      segmentIndex: 1,
      currentStep: 2,
      isSurgingSegment: false,
      isSourceStepReady: true,
    }),
    'energized'
  );

  // Segment 2 while on Step 2 with form incomplete -> idle
  assert.equal(
    getConnectorEnergyStatus({
      segmentIndex: 2,
      currentStep: 2,
      isSurgingSegment: false,
      isSourceStepReady: false,
    }),
    'idle'
  );
});

test('detectTriggeredSurgeSegment fires only on forward step progression', () => {
  assert.equal(detectTriggeredSurgeSegment(1, 2), 1);
  assert.equal(detectTriggeredSurgeSegment(2, 3), 2);
  assert.equal(detectTriggeredSurgeSegment(2, 1), null);
  assert.equal(detectTriggeredSurgeSegment(3, 2), null);
  assert.equal(detectTriggeredSurgeSegment(1, 1), null);
});
