import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  theme?: "light" | "dark";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  theme = "light",
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = theme === "dark";

  return (
    <div
      className={cn(
        "w-full max-w-3xl min-w-0",
        isCenter && "mx-auto text-center",
        className
      )}
    >
      {eyebrow && (
        <div
          className={cn(
            "mb-3 inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em]",
            isDark ? "text-[#D6A94F]" : "text-[#147D78]",
            isCenter && "justify-center"
          )}
        >
          <span
            className={cn(
              "h-px w-6",
              isDark ? "bg-[#D6A94F]" : "bg-[#147D78]"
            )}
            aria-hidden="true"
          />
          <span>{eyebrow}</span>
        </div>
      )}
      <h2
        className={cn(
          "break-words text-2xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.625rem] lg:leading-[1.14]",
          isDark ? "text-white" : "text-[#101E32]"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-lg",
            isDark ? "text-slate-300" : "text-[#687586]"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
