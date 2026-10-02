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

export function liquidState(progress: number) {
  const drainTime = phase(progress, 0.02, 0.46);
  const flight = phase(progress, 0.08, 0.5);
  const fillTime = phase(progress, 0.45, 0.92);
  const impactTime = phase(progress, 0.47, 0.98);
  const impactEnergy = impactTime > 0 ? Math.exp(-3.8 * impactTime) : 0;
  const slosh =
    impactTime > 0
      ? Math.sin(impactTime * Math.PI * 5) * impactEnergy
      : 0;
  const hydraulicSurge =
    impactTime > 0
      ? Math.sin(impactTime * Math.PI) * impactEnergy * 0.045
      : 0;
  const destination = fillTime + hydraulicSurge;
  const compression =
    impactTime > 0
      ? Math.cos(impactTime * Math.PI * 4) *
        Math.exp(-5 * impactTime)
      : 0;

  // Torricelli-style drain followed by an impact-driven damped oscillation.
  const source = Math.pow(1 - drainTime, 2);
  const sourceWave =
    Math.sin(drainTime * Math.PI * 3) *
    Math.exp(-1.8 * drainTime) *
    2.6;
  const destinationWave = slosh * 5.8;
  const destinationTilt = impactEnergy * 6 + slosh * 6.5;
  const destinationScaleX = 1 + compression * 0.022;
  const destinationScaleY = 1 - compression * 0.04;
  const destinationKick = -slosh * 1.6;

  return {
    source,
    destination: clamp(destination, 0, 1.03),
    destinationKick,
    destinationScaleX,
    destinationScaleY,
    sourceWave,
    destinationWave,
    destinationTilt,
    flight,
    impactTime,
    impactEnergy,
  };
}
