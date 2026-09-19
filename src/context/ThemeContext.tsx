import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppTheme, ThemeOption } from '../types';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'default',
    name: 'Nordic Cobalt',
    subtitle: 'Crisp Engineering Light',
    previewColor: '#2563EB',
    accentColor: '#2563EB',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    badgeText: 'Modern Light',
  },
  {
    id: 'pcb',
    name: 'Cyber Emerald',
    subtitle: 'Hardware OLED Dark',
    previewColor: '#10B981',
    accentColor: '#10B981',
    badgeBg: 'bg-emerald-950/80 text-emerald-300 border-emerald-700',
    badgeText: 'Circuit Dark',
  },
  {
    id: 'midnight',
    name: 'Midnight Sapphire',
    subtitle: 'Deep Space Indigo Dark',
    previewColor: '#6366F1',
    accentColor: '#6366F1',
    badgeBg: 'bg-indigo-950/80 text-indigo-300 border-indigo-700',
    badgeText: 'Pro Dark',
  },
  {
    id: 'amber',
    name: 'Sandstone & Copper',
    subtitle: 'Warm Editorial Paper Light',
    previewColor: '#EA580C',
    accentColor: '#EA580C',
    badgeBg: 'bg-orange-50 text-orange-800 border-orange-200',
    badgeText: 'Warm Paper',
  },
];

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  options: ThemeOption[];
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'default',
  setTheme: () => {},
  options: THEME_OPTIONS,
  isDark: false,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('logictrade_theme');
      if (saved && (saved === 'default' || saved === 'pcb' || saved === 'midnight' || saved === 'amber')) {
        return saved as AppTheme;
      }
    } catch {
      // ignore
    }
    return 'default';
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('logictrade_theme', newTheme);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'pcb' || theme === 'midnight') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const isDark = theme === 'pcb' || theme === 'midnight';

  return (
    <ThemeContext.Provider value={{ theme, setTheme, options: THEME_OPTIONS, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
