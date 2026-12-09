"use client"

import React, { Suspense, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPasswordRequest } from "@/libs/api";
import { PasswordStrengthBar } from "@/components/auth/signup/password-strength";
import AuthFormWrapper from "@/components/auth/form-wraper";
import Input from "@/components/auth/ui/Input";

function ResetPasswordContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [done, setDone] = useState(false);
  const [updating, setUpdating] = useState(false);

  const token = params.get("token");

  useEffect(() => {
    if (!token) {
      router.replace("/signin");
    }
  }, [token, router]);

  if (!token) {
    return null;
  }

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const canSubmit =
    !updating &&
    password.length >= 8 &&
    password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setUpdating(true);
    await resetPasswordRequest({ password, token });
    setUpdating(false);
    setDone(true);
  };

  return (
    <div className="flex min-h-screen">
      {/* Left brand panel — same as sign-up */}
      <div className="relative hidden w-[46%] shrink-0 overflow-hidden bg-gradient-to-r from-indigo-600 to-indigo-900 lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-indigo-600" fill="none">
                <path
                  d="M4 12l8-5 8 5-8 5-8-5z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-xl font-bold text-white">CampusHub</span>
          </div>
        </div>

        <div className="relative z-10 px-10 pb-10">
          <h1 className="text-4xl font-extrabold leading-tight text-white">
            Choose a password
            <br />
            you&apos;ll actually remember.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-indigo-100">
            Make it something new — at least 8 characters, and not the one
            you used last time.
          </p>

          <div className="mt-10 flex items-center gap-8">
            <div>
              <div className="text-2xl font-extrabold text-white">15k+</div>
              <div className="text-xs text-indigo-200">Active Students</div>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div>
              <div className="text-2xl font-extrabold text-white">120+</div>
              <div className="text-xs text-indigo-200">University Hubs</div>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div>
              <div className="text-2xl font-extrabold text-white">50k+</div>
              <div className="text-xs text-indigo-200">Resolved Qs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-10 dark:bg-neutral-950">
        <div className="w-full max-w-sm">
          <AuthFormWrapper title={"Set a new password"} description={"Almost there — choose a new password for your account."}>
            {!done ? (
              <>
                <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                  <Input
                    label="New password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                  />
                  <PasswordStrengthBar password={password} />

                  <Input
                    label="Confirm new password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    error={mismatch ? "Passwords don't match" : undefined}
                  />

                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-500"
                  >
                    {updating ? "Updating..." : "Reset password"}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/40">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                </div>

                <h2 className="mt-5 text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
                  Password updated
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
                  Your password has been reset. You can now log in with your
                  new password.
                </p>

                <Link
                  href="/signin"
                  className="mt-7 block w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  Back to login
                </Link>
              </div>
            )}
          </AuthFormWrapper>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm font-medium text-neutral-600 dark:bg-neutral-950 dark:text-neutral-400">
          Loading...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
