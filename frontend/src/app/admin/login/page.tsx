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
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  Shield,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { adminLoginSchema, type AdminLoginInput } from "@/schemas/membership";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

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
        ? "/admin/dashboard"
        : "/admin/area/dashboard"
    );
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0B1728]">
      <BannerBackdrop variant="comingSoon" />

      {/* Standalone Admin Header */}
      <header className="relative z-10 border-b border-white/10 bg-[#0B1728]/80 backdrop-blur-sm">
        <Container className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white p-1">
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="block font-heading text-sm font-extrabold text-white">
                TNHOA Admin Console
              </span>
              <span className="block text-[11px] text-[#D6A94F]">
                Standalone Administration Portal
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15"
          >
            <span>Public Website</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </Container>
      </header>

      <section className="relative z-10 py-12 sm:py-16">
        <Container className="max-w-4xl">
          <div className="mb-8 text-center text-white">
            <Badge variant="goldSolid">Separated From Member Login</Badge>
            <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-4xl">
              TNHOA Admin Portal Sign In
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Dedicated role-based administration access for Area Admins and Super Admins.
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
                      ? "/admin/area/dashboard"
                      : "/admin/dashboard"
                  }
                >
                  Open Admin Dashboard
                </Link>
              </Button>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-9">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                    <Shield className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-heading text-xl font-extrabold text-[#101E32]">
                      Role-Based Admin Sign In
                    </h2>
                    <p className="text-xs text-[#687586]">
                      Sign in with an administrator account provisioned by TNHOA.
                    </p>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="mt-6 space-y-4"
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
                        className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[#687586] cursor-pointer"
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
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl bg-[#101E32] p-6 text-white shadow-lg">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D6A94F]">
                  Secure administrator access
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Admin accounts are created by the association. Role-based
                  permissions and area scope are loaded from the backend after
                  sign-in. No demo credentials are provided in the frontend.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <footer className="relative z-10 border-t border-white/10 py-4 text-center text-xs text-slate-400">
        TNHOA Administration Panel • Separated from Public Website
      </footer>
    </div>
  );
}
