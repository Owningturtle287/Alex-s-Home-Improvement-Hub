import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, AppState, Easing, Image, Platform, StyleSheet, View, useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Reopen after a genuine background interval, not every short permission prompt or tab change.
const REOPEN_AFTER_MS = 10_000;
const logo = require('../public/icons/hub-512.png');
const nativeDriver = Platform.OS !== 'web';

export function useLaunchScreen() {
  const [launch, setLaunch] = useState<number | null>(1);
  const sequence = useRef(1);
  const backgroundAt = useRef<number | null>(null);
  const finish = useCallback((key: number) => {
    setLaunch(current => current === key ? null : current);
  }, []);

  useEffect(() => {
    const background = () => { backgroundAt.current ??= Date.now(); };
    const foreground = () => {
      const since = backgroundAt.current;
      backgroundAt.current = null;
      if (since !== null && Date.now() - since >= REOPEN_AFTER_MS) {
        setLaunch(++sequence.current);
      }
    };
    if (Platform.OS === 'web') {
      const visibility = () => document.visibilityState === 'hidden' ? background() : foreground();
      document.addEventListener('visibilitychange', visibility);
      visibility();
      return () => document.removeEventListener('visibilitychange', visibility);
    }
    const listener = AppState.addEventListener('change', state => {
      if (state === 'background') background();
      else if (state === 'active') foreground();
    });
    if (AppState.currentState === 'background') background();
    return () => listener.remove();
  }, []);
  return {launch, finish};
}

export function LaunchScreen({launchKey, dark, onDone}: {
  launchKey: number; dark: boolean; onDone: (key: number) => void;
}) {
  const {width, height} = useWindowDimensions();
  const size = Math.max(96, Math.min(184, width * 0.39, height * 0.28));
  const veil = useRef(new Animated.Value(1)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const depth = useRef(new Animated.Value(0.94)).current;
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!loaded) {
      // A missing or delayed image must never trap the user on a launch screen.
      const timer = setTimeout(() => setLoaded(true), 450);
      return () => clearTimeout(timer);
    }
    let live = true;
    let animation: Animated.CompositeAnimation | undefined;
    const complete = () => { if (live) onDone(launchKey); };
    const begin = (reduce: boolean) => {
      if (!live) return;
      if (reduce) {
        complete();
        return;
      }
      const ease = Easing.bezier(0.22, 0.61, 0.36, 1);
      animation = Animated.sequence([
        Animated.parallel([
          Animated.timing(reveal, {toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver}),
          Animated.timing(depth, {toValue: 1.045, duration: 1120, easing: ease, useNativeDriver: nativeDriver}),
        ]),
        Animated.parallel([
          Animated.timing(veil, {toValue: 0, duration: 290, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver}),
          Animated.timing(depth, {toValue: 1.06, duration: 290, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver}),
        ]),
      ]);
      animation.start(({finished}) => { if (finished) complete(); });
    };

    // Default to no animation if the operating system cannot report its motion preference.
    if (Platform.OS === 'web') {
      begin(typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches);
    } else {
      AccessibilityInfo.isReduceMotionEnabled().then(begin).catch(() => begin(true));
    }
    const failSafe = setTimeout(complete, 2200);
    return () => { live = false; clearTimeout(failSafe); animation?.stop(); };
  }, [loaded, launchKey, onDone, reveal, depth, veil]);

  return <Animated.View style={[s.overlay, {opacity: veil, backgroundColor: dark ? '#101E2C' : '#F1F7FC'}]}
    accessibilityViewIsModal accessibilityLabel="Opening Home Improvement Hub">
    <LinearGradient colors={dark ? ['#233D55', '#101E2C', '#101E2C'] : ['#FFFFFF', '#F1F7FC', '#DCECF8']}
      locations={[0, 0.55, 1]} start={{x: 0.15, y: 0.1}} end={{x: 0.9, y: 1}} style={StyleSheet.absoluteFill} />
    <Animated.View style={[s.scene, {opacity: reveal, transform: [{scale: depth}]}]}>
      <View style={[s.glow, {width: size * 1.9, height: size * 1.9, borderRadius: size, backgroundColor: dark ? 'rgba(169,217,246,0.055)' : 'rgba(169,217,246,0.16)'}]} />
      <View style={[s.glow, {width: size * 1.42, height: size * 1.42, borderRadius: size, backgroundColor: dark ? 'rgba(169,217,246,0.065)' : 'rgba(169,217,246,0.20)'}]} />
      <View style={[s.tile, {width: size, height: size, borderRadius: size * 0.225, backgroundColor: '#A9D9F6'}]}>
        <Image source={logo} resizeMode="cover" style={{width: '100%', height: '100%', borderRadius: size * 0.225}}
          accessible={false} accessibilityIgnoresInvertColors onLoadEnd={() => setLoaded(true)} />
      </View>
    </Animated.View>
  </Animated.View>;
}

const s = StyleSheet.create({
  overlay: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, alignItems: 'center', justifyContent: 'center', overflow: 'hidden'},
  scene: {alignItems: 'center', justifyContent: 'center'},
  glow: {position: 'absolute'},
  tile: {shadowColor: '#173A57', shadowOffset: {width: 0, height: 13}, shadowOpacity: 0.21, shadowRadius: 24, elevation: 10},
});
