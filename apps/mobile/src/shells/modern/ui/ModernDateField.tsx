import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;
const SHORT_DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

function parseIsoToDate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
}

function formatDisplayDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const d = parseIsoToDate(iso);
  const dow = Number.isNaN(d.getTime()) ? '' : ` · ${SHORT_DAYS[d.getDay()]}`;
  return `${parts[2]}/${parts[1]}/${parts[0]}${dow}`;
}

function shiftDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

/**
 * Native DatePicker field for Modern Mobile:
 * - Android: launches genuine native Material DatePicker via `DateTimePickerAndroid.open()`
 * - iOS: opens native `DateTimePicker` modal sheet
 * - Web: opens clean modal calendar dialog (never expands inline!)
 * Also includes 1-tap `Hoje` / `Ontem` quick pills.
 */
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
  const insets = useSafeAreaInsets();
  const [modalOpen, setModalOpen] = useState(false);
  const initialMonth = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 7) : toIsoDate(new Date()).slice(0, 7);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  const todayIso = toIsoDate(new Date());
  const yesterdayIso = shiftDays(-1);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  const openPicker = () => {
    triggerSelectionHaptic();
    if (Platform.OS === 'android') {
      try {
        const { DateTimePickerAndroid } = require('@react-native-community/datetimepicker') as {
          DateTimePickerAndroid: {
            open: (params: {
              value: Date;
              mode: 'date';
              is24Hour?: boolean;
              onChange: (event: { type: string }, selected?: Date) => void;
            }) => void;
          };
        };
        DateTimePickerAndroid.open({
          value: parseIsoToDate(value),
          mode: 'date',
          is24Hour: true,
          onChange: (event, selected) => {
            if (event.type === 'set' && selected) {
              onChange(toIsoDate(selected));
            }
          },
        });
        return;
      } catch {
        // Fallback to modal below if native picker unavailable.
      }
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
    setModalOpen(true);
  };

  const renderIosNativePicker = () => {
    if (Platform.OS !== 'ios') return null;
    try {
      const DateTimePicker = require('@react-native-community/datetimepicker').default as React.ComponentType<{
        value: Date;
        mode: 'date';
        display: string;
        locale?: string;
        themeVariant?: 'light' | 'dark';
        onChange: (_e: unknown, selected?: Date) => void;
      }>;
      return (
        <DateTimePicker
          value={parseIsoToDate(value)}
          mode="date"
          display="inline"
          locale="pt-BR"
          themeVariant={p.dark ? 'dark' : 'light'}
          onChange={(_e, selected) => {
            if (selected) {
              onChange(toIsoDate(selected));
              setModalOpen(false);
            }
          }}
        />
      );
    } catch {
      return null;
    }
  };

  const [yStr, mStr] = viewMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
        <View style={styles.quickRow}>
          {([['Ontem', yesterdayIso], ['Hoje', todayIso]] as const).map(([lbl, iso]) => {
            const act = value === iso;
            return (
              <Pressable
                key={lbl}
                android_ripple={ripple}
                onPress={() => {
                  triggerSelectionHaptic();
                  onChange(iso);
                }}
                style={[
                  styles.quickPill,
                  {
                    backgroundColor: act ? p.primary : p.surfaceAlt,
                    borderColor: act ? p.primary : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: act ? p.onPrimary : p.muted }}>
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        android_ripple={ripple}
        onPress={openPicker}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: p.surfaceAlt, borderColor: p.border, opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: p.surface }]}>
          <Calendar size={16} color={p.ink} />
        </View>
        <Text style={[styles.valueText, { color: p.ink }]}>{formatDisplayDate(value)}</Text>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.blue }}>Alterar</Text>
      </Pressable>

      {/* iOS / Web dedicated modal picker (Android uses native DateTimePickerAndroid.open) */}
      <Modal visible={modalOpen} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: p.surface,
                borderColor: p.border,
                paddingBottom: Math.max(18, insets.bottom + 10),
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: p.ink }}>{label}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={[styles.closeBtn, { backgroundColor: p.surfaceAlt }]}>
                <X size={16} color={p.muted} />
              </Pressable>
            </View>

            {Platform.OS === 'ios' ? (
              renderIosNativePicker()
            ) : (
              <View style={{ gap: 10 }}>
                <View style={styles.monthHeader}>
                  <Pressable onPress={() => setViewMonth(addMonthsToKey(viewMonth, -1))} style={[styles.navBtn, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
                    <ChevronLeft size={16} color={p.ink} />
                  </Pressable>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: p.ink }}>{formatMonthLabel(viewMonth)}</Text>
                  <Pressable onPress={() => setViewMonth(addMonthsToKey(viewMonth, 1))} style={[styles.navBtn, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
                    <ChevronRight size={16} color={p.ink} />
                  </Pressable>
                </View>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map((w, i) => <Text key={i} style={[styles.weekCell, { color: p.muted }]}>{w}</Text>)}
                </View>
                <View style={styles.daysGrid}>
                  {Array.from({ length: firstDow }, (_, idx) => <View key={`e-${idx}`} style={styles.daySlot} />)}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dayNum = i + 1;
                    const iso = `${viewMonth}-${String(dayNum).padStart(2, '0')}`;
                    const isSel = value === iso;
                    const isToday = todayIso === iso;
                    return (
                      <Pressable
                        key={iso}
                        onPress={() => {
                          onChange(iso);
                          setModalOpen(false);
                        }}
                        style={[
                          styles.daySlot,
                          styles.dayBtn,
                          isSel && { backgroundColor: p.primary },
                          !isSel && isToday && { borderWidth: 1, borderColor: p.blue },
                        ]}
                      >
                        <Text style={{ fontSize: 13, fontWeight: isSel || isToday ? '800' : '600', color: isSel ? p.onPrimary : isToday ? p.blue : p.ink }}>
                          {dayNum}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 12, fontWeight: '600' },
  quickRow: { flexDirection: 'row', gap: 6 },
  quickPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, borderWidth: 1, overflow: 'hidden' },
  trigger: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  iconBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  valueText: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 420, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderBottomWidth: 0, padding: 18, gap: 14 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekCell: { width: '14.28%', textAlign: 'center', fontSize: 11.5, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  daySlot: { width: '14.28%', height: 38, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { borderRadius: 10 },
});
