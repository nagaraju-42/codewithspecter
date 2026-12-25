"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Moon, Sun, AlertCircle, Loader2, Mail, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/components/providers/theme-provider";
import { SpecterLogo } from "@/components/brand/specter-logo";

interface SignInCardProps {
  callbackUrl: string;
  supabaseConfigured: boolean;
  errorCode?: string;
}

export function SignInCard({
  callbackUrl,
  supabaseConfigured,
  errorCode,
}: SignInCardProps) {
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    errorCode
      ? errorCode === "oauth_failed"
        ? "Google sign-in could not be completed. Check your Google OAuth provider settings in Supabase."
        : errorCode === "otp_failed"
          ? "The email sign-in link has expired or was already used. Request a fresh link or code below."
          : "Sign-in could not be completed. Please try again."
      : null
  );

  const safeNext =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/preparation";

  const handleGoogleSignIn = async () => {
    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase keys are missing or incomplete. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and enable Google Auth."
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);
      setStatusMsg(null);
      const supabase = createClient();
      const origin = window.location.origin;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unexpected sign-in error");
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    if (!supabaseConfigured) {
      setErrorMsg("Supabase environment keys are missing or incomplete.");
      return;
    }

    try {
      setEmailLoading(true);
      setErrorMsg(null);
      setStatusMsg(null);
      const supabase = createClient();
      const origin = window.location.origin;

      const { error } = await supabase.auth.signInWithOtp({
        email: cleaned,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setOtpSent(true);
        setStatusMsg(
          `Sign-in link & code sent to ${cleaned}. Check your inbox and click the link or enter the code below.`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send email sign-in link");
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = email.trim();
    const cleanedCode = otpCode.trim();
    if (!cleanedEmail || !cleanedCode) return;

    try {
      setEmailLoading(true);
      setErrorMsg(null);
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: cleanedEmail,
        token: cleanedCode,
        type: "email",
      });

      if (error) {
        setErrorMsg(error.message);
        setEmailLoading(false);
        return;
      }

      window.location.assign(safeNext);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed");
      setEmailLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-white dark:bg-black text-black dark:text-white px-6 py-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-black dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-12 rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-8 md:p-10 shadow-xl text-center">
        <div className="flex justify-center mb-6">
          <SpecterLogo />
        </div>

        <h1 className="font-playfair font-bold text-3xl md:text-4xl tracking-tight">
          Welcome Back
        </h1>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Sign in to open CodeWithSpecter sheets, track solved Java &amp; SQL
          problems, and save revision bookmarks.
        </p>

        {!supabaseConfigured && (
          <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-left text-xs text-amber-600 dark:text-amber-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Supabase environment not fully active yet. Configure Google OAuth inside
              your Supabase project and verify <code>.env.local</code>.
            </span>
          </div>
        )}

        {statusMsg && (
          <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-left text-xs text-emerald-600 dark:text-emerald-300 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-left text-xs text-red-600 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || emailLoading}
          className="mt-7 w-full inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 font-semibold text-sm bg-black text-white dark:bg-white dark:text-black border border-black dark:border-white shadow-md hover:scale-[1.01] transition-transform disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>{loading ? "Redirecting to Google..." : "Continue with Google"}</span>
        </button>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
          <span className="text-[11px] uppercase tracking-wider text-zinc-400">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        </div>

        {/* Normal Gmail / Email Sign-In */}
        {!otpSent ? (
          <form onSubmit={handleSendEmailOtp} className="space-y-3 text-left">
            <label htmlFor="signin-email" className="sr-only">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="signin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your Gmail address (e.g. you@gmail.com)"
                className="w-full pl-11 pr-4 py-3 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-sm text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#6C47FF]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || emailLoading || !email.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 hover:border-[#6C47FF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{emailLoading ? "Sending link..." : "Continue with Email"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3 text-left">
            <label htmlFor="signin-otp" className="sr-only">
              Email verification code
            </label>
            <input
              id="signin-otp"
              type="text"
              inputMode="numeric"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter verification code from email"
              className="w-full px-4 py-3 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-sm text-center font-mono tracking-widest focus:outline-none focus:border-[#6C47FF]"
            />
            <button
              type="submit"
              disabled={emailLoading || !otpCode.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold bg-[#FF6000] text-white hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
            >
              {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{emailLoading ? "Verifying..." : "Verify Code & Sign In"}</span>
            </button>
            <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode("");
                  setStatusMsg(null);
                  setErrorMsg(null);
                }}
                className="hover:text-black dark:hover:text-white cursor-pointer"
              >
                Use another email
              </button>
              <button
                type="button"
                onClick={(e) => handleSendEmailOtp(e as unknown as React.FormEvent)}
                disabled={emailLoading}
                className="text-[#6C47FF] hover:underline cursor-pointer"
              >
                Resend link
              </button>
            </div>
          </form>
        )}

        <p className="mt-5 text-[11px] text-zinc-500">
          Your progress, bookmarks, and solved sheets sync automatically with your account.
        </p>
      </div>

      <div className="max-w-3xl mx-auto text-center pb-4">
        <p className="font-playfair italic text-sm text-zinc-500">
          &ldquo;Consistency beats intensity — one solved problem at a time.&rdquo;
        </p>
      </div>
    </div>
  );
}
