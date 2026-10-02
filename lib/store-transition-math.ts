export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const cubic = (value: number) => {
  const t = clamp(value);
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export const phase = (progress: number, start: number, end: number) =>
  clamp((progress - start) / (end - start));

// Closed-form response of an underdamped mass-spring system after a unit step.
// It gives the fill a small, natural overshoot without frame-by-frame simulation.
function springStep(time: number, frequency = 5, dampingRatio = 0.78) {
  const t = clamp(time);
  const dampedFrequency = frequency * Math.sqrt(1 - dampingRatio ** 2);
  const decay = Math.exp(-dampingRatio * frequency * t);
  const phaseShift = (dampingRatio * frequency) / dampedFrequency;

  return (
    1 -
    decay *
      (Math.cos(dampedFrequency * t) +
        phaseShift * Math.sin(dampedFrequency * t))
  );
}

export function liquidState(progress: number) {
  const drainTime = phase(progress, 0.03, 0.74);
  const fillTime = phase(progress, 0.11, 0.9);
  const flow = phase(progress, 0.08, 0.86);
  const stream = Math.sin(Math.PI * flow);
  const settle = 1 - cubic(phase(progress, 0.74, 0.98));
  const destination = springStep(fillTime);
  const impact = phase(fillTime, 0.58, 0.9);

  // Torricelli-style drain, followed by damped surface oscillation in each tank.
  const source = Math.pow(1 - drainTime, 2);
  const sourceWave =
    Math.sin(drainTime * Math.PI * 3) *
    Math.exp(-1.8 * drainTime) *
    2.2 *
    settle;
  const destinationWave =
    (Math.sin(fillTime * Math.PI * 4.5) *
      Math.exp(-1.55 * fillTime) *
      2.8 +
      (destination - 1) * 8 * impact) *
    settle;
  const destinationScale =
    1 +
    clamp((destination - 1) * -0.22, -0.018, 0.012) * impact * settle;

  return {
    source,
    destination: clamp(destination, 0, 1.04),
    destinationScale,
    flow,
    stream: Math.max(0, stream),
    sourceWave,
    destinationWave,
  };
}
