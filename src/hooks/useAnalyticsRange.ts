import { useCallback, useEffect, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type { AnalyticsRangeReport } from '../api/types';
import { shiftMonthKey } from '../api/types';

export type RangePreset = '1m' | '3m' | '6m' | '12m' | 'custom';

/**
 * Manages the multi-month period range selector (`1M | 3M | 6M | 12M | Personalizado`)
 * shared between Desktop Analytics and Mobile Analytics & Budgets.
 */
export function useAnalyticsRange(anchorMonth: string, refreshToken: number) {
  const [preset, setPreset] = useState<RangePreset>('3m');
  const [customStart, setCustomStart] = useState<string>(shiftMonthKey(anchorMonth, -2));
  const [customEnd, setCustomEnd] = useState<string>(anchorMonth);
  const [report, setReport] = useState<AnalyticsRangeReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const resolveBounds = useCallback((): { start: string; end: string } => {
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

  const { start, end } = resolveBounds();

  useEffect(() => {
    let active = true;
    setLoading(true);
    saldoApi
      .getAnalyticsRange(start, end)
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
