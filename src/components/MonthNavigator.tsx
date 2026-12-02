'use client';

import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, getCurrentMonthKey, shiftMonthKey } from '@/lib/format';

interface MonthNavigatorProps {
  /** 'YYYY-MM' ou 'ALL' */
  selectedMonth: string;
  availableMonths: string[];
  allowAll?: boolean;
  label?: string;
  onChange: (month: string) => void;
}

export function MonthNavigator({
  selectedMonth,
  availableMonths,
  allowAll = false,
  label = 'Período exibido',
  onChange,
}: MonthNavigatorProps) {
  const currentMonth = getCurrentMonthKey();

  // Garante que o mês atual e o selecionado sempre apareçam no dropdown
  const monthOptions = Array.from(
    new Set([
      currentMonth,
      ...(selectedMonth !== 'ALL' ? [selectedMonth] : []),
      ...availableMonths,
    ])
  ).sort((a, b) => b.localeCompare(a));

  const isAll = selectedMonth === 'ALL';

  function handlePrev() {
    if (isAll) {
      onChange(monthOptions[0] ?? currentMonth);
      return;
    }
    onChange(shiftMonthKey(selectedMonth, -1));
  }

  function handleNext() {
    if (isAll) {
      onChange(currentMonth);
      return;
    }
    onChange(shiftMonthKey(selectedMonth, 1));
  }

  return (
    <div className="month-bar" role="region" aria-label="Navegação por mês">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Calendar size={20} color="var(--green-800)" />
        <span style={{ fontWeight: 600, color: 'var(--green-900)' }}>{label}</span>
      </div>

      <div className="month-nav-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handlePrev}
          aria-label="Mês anterior"
        >
          <ChevronLeft size={18} />
          Anterior
        </button>

        <select
          className="month-select"
          aria-label="Selecionar mês"
          value={selectedMonth}
          onChange={(e) => onChange(e.target.value)}
        >
          {allowAll && <option value="ALL">Todos os meses (agrupados)</option>}
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleNext}
          aria-label="Próximo mês"
        >
          Próximo
          <ChevronRight size={18} />
        </button>

        {allowAll && !isAll && (
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onChange('ALL')}
          >
            Ver todos
          </button>
        )}
      </div>
    </div>
  );
}
