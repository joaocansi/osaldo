import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

function parseIsoToDate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
}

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

/**
 * Native DatePicker field for Ledger Classic Mobile:
 * - Android: launches native Material DatePicker dialog (`DateTimePickerAndroid.open`)
 * - iOS/Web: opens a crisp modal calendar dialog (never expands inline!)
 */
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
        // Fallback to modal dialog.
      }
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
    setModalOpen(true);
  };

  const [yStr, mStr] = viewMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: p.muted }]}>{label.toUpperCase()}</Text>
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
                  styles.quickBtn,
                  {
                    backgroundColor: act ? p.accentBg : p.bg,
                    borderColor: act ? p.accentBg : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: act ? p.accentInk : p.ink }}>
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
          { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <Calendar size={14} color={p.muted} />
        <Text style={[styles.valueText, { color: p.ink }]}>{formatBRDate(value)}</Text>
        <Text style={{ fontSize: 11, fontWeight: '700', color: p.blue }}>Calendário</Text>
      </Pressable>

      <Modal visible={modalOpen} transparent statusBarTranslucent animationType="none" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={[styles.dialog, { backgroundColor: p.bg, borderColor: p.border }]}>
            <View style={[styles.dialogHead, { backgroundColor: p.head, borderBottomColor: p.border }]}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: p.ink }}>{label.toUpperCase()}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={{ padding: 4 }}>
                <X size={15} color={p.muted} />
              </Pressable>
            </View>
            <View style={{ padding: 12, gap: 10 }}>
              <View style={styles.monthBar}>
                <Pressable onPress={() => setViewMonth(addMonthsToKey(viewMonth, -1))} style={[styles.navBtn, { backgroundColor: p.toolbar, borderColor: p.border }]}>
                  <ChevronLeft size={14} color={p.ink} />
                </Pressable>
                <Text style={{ fontSize: 13, fontWeight: '800', color: p.ink }}>{formatMonthLabel(viewMonth)}</Text>
                <Pressable onPress={() => setViewMonth(addMonthsToKey(viewMonth, 1))} style={[styles.navBtn, { backgroundColor: p.toolbar, borderColor: p.border }]}>
                  <ChevronRight size={14} color={p.ink} />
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
                        isSel && { backgroundColor: p.accentBg },
                        !isSel && isToday && { borderWidth: 1, borderColor: p.blue },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: isSel || isToday ? '800' : '600', color: isSel ? p.accentInk : isToday ? p.blue : p.ink }}>
                        {dayNum}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  quickRow: { flexDirection: 'row', gap: 5 },
  quickBtn: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 3, borderWidth: 1, overflow: 'hidden' },
  trigger: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 3,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  valueText: { flex: 1, fontSize: 13, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.56)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 340, borderRadius: 4, borderWidth: 1, overflow: 'hidden', elevation: 8 },
  dialogHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 30, height: 30, borderWidth: 1, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekCell: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '800' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  daySlot: { width: '14.28%', height: 34, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { borderRadius: 3 },
});
