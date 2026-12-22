//! Vector clock causality utilities for conflict-free multi-device sync.
//!
//! Each device maintains a monotonic counter under its own `device_id`. Comparing two
//! vector clocks tells us whether one snapshot strictly supersedes the other (`After`/`Before`)
//! or whether two devices edited the same record concurrently (`Concurrent`).

use crate::core::domain::VectorClock;
use std::collections::BTreeSet;

/// Causal relationship between two [`VectorClock`] values.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ClockRelation {
    Equal,
    Before,
    After,
    Concurrent,
}

/// Returns a cloned clock with `device_id`'s logical counter incremented by 1.
pub fn tick_clock(clock: &VectorClock, device_id: &str) -> VectorClock {
    let mut next = clock.clone();
    let counter = next.entry(device_id.to_string()).or_insert(0);
    *counter += 1;
    next
}

/// Computes the element-wise maximum of two vector clocks.
pub fn merge_clocks(a: &VectorClock, b: &VectorClock) -> VectorClock {
    let mut merged = a.clone();
    for (device, &count) in b {
        let entry = merged.entry(device.clone()).or_insert(0);
        if count > *entry {
            *entry = count;
        }
    }
    merged
}

/// Compares clock `a` relative to `b` (`After` means `a` causally supersedes `b`).
pub fn compare_clocks(a: &VectorClock, b: &VectorClock) -> ClockRelation {
    let mut all_keys = BTreeSet::new();
    all_keys.extend(a.keys().cloned());
    all_keys.extend(b.keys().cloned());

    let mut a_greater = false;
    let mut b_greater = false;

    for key in all_keys {
        let va = *a.get(&key).unwrap_or(&0);
        let vb = *b.get(&key).unwrap_or(&0);
        if va > vb {
            a_greater = true;
        }
        if vb > va {
            b_greater = true;
        }
    }

    match (a_greater, b_greater) {
        (false, false) => ClockRelation::Equal,
        (true, false) => ClockRelation::After,
        (false, true) => ClockRelation::Before,
        (true, true) => ClockRelation::Concurrent,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compares_causal_and_concurrent_clocks() {
        let empty = VectorClock::new();
        let a1 = tick_clock(&empty, "desktop");
        let a2 = tick_clock(&a1, "desktop");
        let b1 = tick_clock(&empty, "mobile");

        assert_eq!(compare_clocks(&a1, &a1), ClockRelation::Equal);
        assert_eq!(compare_clocks(&a2, &a1), ClockRelation::After);
        assert_eq!(compare_clocks(&a1, &a2), ClockRelation::Before);
        assert_eq!(compare_clocks(&a1, &b1), ClockRelation::Concurrent);

        let merged = merge_clocks(&a2, &b1);
        assert_eq!(merged.get("desktop"), Some(&2));
        assert_eq!(merged.get("mobile"), Some(&1));
    }
}
