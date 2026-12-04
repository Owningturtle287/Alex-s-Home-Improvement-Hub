import { useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { Bell, Clock, Download, FileUp, History, Moon, ShieldCheck } from 'lucide-react-native';
import { VERSION, type Profile } from '../model';
import { exportProfile, readProfile } from '../services/backup';
import type { ReminderControls } from '../services/reminders';
import type { UpdateProfile } from '../services/profile';
import { useTheme } from '../theme';
import { Action, Confirm, Copy, Page, Panel, SectionTitle, styles } from '../ui';

const changes = [
  'Refined branded header and automatic calendar notes for completed tasks and purchases.',
  'Cinematic blue-logo launch with a gentle forward zoom and reduced-motion support.',
  'Blue theme, centered task and shopping editors, attached files and cover photos.',
  'Linked task and shopping costs update the Costs dashboard automatically.',
  'Room checklists with task suggestions, shopping lists, and progress.',
  'USD cost tracking by room, with planned and paid totals.',
  'Calendar events, notification access, and test reminders.',
  'Autosaving notes, light and dark themes, and profile backups.',
];

export function Settings({profile, update, reminders, onRestore}: {
  profile: Profile; update: UpdateProfile; reminders: ReminderControls; onRestore: () => void;
}) {
  const t = useTheme();
  const [showChanges, setShowChanges] = useState(false);
  const [candidate, setCandidate] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testNotice, setTestNotice] = useState<{text: string; error: boolean} | null>(null);
  const [notice, setNotice] = useState<{text: string; error: boolean} | null>(null);

  const exportBackup = async () => {
    setBusy(true);
    setNotice(null);
    try { await exportProfile(profile); }
    catch { setNotice({text: 'The backup couldn’t be exported. Try again.', error: true}); }
    finally { setBusy(false); }
  };
  const readBackup = async () => {
    setBusy(true);
    setNotice(null);
    try { setCandidate(await readProfile()); }
    catch { setNotice({text: 'That file couldn’t be opened. Choose a Home Improvement Hub JSON backup.', error: true}); }
    finally { setBusy(false); }
  };

  const testReminder = async () => {
    if (!reminders.test || testing) return;
    setTesting(true);
    setTestNotice(null);
    try {
      setTestNotice({text: await reminders.test(), error: false});
    } catch (error) {
      setTestNotice({text: error instanceof Error ? error.message : 'The test reminder couldn’t be sent.', error: true});
    } finally {
      setTesting(false);
    }
  };

  return <Page title="Settings">
    <SectionTitle>Appearance</SectionTitle>
    <Panel style={styles.inline}>
      <View style={[s.icon, {backgroundColor: t.tint}]}><Moon size={19} color={t.accent} /></View>
      <Copy variant="label" style={{flex: 1}}>Dark theme</Copy>
      <Switch accessibilityLabel="Dark theme" value={t.dark} trackColor={{true: t.accent}}
        onValueChange={value => update(current => ({...current, theme: value ? 'dark' : 'light'}))} />
    </Panel>
    <SectionTitle>Notifications</SectionTitle>
    <Panel style={{gap: 11}}>
      <View style={styles.inline}>
        <View style={[s.icon, {backgroundColor: t.tint}]}><Bell size={19} color={t.accent} /></View>
        <View style={{flex: 1, gap: 4}}>
          <Copy variant="label">Calendar reminders</Copy>
          <Copy variant="small" tone="muted">{reminders.detail}</Copy>
        </View>
      </View>
      <View style={styles.wrap}>
        {reminders.status === 'ask' &&
          <Action label="Allow notifications" variant="secondary" disabled={reminders.enabling} onPress={() => {void reminders.enable();}} />}
        {reminders.disconnect &&
          <Action label="Disable web reminders" variant="text" onPress={() => {void reminders.disconnect?.();}} />}
        {reminders.test &&
          <Action label={reminders.testLabel ?? 'Send test reminder'} variant="secondary" disabled={testing}
            onPress={() => {void testReminder();}} />}
        {reminders.openSettings && (reminders.status === 'allowed' || reminders.status === 'disabled') &&
          <Action label="Open device settings" variant="text" onPress={() => {void reminders.openSettings?.();}} />}
      </View>
      {testNotice && <Copy accessibilityLiveRegion="polite" variant="small" tone={testNotice.error ? 'danger' : 'accent'}>{testNotice.text}</Copy>}
      {reminders.status === 'allowed' && Platform.OS === 'android' && !reminders.exact &&
        <Action label="Allow exact reminder times" icon={Clock} variant="secondary" onPress={() => {void reminders.enableExact();}} />}
      {!!reminders.problem && <>
        <Copy variant="small" tone="danger">{reminders.problem}</Copy>
        <Action label="Check reminders" variant="secondary" onPress={() => {void reminders.retry();}} />
      </>}
    </Panel>
    <SectionTitle>Backup</SectionTitle>
    <Panel style={{gap: 12}}>
      <View style={styles.inline}>
        <View style={[s.icon, {backgroundColor: t.tint}]}><ShieldCheck size={19} color={t.accent} /></View>
        <View style={{flex: 1, gap: 4}}>
          <Copy variant="label">Your profile</Copy>
          <Copy variant="small" tone="muted">Export rooms, costs, calendar events, notes, and preferences to a JSON file.</Copy>
        </View>
      </View>
      <View style={styles.wrap}>
        <Action label="Export backup" icon={Download} disabled={busy} variant="secondary" onPress={() => {void exportBackup();}} />
        <Action label="Restore backup" icon={FileUp} disabled={busy} variant="text" onPress={() => {void readBackup();}} />
      </View>
      {notice && <Copy accessibilityLiveRegion="polite" variant="small" tone={notice.error ? 'danger' : 'accent'}>{notice.text}</Copy>}
    </Panel>
    <SectionTitle aside={<Action label={showChanges ? 'Hide' : 'Show'} variant="text" onPress={() => setShowChanges(value => !value)} />}>Changelog</SectionTitle>
    {showChanges && <Panel style={{gap: 10}}>
      <View style={styles.inline}>
        <View style={[s.icon, {backgroundColor: t.tint}]}><History size={19} color={t.accent} /></View>
        <View style={{flex: 1}}>
          <Copy variant="label">Version {VERSION}</Copy>
          <Copy variant="small" tone="muted">Blue theme and project attachments</Copy>
        </View>
      </View>
      {changes.map(change => <View key={change} style={[styles.inline, {alignItems: 'flex-start'}]}>
        <Copy tone="accent">•</Copy><Copy variant="small" tone="muted" style={{flex: 1, paddingTop: 3}}>{change}</Copy>
      </View>)}
    </Panel>}
    {candidate && <Confirm title="Restore this backup?" detail="This replaces the current profile on this device, including its calendar reminders."
      label="Replace profile" onClose={() => setCandidate(null)} onConfirm={() => {
        update(() => candidate);
        setNotice({text: 'Profile restored.', error: false});
        setCandidate(null);
        onRestore();
      }} />}
  </Page>;
}

const s = StyleSheet.create({
  icon: {width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12},
});
