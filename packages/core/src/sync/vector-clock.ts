/**
 * Vector clock causality utilities for conflict-free multi-device sync.
 */
export type VectorClock = Record<string, number>;
export type ClockRelation = 'equal' | 'before' | 'after' | 'concurrent';

/** Increments the logical counter for `deviceId` and returns a new clock. */
export function tickClock(clock: VectorClock, deviceId: string): VectorClock {
  return { ...clock, [deviceId]: (clock[deviceId] ?? 0) + 1 };
}

/** Merges two vector clocks by taking the component-wise maximum. */
export function mergeClocks(a: VectorClock, b: VectorClock): VectorClock {
  const merged: VectorClock = { ...a };
  for (const [device, count] of Object.entries(b)) {
    merged[device] = Math.max(merged[device] ?? 0, count);
  }
  return merged;
}

/** Compares clock `a` relative to `b` (`after` means `a` causally supersedes `b`). */
export function compareClocks(a: VectorClock, b: VectorClock): ClockRelation {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let aGreater = false;
  let bGreater = false;

  for (const key of keys) {
    const va = a[key] ?? 0;
    const vb = b[key] ?? 0;
    if (va > vb) aGreater = true;
    if (vb > va) bGreater = true;
  }

  if (!aGreater && !bGreater) return 'equal';
  if (aGreater && !bGreater) return 'after';
  if (!aGreater && bGreater) return 'before';
  return 'concurrent';
}
