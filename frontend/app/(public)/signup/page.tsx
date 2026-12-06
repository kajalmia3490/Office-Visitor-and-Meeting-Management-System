"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "../../lib/auth/auth-context";
import { readSession } from "../../lib/auth/session";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, status } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    const message = await register({
      name,
      email,
      password,
      phone: phone.trim() || undefined,
    });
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
        <h1>Create account</h1>
        <p className="subheading">
          Register with your work email to join the workspace.
        </p>
        <form className="login-form" onSubmit={onSubmit}>
          <label>
            Full name
            <input
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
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
            Phone <span className="field-optional">(optional)</span>
            <input
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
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
            {submitting ? "Creating account…" : "Sign up"}
          </button>
        </form>
        <p className="login-footer">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div className="loading-state auth-loading">
            <span className="spinner" />
          </div>
        }
      >
        <SignupForm />
      </Suspense>
    </AuthProvider>
  );
}
