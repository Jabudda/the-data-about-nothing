/** Theme, presentation profile and motion preference, saved in the browser. */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'dark' | 'light';
export type ProfileId = 'executive' | 'analytical' | 'presentation';

export interface Profile {
  id: ProfileId;
  /** Label every value, or only the ones that matter. */
  labels: 'all' | 'selective';
  /** Gradients, shadows and lighting. */
  effects: boolean;
  /** Gentle entrance and playback animation. */
  motion: boolean;
}

const PROFILES: Record<ProfileId, Profile> = {
  executive: { id: 'executive', labels: 'selective', effects: false, motion: false },
  analytical: { id: 'analytical', labels: 'all', effects: false, motion: false },
  presentation: { id: 'presentation', labels: 'selective', effects: true, motion: true },
};

interface Settings {
  theme: Theme;
  profile: Profile;
  reducedMotion: boolean;
  setTheme(theme: Theme): void;
  setProfile(id: ProfileId): void;
}

const KEY = 'tdan.settings.v1';
const Context = createContext<Settings | null>(null);

function load(): { theme: Theme; profile: ProfileId } {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      theme: saved.theme === 'light' ? 'light' : 'dark',
      profile: saved.profile in PROFILES ? saved.profile : 'analytical',
    };
  } catch {
    return { theme: 'dark', profile: 'analytical' };
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.profile = state.profile;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* private browsing: the choice simply is not remembered */
    }
  }, [state]);

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const value = useMemo<Settings>(
    () => ({
      theme: state.theme,
      profile: PROFILES[state.profile],
      reducedMotion,
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setProfile: (profile) => setState((s) => ({ ...s, profile })),
    }),
    [state, reducedMotion],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSettings(): Settings {
  const value = useContext(Context);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider');
  return value;
}
