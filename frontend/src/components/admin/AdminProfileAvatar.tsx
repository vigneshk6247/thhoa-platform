import { cn } from "@/lib/utils";

interface AdminProfileAvatarProps {
  name: string;
  photo?: string;
  className?: string;
}

export function AdminProfileAvatar({
  name,
  photo,
  className,
}: AdminProfileAvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#D6A94F] font-bold text-[#101E32]",
        className
      )}
      aria-label={`${name} profile image`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="h-full w-full object-cover" />
      ) : (
        name.trim().slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
