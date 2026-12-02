'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Brain,
  Library,
  Loader2,
  PlusCircle,
  Settings,
} from 'lucide-react';
import { SessionBar } from '@/components/SessionBar';
import { useVocab } from '@/components/VocabProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Capture', icon: PlusCircle },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/review', label: 'Review', icon: Brain },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  children,
  hideSessionBar = false,
  wide = false,
}: {
  children: React.ReactNode;
  hideSessionBar?: boolean;
  wide?: boolean;
}) {
  const pathname = usePathname();
  const { loading, error, dueCount, refresh } = useVocab();
  // Header stays one width on every route so it never shifts when navigating.
  const mainWidth = wide ? 'max-w-6xl' : 'max-w-2xl';

  return (
    <div className="min-h-dvh flex flex-col pb-20 md:pb-0">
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

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className="relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium"
                  style={{
                    color: active ? 'var(--accent)' : 'var(--muted)',
                    background: active ? 'var(--accent-soft)' : 'transparent',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {href === '/review' && dueCount > 0 && (
                    <span
                      className="ml-0.5 rounded-full px-1.5 py-px text-[10px] font-bold leading-none"
                      style={{ background: 'var(--accent)', color: '#fff' }}
                    >
                      {dueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main */}
      <main className={`flex-1 mx-auto w-full ${mainWidth} px-5 pt-5 pb-4 space-y-4`}>
        {!hideSessionBar && <SessionBar />}

        {error && (
          <div
            className="rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3"
            style={{
              background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
              color: 'var(--accent)',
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
          <div className="py-16 flex flex-col items-center justify-center gap-3" style={{ color: 'var(--muted)' }}>
            <div className="h-5 w-5 animate-pulse" style={{ background: 'var(--accent)' }} />
            <span className="text-sm">Loading your vocabulary…</span>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium"
                style={{ color: active ? 'var(--accent)' : 'var(--muted)' }}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {href === '/review' && dueCount > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2.5 rounded-full px-1.5 py-px text-[9px] font-bold leading-none"
                      style={{ background: 'var(--accent)', color: '#fff' }}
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
