//! Integer-cent Brazilian Real (BRL) formatting and calendar arithmetic helpers.
//!
//! All dates in Saldo are stored as ISO-8601 `YYYY-MM-DD` strings and month keys
//! as `YYYY-MM` strings. Because ISO dates sort lexicographically, comparing two
//! month keys (`"2026-12" < "2027-01"`) is both exact and allocation-free.

use chrono::{Datelike, Local, NaiveDate};

/// Extracts the `YYYY-MM` month key from an ISO `YYYY-MM-DD` string.
pub fn to_month_key(iso_date: &str) -> String {
    iso_date.chars().take(7).collect()
}

/// Returns today's local date in `YYYY-MM-DD` format.
pub fn today_iso() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

/// Returns the current local month key in `YYYY-MM` format.
pub fn current_month_key() -> String {
    Local::now().format("%Y-%m").to_string()
}

/// Returns the current Unix timestamp in milliseconds.
pub fn now_millis() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

/// Returns the number of calendar days in the given `(year, month)` pair (handling leap years).
pub fn days_in_month(year: i32, month: u32) -> u32 {
    let (next_year, next_month) = if month == 12 {
        (year + 1, 1)
    } else {
        (year, month + 1)
    };
    let first_of_next =
        NaiveDate::from_ymd_opt(next_year, next_month, 1).expect("valid calendar date");
    first_of_next
        .pred_opt()
        .expect("previous day exists")
        .day()
}

/// Parses a `YYYY-MM` string into `(year, month)`. Falls back to `(2026, 1)` on malformed input.
pub fn parse_month_key(month_key: &str) -> (i32, u32) {
    let mut parts = month_key.split('-');
    let year = parts
        .next()
        .and_then(|s| s.parse::<i32>().ok())
        .unwrap_or(2026);
    let month = parts
        .next()
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(1)
        .clamp(1, 12);
    (year, month)
}

/// Shifts a `YYYY-MM` month key by `delta_months` (positive or negative).
///
/// Uses Euclidean division (`div_euclid` / `rem_euclid`) so negative offsets across
/// year boundaries (e.g. `2026-01` minus 1 month -> `2025-12`) always wrap cleanly.
pub fn add_months_to_key(month_key: &str, delta_months: i32) -> String {
    let (year, month) = parse_month_key(month_key);
    let total = year * 12 + (month as i32 - 1) + delta_months;
    let new_year = total.div_euclid(12);
    let new_month = (total.rem_euclid(12) + 1) as u32;
    format!("{:04}-{:02}", new_year, new_month)
}

/// Builds a valid `YYYY-MM-DD` date inside `month_key`, clamping `day` to the month's last day
/// (e.g., day 31 in February becomes Feb 28 or Feb 29).
pub fn clamp_date_in_month(month_key: &str, day: u32) -> String {
    let (year, month) = parse_month_key(month_key);
    let clamped_day = day.clamp(1, days_in_month(year, month));
    format!("{:04}-{:02}-{:02}", year, month, clamped_day)
}

/// Shifts an ISO `YYYY-MM-DD` date forward or backward by `delta_months`, clamping the day.
pub fn add_months_to_iso_date(iso_date: &str, delta_months: i32) -> String {
    let day = iso_date
        .split('-')
        .nth(2)
        .and_then(|d| d.parse::<u32>().ok())
        .unwrap_or(1);
    let shifted_month = add_months_to_key(&to_month_key(iso_date), delta_months);
    clamp_date_in_month(&shifted_month, day)
}

/// Formats an ISO date (`YYYY-MM-DD`) into compact Brazilian format (`DD/MM/YY`).
pub fn format_short_date_br(iso_date: &str) -> String {
    let parts: Vec<&str> = iso_date.split('-').collect();
    if parts.len() == 3 && parts[0].len() >= 4 {
        format!("{}/{}/{}", parts[2], parts[1], &parts[0][2..4])
    } else {
        iso_date.to_string()
    }
}

/// Formats integer cents into Brazilian Real currency string (e.g. `1677150` -> `"R$ 16.771,50"`).
pub fn format_brl_cents(cents: i64) -> String {
    let negative = cents < 0;
    let abs = cents.unsigned_abs();
    let reais = abs / 100;
    let frac = abs % 100;

    // Insert thousands separators (`.`) from right to left.
    let reais_str = reais.to_string();
    let mut grouped = String::with_capacity(reais_str.len() + reais_str.len() / 3);
    for (idx, ch) in reais_str.chars().rev().enumerate() {
        if idx > 0 && idx % 3 == 0 {
            grouped.push('.');
        }
        grouped.push(ch);
    }
    let formatted_reais: String = grouped.chars().rev().collect();

    if negative {
        format!("-R$ {},{:02}", formatted_reais, frac)
    } else {
        format!("R$ {},{:02}", formatted_reais, frac)
    }
}

/// Generates an inclusive sequence of `YYYY-MM` keys between `start_month` and `end_month`.
pub fn month_keys_between(start_month: &str, end_month: &str) -> Vec<String> {
    if start_month > end_month {
        return vec![start_month.to_string()];
    }
    let mut out = Vec::new();
    let mut cursor = start_month.to_string();
    // Cap at 120 months (10 years) to protect against malformed inputs.
    for _ in 0..120 {
        out.push(cursor.clone());
        if cursor >= end_month.to_string() {
            break;
        }
        cursor = add_months_to_key(&cursor, 1);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_brl_positive_negative_and_zero() {
        assert_eq!(format_brl_cents(0), "R$ 0,00");
        assert_eq!(format_brl_cents(111_111), "R$ 1.111,11");
        assert_eq!(format_brl_cents(1_677_150), "R$ 16.771,50");
        assert_eq!(format_brl_cents(-412_430), "-R$ 4.124,30");
    }

    #[test]
    fn shifts_months_and_clamps_leap_february() {
        assert_eq!(add_months_to_key("2026-01", -1), "2025-12");
        assert_eq!(add_months_to_key("2026-12", 1), "2027-01");
        assert_eq!(add_months_to_iso_date("2026-01-31", 1), "2026-02-28");
        assert_eq!(add_months_to_iso_date("2028-01-31", 1), "2028-02-29");
    }
}
