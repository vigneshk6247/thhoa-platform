"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Shield,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { adminLoginSchema, type AdminLoginInput } from "@/schemas/membership";
import { usePortal } from "@/components/providers/PortalProvider";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const { signInAdmin, activeAdmin } = usePortal();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: AdminLoginInput) => {
    setErrorMsg(null);
    setSubmitting(true);
    const res = await signInAdmin(values.email, values.password);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    toast.success(`Signed in as ${res.admin.title}`);
    router.push(
      res.admin.role === "SUPER_ADMIN" || res.admin.role === "ADMIN"
        ? "/dashboard"
        : "/area/dashboard",
    );
  };

  return (
    <main className="grid min-h-screen bg-[#F4F2ED] lg:grid-cols-2">
      {/* Left Branding Panel */}
      <section className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden bg-[#0B1728] px-6 py-12 text-center sm:min-h-[400px] lg:min-h-screen">
        <BannerBackdrop variant="comingSoon" />

        <div className="relative z-10 flex max-w-lg flex-col items-center">
          <div className="mb-8 flex h-44 w-44 items-center justify-center sm:h-60 sm:w-60 lg:h-72 lg:w-72">
            <Image
              src={associationConfig.logo.src}
              alt={associationConfig.logo.alt}
              width={280}
              height={280}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          <h1 className="font-heading text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
            Tamil Nadu IT Hostel & PG Owners Welfare Association
          </h1>

          <div className="mt-5 h-1 w-20 rounded-full bg-[#D6A94F]" />

          <p className="mt-5 max-w-md text-sm leading-7 text-slate-300 sm:text-base">
            Empowering Hostel & PG Owners Through Unity, Representation and
            Collective Strength.
          </p>

          <span className="mt-8 rounded-full border border-[#D6A94F]/40 bg-[#D6A94F]/10 px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D6A94F]">
            Administration Portal
          </span>
        </div>

        <p className="absolute bottom-5 text-xs text-slate-400">
          © {new Date().getFullYear()} TNHOA. All rights reserved.
        </p>
      </section>
      

      {/* Right Login Panel */}
      <section className="flex min-h-[600px] flex-col justify-center px-4 py-12 sm:px-8 lg:min-h-screen lg:px-12 xl:px-20">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-8 text-center">
            <h2 className="font-heading text-2xl font-extrabold text-[#101E32] sm:text-3xl">
              Welcome Back
            </h2>
            <p className="mt-2 text-sm text-[#687586]">
              Sign in to access your TNHOA administration dashboard.
            </p>
          </div>

          {activeAdmin && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#147D78]/40 bg-white p-5">
              <div>
                <p className="font-heading text-sm font-bold text-[#101E32]">
                  Active Admin Session: {activeAdmin.name}
                </p>
                <p className="text-xs text-[#687586]">
                  Role: {activeAdmin.role} • Scope: {activeAdmin.assignedArea}
                </p>
              </div>
              <Button asChild variant="teal" size="sm">
                <Link
                  href={
                    activeAdmin.role === "AREA_ADMIN"
                      ? "/area/dashboard"
                      : "/dashboard"
                  }
                >
                  Open Dashboard
                </Link>
              </Button>
            </div>
          )}

          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-xl shadow-[#101E32]/5 sm:p-9">
            <div className="mb-7 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                <Shield className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-xl font-extrabold text-[#101E32]">
                  Admin Sign In
                </h3>
                <p className="text-xs text-[#687586]">
                  Enter your administrator credentials.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Admin Email
                </label>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="treasurer@tnhoa.in"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your admin password"
                    className="pr-11"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label="Toggle password visibility"
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-[#687586]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
                <div className="mt-2 text-right">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#147D78] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button
                type="submit"
                variant="gold"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Admin Console</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>

          <p className="mt-8 text-center text-xs text-[#687586]">
            Powered by{" "}
            <a
              href="https://tnhoa.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#147D78] hover:underline"
            >
              TNHOA
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
