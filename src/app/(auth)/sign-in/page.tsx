'use client';

import { FormEvent, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter email and password.');
      return;
    }

    // If a redirect_url query exists, honor it; otherwise go to /
    const redirectUrl = searchParams.get('redirect_url') || '/dashboard';
    router.push(redirectUrl);
  }

  return (
    <main className="rematter-page">
      <header className="rematter-header">
        <div className="rematter-logo">
          <Image
            src="/logo.svg"
            alt="ReMatter logo"
            width={40}
            height={40}
            style={{ borderRadius: '1000px' }}
          />
          <span className="rematter-logo-text">
            <span className="rematter-logo-re">Re</span>
            <span className="rematter-logo-matter">Matter</span>
          </span>
        </div>
        <p className="rematter-header-subtitle">
          AI-Enabled Waste-to-Energy Control System
        </p>
      </header>

      <section className="rematter-card">
        <h1 className="rematter-card-title">Sign in</h1>

        {error && <p className="rematter-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label className="rematter-label">Email Address</label>
            <input
              className="rematter-input"
              type="email"
              placeholder="your.email@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="rematter-label">Password</label>
            <input
              className="rematter-input"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="rematter-primary-btn">
            Log in
          </button>
        </form>
      </section>

      <footer className="rematter-footer">
        Secure infrastructure monitoring • Real-time analytics
      </footer>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="rematter-page"><p style={{color:'#fff'}}>Loading…</p></div>}>
      <SignInForm />
    </Suspense>
  );
}
