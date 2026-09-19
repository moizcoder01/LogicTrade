import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AppTheme } from '../types';

export const ThemeSwitcher: React.FC = () => {
  const { theme, setTheme, options } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeOption = options.find((o) => o.id === theme) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (themeId: AppTheme) => {
    setTheme(themeId);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        id="btn-theme-switcher"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all shadow-2xs hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1"
        style={{
          backgroundColor: 'var(--app-card-bg)',
          borderColor: 'var(--app-card-border)',
          color: 'var(--app-text-primary)',
        }}
        title="Switch Theme Palette"
        aria-label="Theme selector"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5" style={{ color: activeOption.accentColor }} />
          <span
            className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10 shrink-0"
            style={{ backgroundColor: activeOption.previewColor }}
          />
        </div>
        <span className="hidden sm:inline font-medium">{activeOption.name}</span>
      </button>

      {isOpen && (
        <div
          id="theme-dropdown-menu"
          className="absolute right-0 mt-2 w-64 rounded-xl border shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
            color: 'var(--app-text-primary)',
          }}
        >
          <div className="px-3 py-2 border-b text-[11px] font-semibold uppercase tracking-wider flex items-center justify-between"
            style={{ borderColor: 'var(--app-card-border)', color: 'var(--app-text-muted)' }}
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Theme Palettes
            </span>
            <span className="text-[10px] font-mono lowercase">4 styles</span>
          </div>

          <div className="p-1 space-y-1">
            {options.map((option) => {
              const isSelected = option.id === theme;
              return (
                <button
                  key={option.id}
                  id={`theme-option-${option.id}`}
                  type="button"
                  onClick={() => handleSelect(option.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors text-left ${
                    isSelected ? 'font-semibold ring-1' : 'hover:bg-slate-500/10'
                  }`}
                  style={{
                    backgroundColor: isSelected ? 'rgba(128, 128, 128, 0.12)' : 'transparent',
                    borderColor: isSelected ? option.accentColor : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs ring-1 ring-black/20"
                      style={{ backgroundColor: option.previewColor }}
                    />
                    <div className="min-w-0">
                      <div className="font-medium truncate leading-tight">{option.name}</div>
                      <div className="text-[10px] opacity-75 truncate">{option.subtitle}</div>
                    </div>
                  </div>

                  {isSelected && (
                    <Check
                      className="w-4 h-4 shrink-0 ml-2"
                      style={{ color: option.accentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
