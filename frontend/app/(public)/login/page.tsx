"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "../../lib/auth/auth-context";
import { readSession } from "../../lib/auth/session";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, status } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated" || readSession()) {
      const next = searchParams.get("next") || "/dashboard";
      router.replace(next);
    }
  }, [status, router, searchParams]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const message = await login(email, password);
    setSubmitting(false);
    if (message) {
      setError(message);
      return;
    }
    const next = searchParams.get("next") || "/dashboard";
    router.replace(next);
  }

  return (
    <main className="login-page">
      <div className="login-card panel">
        <div className="brand login-brand">
          <span className="brand-mark">O</span>
          <span>
            Office<span className="brand-accent">Flow</span>
          </span>
        </div>
        <h1>Sign in</h1>
        <p className="subheading">
          Use your work email and password to access the workspace.
        </p>
        <form className="login-form" onSubmit={onSubmit}>
          <label>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary login-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="login-footer">
          Don&apos;t have an account? <Link href="/signup">Sign up</Link>
        </p>
        <p className="login-footer login-footer-secondary">
          <Link href="/marketing">Back to marketing site</Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div className="loading-state auth-loading">
            <span className="spinner" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthProvider>
  );
}
