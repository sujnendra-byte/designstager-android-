// DesignStager colours for the light and dark app themes.
// `C` always holds the colours of the theme in use; ThemeProvider switches it and redraws the app.
export type Mode = 'light' | 'dark';

const LIGHT = {
  mode: 'light' as Mode,
  navy: '#141a30',
  orange: '#e7552f',
  bg: '#f4f5f9',
  card: '#ffffff',
  input: '#fafbfd',
  text: '#141a30',
  sub: '#6b7190',
  line: '#e4e6ef',
  chip: '#f1f2f7',
  ph: '#e9ebf3',
  tab: '#ffffff',
  green: '#16a34a',
  gold: '#f5a524',
  soft: { orange: '#fde7df', blue: '#e1ebfd', green: '#dcf5e4', purple: '#ede7fe', pink: '#fce4ef', amber: '#fdf0d9', gold: '#fff4dc' },
};

const DARK: typeof LIGHT = {
  mode: 'dark',
  navy: '#0f1426',
  orange: '#f06a43',
  bg: '#0b0f1e',
  card: '#161b31',
  input: '#1c2240',
  text: '#eef0f7',
  sub: '#9aa1bd',
  line: '#262c48',
  chip: '#1f2541',
  ph: '#20263f',
  tab: '#111629',
  green: '#22c55e',
  gold: '#f7b538',
  soft: { orange: '#3a2218', blue: '#182644', green: '#16301f', purple: '#251d42', pink: '#3a1a2b', amber: '#372912', gold: '#33290f' },
};

export const C = { ...LIGHT };
let version = 0;
export function applyMode(m: Mode) {
  Object.assign(C, m === 'dark' ? DARK : LIGHT);
  version++;
}
export const themeVersion = () => version;

export const F = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  bold: 'Poppins-Bold',
};

export const R = { sm: 10, md: 14, lg: 20, pill: 999 };

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;
