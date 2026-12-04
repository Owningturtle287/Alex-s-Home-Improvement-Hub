import { useEffect, useRef, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { X, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useTheme } from './theme';

type Tone = 'normal' | 'muted' | 'accent' | 'danger';
type Variant = 'body' | 'small' | 'label' | 'title' | 'display' | 'eyebrow';

const typography: Record<Variant, TextStyle> = {
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 17 },
  label: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20 },
  title: { fontFamily: fonts.display, fontSize: 25, lineHeight: 30, letterSpacing: -0.4 },
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.85 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 16, letterSpacing: 1.35, textTransform: 'uppercase' },
};

export function Copy({variant = 'body', tone = 'normal', style, ...props}: TextProps & {variant?: Variant; tone?: Tone}) {
  const t = useTheme();
  const color = {normal: t.text, muted: t.subtle, accent: t.accent, danger: t.danger}[tone];
  return <Text {...props} selectable={false} style={[typography[variant], {color}, style]} />;
}

export function Touch({style, accessibilityRole = 'button', ...props}: PressableProps) {
  return <Pressable {...props} accessibilityRole={accessibilityRole} style={state => [
    typeof style === 'function' ? style(state) : style,
    state.pressed && !props.disabled && styles.pressed,
    props.disabled && styles.disabled,
  ]} />;
}

export function Action({label, icon: Icon, variant = 'primary', onPress, disabled, style}: {
  label: string; icon?: LucideIcon; variant?: 'primary' | 'secondary' | 'danger' | 'text';
  onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const color = variant === 'primary' ? t.primaryText : variant === 'danger' ? t.danger : t.accent;
  const backgroundColor = {primary: t.primary, secondary: t.tint, danger: t.dangerTint, text: 'transparent'}[variant];
  return <Touch onPress={onPress} disabled={disabled} style={[styles.action, {backgroundColor}, style]}>
    {Icon && <Icon color={color} size={17} strokeWidth={2.1} />}
    <Copy variant="label" style={{color, flexShrink: 1, textAlign: 'center'}}>{label}</Copy>
  </Touch>;
}

export function IconButton({icon: Icon, label, onPress, quiet, disabled}: {
  icon: LucideIcon; label: string; onPress: () => void; quiet?: boolean; disabled?: boolean;
}) {
  const t = useTheme();
  return <Touch accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={[styles.iconButton, {backgroundColor: quiet ? 'transparent' : t.surface, borderColor: quiet ? 'transparent' : t.edge}]}>
    <Icon size={19} color={t.accent} strokeWidth={2} />
  </Touch>;
}

export function Chip({label, selected, onPress}: {label: string; selected: boolean; onPress: () => void}) {
  const t = useTheme();
  return <Touch accessibilityState={{selected}} onPress={onPress} style={[styles.chip, {
    backgroundColor: selected ? t.tint : t.surface, borderColor: selected ? t.accent : t.edge,
  }]}>
    <Copy variant="small" tone={selected ? 'accent' : 'muted'} style={{fontFamily: fonts.bold}}>{label}</Copy>
  </Touch>;
}

export function Field({label, style, ...props}: TextInputProps & {label: string}) {
  const t = useTheme();
  return <View style={{gap: 4}}>
    <Copy variant="label">{label}</Copy>
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={t.faint}
      selectionColor={t.accent}
      keyboardAppearance={t.dark ? 'dark' : 'light'}
      {...props}
      style={[styles.field, {backgroundColor: t.bg, borderColor: t.edge, color: t.text}, style]}
    />
  </View>;
}

export function Panel({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  const t = useTheme();
  return <View style={[styles.panel, {backgroundColor: t.surface, borderColor: t.edge}, style]}>{children}</View>;
}

export function Empty({icon: Icon, title, detail, action}: {icon: LucideIcon; title: string; detail: string; action?: ReactNode}) {
  const t = useTheme();
  return <Panel style={styles.empty}>
    <View style={[styles.emptyIcon, {backgroundColor: t.tint}]}><Icon size={23} color={t.accent} /></View>
    <Copy variant="title" style={{textAlign: 'center'}}>{title}</Copy>
    <Copy tone="muted" style={{textAlign: 'center', maxWidth: 290}}>{detail}</Copy>
    {action}
  </Panel>;
}

export function Page({children, title, detail, action}: {children: ReactNode; title: string; detail?: string; action?: ReactNode}) {
  return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}
    contentContainerStyle={styles.pageContent}>
    <View style={styles.pageHeading}>
      <View style={{flex: 1, gap: 3}}>
        <Copy variant="display" accessibilityRole="header">{title}</Copy>
        {detail && <Copy variant="small" tone="muted">{detail}</Copy>}
      </View>
      {action}
    </View>
    {children}
  </ScrollView>;
}

export function SectionTitle({children, aside}: {children: ReactNode; aside?: ReactNode}) {
  return <View style={styles.sectionHeading}>
    <Copy variant="title" accessibilityRole="header" style={{flex: 1}}>{children}</Copy>
    {aside}
  </View>;
}

export function useEntrance() {
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      value.setValue(0);
      animation = Animated.timing(value, {toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web'});
      animation.start();
    }).catch(() => undefined);
    return () => { active = false; animation?.stop(); };
  }, [value]);
  return {opacity: value, transform: [{translateY: value.interpolate({inputRange: [0, 1], outputRange: [8, 0]})}]};
}

export function Sheet({title, children, onClose, footer, scroll = true, centered = false}: {
  title: string; children: ReactNode; onClose: () => void; footer?: ReactNode; scroll?: boolean; centered?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const entrance = useEntrance();
  return <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
    <KeyboardAvoidingView style={[styles.overlay, centered && {justifyContent: 'center', paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8, paddingHorizontal: 12}]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(16,30,44,0.55)'}]} onPress={onClose} />
      <Animated.View accessibilityViewIsModal style={[styles.sheet, {backgroundColor: t.surface, paddingBottom: centered ? 12 : Math.max(insets.bottom, 9)}, centered && {borderRadius: 24, maxHeight: '100%'}, entrance]}>
        {!centered && <View style={[styles.handle, {backgroundColor: t.edge}]} />}
        <View style={styles.sheetHeader}>
          <Copy variant="title" accessibilityRole="header" style={{flex: 1}}>{title}</Copy>
          <IconButton icon={X} label="Close" quiet onPress={onClose} />
        </View>
        {scroll
          ? <ScrollView keyboardShouldPersistTaps="handled" style={{flexShrink: 1}} contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
          : <View style={styles.sheetBody}>{children}</View>}
        {footer && <View style={[styles.sheetFooter, {borderColor: t.edge}]}>{footer}</View>}
      </Animated.View>
    </KeyboardAvoidingView>
  </Modal>;
}

export function Confirm({title, detail, label = 'Delete', onClose, onConfirm}: {
  title: string; detail: string; label?: string; onClose: () => void; onConfirm: () => void;
}) {
  return <Sheet title={title} onClose={onClose} scroll={false} footer={<View style={styles.inline}>
    <Action label="Cancel" variant="secondary" onPress={onClose} style={{flex: 1}} />
    <Action label={label} variant="danger" onPress={onConfirm} style={{flex: 1}} />
  </View>}>
    <Copy tone="muted">{detail}</Copy>
  </Sheet>;
}

export function ProgressBar({value}: {value: number}) {
  const t = useTheme();
  return <View accessibilityRole="progressbar" accessibilityValue={{min: 0, now: value, max: 100}}
    style={[styles.progress, {backgroundColor: t.tint}]}>
    <View style={{width: `${value}%`, backgroundColor: t.accent, height: '100%', borderRadius: 8}} />
  </View>;
}

export const styles = StyleSheet.create({
  pressed: {opacity: 0.77, transform: [{scale: 0.985}]},
  disabled: {opacity: 0.48},
  action: {minHeight: 44, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7},
  iconButton: {width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  chip: {minHeight: 42, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  inline: {flexDirection: 'row', alignItems: 'center', gap: 8},
  wrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  field: {minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16, fontFamily: fonts.medium},
  panel: {borderRadius: 17, borderWidth: 1, padding: 11},
  empty: {alignItems: 'center', gap: 5, paddingVertical: 12},
  emptyIcon: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 16, marginBottom: 5},
  pageContent: {width: '100%', maxWidth: 810, alignSelf: 'center', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 10},
  pageHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap'},
  sectionHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
  overlay: {flex: 1, alignItems: 'center', justifyContent: 'flex-end'},
  sheet: {width: '100%', maxWidth: 560, maxHeight: '96%', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 8, overflow: 'hidden'},
  handle: {alignSelf: 'center', width: 34, height: 4, borderRadius: 4, marginBottom: 3},
  sheetHeader: {paddingHorizontal: 19, paddingTop: 5, paddingBottom: 7, flexDirection: 'row', alignItems: 'center', gap: 8},
  sheetBody: {paddingHorizontal: 15, paddingVertical: 7, gap: 9},
  sheetFooter: {paddingHorizontal: 15, paddingTop: 7, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 6},
  progress: {height: 7, borderRadius: 8, overflow: 'hidden'},
});
