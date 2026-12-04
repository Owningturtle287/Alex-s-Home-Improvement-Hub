import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, NotebookPen, Plus, Trash2 } from 'lucide-react-native';
import { id, remove, upsert, type Note } from '../model';
import type { UpdateProfile } from '../services/profile';
import { useTheme } from '../theme';
import { Action, Confirm, Copy, Empty, Field, Page, Sheet, Touch, styles } from '../ui';

export function Notes({notes, update}: {notes: Note[]; update: UpdateProfile}) {
  const t = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const selected = notes.find(note => note.id === selectedId);
  const save = (note: Note) => update(profile => ({...profile, notes: upsert(profile.notes, note)}));
  const close = () => {
    if (selected && !selected.title.trim() && !selected.body.trim()) {
      update(profile => ({...profile, notes: remove(profile.notes, selected.id)}));
    }
    setSelectedId(null);
  };
  const add = () => {
    const note = {id: id(), title: '', body: '', updated: new Date().toISOString()};
    save(note);
    setSelectedId(note.id);
  };
  const edit = (value: Partial<Note>) => {
    if (!selectedId) return;
    update(profile => ({...profile, notes: profile.notes.map(note =>
      note.id === selectedId ? {...note, ...value, updated: new Date().toISOString()} : note)}));
  };
  const visible = notes.filter(note => note.title.trim() || note.body.trim())
    .sort((a, b) => b.updated.localeCompare(a.updated));

  return <Page title="Notes" detail="A place for measurements, ideas, and everything in between." action={<Action label="New note" icon={Plus} onPress={add} />}>
    {!visible.length && <Empty icon={NotebookPen} title="No notes yet" detail="Start a note for anything you want to remember." />}
    {visible.map(note => <Touch key={note.id} onPress={() => setSelectedId(note.id)}
      style={[s.note, {backgroundColor: t.surface, borderColor: t.edge}]}>
      <View style={[s.noteIcon, {backgroundColor: t.tint}]}><NotebookPen size={20} color={t.accent} /></View>
      <View style={{flex: 1, gap: 3}}>
        <Copy variant="label">{note.title.trim() || 'Untitled note'}</Copy>
        {!!note.body && <Copy variant="small" tone="muted" numberOfLines={2}>{note.body}</Copy>}
        <Copy variant="small" tone="muted">{new Date(note.updated).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}</Copy>
      </View>
      <ChevronRight size={17} color={t.accent} />
    </Touch>)}
    {selected && !deleting && <Sheet title="Note" onClose={close} footer={<View style={styles.inline}>
      <Action label="Delete note" icon={Trash2} variant="danger" onPress={() => setDeleting(true)} />
      <Action label="Done" onPress={close} style={{flex: 1}} />
    </View>}>
      <Field label="Title" value={selected.title} onChangeText={title => edit({title})} placeholder="Untitled note" maxLength={160} />
      <Field label="Note" value={selected.body} onChangeText={body => edit({body})} placeholder="Write anything here…"
        multiline style={{minHeight: 190, textAlignVertical: 'top'}} />
      <Copy variant="small" tone="muted">Saves as you type.</Copy>
    </Sheet>}
    {selected && deleting && <Confirm title="Delete this note?" detail={selected.title.trim() || 'Untitled note'} onClose={() => setDeleting(false)}
      onConfirm={() => {update(profile => ({...profile, notes: remove(profile.notes, selected.id)})); setDeleting(false); setSelectedId(null);}} />}
  </Page>;
}

const s = StyleSheet.create({
  note: {borderRadius: 17, borderWidth: 1, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10},
  noteIcon: {width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
});
