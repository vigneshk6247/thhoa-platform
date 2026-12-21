"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  CheckCircle2,
  Info,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { formatPhoneHref } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(
      /^[+\d\s()-]{10,16}$/,
      "Please enter a valid 10+ digit phone or mobile number.",
    ),
  subject: z
    .string()
    .trim()
    .min(3, "Please enter a brief subject (at least 3 characters)."),
  message: z
    .string()
    .trim()
    .min(10, "Please enter a message of at least 10 characters."),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const [validatedPreview, setValidatedPreview] =
    useState<ContactFormValues | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = (data: ContactFormValues) => {
    setValidatedPreview(data);
    toast.info(
      "Demo Mode: Form validated locally. Online submission is not active yet — please contact TNHOA via phone, email, or WhatsApp.",
    );
  };

  return (
    <div className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:rounded-3xl sm:p-10">
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#D6A94F]/45 bg-[#D6A94F]/12 p-4 text-xs text-[#172B43]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#936c1f]" />
        <div className="space-y-1">
          <p className="font-bold text-[#101E32]">
            Online Submission Coming Soon
          </p>
          <p className="leading-relaxed text-[#687586]">
            This enquiry form validates your details locally and does not
            transmit data to a server yet. For immediate assistance, please
            reach TNHOA directly via phone, email, or WhatsApp.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Full Name <span className="text-red-600">*</span>
            </label>
            <Input
              disabled
              id="contact-name"
              placeholder="e.g., R. Suresh"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-phone"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Phone Number <span className="text-red-600">*</span>
            </label>
            <Input
              disabled
              id="contact-phone"
              type="tel"
              placeholder="+91 98XXX XXXXX"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-email"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Email Address <span className="text-red-600">*</span>
            </label>
            <Input
              disabled
              id="contact-email"
              type="email"
              placeholder="owner@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Subject <span className="text-red-600">*</span>
            </label>
            <Input
              disabled
              id="contact-subject"
              placeholder="Membership / Licensing Query"
              aria-invalid={Boolean(errors.subject)}
              {...register("subject")}
            />
            {errors.subject && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.subject.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
          >
            Message <span className="text-red-600">*</span>
          </label>
          <Textarea
            disabled
            id="contact-message"
            placeholder="Share details about your hostel/PG location, branch count, or query..."
            aria-invalid={Boolean(errors.message)}
            {...register("message")}
          />
          {errors.message && (
            <p className="mt-1.5 text-xs font-medium text-red-600">
              {errors.message.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="button" variant="default" size="lg" className="w-full sm:w-auto">
            <Send className="h-4 w-4" />
            <span>Validate Enquiry (Demo Preview)</span>
          </Button>
          {validatedPreview && (
            <Button
              type="button"
              disabled
              variant="ghost"
              size="sm"
              onClick={() => {
                setValidatedPreview(null);
                reset();
              }}
            >
              Clear Form
            </Button>
          )}
        </div>
      </form>

      {validatedPreview && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-[#147D78]/35 bg-[#147D78]/8 p-5 text-sm text-[#172B43]"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147D78]" />
            <div className="space-y-2">
              <p className="font-heading font-bold text-[#101E32]">
                Enquiry Validated Locally (Not Sent — Demo Mode)
              </p>
              <p className="text-xs leading-relaxed text-[#687586]">
                Thank you,{" "}
                <strong className="text-[#101E32]">
                  {validatedPreview.name}
                </strong>
                . Because backend submission is not enabled in this phase, your
                message was not transmitted. Please connect with us directly
                using the verified channels below:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={`mailto:${associationConfig.contact.email}?subject=${encodeURIComponent(validatedPreview.subject)}&body=${encodeURIComponent(`Name: ${validatedPreview.name}\nPhone: ${validatedPreview.phone}\n\n${validatedPreview.message}`)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#101E32] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#182C45]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#D6A94F]" />
                  <span>Open in Email App</span>
                </a>
                <a
                  href={formatPhoneHref(associationConfig.contact.phone)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#101E32] hover:bg-[#F4F2ED]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                  <span>Call {associationConfig.contact.phone}</span>
                </a>
                <a
                  href={associationConfig.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#106662]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
