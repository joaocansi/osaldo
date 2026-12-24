import { useEffect, useMemo, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type { AnalyticsRangeReport } from '../api/types';
import { shiftMonthKey } from '../api/types';

export type RangePreset = '1m' | '3m' | '6m' | '12m' | 'custom';

const MAX_CACHE_ENTRIES = 24;
const analyticsCache = new Map<string, AnalyticsRangeReport>();
const inflightRequests = new Map<string, Promise<AnalyticsRangeReport>>();

function cacheKey(refreshToken: number, start: string, end: string): string {
  return `${refreshToken}:${start}:${end}`;
}

function storeInCache(key: string, report: AnalyticsRangeReport): void {
  if (analyticsCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = analyticsCache.keys().next().value;
    if (oldest !== undefined) analyticsCache.delete(oldest);
  }
  analyticsCache.set(key, report);
}

function fetchAnalyticsCached(
  start: string,
  end: string,
  refreshToken: number,
): Promise<AnalyticsRangeReport> {
  const key = cacheKey(refreshToken, start, end);
  const cached = analyticsCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inflightRequests.get(key);
  if (pending) return pending;

  const req = saldoApi
    .getAnalyticsRange(start, end)
    .then((res) => {
      storeInCache(key, res);
      return res;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });
  inflightRequests.set(key, req);
  return req;
}

/**
 * Quietly warms up the default 3-month analytics report during browser idle time
 * so the very first click on the `Análises` tab renders in 0ms with zero loading flash.
 */
export function prefetchDefaultAnalytics(anchorMonth: string, refreshToken: number): void {
  const start = shiftMonthKey(anchorMonth, -2);
  const key = cacheKey(refreshToken, start, anchorMonth);
  if (analyticsCache.has(key) || inflightRequests.has(key)) return;
  void fetchAnalyticsCached(start, anchorMonth, refreshToken).catch(() => {
    // Ignore transient prefetch errors; active tab fetch will retry cleanly.
  });
}

/**
 * Manages the multi-month period range selector (`1M | 3M | 6M | 12M | Personalizado`)
 * inside `AnalyticsTab` and `MobileAnalyticsView` (never at the Shell root so preset/report
 * updates only re-render the Analytics screen).
 */
export function useAnalyticsRange(anchorMonth: string, refreshToken: number) {
  const [preset, setPreset] = useState<RangePreset>('3m');
  const [customStart, setCustomStart] = useState<string>(() => shiftMonthKey(anchorMonth, -2));
  const [customEnd, setCustomEnd] = useState<string>(anchorMonth);

  const { start, end } = useMemo(() => {
    switch (preset) {
      case '1m':
        return { start: anchorMonth, end: anchorMonth };
      case '3m':
        return { start: shiftMonthKey(anchorMonth, -2), end: anchorMonth };
      case '6m':
        return { start: shiftMonthKey(anchorMonth, -5), end: anchorMonth };
      case '12m':
        return { start: shiftMonthKey(anchorMonth, -11), end: anchorMonth };
      case 'custom':
        return customStart <= customEnd
          ? { start: customStart, end: customEnd }
          : { start: customEnd, end: customStart };
    }
  }, [preset, anchorMonth, customStart, customEnd]);

  const initialCached = analyticsCache.get(cacheKey(refreshToken, start, end)) ?? null;
  const [report, setReport] = useState<AnalyticsRangeReport | null>(initialCached);
  const [loading, setLoading] = useState<boolean>(!initialCached);

  useEffect(() => {
    const cached = analyticsCache.get(cacheKey(refreshToken, start, end));
    if (cached) {
      setReport(cached);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchAnalyticsCached(start, end, refreshToken)
      .then((res) => {
        if (active) setReport(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [start, end, refreshToken]);

  return {
    preset,
    setPreset,
    startMonth: start,
    endMonth: end,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    report,
    loading,
  };
}
