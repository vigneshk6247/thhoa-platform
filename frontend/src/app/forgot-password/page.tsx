"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { associationConfig } from "@/data/association";
import { authService } from "@/services/auth.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const requestCode = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await authService.requestPasswordReset(email.trim());
      setEmail(email.trim().toLowerCase());
      setCodeSent(true);
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not request a reset code.");
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await authService.resetPassword({ email, otp, password });
      setCompleted(true);
      setMessage(result.message);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Could not reset your password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B1728] px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#147D78]/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-[#D6A94F]/15 blur-3xl" />
      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl lg:grid-cols-[0.85fr_1.15fr]">
        <div className="flex flex-col justify-between bg-[#101E32] p-7 text-white sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-2">
              <Image src={associationConfig.logo.src} alt={associationConfig.logo.alt} width={40} height={40} className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="font-heading text-sm font-extrabold">TNHOA</p>
              <p className="text-xs text-slate-300">Secure Member Portal</p>
            </div>
          </div>
          <div className="py-12 lg:py-20">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D6A94F]/30 bg-[#D6A94F]/10 text-[#D6A94F]">
              {completed ? <ShieldCheck className="h-7 w-7" /> : <KeyRound className="h-7 w-7" />}
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D6A94F]">Account security</p>
            <h1 className="mt-3 font-heading text-3xl font-extrabold leading-tight sm:text-4xl">
              {completed ? "You’re back in control." : "A secure reset, made simple."}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">
              We’ll send a one-time code to your registered email. Your password and sessions stay protected throughout the process.
            </p>
          </div>
          <p className="text-xs text-slate-400">TNHOA • Trusted access for every role</p>
        </div>

        <div className="p-6 sm:p-10 lg:p-12">
          <Link href="/membership" className="inline-flex items-center gap-2 text-xs font-semibold text-[#687586] hover:text-[#147D78]">
            <ArrowLeft className="h-4 w-4" /> Back to member portal
          </Link>
          <div className="mt-8 max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D78]">
              {completed ? "Password updated" : codeSent ? "Step 2 of 2" : "Step 1 of 2"}
            </p>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-[#101E32] sm:text-3xl">
              {completed ? "Reset complete" : codeSent ? "Verify and create a password" : "Forgot your password?"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#687586]">
              {completed
                ? "Your password was changed and existing sessions were signed out."
                : codeSent
                  ? `Enter the six-digit code sent to ${email}, then choose a new password.`
                  : "Enter your registered email address and we’ll send a one-time reset code."}
            </p>

            {message && (
              <div role="status" aria-live="polite" className="mt-5 rounded-xl border border-[#147D78]/20 bg-[#147D78]/5 px-4 py-3 text-sm text-[#145B58]">
                {message}
              </div>
            )}
            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {!completed && !codeSent && (
              <form onSubmit={requestCode} className="mt-7 space-y-5">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">Registered email</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687586]" />
                    <Input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="pl-10" />
                  </span>
                </label>
                <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || !email.trim()}>
                  {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending code...</> : <>Send reset code <ArrowRight className="h-4 w-4" /></>}
                </Button>
              </form>
            )}

            {!completed && codeSent && (
              <form onSubmit={submitReset} className="mt-7 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">Six-digit email code</span>
                  <Input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">New password</span>
                  <Input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">Confirm new password</span>
                  <Input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your new password" />
                </label>
                <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || otp.length !== 6}>
                  {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Updating password...</> : <>Reset password <ArrowRight className="h-4 w-4" /></>}
                </Button>
                <button type="button" onClick={() => void requestCode()} disabled={busy} className="w-full py-2 text-xs font-semibold text-[#147D78] hover:underline disabled:opacity-50">
                  Send another code
                </button>
              </form>
            )}

            {completed && (
              <Button asChild variant="gold" size="lg" className="mt-7 w-full">
                <Link href="/membership">Return to member portal <ArrowRight className="h-4 w-4" /></Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
