"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LogIn,
  UserPlus,
} from "lucide-react";
import { memberSignInSchema, type MemberSignInInput } from "@/schemas/membership";
import { authService } from "@/services/auth.service";
import {
  ANNUAL_DEMO_MEMBERSHIP_FEE,
  ELITE_DEMO_MEMBERSHIP_FEE,
} from "@/data/portalMockData";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function MembershipAuthPortal() {
  const router = useRouter();
  const { signInMember, activeMember } = usePortal();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"annual" | "lifetime" | null>(
    null
  );

  const demoHints = authService.getDemoOwnerAccountsHint();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<MemberSignInInput>({
    resolver: zodResolver(memberSignInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: MemberSignInInput) => {
    setAuthError(null);
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 350));
    const result = await signInMember(data.email, data.password);
    setIsSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error);
      return;
    }

    toast.success(`Signed in as ${result.member.ownerName}`);
    router.push("/member/dashboard");
  };

  const applyDemoAccount = (email: string, password: string) => {
    setAuthError(null);
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
  };

  return (
    <section
      id="membership-portal"
      className="border-b border-[#E5E7EB] bg-[#F4F2ED] py-14 sm:py-20"
    >
      <Container>
        {/* Active Session Callout */}
        {activeMember && (
          <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#147D78]/35 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147D78]" />
              <div>
                <p className="font-heading text-sm font-bold text-[#101E32]">
                  Active Demo Session: {activeMember.ownerName}
                </p>
                <p className="text-xs text-[#687586]">
                  Status: {activeMember.membershipStatus} • Ref:{" "}
                  {activeMember.applicationRef}
                </p>
              </div>
            </div>
            <Button asChild variant="teal" size="sm">
              <Link href="/member/dashboard">
                <span>Open Member Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}

        {/* Transparent Demo Mode Notice */}
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#D6A94F]/45 bg-[#D6A94F]/12 px-5 py-4 text-xs text-[#172B43]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#936c1f]" />
          <p className="leading-relaxed">
            <strong className="text-[#101E32]">
              Frontend Demo Membership Portal:
            </strong>{" "}
            Demo accounts and session data are temporary and run entirely in
            your browser. Plaintext passwords and sensitive identity documents
            (such as Aadhaar files) are never saved to browser storage.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Option 1: Existing Member – Sign In */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm sm:p-10">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                      <LogIn className="h-5 w-5" />
                    </span>
                    <div>
                      {/* <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                        Option 01
                      </span> */}
                      <h2 className="font-heading text-2xl font-extrabold text-[#101E32]">
                        Existing Member – Sign In
                      </h2>
                    </div>
                  </div>
                  <Badge variant="teal">Owner Portal</Badge>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#687586]">
                  Access your hostel owner dashboard to track application
                  approval, edit profile details, manage hostels, and view
                  zonal meeting schedules.
                </p>

                {authError && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="member-signin-email"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                    >
                      Registered Email <span className="text-red-600">*</span>
                    </label>
                    <Input
                      id="member-signin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="owner@example.com"
                      aria-invalid={Boolean(errors.email)}
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="member-signin-password"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                    >
                      Password <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Input
                        id="member-signin-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        aria-invalid={Boolean(errors.password)}
                        className="pr-11"
                        {...register("password")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-[#687586] hover:text-[#101E32] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="default"
                    size="lg"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Signing In...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Member Dashboard</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              </div>

              {/* New Account Registration Guidance (when no seeded dummy accounts) */}
              {demoHints.length > 0 ? (
                <div className="mt-7 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/70 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#101E32]">
                    Quick-Fill Demo Owner Accounts
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {demoHints.map((hint) => (
                      <button
                        key={hint.email}
                        type="button"
                        onClick={() =>
                          applyDemoAccount(hint.email, hint.password)
                        }
                        className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B43] transition-colors hover:border-[#147D78] hover:text-[#147D78] cursor-pointer"
                      >
                        Use {hint.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-7 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/70 p-4 text-xs text-[#687586]">
                  <p className="font-bold text-[#101E32]">
                    First-time visitor?
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Use <strong className="text-[#101E32]">New Member – Sign Up</strong>{" "}
                    to register your hostel, receive a sequential{" "}
                    <strong className="text-[#101E32]">TNHOA-008+</strong> ID, and
                    sign in with your registered email &amp; password.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Option 2: New Member – Sign Up */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between rounded-3xl border border-[#D6A94F]/60 bg-[#101E32] p-7 text-white shadow-xl sm:p-10">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]">
                      <UserPlus className="h-5 w-5" />
                    </span>
                    <div>
                      {/* <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                        Option 02
                      </span> */}
                      <h2 className="font-heading text-2xl font-extrabold text-white">
                        New Member – Sign Up
                      </h2>
                    </div>
                  </div>
                  <Badge variant="goldSolid">4-Step Registration</Badge>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Register your hostel or PG branch with TNHOA through our
                  guided 4-step application, document upload, review, and demo
                  fee workflow.
                </p>

                <div className="mt-6 rounded-2xl border border-white/10 bg-[#182C45]/75 p-5">
                  <div className="grid gap-3 border-b border-white/10 pb-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlan("annual")}
                      aria-pressed={selectedPlan === "annual"}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        selectedPlan === "annual"
                          ? "border-[#2FD1C8] bg-[#147D78]/20 ring-2 ring-[#2FD1C8]/40"
                          : "border-white/10 bg-white/5 hover:border-[#2FD1C8]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2FD1C8]">
                          Ordinary Annual Plan
                        </p>
                        {selectedPlan === "annual" && (
                          <span className="rounded-full bg-[#2FD1C8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#101E32]">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-heading text-2xl font-extrabold text-white">
                        ₹{ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")}
                        <span className="ml-1 text-xs font-medium text-slate-300">
                          / year
                        </span>
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPlan("lifetime")}
                      aria-pressed={selectedPlan === "lifetime"}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        selectedPlan === "lifetime"
                          ? "border-[#D6A94F] bg-[#D6A94F]/20 ring-2 ring-[#D6A94F]/50"
                          : "border-[#D6A94F]/45 bg-[#D6A94F]/10 hover:border-[#D6A94F]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#D6A94F]">
                          <Crown className="h-3 w-3" />
                          <span>Elite Lifetime Plan</span>
                        </p>
                        {selectedPlan === "lifetime" && (
                          <span className="rounded-full bg-[#D6A94F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#101E32]">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-heading text-2xl font-extrabold text-[#D6A94F]">
                        ₹{ELITE_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")}
                        <span className="ml-1 text-xs font-medium text-slate-200">
                          / lifetime
                        </span>
                      </p>
                    </button>
                  </div>

                  <ol className="mt-4 space-y-2.5 text-xs text-slate-200 sm:text-sm">
                    {[
                      "Step 1: Owner Credentials & Plan Selection (Annual or Lifetime)",
                      "Step 2: Hostel Name, Capacity, Area & Address",
                      "Step 3: Passport Photo, Name-Board, Aadhaar & Optional Licence",
                      "Step 4: Review Application & Complete Plan Demo Payment",
                    ].map((step) => (
                      <li key={step} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button
                    asChild
                    variant={selectedPlan === "annual" ? "teal" : "outlineLight"}
                    size="lg"
                    className={`w-full ${
                      selectedPlan === "annual"
                        ? "ring-2 ring-[#2FD1C8]/50"
                        : ""
                    }`}
                  >
                    <Link href="/membership/register?plan=annual">
                      <span>Register Annual</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant={selectedPlan === "annual" ? "outlineLight" : "gold"}
                    size="lg"
                    className={`w-full ${
                      selectedPlan === "lifetime"
                        ? "ring-2 ring-[#D6A94F]/60"
                        : ""
                    }`}
                  >
                    <Link href="/membership/register?plan=lifetime">
                      <Crown className="h-4 w-4" />
                      <span>Register Lifetime</span>
                    </Link>
                  </Button>
                </div>
                <p className="text-center text-xs text-slate-400">
                  Applications enter{" "}
                  <strong className="text-slate-200">Pending Approval</strong>{" "}
                  review after simulated payment.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
