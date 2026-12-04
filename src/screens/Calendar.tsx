import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Plus, Repeat, Trash2, ShoppingBag } from 'lucide-react-native';
import { repeatNames } from '../catalog';
import { completionNotes, dateFromKey, dateKey, formatDate, formatTime, id, occursOn, remove, REPEATS, upcomingDates, upsert, type CalendarEvent, type CompletionNote, type Room } from '../model';
import type { UpdateProfile } from '../services/profile';
import type { ReminderControls } from '../services/reminders';
import { fonts, useTheme } from '../theme';
import { Action, Chip, Confirm, Copy, Empty, Field, IconButton, Page, Panel, SectionTitle, Sheet, Touch, styles } from '../ui';
import { RoomOptions } from './Costs';
import { TimeField } from './TimeField';

export type EventDraft = {title?: string; roomId?: string | null; date?: string; editId?: string};
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function MonthGrid({selected, onSelect, events = [], completed = []}: {selected: string; onSelect: (day: string) => void; events?: CalendarEvent[]; completed?: CompletionNote[]}) {
  const t = useTheme();
  const [month, setMonth] = useState(() => dateFromKey(selected.slice(0, 7) + '-01'));
  const year = month.getFullYear();
  const index = month.getMonth();
  const first = month.getDay();
  const count = new Date(year, index + 1, 0).getDate();
  const today = dateKey();
  const slots = Array.from({length: Math.ceil((first + count) / 7) * 7}, (_, slot) => slot - first + 1);
  const move = (change: number) => setMonth(new Date(year, index + change, 1));
  return <Panel style={{gap: 4, padding: 7}}>
    <View style={styles.inline}>
      <IconButton label="Previous month" onPress={() => move(-1)} icon={ChevronLeft} quiet />
      <Copy variant="label" style={{flex: 1, textAlign: 'center'}} accessibilityLiveRegion="polite">
        {month.toLocaleDateString('en-US', {month: 'long', year: 'numeric'})}
      </Copy>
      <IconButton label="Next month" onPress={() => move(1)} icon={ChevronRight} quiet />
    </View>
    <View style={s.grid}>
      {days.map(day => <View key={day} style={s.cell}><Copy variant="small" tone="muted" style={{textAlign: 'center'}}>{day}</Copy></View>)}
      {slots.map(day => {
        if (day < 1 || day > count) return <View key={day} style={s.cell} />;
        const key = dateKey(new Date(year, index, day));
        const active = selected === key;
        const hasEvent = events.some(event => occursOn(event, key));
        const hasCompletion = completed.some(note => note.date === key);
        return <View key={day} style={s.cell}>
          <Touch onPress={() => onSelect(key)} accessibilityLabel={[formatDate(key, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}), hasEvent && 'scheduled events', hasCompletion && 'completed items'].filter(Boolean).join(', ')}
            accessibilityState={{selected: active}} style={[s.day, {
              backgroundColor: active ? t.accent : today === key ? t.tint : 'transparent',
              borderColor: today === key && !active ? t.accent : 'transparent',
            }]}>
            <Copy variant="label" style={{color: active ? t.accentText : t.text}}>{day}</Copy>
            <View style={s.markers}>
              {hasEvent && <View style={[s.dot, {backgroundColor: active ? t.accentText : t.accent}]} />}
              {hasCompletion && <Check size={10} strokeWidth={3} color={active ? t.accentText : t.accent} />}
            </View>
          </Touch>
        </View>;
      })}
    </View>
  </Panel>;
}

export function Calendar({rooms, events, update, reminders, draft, clearDraft}: {
  rooms: Room[]; events: CalendarEvent[]; update: UpdateProfile; reminders: ReminderControls;
  draft: EventDraft | null; clearDraft: () => void;
}) {
  const t = useTheme();
  const [day, setDay] = useState(draft?.date ?? dateKey());
  const [editor, setEditor] = useState<EventDraft | null>(draft);
  const [monthJump, setMonthJump] = useState(0);
  const [deleting, setDeleting] = useState<CalendarEvent | null>(null);
  const editing = events.find(event => event.id === editor?.editId);
  const completed = completionNotes(rooms);
  const completedToday = completed.filter(note => note.date === day);
  const scheduled = events.filter(event => occursOn(event, day)).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  const close = () => {setEditor(null); clearDraft();};

  return <Page title="Calendar" action={<Action label="Add event" icon={Plus} onPress={() => setEditor({date: day})} />}>
    <MonthGrid key={monthJump + day.slice(0, 7)} selected={day} onSelect={setDay} events={events} completed={completed} />
    {reminders.problem && <Panel><Copy variant="small" tone="danger">{reminders.problem}</Copy></Panel>}
    {(reminders.status === 'ask' || reminders.status === 'disabled' && reminders.openSettings) && events.some(event => event.remind) &&
      <Panel style={styles.inline}><Bell size={17} color={t.accent} />
        <Copy variant="small" tone="muted" style={{flex: 1}}>{reminders.detail}</Copy>
        <Action label="Enable" variant="text" disabled={reminders.enabling} onPress={() => {void reminders.enable();}} />
      </Panel>}
    <SectionTitle aside={<Action label="Today" variant="text" onPress={() => {setDay(dateKey()); setMonthJump(value => value + 1);}} />}>
      {formatDate(day, {weekday: 'long', month: 'short', day: 'numeric'})}
    </SectionTitle>
    {!scheduled.length && !completedToday.length && <Empty icon={CalendarDays} title="Nothing planned" detail="Add a project date, appointment, or reminder." />}
    {scheduled.map(event => {
      const room = rooms.find(item => item.id === event.roomId);
      return <Touch key={event.id} onPress={() => setEditor({editId: event.id})} style={[s.eventRow, {backgroundColor: t.surface, borderColor: t.edge}]}>
        <View style={[s.eventIcon, {backgroundColor: t.tint}]}><CalendarDays size={19} color={t.accent} /></View>
        <View style={{flex: 1, gap: 4}}>
          <Copy variant="label">{event.title}</Copy>
          <Copy variant="small" tone="muted">{[event.time ? formatTime(event.time) : 'All day', room?.name, event.repeat !== 'never' && repeatNames[event.repeat]].filter(Boolean).join(' · ')}</Copy>
        </View>
        {event.remind && <Bell size={16} color={t.accent} />}
        <ChevronRight size={15} color={t.accent} />
      </Touch>;
    })}
    {!!completedToday.length && <>
      <View style={styles.inline}>
        <Check size={15} strokeWidth={2.5} color={t.accent} />
        <Copy variant="eyebrow" tone="accent">Completed · {completedToday.length}</Copy>
      </View>
      {completedToday.map(note => {
        const NoteIcon = note.kind === 'purchase' ? ShoppingBag : Check;
        return <View key={'completion:' + note.id} style={[s.completionRow, {backgroundColor: t.tint, borderColor: t.edge}]}>
          <View style={[s.completionIcon, {backgroundColor: t.surface}]}><NoteIcon size={17} strokeWidth={2.3} color={t.accent} /></View>
          <View style={{flex: 1, gap: 2}}>
            <Copy variant="label">{note.title}</Copy>
            <Copy variant="small" tone="muted">{note.kind === 'purchase' ? 'Purchased' : 'Task completed'} · {note.roomName}</Copy>
          </View>
          <Check size={15} color={t.accent} strokeWidth={2.5} />
        </View>;
      })}
    </>}
    {editor && <EventEditor event={editing} draft={editor} rooms={rooms} reminders={reminders} onClose={close}
      onSave={event => {
        update(profile => ({...profile, events: upsert(profile.events, event)}));
        setDay(event.date);
        close();
      }}
      onDelete={event => {close(); setDeleting(event);}} />}
    {deleting && <Confirm title="Delete this event?" detail="This removes the event and cancels its scheduled reminders."
      onClose={() => setDeleting(null)} onConfirm={() => {
        update(profile => ({...profile, events: remove(profile.events, deleting.id)}));
        setDeleting(null);
      }} />}
  </Page>;
}

function EventEditor({event, draft, rooms, reminders, onSave, onDelete, onClose}: {
  event?: CalendarEvent; draft: EventDraft; rooms: Room[]; reminders: ReminderControls;
  onSave: (event: CalendarEvent) => void; onDelete: (event: CalendarEvent) => void; onClose: () => void;
}) {
  const t = useTheme();
  const [title, setTitle] = useState(event?.title ?? draft.title ?? '');
  const [roomId, setRoomId] = useState(event?.roomId ?? draft.roomId ?? null);
  const [date, setDate] = useState(event?.date ?? draft.date ?? dateKey());
  const [time, setTime] = useState<string | null>(event?.time ?? null);
  const [repeat, setRepeat] = useState(event?.repeat ?? 'never');
  const [remind, setRemind] = useState(event?.remind ?? false);
  const [pickDay, setPickDay] = useState(false);
  const next: CalendarEvent = {id: event?.id ?? '', title: title.trim(), roomId, date, time: time || null, repeat, remind};
  const reminderInPast = remind && !!time && upcomingDates(next, new Date(), 1).length === 0;

  const save = () => {
    if (!next.title || remind && !time || reminderInPast) return;
    onSave({...next, id: event?.id ?? id()});
  };
  return <Sheet title={event ? 'Edit event' : 'Add an event'} onClose={onClose}
    footer={<Action label="Save event" icon={Check} onPress={save} disabled={!next.title || remind && !time || reminderInPast} />}>
    <Field label="Event name" placeholder="e.g. Pick up the paint" value={title} onChangeText={setTitle} maxLength={120} />
    <View style={{gap: 6}}>
      <Copy variant="label">Date</Copy>
      <Action label={formatDate(date)} icon={CalendarDays} variant="secondary" onPress={() => setPickDay(!pickDay)} />
      {pickDay && <MonthGrid selected={date} onSelect={key => {setDate(key); setPickDay(false);}} />}
    </View>
    <View style={{gap: 6}}>
      <View style={styles.inline}><Clock size={15} color={t.accent} /><Copy variant="label">Time{remind ? '' : ' (optional)'}</Copy></View>
      <TimeField value={time} date={date} onChange={value => setTime(value || null)} />
      {!!time && !remind && <Action label="Make all day" variant="text" onPress={() => setTime(null)} />}
    </View>
    <RoomOptions rooms={rooms} value={roomId} onSelect={setRoomId} />
    <View style={{gap: 6}}>
      <View style={styles.inline}><Repeat size={15} color={t.accent} /><Copy variant="label">Repeat</Copy></View>
      <View style={styles.wrap}>{REPEATS.map(choice => <Chip key={choice} label={repeatNames[choice]} selected={repeat === choice} onPress={() => setRepeat(choice)} />)}</View>
    </View>
    <Panel style={{gap: 7}}>
      <View style={styles.inline}>
        <Bell size={17} color={t.accent} />
        <Copy variant="label" style={{flex: 1}}>Device reminder</Copy>
        <Switch accessibilityLabel="Device reminder" value={remind} trackColor={{true: t.accent}} onValueChange={value => {
          setRemind(value);
          if (value && !time) setTime('09:00');
          if (value && reminders.status === 'ask') void reminders.enable();
        }} />
      </View>
      {remind && <Copy variant="small" tone={reminderInPast ? 'danger' : 'muted'}>
        {reminderInPast ? 'Choose a future date and time for this reminder.' : reminders.detail}
      </Copy>}
    </Panel>
    {event && <Action label="Delete event" icon={Trash2} variant="danger" onPress={() => onDelete(event)} />}
  </Sheet>;
}

const s = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', rowGap: 0},
  cell: {width: '14.285%', alignItems: 'center', justifyContent: 'center'},
  day: {minHeight: 38, width: '98%', maxWidth: 60, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 4},
  markers: {height: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2},
  dot: {width: 4, height: 4, borderRadius: 2},
  completionRow: {flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderRadius: 12, padding: 8},
  completionIcon: {width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center'},
  eventRow: {flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 15, padding: 9},
  eventIcon: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
});
