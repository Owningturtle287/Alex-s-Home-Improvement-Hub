import { useState } from 'react';
import { Image, ImageBackground, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDownRight, ArrowUpRight, CalendarPlus, Check, ChevronRight, ClipboardList, House, Layers3, Pencil, Plus, Search, Trash2, Paperclip, ImagePlus, FileText, Download, Star } from 'lucide-react-native';
import { roomImages, taskImages } from '../art';
import { kindNames, purchaseSuggestions, roomArt, roomGroups, taskGroups } from '../catalog';
import { attachmentBytes, attachmentUri, id, isCoverImage, MAX_PROFILE_ATTACHMENT_BYTES, money, parseCents, progress, remove, removeRoom, toggleEntryCompletion, upsert, type Attachment, type Entry, type Kind, type Room, type TaskArt } from '../model';
import { openAttachment, pickAttachment } from '../services/attachments';
import type { UpdateProfile } from '../services/profile';
import { fonts, useTheme } from '../theme';
import { Action, Chip, Confirm, Copy, Empty, Field, IconButton, Page, Panel, ProgressBar, SectionTitle, Sheet, Touch, styles } from '../ui';

const entryKinds = ['task', 'purchase'] as const;
function entryImage(entry: Entry) {
  const cover = entry.attachments?.find(file => file.id === entry.coverId && isCoverImage(file));
  return cover ? {uri: attachmentUri(cover)} : taskImages[entry.art];
}

const quickRooms = ['Kitchen', 'Living room', 'Bedroom', 'Bathroom'];

function RoomPhoto({type, style}: {type: string; style: React.ComponentProps<typeof Image>['style']}) {
  return <Image source={roomImages[roomArt(type)]} resizeMode="cover" accessible={false} style={style} />;
}

function HomeOverview({rooms}: {rooms: Room[]}) {
  const summary = progress(rooms.flatMap(room => room.entries));
  return <ImageBackground source={roomImages.home} style={s.hero} imageStyle={{borderRadius: 23}} resizeMode="cover">
    <LinearGradient colors={['rgba(190,226,250,0.99)', 'rgba(169,217,246,0.97)', 'rgba(169,217,246,0.38)']}
      locations={[0, 0.47, 1]} start={{x: 0, y: 0.5}} end={{x: 1, y: 0.5}} style={s.heroOverlay}>
      <View style={s.heroLabel}>
        <House size={14} color="#173A57" />
        <Copy variant="eyebrow" style={{color: '#173A57'}}>Home overview</Copy>
      </View>
      <Copy variant="title" style={s.heroTitle}>{summary.percent}% complete</Copy>
      <View style={s.heroStats}>
        <Copy variant="small" style={{color: '#173A57'}}>{rooms.length} {rooms.length === 1 ? 'room' : 'rooms'}</Copy>
        <View style={s.heroDot} />
        <Copy variant="small" style={{color: '#173A57'}}>{summary.done} of {summary.total} items done</Copy>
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

  return <Page title="Your home" action={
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

export function RoomDetail({room, profileAttachmentBytes, update, back, planEntry}: {
  room: Room; profileAttachmentBytes: number; update: UpdateProfile; back: () => void; planEntry: (entry: Entry, room: Room) => void;
}) {
  const t = useTheme();
  const [kind, setKind] = useState<'task' | 'purchase'>('task');
  const [editor, setEditor] = useState<Editor | null>(null);
  const close = () => setEditor(null);
  const {done, total, percent} = progress(room.entries);
  const items = room.entries.filter(entry => entry.kind === kind);
  const changeEntries = (change: (entries: Entry[]) => Entry[]) => update(profile => ({
    ...profile, rooms: profile.rooms.map(other => other.id === room.id ? {...other, entries: change(other.entries)} : other),
  }));

  return <Page title={room.name} action={<IconButton label="Edit room" icon={Pencil} onPress={() => setEditor({type: 'room'})} />}>
    <ImageBackground source={roomImages[roomArt(room.type)]} imageStyle={{borderRadius: 22}} style={s.roomHero}>
      <LinearGradient colors={['rgba(169,217,246,0)', 'rgba(169,217,246,0.98)']} style={s.roomHeroShade}>
        <Copy variant="eyebrow" style={{color: '#173A57'}}>{room.type}</Copy>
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
      {entryKinds.map(choice => <Chip key={choice} label={kindNames[choice]} selected={kind === choice} onPress={() => setKind(choice)} />)}
    </View>
    <SectionTitle aside={<Action label={kind === 'purchase' ? 'Add item' : 'Add task'}
      icon={Plus} onPress={() => setEditor({type: 'entry'})} />}>{kindNames[kind]}</SectionTitle>
    {items.length ? <View style={{gap: 7}}>
      {items.map(entry => <Panel key={entry.id} style={[styles.inline, s.entryRow]}>
        <Touch accessibilityRole="checkbox" accessibilityLabel={entry.title} accessibilityState={{checked: entry.done}}
          onPress={() => changeEntries(entries => entries.map(item => item.id === entry.id ? toggleEntryCompletion(item) : item))}
          style={s.checkTarget}>
          <View style={[s.checkbox, {backgroundColor: entry.done ? t.accent : t.bg, borderColor: entry.done ? t.accent : t.faint}]}>
            {entry.done && <Check size={16} color={t.accentText} strokeWidth={2.7} />}
          </View>
        </Touch>
        <Image source={entryImage(entry)} style={s.entryPhoto} accessible={false} />
        <Touch onPress={() => setEditor({type: 'entry', entry})} style={{flex: 1, paddingVertical: 7}}>
          <Copy variant="label" style={entry.done ? {textDecorationLine: 'line-through', color: t.faint} : undefined}>{entry.title}</Copy>
          {!!entry.detail && <Copy variant="small" tone="muted" numberOfLines={2}>{entry.detail}</Copy>}
          {(!!entry.costCents || !!entry.attachments?.length) && <Copy variant="small" tone="accent">{[entry.costCents ? money(entry.costCents) + (entry.costPaid ? ' · Paid' : ' · Planned') : '', entry.attachments?.length ? entry.attachments.length + (entry.attachments.length === 1 ? ' attachment' : ' attachments') : ''].filter(Boolean).join(' · ')}</Copy>}
        </Touch>
        <IconButton quiet icon={Pencil} label={`Edit ${entry.title}`} onPress={() => setEditor({type: 'entry', entry})} />
      </Panel>)}
    </View> : <Empty icon={ClipboardList}
      title={kind === 'task' ? 'No tasks yet' : 'No shopping items yet'}
      detail={kind === 'task' ? 'Pick a common DIY task or write one of your own.' : 'Keep a list of supplies and materials to pick up.'} />}
    <Action label="Delete room" icon={Trash2} variant="text" onPress={() => setEditor({type: 'deleteRoom'})} style={{alignSelf: 'flex-start'}} />
    {editor?.type === 'room' && <RoomEditor room={room} onClose={close} onSave={next => {
      update(profile => ({...profile, rooms: profile.rooms.map(current => current.id === next.id ? {...current, name: next.name, type: next.type} : current)}));
      close();
    }} />}
    {editor?.type === 'deleteRoom' && <Confirm title={`Delete ${room.name}?`}
      detail="Its checklist, attachments, and completion notes will be deleted. Other calendar events and costs will move to Whole home."
      onClose={close} onConfirm={() => {update(profile => removeRoom(profile, room.id)); back();}} />}
    {editor?.type === 'deleteEntry' && <Confirm title="Delete this entry?" detail={`${editor.entry.title}. Its attachments, linked cost, and calendar completion note will also be removed.`}
      onClose={close} onConfirm={() => {changeEntries(entries => remove(entries, editor.entry.id)); close();}} />}
    {editor?.type === 'entry' && <EntryEditor key={editor.entry?.id ?? kind} kind={kind} entry={editor.entry} availableBytes={MAX_PROFILE_ATTACHMENT_BYTES - profileAttachmentBytes + attachmentBytes(editor.entry ? [editor.entry] : [])}
      onClose={close} onSave={entry => {changeEntries(entries => upsert(entries, entry)); close();}}
      onDelete={entry => setEditor({type: 'deleteEntry', entry})}
      onSchedule={entry => {close(); planEntry(entry, room);}} />}
  </Page>;
}

function EntryEditor({kind, entry, availableBytes, onSave, onClose, onDelete, onSchedule}: {
  kind: Kind; entry?: Entry; availableBytes: number; onSave: (entry: Entry) => void; onClose: () => void;
  onDelete: (entry: Entry) => void; onSchedule: (entry: Entry) => void;
}) {
  const t = useTheme();
  const [title, setTitle] = useState(entry?.title ?? '');
  const [detail, setDetail] = useState(entry?.detail ?? '');
  const [art, setArt] = useState<TaskArt>(entry?.art ?? (kind === 'purchase' ? 'shopping' : kind === 'task' ? 'tools' : 'custom'));
  const [search, setSearch] = useState('');
  const [browse, setBrowse] = useState(false);
  const [amount, setAmount] = useState(entry?.costCents ? (entry.costCents / 100).toFixed(2) : '');
  const [paid, setPaid] = useState(entry?.costPaid ?? false);
  const [attachments, setAttachments] = useState<Attachment[]>(entry?.attachments ?? []);
  const [coverId, setCoverId] = useState<string | undefined>(entry?.coverId);
  const [showAttachments, setShowAttachments] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState('');
  const costCents = parseCents(amount);
  const invalidCost = !!amount.trim() && !costCents && !/^0+(?:[.,]0{0,2})?$/.test(amount.trim());
  const cover = attachments.find(file => file.id === coverId && isCoverImage(file));
  const addFile = async (images: boolean) => {
    if (busy) return;
    setBusy(true); setFileError('');
    try {
      const file = await pickAttachment(images);
      if (!file) return;
      if (attachments.reduce((sum, item) => sum + item.size, 0) + file.size > availableBytes)
        throw new Error('This profile has reached its 50 MB attachment limit. Remove a file first.');
      setAttachments(items => [...items, file]);
      if (!coverId && isCoverImage(file)) setCoverId(file.id);
      setShowAttachments(true);
    } catch (error) { setFileError(error instanceof Error ? error.message : 'Could not attach that file.'); }
    finally { setBusy(false); }
  };
  const viewFile = async (file: Attachment) => {
    setFileError('');
    try { await openAttachment(file); }
    catch { setFileError('Could not open or share that file.'); }
  };
  const deleteFile = (file: Attachment) => {
    setAttachments(items => items.filter(item => item.id !== file.id));
    if (coverId === file.id) setCoverId(undefined);
  };
  const choose = (name: string, image: TaskArt) => {setTitle(name); setArt(image); setBrowse(false);};
  const matches = (name: string) => name.toLowerCase().includes(search.trim().toLowerCase());
  const noun = kind === 'task' ? 'task' : kind === 'purchase' ? 'shopping item' : 'custom entry';
  const save = () => {
    if (title.trim() && !invalidCost && !busy) onSave({id: entry?.id ?? id(), title: title.trim(), detail: detail.trim(), kind, art, done: entry?.done ?? false, completedOn: entry?.completedOn, costCents: costCents ?? undefined, costPaid: costCents ? paid : undefined, attachments, coverId});
  };
  return <Sheet centered title={entry ? `Edit ${noun}` : `Add ${noun}`} onClose={onClose} footer={
    <Action icon={Check} label={entry ? 'Save changes' : `Add ${noun}`} disabled={!title.trim() || invalidCost || busy} onPress={save} />
  }>
    <View style={styles.inline}>
      <Image source={cover ? {uri: attachmentUri(cover)} : taskImages[art]} style={s.entryEditorPhoto} accessible={false} />
      <View style={{flex: 1}}><Field label="Name" value={title} onChangeText={setTitle} maxLength={120} placeholder={kind === 'purchase' ? 'e.g. Cabinet pulls' : 'e.g. Touch up the trim'} /></View>
    </View>
    <Field label="Details (optional)" value={detail} onChangeText={setDetail} multiline maxLength={2000}
      style={{minHeight: 58, textAlignVertical: 'top'}} placeholder="Measurements, materials, or anything to remember" />
    <View style={styles.inline}>
      <View style={{flex: 1}}>
        <Field label="Cost (optional, USD)" value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" inputMode="decimal" maxLength={12} />
      </View>
      <View style={{gap: 4}}>
        <Copy variant="label">Status</Copy>
        <View style={styles.inline}>
          <Chip label="Planned" selected={!paid} onPress={() => setPaid(false)} />
          <Chip label="Paid" selected={paid} onPress={() => setPaid(true)} />
        </View>
      </View>
    </View>
    {invalidCost && <Copy variant="small" tone="danger">Enter a dollar amount with up to two decimal places.</Copy>}
    <View style={styles.inline}>
      <Action label="Add photo" icon={ImagePlus} variant="secondary" disabled={busy} onPress={() => {void addFile(true);}} style={{flex: 1}} />
      <Action label="Add file" icon={Paperclip} variant="secondary" disabled={busy} onPress={() => {void addFile(false);}} style={{flex: 1}} />
    </View>
    {!!attachments.length && <Action label={(showAttachments ? 'Hide' : 'Show') + ' attachments (' + attachments.length + ')'} variant="text" onPress={() => setShowAttachments(value => !value)} />}
    {showAttachments && attachments.map(file => <Panel key={file.id} style={{gap: 5}}>
      <View style={styles.inline}>
        {isCoverImage(file) ? <Image source={{uri: attachmentUri(file)}} style={s.attachmentPhoto} resizeMode="cover" accessible={false} /> :
          <FileText size={24} color={t.accent} />}
        <View style={{flex: 1}}>
          <Copy variant="label" numberOfLines={2}>{file.name}</Copy>
          <Copy variant="small" tone="muted">{Math.max(1, Math.round(file.size / 1024))} KB{coverId === file.id ? ' · Cover image' : ''}</Copy>
        </View>
        <IconButton icon={Download} label={'Open or share ' + file.name} onPress={() => {void viewFile(file);}} />
        <IconButton icon={Trash2} label={'Remove ' + file.name} onPress={() => deleteFile(file)} />
      </View>
      {isCoverImage(file) && <Action label={coverId === file.id ? 'Use default image instead' : 'Use as cover image'} icon={Star} variant="text" onPress={() => setCoverId(coverId === file.id ? undefined : file.id)} />}
    </Panel>)}
    {!!fileError && <Copy variant="small" tone="danger" accessibilityLiveRegion="polite">{fileError}</Copy>}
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
  hero: {minHeight: 112, borderRadius: 23, overflow: 'hidden', backgroundColor: '#A9D9F6'},
  heroOverlay: {minHeight: 112, flex: 1, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 4},
  heroLabel: {flexDirection: 'row', gap: 7, alignItems: 'center'},
  heroTitle: {color: '#14334F', fontSize: 29, lineHeight: 33},
  heroStats: {flexDirection: 'row', alignItems: 'center', gap: 8},
  heroDot: {width: 4, height: 4, borderRadius: 2, backgroundColor: '#397CAD'},
  cards: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8},
  card: {width: '48.7%', borderRadius: 17, borderWidth: 1, overflow: 'hidden'},
  cardPhoto: {width: '100%', height: 72},
  wideCardPhoto: {height: 155},
  quickInfo: {paddingHorizontal: 9, paddingVertical: 5, minHeight: 42},
  cardInfo: {padding: 8, gap: 4},
  quickPlus: {width: 25, height: 25, borderRadius: 9, alignItems: 'center', justifyContent: 'center'},
  pickerPhoto: {width: 40, height: 40, borderRadius: 9},
  pickRow: {minHeight: 47, paddingVertical: 4, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: StyleSheet.hairlineWidth},
  roomHero: {minHeight: 94, aspectRatio: 3.8, width: '100%', borderRadius: 22, overflow: 'hidden', backgroundColor: '#A9D9F6'},
  roomHeroShade: {flex: 1, justifyContent: 'flex-end', padding: 13},
  entryRow: {padding: 6, borderRadius: 15, gap: 4},
  checkTarget: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  checkbox: {width: 23, height: 23, borderRadius: 7, borderWidth: 1.4, alignItems: 'center', justifyContent: 'center'},
  entryPhoto: {width: 35, height: 35, borderRadius: 7, marginRight: 5},
  attachmentPhoto: {width: 48, height: 48, borderRadius: 8},
  entryEditorPhoto: {width: 64, height: 64, borderRadius: 12, alignSelf: 'flex-end'},
});
