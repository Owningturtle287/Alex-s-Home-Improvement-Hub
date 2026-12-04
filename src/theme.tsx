import { createContext, useContext } from 'react';

const light = {
  bg: '#F7F6F1',
  surface: '#FFFFFF',
  mutedSurface: '#EFEFE6',
  text: '#202B23',
  subtle: '#545F53',
  faint: '#626F61',
  edge: '#E0E3D9',
  accent: '#255644',
  accentText: '#FFFFFF',
  tint: '#E2ECE1',
  danger: '#9D362E',
  dangerTint: '#F9E8E3',
  dark: false,
};

const dark: typeof light = {
  bg: '#141D17',
  surface: '#202C24',
  mutedSurface: '#28372D',
  text: '#F3F3E8',
  subtle: '#CBD4C8',
  faint: '#A3B0A4',
  edge: '#38483B',
  accent: '#A6CFAC',
  accentText: '#102B1D',
  tint: '#344C3B',
  danger: '#F4A79C',
  dangerTint: '#542D29',
  dark: true,
};

export const themes = { light, dark };
export type Theme = typeof light;
export const ThemeContext = createContext<Theme>(light);
export const useTheme = () => useContext(ThemeContext);
export const fonts = { regular: 'Manrope_400Regular', medium: 'Manrope_600SemiBold', bold: 'Manrope_800ExtraBold', display: 'DMSerifDisplay_400Regular' };
