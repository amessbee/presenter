export const mix = (a, b, p) => a + (b - a) * p;
export const ease = (t) => {
  const p = Math.max(0, Math.min(1, t));
  return p * p * p * (p * (p * 6 - 15) + 10);
};
export const ramp = (t, start, end) => ease((t - start) / (end - start));
/** An authored hold followed by a smooth transition to the next value. */
export function sampleStops(stops, t) {
  let value = stops[0].value;
  for (let i = 1; i < stops.length; i++) {
    const next = stops[i];
    if (t < next.at)
      return mix(value, next.value, ramp(t, next.at - (next.travel ?? 1.5), next.at));
    value = next.value;
  }
  return value;
}
