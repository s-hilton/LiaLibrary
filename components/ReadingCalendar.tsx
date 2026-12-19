// What you were reading on which day, as a month calendar for the In Depth stats. Each day shows a
// thin bar per book you had going (start date to finish date, or to today while you're still on it)
// and a tick on the day one was finished. Tap a day for its books; the month's books are listed below.
//
// "This year" steps month by month through the current year; "all time" picks any month and year.
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { Body, Chip, Icon, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { today as todayString } from '@/lib/library';
import { dateOf, daysLabel, firstReadingYear, monthReading, readDays, type ReadingSpan } from '@/lib/queries';
import type { Book } from '@/lib/types';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MAX_BARS = 3; // per day; more show as "+n"

/** 'YYYY-MM-DD' as "3 Dec" (or "3 Dec 2025" when it isn't the year being looked at). */
const shortDate = (d: string, year: number) => {
  const y = Number(d.slice(0, 4));
  return `${Number(d.slice(8, 10))} ${MONTH_SHORT[Number(d.slice(5, 7)) - 1]}${y !== year ? ` ${y}` : ''}`;
};

export function ReadingCalendar({ books, scope, colors }: { books: Book[]; scope: 'year' | 'all'; colors: string[] }) {
  const p = usePalette();
  const today = todayString();
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7)) - 1;
  const [year, setYear] = useState(thisYear);
  const [month, setMonth] = useState(thisMonth);
  const [picked, setPicked] = useState<string | null>(null);
  // "This year" stays in this year.
  const shownYear = scope === 'year' ? thisYear : year;

  const spans = useMemo(() => monthReading(books, shownYear, month, today), [books, shownYear, month, today]);
  const color = useMemo(() => new Map(spans.map((s, i) => [s.book.id, colors[i % colors.length]])), [spans, colors]);
  const firstYear = useMemo(() => firstReadingYear(books, thisYear), [books, thisYear]);

  const go = (y: number, m: number) => {
    setYear(y);
    setMonth(m);
    setPicked(null);
  };
  const canBack = scope === 'year' ? month > 0 : shownYear > firstYear || month > 0;
  const canForward = shownYear < thisYear || month < thisMonth;
  const step = (by: number) => {
    const m = month + by;
    go(shownYear + Math.floor(m / 12), ((m % 12) + 12) % 12);
  };

  // The grid: blanks before the 1st so it lands on its weekday, then the days.
  const days = new Date(shownYear, month + 1, 0).getDate();
  const lead = new Date(shownYear, month, 1).getDay();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const on = (date: string) => spans.filter((s) => s.start <= date && s.end >= date);
  const pickedSpans = picked ? on(picked) : [];

  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => thisYear - i);

  return (
    <View>
      {scope === 'all' && (
        <View style={styles.pickers}>
          {/* One row each, swiped sideways: however many years of reading, they never push the calendar down. */}
          <SideScroll selected={String(shownYear)}>
            {years.map((y) => ({
              key: String(y),
              node: <Chip label={String(y)} selected={y === shownYear} onPress={() => go(y, y === thisYear ? Math.min(month, thisMonth) : month)} />,
            }))}
          </SideScroll>
          <SideScroll selected={MONTH_SHORT[month]}>
            {MONTH_SHORT.flatMap((m, i) =>
              shownYear === thisYear && i > thisMonth ? [] : [{ key: m, node: <Chip label={m} selected={i === month} onPress={() => go(shownYear, i)} /> }]
            )}
          </SideScroll>
        </View>
      )}

      <View style={styles.head}>
        <Pressable onPress={() => step(-1)} disabled={!canBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month" style={{ opacity: canBack ? 1 : 0.25 }}>
          <Icon name="chevron-left" size={26} color={p.paperInk} />
        </Pressable>
        <Text style={[styles.monthName, { color: p.paperInk }]}>
          {MONTH_NAMES[month]} {shownYear}
        </Text>
        <Pressable onPress={() => step(1)} disabled={!canForward} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next month" style={{ opacity: canForward ? 1 : 0.25 }}>
          <Icon name="chevron-right" size={26} color={p.paperInk} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((w, i) => (
          <View key={`w${i}`} style={styles.cell}>
            <Text style={[styles.weekday, { color: p.paperInk }]}>{w}</Text>
          </View>
        ))}
        {cells.map((day, i) => {
          if (day == null) return <View key={`b${i}`} style={styles.cell} />;
          const date = dateOf(shownYear, month, day);
          const future = date > today;
          const here = future ? [] : on(date);
          const finished = here.filter((s) => s.finished && s.end === date);
          const selected = picked === date;
          return (
            <View key={date} style={styles.cell}>
              <Pressable
                onPress={() => setPicked(selected ? null : date)}
                disabled={future}
                accessibilityRole="button"
                accessibilityLabel={`${day} ${MONTH_NAMES[month]}: ${here.length ? here.map((s) => s.book.title).join(', ') : 'nothing'}${finished.length ? `, finished ${finished.length}` : ''}`}
                style={[
                  styles.day,
                  { borderColor: date === today ? p.accent : 'transparent', backgroundColor: selected ? shade(p.paper, -0.12) : here.length ? shade(p.paper, -0.05) : 'transparent', opacity: future ? 0.3 : 1 },
                ]}>
                <View style={styles.dayTop}>
                  <Text style={[styles.dayNumber, { color: p.paperInk }]}>{day}</Text>
                  {finished.length > 0 && <Icon name="check-decagram" size={11} color={color.get(finished[0].book.id)} />}
                </View>
                <View style={styles.bars}>
                  {here.slice(0, MAX_BARS).map((s) => (
                    <View
                      key={s.book.id}
                      style={[
                        styles.bar,
                        { backgroundColor: color.get(s.book.id) },
                        // Round off the ends where a read begins or ends, so a run of days reads as one stretch.
                        s.start === date && styles.barStart,
                        s.end === date && !s.ongoing && styles.barEnd,
                      ]}
                    />
                  ))}
                  {here.length > MAX_BARS && <Text style={[styles.more, { color: p.paperInk }]}>+{here.length - MAX_BARS}</Text>}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>

      {picked ? (
        <View style={styles.list}>
          <Text style={[styles.listTitle, { color: p.paperInk }]}>
            {WEEKDAY_NAMES[new Date(shownYear, month, Number(picked.slice(8, 10))).getDay()]} {shortDate(picked, shownYear)}
          </Text>
          {pickedSpans.length ? (
            pickedSpans.map((s) => <SpanRow key={s.book.id} span={s} color={color.get(s.book.id)!} year={shownYear} day={picked} />)
          ) : (
            <Body muted>Nothing on the go that day.</Body>
          )}
        </View>
      ) : (
        <View style={styles.list}>
          <Text style={[styles.listTitle, { color: p.paperInk }]}>
            {spans.length ? `Read in ${MONTH_NAMES[month]}` : `Nothing read in ${MONTH_NAMES[month]} ${shownYear}.`}
          </Text>
          {spans.map((s) => (
            <SpanRow key={s.book.id} span={s} color={color.get(s.book.id)!} year={shownYear} />
          ))}
          {spans.length > 0 && <Text style={[styles.hint, { color: p.paperInk }]}>Tap a day to see what you were reading.</Text>}
        </View>
      )}
    </View>
  );
}

/** A sideways-scrolling row of chips that keeps the selected one in view (when the arrows change month or year too). */
function SideScroll({ children, selected }: { children: { key: string; node: ReactNode }[]; selected: string }) {
  const ref = useRef<ScrollViewInstance>(null);
  const spots = useRef(new Map<string, number>());
  const width = useRef(0);
  const reveal = () => {
    const x = spots.current.get(selected);
    if (x != null) ref.current?.scrollTo({ x: Math.max(0, x - width.current / 3), animated: true });
  };
  useEffect(reveal, [selected]);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
      contentContainerStyle={styles.sideRow}>
      {children.map((c) => (
        <View
          key={c.key}
          onLayout={(e) => {
            spots.current.set(c.key, e.nativeEvent.layout.x);
            if (c.key === selected) reveal();
          }}>
          {c.node}
        </View>
      ))}
    </ScrollView>
  );
}

function SpanRow({ span: s, color, year, day }: { span: ReadingSpan; color: string; year: number; day?: string }) {
  const p = usePalette();
  const days = readDays(s.book);
  const when = !s.startKnown
    ? `Finished ${shortDate(s.end, year)} · no start date`
    : s.ongoing
      ? `Started ${shortDate(s.start, year)} · still reading`
      : `${shortDate(s.start, year)} – ${shortDate(s.end, year)}${days != null ? ` · ${daysLabel(days)}` : ''}`;
  const tag = day && s.finished && s.end === day ? 'Finished' : day && s.startKnown && s.start === day ? 'Started' : null;
  return (
    <Pressable onPress={() => router.push({ pathname: '/book/[id]', params: { id: s.book.id } })} accessibilityRole="button" style={styles.row}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: p.paperInk }]} numberOfLines={1}>
          {s.book.title}
          {tag ? <Text style={{ color: p.accent }}>{`  ${tag}`}</Text> : null}
        </Text>
        <Text style={[styles.rowWhen, { color: p.paperInk }]} numberOfLines={1}>{when}</Text>
      </View>
      <Icon name="chevron-right" size={18} color={p.paperInk} style={{ opacity: 0.4 }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pickers: { gap: 8, marginBottom: 10 },
  sideRow: { gap: 8, paddingRight: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  monthName: { fontSize: 16, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, padding: 1.5 },
  weekday: { textAlign: 'center', fontSize: 11, fontWeight: '700', opacity: 0.6, paddingBottom: 4 },
  day: { minHeight: 46, borderRadius: 6, borderWidth: 1.5, paddingTop: 3, paddingBottom: 4, overflow: 'hidden' },
  dayTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1 },
  dayNumber: { fontSize: 12, fontWeight: '600' },
  bars: { gap: 2, marginTop: 4 },
  // Bars run to the cell edges, so a stretch of days joins up across the week.
  bar: { height: 4, marginHorizontal: -2 },
  barStart: { marginLeft: 3, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 },
  barEnd: { marginRight: 3, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  more: { fontSize: 9, textAlign: 'center', opacity: 0.7 },
  list: { marginTop: 12, gap: 2 },
  listTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  rowTitle: { fontSize: 14, fontWeight: '600' },
  rowWhen: { fontSize: 12, opacity: 0.65 },
  hint: { fontSize: 12, opacity: 0.6, marginTop: 6 },
});
