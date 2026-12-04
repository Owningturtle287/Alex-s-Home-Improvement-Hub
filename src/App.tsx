import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Image, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Manrope_400Regular, Manrope_600SemiBold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { ArrowLeft, CalendarDays, House, NotebookPen, Settings2, Wallet } from 'lucide-react-native';
import { brandIcon } from './art';
import { LaunchScreen, useLaunchScreen } from './LaunchScreen';
import { attachmentBytes, dateKey, type Entry, type Room } from './model';
import { useProfile } from './services/profile';
import { useReminders } from './services/reminders';
import { setupWebShell } from './services/webShell';
import { Calendar, type EventDraft } from './screens/Calendar';
import { Costs } from './screens/Costs';
import { Notes } from './screens/Notes';
import { RoomDetail, Rooms } from './screens/Rooms';
import { Settings } from './screens/Settings';
import { ThemeContext, fonts, themes, useTheme } from './theme';
import { Action, Copy, IconButton, Touch, useEntrance, styles } from './ui';

const tabs = [
  {key: 'rooms', label: 'Rooms', icon: House}, {key: 'costs', label: 'Costs', icon: Wallet},
  {key: 'calendar', label: 'Calendar', icon: CalendarDays}, {key: 'notes', label: 'Notes', icon: NotebookPen},
] as const;
type Tab = typeof tabs[number]['key'];

function ScreenTransition({children}: {children: React.ReactNode}) {
  const entrance = useEntrance();
  return <Animated.View style={[{flex: 1}, entrance]}>{children}</Animated.View>;
}

function Hub({fontsReady}: {fontsReady: boolean}) {
  const {profile, update, ready, error, retry} = useProfile();
  const {launch, finish} = useLaunchScreen();
  const [tab, setTab] = useState<Tab>('rooms');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [calendarKey, setCalendarKey] = useState(0);
  const t = themes[profile.theme];
  const room = profile.rooms.find(item => item.id === roomId);

  const goCalendar = (next: EventDraft) => {
    setDraft(next);
    setCalendarKey(key => key + 1);
    setSettings(false);
    setRoomId(null);
    setTab('calendar');
  };
  const reminders = useReminders(profile.events, profile.rooms, ready, (eventId, date) => {
    if (profile.events.some(event => event.id === eventId)) goCalendar({editId: eventId, date});
  });
  const back = () => settings ? setSettings(false) : setRoomId(null);
  const changeTab = (next: Tab) => {
    setSettings(false);
    setRoomId(null);
    setDraft(null);
    setTab(next);
  };
  const planEntry = (entry: Entry, selected: Room) => goCalendar({title: entry.title, roomId: selected.id, date: dateKey()});

  useEffect(() => { setupWebShell(t.dark); }, [t.dark]);
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (settings) {setSettings(false); return true;}
      if (roomId) {setRoomId(null); return true;}
      if (tab !== 'rooms') {setTab('rooms'); setDraft(null); return true;}
      return false;
    });
    return () => listener.remove();
  }, [settings, roomId, tab]);

  return <ThemeContext.Provider value={t}>
    <StatusBar style={t.dark ? 'light' : 'dark'} />
    <View style={[s.shell, {backgroundColor: t.bg}]}>
    <SafeAreaView style={[s.shell, {backgroundColor: t.bg}]} accessibilityElementsHidden={launch !== null} importantForAccessibility={launch !== null ? 'no-hide-descendants' : 'auto'}>
      <View style={[s.header, {borderColor: t.edge, backgroundColor: t.surface}]}>
        <View style={s.headerInner}>
          {settings || room ? <IconButton icon={ArrowLeft} label="Back" onPress={back} /> :
            <Image source={brandIcon} style={s.logo} accessibilityIgnoresInvertColors accessible={false} />}
          <View style={s.wordmark} accessible accessibilityLabel="Home Improvement Hub">
            <Copy variant="title" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}
              style={s.wordmarkTitle}>Home Improvement</Copy>
            <View style={s.wordmarkLine}>
              <View style={[s.wordmarkRule, {backgroundColor: t.primary}]} />
              <Copy variant="eyebrow" tone="accent" style={s.wordmarkSub}>H U B</Copy>
              <View style={[s.wordmarkRule, {backgroundColor: t.primary}]} />
            </View>
          </View>
          {!settings && ready && <IconButton icon={Settings2} label="Open settings" onPress={() => setSettings(true)} />}
        </View>
      </View>
      {error && <View accessibilityLiveRegion="polite" style={[s.alert, {backgroundColor: t.dangerTint}]}>
        <Copy variant="small" tone="danger" style={{flex: 1}}>
          {error === 'open' ? 'Your saved profile couldn’t be opened.' : 'Changes couldn’t be saved on this device.'}
        </Copy>
        <Action label="Retry" variant="text" onPress={() => {void retry();}} />
      </View>}
      {!ready || !fontsReady ? <View style={s.center}>{!error && <ActivityIndicator color={t.accent} accessibilityLabel="Loading your home" />}</View> :
        <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScreenTransition key={settings ? 'settings' : room ? room.id : tab}>
            {settings ? <Settings profile={profile} update={update} reminders={reminders} onRestore={() => {
              setRoomId(null);
              setDraft(null);
              setCalendarKey(key => key + 1);
            }} /> :
              room ? <RoomDetail room={room} profileAttachmentBytes={attachmentBytes(profile.rooms.flatMap(item => item.entries))} update={update} back={back} planEntry={planEntry} /> :
              tab === 'rooms' ? <Rooms rooms={profile.rooms} update={update} openRoom={selected => setRoomId(selected.id)} /> :
              tab === 'costs' ? <Costs rooms={profile.rooms} costs={profile.costs} update={update} /> :
              tab === 'calendar' ? <Calendar key={calendarKey} rooms={profile.rooms} events={profile.events}
                update={update} reminders={reminders} draft={draft} clearDraft={() => setDraft(null)} /> :
              <Notes notes={profile.notes} update={update} />}
          </ScreenTransition>
        </KeyboardAvoidingView>}
      {ready && <Tabs active={tab} showActive={!settings} onSelect={changeTab} />}
    </SafeAreaView>
    {launch !== null && <LaunchScreen key={launch} launchKey={launch} dark={t.dark} onDone={finish} />}
    </View>
  </ThemeContext.Provider>;
}

function Tabs({active, showActive, onSelect}: {active: Tab; showActive: boolean; onSelect: (tab: Tab) => void}) {
  const t = useTheme();
  return <View style={[s.bar, {backgroundColor: t.surface, borderColor: t.edge}]}>
    <View accessibilityRole="tablist" style={s.barInner}>
      {tabs.map(({key, label, icon: Icon}) => {
        const selected = active === key && showActive;
        return <Touch key={key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}}
          onPress={() => onSelect(key)} style={s.tab}>
          <View style={[s.tabIcon, selected && {backgroundColor: t.tint}]}>
            <Icon size={19} strokeWidth={selected ? 2.3 : 1.85} color={selected ? t.accent : t.faint} />
          </View>
          <Copy variant="small" style={{color: selected ? t.accent : t.subtle, fontFamily: selected ? fonts.bold : fonts.medium}}>{label}</Copy>
        </Touch>;
      })}
    </View>
  </View>;
}

export default function App() {
  const [loaded, error] = useFonts({
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_800ExtraBold,
    DMSerifDisplay_400Regular,
  });
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><Hub fontsReady={loaded || !!error} /></SafeAreaProvider>;
}

const s = StyleSheet.create({
  shell: {flex: 1},
  header: {borderBottomWidth: StyleSheet.hairlineWidth},
  headerInner: {width: '100%', maxWidth: 810, alignSelf: 'center', gap: 9, paddingHorizontal: 18, minHeight: 60, flexDirection: 'row', alignItems: 'center'},
  logo: {width: 40, height: 40, borderRadius: 11},
  wordmark: {flex: 1, minWidth: 0, alignItems: 'flex-start', justifyContent: 'center', gap: 0},
  wordmarkTitle: {fontSize: 23, lineHeight: 27, letterSpacing: -0.5, maxWidth: '100%'},
  wordmarkLine: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 1},
  wordmarkRule: {height: 2, width: 17, borderRadius: 1},
  wordmarkSub: {fontSize: 10, lineHeight: 14, letterSpacing: 1.4},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  bar: {borderTopWidth: StyleSheet.hairlineWidth},
  barInner: {width: '100%', maxWidth: 660, alignSelf: 'center', paddingHorizontal: 9, paddingTop: 6, paddingBottom: 3, flexDirection: 'row'},
  tab: {flex: 1, minHeight: 49, alignItems: 'center', justifyContent: 'center', gap: 2},
  tabIcon: {width: 43, height: 27, borderRadius: 11, alignItems: 'center', justifyContent: 'center'},
  alert: {width: '100%', maxWidth: 810, paddingHorizontal: 14, alignSelf: 'center', ...styles.inline},
});
