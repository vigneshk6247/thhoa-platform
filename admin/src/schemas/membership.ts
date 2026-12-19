import { z } from "zod";

const phoneRegex = /^[+\d\s()-]{10,16}$/;
const pinRegex = /^[1-9]\d{5}$/;

export const memberSignInSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
});

export const ownerStepSchema = z
  .object({
    ownerName: z
      .string()
      .trim()
      .min(2, "Owner name must be at least 2 characters."),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, "Enter a valid 10+ digit phone number."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Za-z]/, "Password must include at least one letter.")
      .regex(/\d/, "Password must include at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const hostelStepSchema = z.object({
  hostelName: z
    .string()
    .trim()
    .min(2, "Hostel / PG name must be at least 2 characters."),
  hostelCategory: z.enum(["MENS", "WOMENS"], {
    error: "Select a hostel category.",
  }),
  subscriptionTier: z.enum(["ORDINARY_ANNUAL", "ELITE_LIFETIME"]).optional(),
  bedCapacity: z
    .number({ error: "Enter a valid bed capacity." })
    .int("Bed capacity must be a whole number.")
    .min(5, "Minimum bed capacity is 5.")
    .max(5000, "Maximum bed capacity is 5,000."),
  district: z.string().trim().min(2, "Please select a district."),
  area: z.string().trim().min(2, "Please select or enter an area."),
  address: z
    .string()
    .trim()
    .min(10, "Please enter the complete hostel address."),
  pinCode: z
    .string()
    .trim()
    .regex(pinRegex, "Enter a valid 6-digit Indian PIN code."),
});

export const memberProfileSchema = z.object({
  ownerName: z
    .string()
    .trim()
    .min(2, "Owner name must be at least 2 characters."),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid 10+ digit phone number."),
  email: z.string().trim().email("Enter a valid email address."),
  hostelName: z
    .string()
    .trim()
    .min(2, "Hostel name must be at least 2 characters."),
  hostelCategory: z.enum(["MENS", "WOMENS"]).optional(),
  bedCapacity: z
    .number({ error: "Enter a valid bed capacity." })
    .int("Bed capacity must be a whole number.")
    .min(5, "Minimum bed capacity is 5.")
    .max(5000, "Maximum bed capacity is 5,000."),
  area: z.string().trim().min(2, "Please select or enter an area."),
  address: z
    .string()
    .trim()
    .min(10, "Please enter the complete hostel address."),
  pinCode: z
    .string()
    .trim()
    .regex(pinRegex, "Enter a valid 6-digit Indian PIN code."),
});

export const hostelFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Hostel name must be at least 2 characters."),
  category: z.enum(["MENS", "WOMENS"], {
    error: "Select a hostel category.",
  }),
  bedCapacity: z
    .number({ error: "Enter a valid bed capacity." })
    .int("Bed capacity must be a whole number.")
    .min(5, "Minimum bed capacity is 5.")
    .max(5000, "Maximum bed capacity is 5,000."),
  area: z.string().trim().min(2, "Area is required."),
  address: z
    .string()
    .trim()
    .min(10, "Full address must be at least 10 characters."),
  pinCode: z
    .string()
    .trim()
    .regex(pinRegex, "Enter a valid 6-digit PIN code."),
  contactNumber: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid 10+ digit contact number."),
  additionalInfo: z.string().trim().max(600, "Keep additional info under 600 characters."),
});

export const meetingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Meeting title must be at least 4 characters."),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid meeting date."),
  time: z
    .string()
    .trim()
    .refine((value) => {
      const [start, end] = value.split(/\s*(?:\u2013|-)\s*/);
      return Boolean(start && start.trim().length >= 3 && end && end.trim().length >= 3);
    }, "Enter both start and end times (for example, 10:00 AM - 12:00 PM)."),
  venue: z.string().trim().min(3, "Venue name is required."),
  address: z.string().trim().min(6, "Full venue address is required."),
  area: z.string().trim().min(2, "Area is required."),
  description: z
    .string()
    .trim()
    .min(10, "Meeting description must be at least 10 characters."),
  agendaText: z
    .string()
    .trim()
    .min(5, "Enter at least one agenda point."),
  additionalDetails: z.string().trim().max(400),
  targetAudience: z
    .enum(["ALL_MEMBERS_AND_EXECUTIVES", "ONLY_AREA_EXECUTIVES"])
    .optional(),
});

export const ownerMeetingFormSchema = meetingFormSchema.extend({
  ownerName: z
    .string()
    .trim()
    .min(2, "Hostel owner name is required."),
  hostelName: z
    .string()
    .trim()
    .min(2, "Hostel name is required."),
  contactNumber: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid 10+ digit contact number."),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type MemberSignInInput = z.infer<typeof memberSignInSchema>;
export type OwnerStepInput = z.infer<typeof ownerStepSchema>;
export type HostelStepInput = z.infer<typeof hostelStepSchema>;
export type MemberProfileInput = z.infer<typeof memberProfileSchema>;
export type HostelFormInput = z.infer<typeof hostelFormSchema>;
export type MeetingFormInput = z.infer<typeof meetingFormSchema>;
export type OwnerMeetingFormInput = z.infer<typeof ownerMeetingFormSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
