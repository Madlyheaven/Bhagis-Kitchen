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
  const sourceDrain = cubic(phase(progress, 0.03, 0.76));
  const destinationFill = cubic(phase(progress, 0.14, 0.84));
  const flow = phase(progress, 0.08, 0.86);
  const stream = Math.sin(Math.PI * flow);
  const settle = phase(progress, 0.72, 0.96);
  const wave =
    (1 - settle) * Math.sin(progress * Math.PI * 5) * 1.6 +
    Math.sin(settle * Math.PI * 3) * (1 - settle) * 0.7;

  return {
    source: 1 - sourceDrain,
    destination: clamp(destinationFill),
    flow,
    stream: Math.max(0, stream),
    wave,
  };
}
