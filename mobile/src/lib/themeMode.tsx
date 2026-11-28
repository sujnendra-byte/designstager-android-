// The app's Appearance setting: Light, Dark or the phone's setting.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { applyMode, Mode } from './theme';

export type Pref = 'light' | 'dark' | 'system';
const KEY = 'ds_app_theme';

const Ctx = createContext<{ pref: Pref; mode: Mode; setPref: (p: Pref) => void }>({ pref: 'system', mode: 'light', setPref: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const phone = useColorScheme();
  const [pref, setPrefState] = useState<Pref>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setPrefState(v);
      })
      .finally(() => setLoaded(true));
  }, []);

  const mode: Mode = pref === 'system' ? (phone === 'dark' ? 'dark' : 'light') : pref;
  applyMode(mode); // before children render, so every screen reads the right colours

  const value = useMemo(
    () => ({
      pref,
      mode,
      setPref: (p: Pref) => {
        setPrefState(p);
        SecureStore.setItemAsync(KEY, p).catch(() => null);
      },
    }),
    [pref, mode]
  );
  if (!loaded) return null;
  // key = mode: redraw every screen with the new colours
  return (
    <Ctx.Provider value={value}>
      <React.Fragment key={mode}>{children}</React.Fragment>
    </Ctx.Provider>
  );
}

export const useThemeMode = () => useContext(Ctx);
