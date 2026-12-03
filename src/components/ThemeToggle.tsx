'use client';

import { Moon, Sun } from 'lucide-react';

/**
 * Manual light/dark override. The initial theme is applied pre-paint by the
 * inline script in layout.tsx; this toggle just flips data-theme and persists
 * the choice. The icon swap is pure CSS off data-theme (via the dark: variant),
 * so no state or hydration concerns. Storage failures fall back to
 * session-only.
 */
export function ThemeToggle() {
  const toggle = () => {
    const next =
      document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('palabras-theme', next);
    } catch {
      // Storage unavailable: theme applies for this session only.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle light/dark theme"
      title="Toggle theme"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
    >
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
      <Sun className="h-4 w-4 hidden dark:block" aria-hidden="true" />
    </button>
  );
}
