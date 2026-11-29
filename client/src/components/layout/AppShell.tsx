import React, { useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  CalendarCheck2,
  FlaskConical,
  Home,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  Users2,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { getActiveAqiInfo } from '@shared/aqiScales';
import { Button } from '@/components/ui/button';
import { useAppContext } from '@/context/AppContext';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Home Overview', icon: Home, end: true },
  { to: '/dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
  { to: '/assistant', label: 'SmogShield AI', icon: Bot, highlight: true },
  { to: '/family', label: 'Family Profile', icon: Users },
  { to: '/routine', label: 'Daily Routine', icon: CalendarCheck2 },
  { to: '/indoor-lab', label: 'Indoor Air Lab', icon: FlaskConical },
  { to: '/alternatives', label: 'Low-Emission Finder', icon: Leaf },
  { to: '/community', label: 'Community Hub', icon: Users2 },
  { to: '/analytics', label: 'Pollution Analytics', icon: Activity },
  { to: '/alerts', label: 'Alerts & Settings', icon: Bell },
] as const;

export function AppShell() {
  const {
    location: geoLocation,
    snapshot,
    familyProfile,
    alerts,
    demoMode,
    theme,
    setTheme,
  } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const routerLocation = useLocation();

  const activeAqi = snapshot?.current?.usAqiInfo
    ? getActiveAqiInfo(
        familyProfile.preferredScale,
        snapshot.current.usAqiInfo,
        snapshot.current.cpcbAqiInfo
      )
    : null;

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  const renderLinks = (navLabel: string, onNavigate?: () => void) => (
    <nav aria-label={navLabel} className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const badgeCount = item.to === '/alerts' ? alerts.length : 0;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? item.end : false}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                'highlight' in item && item.highlight && !isActive
                  ? 'border border-emerald-500/30 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300'
                  : ''
              )
            }
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {badgeCount > 0 && (
              <span
                className="rounded-full bg-amber-500 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-950"
                aria-label={`${badgeCount} active alerts`}
              >
                {badgeCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:shrink-0 lg:flex-col border-r border-border bg-card/80 backdrop-blur-xs">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-tight">SmogShield AI</p>
            <p className="text-[11px] text-muted-foreground">Environmental Intelligence</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderLinks('Primary sidebar navigation')}
        </div>

        <div className="border-t border-border p-4 space-y-2.5">
          <div className="rounded-xl bg-muted/70 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">{geoLocation.name}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                  snapshot?.isDemoData || demoMode
                    ? 'bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-100'
                    : 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100'
                )}
              >
                {snapshot?.isDemoData || demoMode ? 'Demo' : 'Live'}
              </span>
            </div>
            <p className="text-muted-foreground">
              {activeAqi?.value !== null && activeAqi?.value !== undefined
                ? `${activeAqi.scale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI'}: ${activeAqi.value} (${activeAqi.category})`
                : 'Loading environmental feed...'}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="w-full justify-between"
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          >
            <span>{isDark ? 'Dark Charcoal Mode' : 'Clean Light Mode'}</span>
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
          </Button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display text-sm font-bold">SmogShield AI</span>
            <p className="text-[11px] text-muted-foreground">
              {geoLocation.name}
              {activeAqi?.value != null ? ` • AQI ${activeAqi.value}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-b border-border bg-card px-4 py-3 lg:hidden"
        >
          {renderLinks('Mobile navigation', () => setMobileOpen(false))}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {(snapshot?.isDemoData || demoMode) && routerLocation.pathname !== '/' && (
          <div
            role="status"
            className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
          >
            <strong>Demo Data Active:</strong>{' '}
            {snapshot?.demoReason ??
              'Offline/Demo mode is enabled. Values shown are labeled fallback examples, not live sensor measurements.'}
          </div>
        )}

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
