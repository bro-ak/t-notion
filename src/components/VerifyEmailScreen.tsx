import { useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Loader2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import {
  formatFirebaseAuthError,
  reloadCurrentUser,
  resendVerification,
  signOutUser,
} from '../firebase';

interface VerifyEmailScreenProps {
  user: User;
  onUserReloaded: (user: User | null) => void;
}

export function VerifyEmailScreen({ user, onUserReloaded }: VerifyEmailScreenProps) {
  const [busy, setBusy] = useState<'check' | 'resend' | 'signout' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCheckVerified = async () => {
    setBusy('check');
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const updated = await reloadCurrentUser();
      onUserReloaded(updated);
      if (updated && !updated.emailVerified) {
        setStatusMessage(
          'Your email is not verified yet. Please click the verification link in your inbox, then check again.',
        );
      }
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleResend = async () => {
    setBusy('resend');
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await resendVerification();
      setStatusMessage('A fresh verification link was sent to your email address.');
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleSignOut = async () => {
    setBusy('signout');
    try {
      await signOutUser();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4 py-12 text-stone-900 dark:bg-[#121417] dark:text-stone-100">
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-7 shadow-sm dark:border-stone-800 dark:bg-[#181A1F]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-stone-900 font-display text-xs font-bold text-white dark:bg-stone-100 dark:text-stone-900">
            G
          </div>
          <span className="font-display text-sm font-semibold text-stone-950 dark:text-stone-50">
            Growth Media
          </span>
        </div>

        <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
          <MailCheck className="h-5 w-5" />
        </div>

        <h1 className="mt-4 font-display text-xl font-bold tracking-tight text-stone-950 dark:text-stone-50">
          Verify your email to open your workspace
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          We sent a verification link to{' '}
          <span className="font-medium text-stone-950 dark:text-stone-100">{user.email}</span>.
          Confirm your address once so Growth Media can initialize your Getting Started template
          and sync your notes securely.
        </p>

        {statusMessage && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleCheckVerified}
            disabled={busy !== null}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {busy === 'check' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>I&apos;ve verified my email</span>
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={busy !== null}
            className="flex h-10 w-full items-center justify-center rounded-lg border border-stone-200 bg-white px-4 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-50 disabled:opacity-60 dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100 dark:hover:bg-stone-800"
          >
            {busy === 'resend' ? 'Sending...' : 'Resend verification email'}
          </button>
        </div>

        <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out and return to Growth Media home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
