import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { Check, ChevronRight, CircleDollarSign, Plus, ReceiptText, Trash2 } from 'lucide-react-native';
import { dashboardCosts, id, money, parseCents, totals, updateDashboardCost, type Cost, type DashboardCost, type Room } from '../model';
import type { UpdateProfile } from '../services/profile';
import { fonts, useTheme } from '../theme';
import { Action, Chip, Confirm, Copy, Empty, Field, Page, Panel, SectionTitle, Sheet, Touch, styles } from '../ui';

const roomLabel = (rooms: Room[], roomId: string | null) =>
  rooms.find(room => room.id === roomId)?.name ?? 'Whole home';

export function RoomOptions({rooms, value, onSelect}: {rooms: Room[]; value: string | null; onSelect: (roomId: string | null) => void}) {
  return <View style={{gap: 6}}>
    <Copy variant="label">Room</Copy>
    <ScrollView horizontal showsHorizontalScrollIndicator={true} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap: 7}}>
      <Chip label="Whole home" selected={value === null} onPress={() => onSelect(null)} />
      {rooms.map(room => <Chip key={room.id} label={room.name} selected={value === room.id} onPress={() => onSelect(room.id)} />)}
    </ScrollView>
  </View>;
}

export function Costs({rooms, costs: manualCosts, update}: {rooms: Room[]; costs: Cost[]; update: UpdateProfile}) {
  const t = useTheme();
  const costs = dashboardCosts(rooms, manualCosts);
  const [showRoomSummary, setShowRoomSummary] = useState(false);
  const [filter, setFilter] = useState<string | null | undefined>(undefined);
  const [editor, setEditor] = useState<{cost?: DashboardCost} | null>(null);
  const [deleting, setDeleting] = useState<DashboardCost | null>(null);
  const filtered = filter === undefined ? costs : costs.filter(cost => cost.roomId === filter);
  const summary = totals(filtered);
  const roomSummary = [{id: null, name: 'Whole home'}, ...rooms]
    .map(room => ({...room, ...totals(costs.filter(cost => cost.roomId === room.id))}));

  return <Page title="Costs" action={<Action label="Add cost" icon={Plus} onPress={() => setEditor({})} />}>
    <View style={s.summary}>
      <View style={styles.inline}>
        <CircleDollarSign color="#173A57" size={17} />
        <Copy variant="eyebrow" style={{color: '#173A57'}}>{filter === undefined ? 'All rooms · total costs' : roomLabel(rooms, filter)}</Copy>
      </View>
      <Copy variant="display" style={{color: '#14334F'}}>{money(summary.total)}</Copy>
      <View style={s.summaryBreakdown}>
        <View style={{flex: 1}}><Copy variant="small" style={{color: '#173A57'}}>Paid</Copy><Copy variant="label" style={{color: '#14334F'}}>{money(summary.paid)}</Copy></View>
        <View style={{flex: 1}}><Copy variant="small" style={{color: '#173A57'}}>Planned</Copy><Copy variant="label" style={{color: '#14334F'}}>{money(summary.planned)}</Copy></View>
      </View>
    </View>
    {rooms.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 7}}>
      <Chip label="All rooms" selected={filter === undefined} onPress={() => setFilter(undefined)} />
      <Chip label="Whole home" selected={filter === null} onPress={() => setFilter(null)} />
      {rooms.map(room => <Chip key={room.id} label={room.name} selected={filter === room.id} onPress={() => setFilter(room.id)} />)}
    </ScrollView>}
    {filter === undefined && costs.length > 0 && rooms.length > 0 && <View style={{gap: 7}}>
      <SectionTitle aside={<Action label={showRoomSummary ? 'Hide' : 'Show'} variant="text" onPress={() => setShowRoomSummary(value => !value)} />}>By room</SectionTitle>
      {showRoomSummary && <Panel style={{paddingVertical: 6}}>
        {roomSummary.filter(room => room.total > 0 || room.id !== null).map(room => <Touch key={room.id ?? 'whole'}
          onPress={() => setFilter(room.id)} style={[s.roomRow, {borderColor: t.edge}]}>
          <Copy variant="label" style={{flex: 1}}>{room.name}</Copy>
          <Copy variant="label" tone="accent">{money(room.total)}</Copy>
          <ChevronRight size={15} color={t.accent} />
        </Touch>)}
      </Panel>}
    </View>}
    <SectionTitle>Cost entries</SectionTitle>
    {filtered.length === 0 ? <Empty icon={ReceiptText} title="No costs yet"
      detail="Add a price for a material, service, or project. Mark it paid when you’ve spent the money." /> :
      [...filtered].reverse().map(cost => <Touch key={(cost.entryId === undefined ? 'manual:' : 'linked:') + cost.id} accessibilityLabel={`Edit ${cost.title}, ${money(cost.cents)}`}
        onPress={() => setEditor({cost})} style={[s.row, {backgroundColor: t.surface, borderColor: t.edge}]}>
        <View style={[s.rowIcon, {backgroundColor: t.tint}]}><ReceiptText color={t.accent} size={19} /></View>
        <View style={{flex: 1, gap: 2}}>
          <Copy variant="label">{cost.title}</Copy>
          <Copy variant="small" tone="muted">{roomLabel(rooms, cost.roomId)} · {cost.paid ? 'Paid' : 'Planned'}{cost.entryId !== undefined ? cost.entryKind === 'purchase' ? ' · Shopping' : ' · Task' : ''}</Copy>
        </View>
        <Copy variant="label" tone="accent" style={{textAlign: 'right'}}>{money(cost.cents)}</Copy>
      </Touch>)}
    {editor && <CostEditor cost={editor.cost} initialRoom={filter ?? null} rooms={rooms} onClose={() => setEditor(null)}
      onDelete={cost => {setEditor(null); setDeleting(cost);}}
      onSave={cost => {update(profile => updateDashboardCost(profile, cost)); setEditor(null);}} />}
    {deleting && <Confirm title="Delete this cost?" detail={deleting.entryId !== undefined ? 'Remove the cost from ' + deleting.title + '? The task or shopping item will remain.' : deleting.title} onClose={() => setDeleting(null)}
      onConfirm={() => {update(profile => updateDashboardCost(profile, deleting, true)); setDeleting(null);}} />}
  </Page>;
}

function CostEditor({rooms, cost, initialRoom, onSave, onDelete, onClose}: {
  rooms: Room[]; cost?: DashboardCost; initialRoom: string | null; onSave: (cost: DashboardCost) => void;
  onDelete: (cost: DashboardCost) => void; onClose: () => void;
}) {
  const t = useTheme();
  const [title, setTitle] = useState(cost?.title ?? '');
  const [amount, setAmount] = useState(cost ? (cost.cents / 100).toFixed(2) : '');
  const [roomId, setRoomId] = useState(cost ? cost.roomId : initialRoom);
  const [paid, setPaid] = useState(cost?.paid ?? false);
  const cents = parseCents(amount);
  const save = () => {
    if (!cents || !title.trim()) return;
    Keyboard.dismiss();
    onSave({...cost, id: cost?.id ?? id(), title: title.trim(), cents, roomId, paid});
  };
  return <Sheet title={cost ? 'Edit cost' : 'Add a cost'} onClose={onClose}
    footer={<Action label="Save cost" icon={Check} onPress={save} disabled={!title.trim() || !cents} />}>
    {cost?.entryId !== undefined ? <View style={{gap: 3}}><Copy variant="label">{cost.title}</Copy><Copy variant="small" tone="muted">Linked to {roomLabel(rooms, cost.roomId)} · {cost.entryKind === 'purchase' ? 'Shopping' : 'Task'}. Price and payment changes update the original entry.</Copy></View> : <Field label="What’s the cost for?" placeholder="e.g. Bathroom tile" value={title} onChangeText={setTitle} maxLength={120} />}
    <View>
      <Field label="Amount in US dollars" value={amount} onChangeText={setAmount} placeholder="0.00"
        keyboardType="decimal-pad" inputMode="decimal" returnKeyType="done" onSubmitEditing={save} maxLength={12}
        style={{paddingLeft: 33, fontFamily: fonts.bold, fontSize: 22, minHeight: 58}} />
      <View style={s.currency} pointerEvents="none"><Copy variant="label" tone="accent">$</Copy></View>
      {!!amount && !cents && <Copy variant="small" tone="danger" style={{marginTop: 4}}>Enter an amount above $0 with up to two decimal places.</Copy>}
    </View>
    {cost?.entryId === undefined && <RoomOptions rooms={rooms} value={roomId} onSelect={setRoomId} />}
    <View style={{gap: 7}}>
      <Copy variant="label">Payment status</Copy>
      <View style={styles.wrap}>
        <Chip label="Planned" selected={!paid} onPress={() => setPaid(false)} />
        <Chip label="Paid" selected={paid} onPress={() => setPaid(true)} />
      </View>
      <Copy variant="small" style={{color: t.subtle}}>{paid ? 'Money you’ve spent.' : 'Estimated or upcoming spending.'}</Copy>
    </View>
    {cost && <Action icon={Trash2} label="Delete cost" variant="danger" onPress={() => onDelete(cost)} />}
  </Sheet>;
}

const s = StyleSheet.create({
  summary: {backgroundColor: '#A9D9F6', padding: 19, borderRadius: 22, gap: 7},
  summaryBreakdown: {flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#78ADD1', paddingTop: 11, gap: 10, marginTop: 6},
  roomRow: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, borderBottomWidth: StyleSheet.hairlineWidth},
  row: {borderRadius: 15, borderWidth: 1, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 9},
  rowIcon: {width: 39, height: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  currency: {position: 'absolute', top: 27, height: 58, width: 31, alignItems: 'center', justifyContent: 'center'},
});
