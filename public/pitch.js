// Pitch detection for the tuner (YIN). No DOM.

export const OPEN = [40, 45, 50, 55, 59, 64]; // standard tuning as MIDI notes, low E to high E

// Frequency in Hz of the pitch in buf, or null when there is no clear pitch.
// min / max: search range in Hz. buf must hold 2 periods of min.
export function detect(buf, sampleRate, min = 60, max = 500) {
  const tauMin = Math.floor(sampleRate / max);
  const tauMax = Math.min(Math.ceil(sampleRate / min), Math.floor(buf.length / 2) - 1);
  const w = buf.length - tauMax - 1;
  // Difference for each lag, then normalised by its running mean
  const d = new Float32Array(tauMax + 2);
  let sum = 0;
  d[0] = 1;
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let s = 0;
    for (let i = 0; i < w; i++) {
      const x = buf[i] - buf[i + tau];
      s += x * x;
    }
    sum += s;
    d[tau] = sum ? (s * tau) / sum : 1;
  }
  // First dip under the threshold, then down to its lowest point
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (d[tau] >= 0.15) continue;
    while (tau < tauMax && d[tau + 1] < d[tau]) tau++;
    // Parabola through 3 points gives the fraction of a sample
    const [a, b, c] = [d[tau - 1], d[tau], d[tau + 1]];
    const bend = a - 2 * b + c;
    return sampleRate / (tau + (bend ? (a - c) / (2 * bend) : 0));
  }
  return null;
}

// Nearest open string to a frequency, and how far off it is in cents (+ = sharp).
export function nearest(freq) {
  const midi = 69 + 12 * Math.log2(freq / 440);
  let string = 0;
  OPEN.forEach((n, i) => Math.abs(midi - n) < Math.abs(midi - OPEN[string]) && (string = i));
  return { string, cents: Math.round((midi - OPEN[string]) * 100) };
}
