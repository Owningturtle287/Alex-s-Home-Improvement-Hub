import { createContext, useContext } from 'react';

const light = {
  bg: '#F1F7FC',
  surface: '#FFFFFF',
  mutedSurface: '#E3EFF8',
  text: '#19334D',
  subtle: '#45617A',
  faint: '#526D84',
  edge: '#D5E3F0',
  accent: '#276895',
  accentText: '#FFFFFF',
  primary: '#A9D9F6',
  primaryText: '#14334F',
  tint: '#E0F0FC',
  danger: '#9D362E',
  dangerTint: '#F9E8E3',
  dark: false,
};

const dark: typeof light = {
  bg: '#101E2C',
  surface: '#192C40',
  mutedSurface: '#233A50',
  text: '#EDF6FD',
  subtle: '#C2D7EA',
  faint: '#A2BBD2',
  edge: '#354E66',
  accent: '#A9D9F6',
  accentText: '#14334F',
  primary: '#A9D9F6',
  primaryText: '#14334F',
  tint: '#294B66',
  danger: '#F4A79C',
  dangerTint: '#542D29',
  dark: true,
};

export const themes = { light, dark };
export type Theme = typeof light;
export const ThemeContext = createContext<Theme>(light);
export const useTheme = () => useContext(ThemeContext);
export const fonts = { regular: 'Manrope_400Regular', medium: 'Manrope_600SemiBold', bold: 'Manrope_800ExtraBold', display: 'DMSerifDisplay_400Regular' };
