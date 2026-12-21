import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react-native';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;
const SHORT_DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

function formatDisplayDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const d = new Date(`${iso}T12:00:00`);
  const dow = Number.isNaN(d.getTime()) ? '' : ` · ${SHORT_DAYS[d.getDay()]}`;
  return `${parts[2]}/${parts[1]}/${parts[0]}${dow}`;
}

function shiftDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

/** Interactive Calendar Date Picker for Modern Mobile (formatted DD/MM/YYYY + expandable calendar grid). */
export function ModernDateField({
  p,
  label = 'Data',
  value,
  onChange,
}: {
  p: ModernPalette;
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const initialMonth = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 7) : toIsoDate(new Date()).slice(0, 7);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  const todayIso = toIsoDate(new Date());
  const [yStr, mStr] = viewMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  const pick = (iso: string) => {
    onChange(iso);
    setViewMonth(iso.slice(0, 7));
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
      <Pressable
        onPress={() => {
          if (!open && /^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
          setOpen((v) => !v);
        }}
        style={[
          styles.trigger,
          {
            backgroundColor: p.surfaceAlt,
            borderColor: open ? p.primary : p.border,
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>
          <Calendar size={15} color={p.ink} />
        </View>
        <Text style={[styles.valueText, { color: p.ink }]}>{formatDisplayDate(value)}</Text>
        {open ? <ChevronUp size={16} color={p.muted} /> : <ChevronDown size={16} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.calendarCard, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
          {/* Quick date shortcuts */}
          <View style={styles.shortcutRow}>
            {([
              ['Ontem', shiftDays(-1)],
              ['Hoje', todayIso],
              ['Amanhã', shiftDays(1)],
            ] as const).map(([lbl, iso]) => {
              const active = value === iso;
              return (
                <Pressable
                  key={lbl}
                  onPress={() => pick(iso)}
                  style={[
                    styles.shortcutBtn,
                    {
                      backgroundColor: active ? p.primary : p.surface,
                      borderColor: active ? p.primary : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? p.onPrimary : p.ink }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Month navigation */}
          <View style={styles.monthHeader}>
            <Pressable
              onPress={() => setViewMonth(addMonthsToKey(viewMonth, -1))}
              style={[styles.navBtn, { backgroundColor: p.surface, borderColor: p.border }]}
            >
              <ChevronLeft size={15} color={p.ink} />
            </Pressable>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.ink }}>
              {formatMonthLabel(viewMonth)}
            </Text>
            <Pressable
              onPress={() => setViewMonth(addMonthsToKey(viewMonth, 1))}
              style={[styles.navBtn, { backgroundColor: p.surface, borderColor: p.border }]}
            >
              <ChevronRight size={15} color={p.ink} />
            </Pressable>
          </View>

          {/* Weekday headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={[styles.weekCell, { color: p.muted }]}>{w}</Text>
            ))}
          </View>

          {/* Days grid */}
          <View style={styles.daysGrid}>
            {Array.from({ length: firstDow }, (_, idx) => (
              <View key={`empty-${idx}`} style={styles.daySlot} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const iso = `${viewMonth}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = value === iso;
              const isToday = todayIso === iso;
              return (
                <Pressable
                  key={iso}
                  onPress={() => pick(iso)}
                  style={[
                    styles.daySlot,
                    styles.dayBtn,
                    isSelected && { backgroundColor: p.primary },
                    !isSelected && isToday && { borderWidth: 1, borderColor: p.blue },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: isSelected || isToday ? '800' : '600',
                      color: isSelected ? p.onPrimary : isToday ? p.blue : p.ink,
                    }}
                  >
                    {dayNum}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  trigger: {
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  calendarCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  shortcutRow: { flexDirection: 'row', gap: 6 },
  shortcutBtn: {
    flex: 1,
    height: 30,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: { flexDirection: 'row' },
  weekCell: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  daySlot: { width: '14.28%', height: 34, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { borderRadius: 9 },
});
