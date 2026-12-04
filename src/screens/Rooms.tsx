import { useState } from 'react';
import { Image, ImageBackground, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDownRight, ArrowUpRight, CalendarPlus, Check, ChevronRight, ClipboardList, House, Layers3, Pencil, Plus, Search, Trash2 } from 'lucide-react-native';
import { roomImages, taskImages } from '../art';
import { kindNames, purchaseSuggestions, roomArt, roomGroups, taskGroups } from '../catalog';
import { id, KINDS, progress, remove, removeRoom, upsert, type Entry, type Kind, type Room, type TaskArt } from '../model';
import type { UpdateProfile } from '../services/profile';
import { fonts, useTheme } from '../theme';
import { Action, Chip, Confirm, Copy, Empty, Field, IconButton, Page, Panel, ProgressBar, SectionTitle, Sheet, Touch, styles } from '../ui';

const quickRooms = ['Kitchen', 'Living room', 'Bedroom', 'Bathroom'];

function RoomPhoto({type, style}: {type: string; style: React.ComponentProps<typeof Image>['style']}) {
  return <Image source={roomImages[roomArt(type)]} resizeMode="cover" accessible={false} style={style} />;
}

function HomeOverview({rooms}: {rooms: Room[]}) {
  const summary = progress(rooms.flatMap(room => room.entries));
  return <ImageBackground source={roomImages.home} style={s.hero} imageStyle={{borderRadius: 23}} resizeMode="cover">
    <LinearGradient colors={['rgba(16,43,31,0.98)', 'rgba(16,43,31,0.87)', 'rgba(16,43,31,0.27)']}
      locations={[0, 0.47, 1]} start={{x: 0, y: 0.5}} end={{x: 1, y: 0.5}} style={s.heroOverlay}>
      <View style={s.heroLabel}>
        <House size={14} color="#D9E7CE" />
        <Copy variant="eyebrow" style={{color: '#D9E7CE'}}>Home overview</Copy>
      </View>
      <Copy variant="title" style={s.heroTitle}>{summary.percent}% complete</Copy>
      <View style={s.heroStats}>
        <Copy variant="small" style={{color: '#F1F4EA'}}>{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}</Copy>
        <View style={s.heroDot} />
        <Copy variant="small" style={{color: '#F1F4EA'}}>{summary.done} of {summary.total} items done</Copy>
      </View>
    </LinearGradient>
  </ImageBackground>;
}

export function Rooms({rooms, update, openRoom}: {rooms: Room[]; update: UpdateProfile; openRoom: (room: Room) => void}) {
  const t = useTheme();
  const {width} = useWindowDimensions();
  const [adding, setAdding] = useState<string | null>(null);
  const photoStyle = [s.cardPhoto, width > 620 && s.wideCardPhoto];

  const add = (room: Room) => {
    update(profile => ({...profile, rooms: [...profile.rooms, room]}));
    setAdding(null);
    openRoom(room);
  };

  return <Page title="Your home" detail="Projects, plans, and little fixes." action={
    <Action label="Add room" icon={Plus} onPress={() => setAdding('')} />
  }>
    <HomeOverview rooms={rooms} />
    <SectionTitle aside={<Copy variant="small" tone="muted">{rooms.length > 0 ? `${rooms.length} ${rooms.length === 1 ? 'space' : 'spaces'}` : 'Suggested rooms'}</Copy>}>
      {rooms.length ? 'Your rooms' : 'Start with a room'}
    </SectionTitle>
    <View style={[s.cards, width < 345 && {gap: 8}]}>
      {rooms.length ? rooms.map(room => {
        const {done, total, percent} = progress(room.entries);
        return <Touch key={room.id} onPress={() => openRoom(room)} accessibilityLabel={`${room.name}, ${percent}% complete`}
          style={[s.card, {backgroundColor: t.surface, borderColor: t.edge}]}>
          <RoomPhoto type={room.type} style={photoStyle} />
          <View style={s.cardInfo}>
            <View style={styles.inline}>
              <Copy variant="label" style={{flex: 1}} numberOfLines={2}>{room.name}</Copy>
              <ArrowUpRight size={15} color={t.accent} />
            </View>
            <ProgressBar value={percent} />
            <View style={styles.inline}>
              <Copy variant="small" tone="muted" style={{flex: 1}}>{done}/{total} done</Copy>
              <Copy variant="small" tone="accent" style={{fontFamily: fonts.bold}}>{percent}%</Copy>
            </View>
          </View>
        </Touch>;
      }) : quickRooms.map(type => <Touch key={type} onPress={() => setAdding(type)} accessibilityLabel={`Add ${type}`}
        style={[s.card, {backgroundColor: t.surface, borderColor: t.edge}]}>
        <RoomPhoto type={type} style={photoStyle} />
        <View style={[s.quickInfo, styles.inline]}>
          <Copy variant="label" style={{flex: 1}}>{type}</Copy>
          <View style={[s.quickPlus, {backgroundColor: t.tint}]}><Plus size={15} color={t.accent} /></View>
        </View>
      </Touch>)}
    </View>
    {rooms.length === 0 && <Action label="Browse all room types" icon={ArrowDownRight} variant="secondary" onPress={() => setAdding('')} />}
    {adding !== null && <RoomEditor initialType={adding} onClose={() => setAdding(null)} onSave={add} />}
  </Page>;
}

function RoomEditor({room, initialType, onClose, onSave}: {
  room?: Room; initialType?: string; onClose: () => void; onSave: (room: Room) => void;
}) {
  const t = useTheme();
  const [type, setType] = useState(room?.type ?? initialType ?? '');
  const [name, setName] = useState(room?.name ?? initialType ?? '');
  const [search, setSearch] = useState('');
  const [browse, setBrowse] = useState(!type);
  const matches = (value: string) => value.toLowerCase().includes(search.trim().toLowerCase());
  const pick = (choice: string) => {
    setName(previous => !previous || previous === type || type === 'Custom room' ? choice === 'Custom room' ? '' : choice : previous);
    setType(choice);
    setBrowse(false);
  };
  const save = () => {
    if (!type || !name.trim()) return;
    onSave({id: room?.id ?? id(), name: name.trim(), type, entries: room?.entries ?? []});
  };
  return <Sheet title={room ? 'Edit room' : 'Add a room'} onClose={onClose}
    footer={<Action label={room ? 'Save room' : 'Add room'} icon={room ? Check : Plus} disabled={!type || !name.trim()} onPress={save} />}>
    {!!type && <>
      <Panel style={styles.inline}>
        <RoomPhoto type={type} style={s.pickerPhoto} />
        <View style={{flex: 1}}><Copy variant="eyebrow" tone="muted">Room type</Copy><Copy variant="label">{type}</Copy></View>
        <Action label={browse ? 'Hide' : 'Change'} variant="text" onPress={() => setBrowse(!browse)} />
      </Panel>
      <Field label="Room name" value={name} onChangeText={setName} maxLength={80} placeholder="e.g. Upstairs bathroom" />
    </>}
    {browse && <>
      <Field label="Find a room type" value={search} onChangeText={setSearch} placeholder="Search rooms and spaces" autoCapitalize="none" />
      <Action label="Create a custom room" icon={Plus} variant="secondary" onPress={() => pick('Custom room')} />
      {roomGroups.map(group => {
        const types = Object.keys(group.types).filter(matches);
        if (!types.length) return null;
        return <View key={group.name} style={{gap: 6}}>
          <Copy variant="eyebrow" tone="muted">{group.name}</Copy>
          {types.map(choice => <Touch key={choice} onPress={() => pick(choice)} style={[s.pickRow, {borderColor: t.edge}]}>
            <RoomPhoto type={choice} style={s.pickerPhoto} />
            <Copy variant="label" style={{flex: 1}}>{choice}</Copy>
            <ChevronRight size={16} color={t.accent} />
          </Touch>)}
        </View>;
      })}
    </>}
  </Sheet>;
}

type Editor = {type: 'room'} | {type: 'entry'; entry?: Entry} | {type: 'deleteRoom'} | {type: 'deleteEntry'; entry: Entry};

export function RoomDetail({room, update, back, planEntry}: {
  room: Room; update: UpdateProfile; back: () => void; planEntry: (entry: Entry, room: Room) => void;
}) {
  const t = useTheme();
  const [kind, setKind] = useState<Kind>('task');
  const [editor, setEditor] = useState<Editor | null>(null);
  const close = () => setEditor(null);
  const {done, total, percent} = progress(room.entries);
  const items = room.entries.filter(entry => entry.kind === kind);
  const changeEntries = (change: (entries: Entry[]) => Entry[]) => update(profile => ({
    ...profile, rooms: profile.rooms.map(other => other.id === room.id ? {...other, entries: change(other.entries)} : other),
  }));

  return <Page title={room.name} action={<IconButton label="Edit room" icon={Pencil} onPress={() => setEditor({type: 'room'})} />}>
    <ImageBackground source={roomImages[roomArt(room.type)]} imageStyle={{borderRadius: 22}} style={s.roomHero}>
      <LinearGradient colors={['rgba(19,45,33,0)', 'rgba(19,45,33,0.95)']} style={s.roomHeroShade}>
        <Copy variant="eyebrow" style={{color: '#EAF0E5'}}>{room.type}</Copy>
      </LinearGradient>
    </ImageBackground>
    <Panel style={{gap: 10}}>
      <View style={styles.inline}>
        <View style={{flex: 1}}>
          <Copy variant="label">Room progress</Copy>
          <Copy variant="small" tone="muted">{done} of {total} tasks and purchases done</Copy>
        </View>
        <Copy variant="title" tone="accent">{percent}%</Copy>
      </View>
      <ProgressBar value={percent} />
    </Panel>
    <View style={styles.wrap}>
      {KINDS.map(choice => <Chip key={choice} label={kindNames[choice]} selected={kind === choice} onPress={() => setKind(choice)} />)}
    </View>
    <SectionTitle aside={<Action label={kind === 'purchase' ? 'Add item' : kind === 'custom' ? 'Add entry' : 'Add task'}
      icon={Plus} onPress={() => setEditor({type: 'entry'})} />}>{kindNames[kind]}</SectionTitle>
    {items.length ? <View style={{gap: 7}}>
      {items.map(entry => <Panel key={entry.id} style={[styles.inline, s.entryRow]}>
        <Touch accessibilityRole="checkbox" accessibilityLabel={entry.title} accessibilityState={{checked: entry.done}}
          onPress={() => changeEntries(entries => entries.map(item => item.id === entry.id ? {...item, done: !item.done} : item))}
          style={s.checkTarget}>
          <View style={[s.checkbox, {backgroundColor: entry.done ? t.accent : t.bg, borderColor: entry.done ? t.accent : t.faint}]}>
            {entry.done && <Check size={16} color={t.accentText} strokeWidth={2.7} />}
          </View>
        </Touch>
        <Image source={taskImages[entry.art]} style={s.entryPhoto} accessible={false} />
        <Touch onPress={() => setEditor({type: 'entry', entry})} style={{flex: 1, paddingVertical: 7}}>
          <Copy variant="label" style={entry.done ? {textDecorationLine: 'line-through', color: t.faint} : undefined}>{entry.title}</Copy>
          {!!entry.detail && <Copy variant="small" tone="muted" numberOfLines={2}>{entry.detail}</Copy>}
        </Touch>
        <IconButton quiet icon={Pencil} label={`Edit ${entry.title}`} onPress={() => setEditor({type: 'entry', entry})} />
      </Panel>)}
    </View> : <Empty icon={ClipboardList}
      title={{task: 'No tasks yet', purchase: 'No shopping items yet', custom: 'No custom entries yet'}[kind]}
      detail={{task: 'Pick a common DIY task or write one of your own.', purchase: 'Keep a list of supplies and materials to pick up.', custom: 'Add anything else you want to keep track of in this room.'}[kind]} />}
    <Action label="Delete room" icon={Trash2} variant="text" onPress={() => setEditor({type: 'deleteRoom'})} style={{alignSelf: 'flex-start'}} />
    {editor?.type === 'room' && <RoomEditor room={room} onClose={close} onSave={next => {
      update(profile => ({...profile, rooms: profile.rooms.map(current => current.id === next.id ? {...current, name: next.name, type: next.type} : current)}));
      close();
    }} />}
    {editor?.type === 'deleteRoom' && <Confirm title={`Delete ${room.name}?`}
      detail="Its checklist will be deleted. Its costs and calendar events will move to Whole home."
      onClose={close} onConfirm={() => {update(profile => removeRoom(profile, room.id)); back();}} />}
    {editor?.type === 'deleteEntry' && <Confirm title="Delete this entry?" detail={editor.entry.title}
      onClose={close} onConfirm={() => {changeEntries(entries => remove(entries, editor.entry.id)); close();}} />}
    {editor?.type === 'entry' && <EntryEditor key={editor.entry?.id ?? kind} kind={kind} entry={editor.entry}
      onClose={close} onSave={entry => {changeEntries(entries => upsert(entries, entry)); close();}}
      onDelete={entry => setEditor({type: 'deleteEntry', entry})}
      onSchedule={entry => {close(); planEntry(entry, room);}} />}
  </Page>;
}

function EntryEditor({kind, entry, onSave, onClose, onDelete, onSchedule}: {
  kind: Kind; entry?: Entry; onSave: (entry: Entry) => void; onClose: () => void;
  onDelete: (entry: Entry) => void; onSchedule: (entry: Entry) => void;
}) {
  const t = useTheme();
  const [title, setTitle] = useState(entry?.title ?? '');
  const [detail, setDetail] = useState(entry?.detail ?? '');
  const [art, setArt] = useState<TaskArt>(entry?.art ?? (kind === 'purchase' ? 'shopping' : kind === 'task' ? 'tools' : 'custom'));
  const [search, setSearch] = useState('');
  const [browse, setBrowse] = useState(false);
  const choose = (name: string, image: TaskArt) => {setTitle(name); setArt(image); setBrowse(false);};
  const matches = (name: string) => name.toLowerCase().includes(search.trim().toLowerCase());
  const noun = kind === 'task' ? 'task' : kind === 'purchase' ? 'shopping item' : 'custom entry';
  const save = () => {
    if (title.trim()) onSave({id: entry?.id ?? id(), title: title.trim(), detail: detail.trim(), kind, art, done: entry?.done ?? false});
  };
  return <Sheet title={entry ? `Edit ${noun}` : `Add ${noun}`} onClose={onClose} footer={
    <Action icon={Check} label={entry ? 'Save changes' : `Add ${noun}`} disabled={!title.trim()} onPress={save} />
  }>
    <View style={styles.inline}>
      <Image source={taskImages[art]} style={s.entryEditorPhoto} accessible={false} />
      <View style={{flex: 1}}><Field label="Name" value={title} onChangeText={setTitle} maxLength={120} placeholder={kind === 'purchase' ? 'e.g. Cabinet pulls' : 'e.g. Touch up the trim'} /></View>
    </View>
    <Field label="Details (optional)" value={detail} onChangeText={setDetail} multiline maxLength={2000}
      style={{minHeight: 72, textAlignVertical: 'top'}} placeholder="Measurements, materials, or anything to remember" />
    {kind !== 'custom' && <Action label={browse ? 'Hide suggestions' : kind === 'task' ? 'Browse common DIY tasks' : 'Browse shopping suggestions'}
      icon={browse ? Layers3 : Search} variant="secondary" onPress={() => setBrowse(!browse)} />}
    {browse && <>
      <Field label="Search suggestions" value={search} onChangeText={setSearch} autoCapitalize="none" placeholder="Search by name" />
      {kind === 'purchase' && <View style={styles.wrap}>{purchaseSuggestions.filter(matches).map(name =>
        <Chip key={name} label={name} selected={title === name} onPress={() => choose(name, 'shopping')} />)}</View>}
      {kind === 'task' && taskGroups.map(group => {
        const names = group.names.filter(matches);
        if (!names.length) return null;
        return <View key={group.label} style={{gap: 6}}>
          <View style={styles.inline}>
            <Image source={taskImages[group.art]} style={s.pickerPhoto} accessible={false} />
            <Copy variant="eyebrow" tone="muted">{group.label}</Copy>
          </View>
          {names.map(name => <Touch key={name} onPress={() => choose(name, group.art)} style={[s.pickRow, {borderColor: t.edge}]}>
            <Copy variant="label" style={{flex: 1}}>{name}</Copy>
            <Plus size={16} color={t.accent} />
          </Touch>)}
        </View>;
      })}
    </>}
    {entry && <View style={styles.wrap}>
      <Action label="Add to calendar" icon={CalendarPlus} variant="secondary" onPress={() => onSchedule(entry)} />
      <Action label="Delete entry" icon={Trash2} variant="danger" onPress={() => onDelete(entry)} />
    </View>}
  </Sheet>;
}

const s = StyleSheet.create({
  hero: {minHeight: 171, borderRadius: 23, overflow: 'hidden', backgroundColor: '#183D30'},
  heroOverlay: {minHeight: 171, flex: 1, justifyContent: 'center', paddingHorizontal: 19, paddingVertical: 23, gap: 9},
  heroLabel: {flexDirection: 'row', gap: 7, alignItems: 'center'},
  heroTitle: {color: '#FAF9ED', fontSize: 34, lineHeight: 39},
  heroStats: {flexDirection: 'row', alignItems: 'center', gap: 8},
  heroDot: {width: 4, height: 4, borderRadius: 2, backgroundColor: '#CACFAD'},
  cards: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 11},
  card: {width: '48.7%', borderRadius: 17, borderWidth: 1, overflow: 'hidden'},
  cardPhoto: {width: '100%', height: 101},
  wideCardPhoto: {height: 155},
  quickInfo: {paddingHorizontal: 10, paddingVertical: 8, minHeight: 47},
  cardInfo: {padding: 11, gap: 7},
  quickPlus: {width: 25, height: 25, borderRadius: 9, alignItems: 'center', justifyContent: 'center'},
  pickerPhoto: {width: 40, height: 40, borderRadius: 9},
  pickRow: {minHeight: 47, paddingVertical: 4, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: StyleSheet.hairlineWidth},
  roomHero: {minHeight: 152, aspectRatio: 2.7, width: '100%', borderRadius: 22, overflow: 'hidden', backgroundColor: '#254B3C'},
  roomHeroShade: {flex: 1, justifyContent: 'flex-end', padding: 13},
  entryRow: {padding: 6, borderRadius: 15, gap: 4},
  checkTarget: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  checkbox: {width: 23, height: 23, borderRadius: 7, borderWidth: 1.4, alignItems: 'center', justifyContent: 'center'},
  entryPhoto: {width: 35, height: 35, borderRadius: 7, marginRight: 5},
  entryEditorPhoto: {width: 64, height: 64, borderRadius: 12, alignSelf: 'flex-end'},
});
