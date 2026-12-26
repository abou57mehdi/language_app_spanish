'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Brain,
  Library,
  PlusCircle,
  Settings,
} from 'lucide-react';
import { SessionBar } from '@/components/SessionBar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useVocab } from '@/components/VocabProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Capture', icon: PlusCircle },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/review', label: 'Review', icon: Brain },
  { href: '/grammar', label: 'Grammar', icon: BookOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
];

/** Lessons live under /grammar/…, so nested routes keep their tab lit. */
function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}

export function AppShell({
  children,
  hideSessionBar = false,
  wide = false,
  focus = false,
}: {
  children: React.ReactNode;
  hideSessionBar?: boolean;
  wide?: boolean;
  /** Hides the mobile tab bar so a step-by-step screen gets the full height. */
  focus?: boolean;
}) {
  const pathname = usePathname();
  const { loading, error, dueCount, refresh } = useVocab();
  // Header stays one width on every route so it never shifts when navigating.
  const mainWidth = wide ? 'max-w-6xl' : 'max-w-2xl';

  return (
    <div className={`min-h-dvh flex flex-col md:pb-0 ${focus ? '' : 'pb-20'}`}>
      {/* Header */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mx-auto max-w-6xl px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/foreign-language.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 object-contain"
            />
            <span className="font-semibold text-sm tracking-tight" style={{ color: 'var(--text)' }}>
              Palabras
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-0.5">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isActiveRoute(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className="relative flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold"
                    style={{
                      color: active ? 'var(--accent-text)' : 'var(--muted)',
                      background: active ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                    {href === '/review' && dueCount > 0 && (
                      <span
                        className="ml-0.5 rounded-full px-1.5 py-px text-[10px] font-bold leading-none"
                        style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        {dueCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className={`flex-1 mx-auto w-full ${mainWidth} px-5 space-y-4 ${
          focus ? 'flex flex-col pt-3 md:pt-5' : 'pt-5 pb-4'
        }`}>
        {!hideSessionBar && <SessionBar />}

        {error && (
          <div
            className="rounded-[14px] border-2 px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3"
            style={{
              background: 'color-mix(in srgb, var(--again) 8%, var(--surface))',
              borderColor: 'color-mix(in srgb, var(--again) 30%, transparent)',
              color: 'var(--again)',
            }}
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4 animate-pulse" role="status" aria-label="Loading">
            <span className="sr-only">Loading…</span>
            <div
              className="rounded-2xl border p-5 space-y-3"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="h-3 w-36 rounded" style={{ background: 'var(--surface-subtle)' }} />
              <div className="h-16 rounded-xl" style={{ background: 'var(--surface-subtle)' }} />
              <div className="h-10 rounded-xl" style={{ background: 'var(--surface-subtle)' }} />
            </div>
            <div
              className="rounded-2xl border p-5 space-y-2.5"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="h-3 w-28 rounded" style={{ background: 'var(--surface-subtle)' }} />
              <div className="h-12 rounded-xl" style={{ background: 'var(--surface-subtle)' }} />
              <div className="h-12 rounded-xl" style={{ background: 'var(--surface-subtle)' }} />
              <div className="h-12 rounded-xl" style={{ background: 'var(--surface-subtle)' }} />
            </div>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Mobile bottom nav */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t ${focus ? 'hidden' : ''}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActiveRoute(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-bold"
                style={{ color: active ? 'var(--accent-text)' : 'var(--muted)' }}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {href === '/review' && dueCount > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2.5 rounded-full px-1.5 py-px text-[9px] font-bold leading-none"
                      style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                    >
                      {dueCount > 99 ? '99+' : dueCount}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
