import { useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Clock } from 'lucide-react-native';
import { eventTime, formatTime } from '../model';
import { Action } from '../ui';
import { useTheme } from '../theme';

export type TimeFieldProps = { value: string | null; date: string; onChange: (time: string) => void };
const asTime = (date: Date) => [date.getHours(), date.getMinutes()].map(value => String(value).padStart(2, '0')).join(':');

export function TimeField({value, date, onChange}: TimeFieldProps) {
  const t = useTheme();
  const [editing, setEditing] = useState(false);
  const time = eventTime(date, value ?? '09:00');
  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({value: time, mode: 'time', onValueChange: (_event, selected) => onChange(asTime(selected))});
    } else {
      if (!value) onChange('09:00');
      setEditing(!editing);
    }
  };
  return <View style={{gap: 5}}>
    <Action label={editing ? 'Done choosing time' : value ? formatTime(value) : 'Set a time'} icon={Clock} variant="secondary" onPress={open} />
    {editing && <DateTimePicker value={time} mode="time" display="spinner" themeVariant={t.dark ? 'dark' : 'light'}
      onValueChange={(_event, selected) => onChange(asTime(selected))} accessibilityLabel="Event time" />}
  </View>;
}
