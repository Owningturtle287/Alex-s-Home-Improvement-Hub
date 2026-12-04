import type { TimeFieldProps } from './TimeField';
import { fonts, useTheme } from '../theme';

export function TimeField({value, onChange}: TimeFieldProps) {
  const t = useTheme();
  return <input aria-label="Event time" type="time" value={value ?? ''} onChange={event => onChange(event.target.value)}
    style={{border: `1px solid ${t.edge}`, borderRadius: 13, padding: '11px 13px', fontSize: 16,
      color: t.text, background: t.bg, colorScheme: t.dark ? 'dark' : 'light', fontFamily: fonts.medium, minHeight: 46}} />;
}
