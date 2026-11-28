export type StepNodeStatus = 'completed' | 'active' | 'upcoming';
export type ConnectorEnergyStatus = 'idle' | 'ready' | 'surging' | 'energized';

/**
 * Determine the visual state of a step node (1-indexed).
 */
export function getStepNodeStatus(stepIndex: number, currentStep: number): StepNodeStatus {
  if (currentStep > stepIndex) return 'completed';
  if (currentStep === stepIndex) return 'active';
  return 'upcoming';
}

/**
 * Determine the energy/animation state of a horizontal connector segment.
 * segmentIndex = 1 connects Step 1 -> Step 2
 * segmentIndex = 2 connects Step 2 -> Step 3
 */
export function getConnectorEnergyStatus(params: {
  segmentIndex: number;
  currentStep: number;
  isSurgingSegment: boolean;
  isSourceStepReady: boolean;
}): ConnectorEnergyStatus {
  const { segmentIndex, currentStep, isSurgingSegment, isSourceStepReady } = params;

  if (currentStep > segmentIndex) {
    return isSurgingSegment ? 'surging' : 'energized';
  }

  if (currentStep === segmentIndex && isSourceStepReady) {
    return 'ready';
  }

  return 'idle';
}

/**
 * Detect which connector segment (1 or 2) should fire a forward electric surge
 * when transitioning from prevStep to nextStep. Returns null on backward or no-op transitions.
 */
export function detectTriggeredSurgeSegment(prevStep: number, nextStep: number): number | null {
  if (nextStep <= prevStep) return null;
  if (prevStep === 1 && nextStep >= 2) return 1;
  if (prevStep === 2 && nextStep >= 3) return 2;
  return null;
}
