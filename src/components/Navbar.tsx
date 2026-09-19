import React, { useState } from 'react';
import { Cpu, PlusCircle, User, LogOut, Package, Menu, X, ShieldCheck } from 'lucide-react';
import { AppUser } from '../types';
import { ThemeSwitcher } from './ThemeSwitcher';

interface NavbarProps {
  user: AppUser | null;
  activeView: 'home' | 'post' | 'my-listings' | 'detail' | 'admin';
  onNavigate: (view: 'home' | 'post' | 'my-listings' | 'admin') => void;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeView,
  onNavigate,
  onLogin,
  onLogout,
  isLoggingIn,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleNavClick = (view: 'home' | 'post' | 'my-listings' | 'admin') => {
    onNavigate(view);
    setIsMobileMenuOpen(false);
  };

  return (
    <header
      id="main-header"
      className="sticky top-0 z-40 border-b transition-colors"
      style={{
        backgroundColor: 'var(--app-header-bg)',
        borderColor: 'var(--app-card-border)',
      }}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          id="nav-brand-btn"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-left group focus:outline-none shrink-0 cursor-pointer"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm group-hover:bg-blue-700 transition-colors shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 leading-tight text-base sm:text-lg flex items-center gap-1.5 sm:gap-2">
              <span className="tracking-tight" style={{ color: 'var(--app-text-primary)' }}>LogicTrade</span>
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 px-1.5 sm:px-2 py-0.5 rounded-md border border-blue-200 shrink-0">
                DLD
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden md:block truncate" style={{ color: 'var(--app-text-muted)' }}>
              Buy &amp; Sell Physical DLD Projects
            </p>
          </div>
        </button>

        {/* Desktop Navigation (>= lg breakpoint) */}
        <div className="hidden lg:flex items-center gap-3">
          <button
            id="nav-explore-btn"
            onClick={() => handleNavClick('home')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeView === 'home' ? 'font-semibold' : 'hover:opacity-80'
            }`}
            style={{
              backgroundColor: activeView === 'home' ? 'var(--app-chip-bg)' : 'transparent',
              color: activeView === 'home' ? 'var(--app-chip-text)' : 'var(--app-text-secondary)',
            }}
          >
            Explore
          </button>

          {user && (
            <button
              id="nav-my-listings-btn"
              onClick={() => handleNavClick('my-listings')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === 'my-listings' ? 'font-semibold' : 'hover:opacity-80'
              }`}
              style={{
                backgroundColor: activeView === 'my-listings' ? 'var(--app-chip-bg)' : 'transparent',
                color: activeView === 'my-listings' ? 'var(--app-chip-text)' : 'var(--app-text-secondary)',
              }}
            >
              <Package className="w-4 h-4" />
              <span>My Listings</span>
            </button>
          )}

          <button
            id="nav-post-project-btn"
            onClick={() => handleNavClick('post')}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3.5 py-2 rounded-lg shadow-sm transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--app-accent)',
              color: 'var(--app-accent-text)',
            }}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a Project</span>
          </button>

          {/* Theme Switcher in Desktop Header */}
          <div className="pl-1">
            <ThemeSwitcher />
          </div>

          {/* Desktop Auth Section */}
          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200" style={{ borderColor: 'var(--app-card-border)' }}>
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.name}
                    className="w-8 h-8 rounded-full border border-slate-300 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
                <span className="text-sm font-medium text-slate-800 max-w-[120px] truncate" style={{ color: 'var(--app-text-primary)' }}>
                  {user.name}
                </span>
              </div>
              <button
                id="auth-logout-btn"
                onClick={onLogout}
                title="Sign Out"
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="auth-google-signin-btn"
              onClick={onLogin}
              disabled={isLoggingIn}
              className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium px-3.5 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--app-card-bg)',
                borderColor: 'var(--app-card-border)',
                color: 'var(--app-text-primary)',
              }}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isLoggingIn ? 'Connecting...' : 'Sign in'}</span>
            </button>
          )}
        </div>

        {/* Mobile & Tablet Top Bar Actions (< lg) */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <ThemeSwitcher />

          <button
            id="mobile-nav-post-btn"
            onClick={() => handleNavClick('post')}
            className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-xs cursor-pointer"
            style={{
              backgroundColor: 'var(--app-accent)',
              color: 'var(--app-accent-text)',
            }}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Post</span>
          </button>

          {/* Hamburger Toggle Button */}
          <button
            id="mobile-menu-toggle-btn"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer"
            style={{
              backgroundColor: 'var(--app-card-bg)',
              borderColor: 'var(--app-card-border)',
              color: 'var(--app-text-primary)',
            }}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Collapsible Drawer / Dropdown */}
      {isMobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden border-t shadow-lg animate-in slide-in-from-top-2 duration-200 px-4 py-4 space-y-3"
          style={{
            backgroundColor: 'var(--app-card-bg)',
            borderColor: 'var(--app-card-border)',
            color: 'var(--app-text-primary)',
          }}
        >
          {/* User profile banner if logged in */}
          {user ? (
            <div
              className="flex items-center justify-between p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--app-bg)',
                borderColor: 'var(--app-card-border)',
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.name}
                    className="w-9 h-9 rounded-full border border-slate-300 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {user.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {user.email}
                  </div>
                </div>
              </div>
              <button
                id="mobile-auth-logout-btn"
                onClick={() => {
                  onLogout();
                  setIsMobileMenuOpen(false);
                }}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg text-xs font-medium flex items-center gap-1 shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              id="mobile-auth-google-signin-btn"
              onClick={() => {
                onLogin();
                setIsMobileMenuOpen(false);
              }}
              disabled={isLoggingIn}
              className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium py-2.5 px-4 rounded-xl shadow-xs transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isLoggingIn ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}

          {/* Navigation Links */}
          <div className="grid grid-cols-1 gap-1 pt-1">
            <button
              id="mobile-nav-explore-btn"
              onClick={() => handleNavClick('home')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                activeView === 'home' ? 'font-semibold' : 'hover:opacity-80'
              }`}
              style={{
                backgroundColor: activeView === 'home' ? 'var(--app-chip-bg)' : 'transparent',
                color: activeView === 'home' ? 'var(--app-chip-text)' : 'var(--app-text-primary)',
              }}
            >
              <Cpu className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
              <span>Explore Marketplace</span>
            </button>

            {user && (
              <button
                id="mobile-nav-my-listings-btn"
                onClick={() => handleNavClick('my-listings')}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeView === 'my-listings' ? 'font-semibold' : 'hover:opacity-80'
                }`}
                style={{
                  backgroundColor: activeView === 'my-listings' ? 'var(--app-chip-bg)' : 'transparent',
                  color: activeView === 'my-listings' ? 'var(--app-chip-text)' : 'var(--app-text-primary)',
                }}
              >
                <Package className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
                <span>My Project Listings</span>
              </button>
            )}

            <button
              id="mobile-nav-post-project-btn"
              onClick={() => handleNavClick('post')}
              className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 px-4 rounded-xl shadow-xs transition-colors mt-2"
              style={{
                backgroundColor: 'var(--app-accent)',
                color: 'var(--app-accent-text)',
              }}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post a Project (PKR)</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

