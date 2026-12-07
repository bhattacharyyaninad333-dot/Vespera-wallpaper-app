import React, { useState } from 'react';
import { LogOut, Mail, ShieldCheck, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import {
  logoutUser,
  registerWithEmail,
  resendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const { user, isVerified } = useLibrary();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(email, password, displayName);
        setNotice(
          'Account created! A verification email was sent. Please verify your email address to enable cloud sync across devices.'
        );
      } else {
        const cred = await signInWithEmail(email, password);
        if (!cred.user.emailVerified) {
          setNotice('Please verify your email address before syncing your cloud library.');
        } else {
          onClose();
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in your Firebase project. Enable Authentication -> Sign-in method -> Email/Password in the Firebase Console, or use Google Sign-In above.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account and Synchronization"
    >
      <div className="max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">
            {user ? 'Account & Cloud Sync' : 'Sign In to Vespera'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-1.5">
              <p className="text-sm font-semibold">{user.displayName || 'Vespera Member'}</p>
              <p className="text-xs text-zinc-500">{user.email}</p>
              <div className="flex items-center gap-1.5 text-xs pt-1">
                <ShieldCheck
                  className={`w-4 h-4 ${isVerified ? 'text-emerald-500' : 'text-amber-500'}`}
                />
                <span>
                  {isVerified
                    ? 'Verified — Cloud Library Sync Active'
                    : 'Email verification pending for cloud sync'}
                </span>
              </div>
            </div>

            {!isVerified && (
              <button
                type="button"
                onClick={async () => {
                  await resendVerificationEmail();
                  setNotice('Verification email resent. Check your inbox and refresh.');
                }}
                className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
              >
                Resend Verification Email
              </button>
            )}

            {notice && <p className="text-xs text-emerald-600 dark:text-emerald-400">{notice}</p>}

            <button
              type="button"
              onClick={async () => {
                await logoutUser();
                onClose();
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Sign in to synchronize favorites, custom collections, display preferences, and download history across all devices.
            </p>

            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              Continue with Google
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
              <span className="px-3 text-[11px] text-zinc-500">or use email</span>
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
            </div>

            <form onSubmit={(e) => void handleEmailAuth(e)} className="space-y-3">
              {mode === 'register' && (
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display Name"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
              />

              {error && <p className="text-xs text-red-500 leading-relaxed">{error}</p>}
              {notice && <p className="text-xs text-emerald-500 leading-relaxed">{notice}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>{mode === 'signin' ? 'Sign In with Email' : 'Create Email Account'}</span>
              </button>
            </form>

            <div className="text-center text-xs text-zinc-500">
              {mode === 'signin' ? (
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="hover:underline cursor-pointer"
                >
                  Need an account? Register with email
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className="hover:underline cursor-pointer"
                >
                  Already registered? Sign in
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
