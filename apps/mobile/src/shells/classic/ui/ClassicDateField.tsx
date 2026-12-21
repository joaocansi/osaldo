import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react-native';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

function formatBRDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function shiftDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

/** Sharp utilitarian Calendar Date Picker for Ledger Classic Mobile. */
export function ClassicDateField({
  p,
  label = 'Data',
  value,
  onChange,
}: {
  p: ClassicPalette;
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
      <Text style={[styles.label, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Pressable
        onPress={() => {
          if (!open && /^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
          setOpen((v) => !v);
        }}
        style={[
          styles.trigger,
          { backgroundColor: p.bg, borderColor: open ? p.accentBg : p.border },
        ]}
      >
        <Calendar size={14} color={p.muted} />
        <Text style={[styles.valueText, { color: p.ink }]}>{formatBRDate(value)}</Text>
        {open ? <ChevronUp size={14} color={p.muted} /> : <ChevronDown size={14} color={p.muted} />}
      </Pressable>

      {open ? (
        <View style={[styles.calBox, { backgroundColor: p.rowOdd, borderColor: p.border }]}>
          <View style={styles.shortcuts}>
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
                      backgroundColor: active ? p.accentBg : p.bg,
                      borderColor: active ? p.accentBg : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: active ? p.accentInk : p.ink }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.monthBar}>
            <Pressable
              onPress={() => setViewMonth(addMonthsToKey(viewMonth, -1))}
              style={[styles.navBtn, { backgroundColor: p.bg, borderColor: p.border }]}
            >
              <ChevronLeft size={14} color={p.ink} />
            </Pressable>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: p.ink }}>
              {formatMonthLabel(viewMonth)}
            </Text>
            <Pressable
              onPress={() => setViewMonth(addMonthsToKey(viewMonth, 1))}
              style={[styles.navBtn, { backgroundColor: p.bg, borderColor: p.border }]}
            >
              <ChevronRight size={14} color={p.ink} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={[styles.weekCell, { color: p.muted }]}>{w}</Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {Array.from({ length: firstDow }, (_, idx) => (
              <View key={`e-${idx}`} style={styles.daySlot} />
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
                    isSelected && { backgroundColor: p.accentBg },
                    !isSelected && isToday && { borderWidth: 1, borderColor: p.blue },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected || isToday ? '800' : '600',
                      color: isSelected ? p.accentInk : isToday ? p.blue : p.ink,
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
  wrap: { gap: 5 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  trigger: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  valueText: { flex: 1, fontSize: 13, fontWeight: '700' },
  calBox: { borderWidth: 1, borderRadius: 3, padding: 10, gap: 8 },
  shortcuts: { flexDirection: 'row', gap: 6 },
  shortcutBtn: { flex: 1, height: 26, borderWidth: 1, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 26, height: 26, borderWidth: 1, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekCell: { width: '14.28%', textAlign: 'center', fontSize: 10.5, fontWeight: '800' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  daySlot: { width: '14.28%', height: 30, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { borderRadius: 3 },
});
