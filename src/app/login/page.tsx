'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Loader2, Lock, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

type AuthMode = 'signin' | 'signup' | 'magic';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === 'magic') {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (err) throw err;
        setNotice('Check your inbox for your magic sign-in link.');
        return;
      }
      if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (err) throw err;
        if (data.session) { router.replace('/'); router.refresh(); }
        else setNotice('Account created. Check your email to confirm, then sign in.');
        return;
      }
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw err;
      router.replace('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-dvh flex items-center justify-center px-4 py-12"
      style={{ background: 'var(--bg)' }}
    >
      <div
        className="w-full max-w-sm rounded-2xl border p-7 space-y-6"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text)' }}>Palabras</h1>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Spanish Vocab · Synced</p>
          </div>
        </div>

        {/* Mode tabs */}
        <div
          className="grid grid-cols-3 gap-1 rounded-xl p-1 text-xs font-medium"
          style={{ background: 'var(--surface-subtle)' }}
        >
          {(['signin', 'signup', 'magic'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setError(null); setNotice(null); }}
              className="rounded-lg py-1.5 cursor-pointer"
              style={{
                background: mode === m ? 'var(--surface)' : 'transparent',
                color: mode === m ? 'var(--text)' : 'var(--muted)',
                boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {m === 'signin' ? 'Sign in' : m === 'signup' ? 'Sign up' : 'Magic link'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
              Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted-light)' }} />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
          </div>

          {/* Password */}
          {mode !== 'magic' && (
            <div>
              <label htmlFor="password" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted-light)' }} />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                  style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                />
              </div>
            </div>
          )}

          {error && (
            <p
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                background: 'color-mix(in srgb, var(--accent) 8%, var(--surface))',
                borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)',
                color: 'var(--accent)',
              }}
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              className="rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                background: 'color-mix(in srgb, #4a9e6a 8%, var(--surface))',
                borderColor: 'color-mix(in srgb, #4a9e6a 25%, transparent)',
                color: '#2d7a4f',
              }}
            >
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send magic link'}
          </button>
        </form>
      </div>
    </main>
  );
}
