import { cn, initialsFrom } from "@/lib/utils";

interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

export function Avatar({ name, src, size = "sm", className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name ?? ""}
        className={cn("rounded-full object-cover", sizes[size], className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-violet font-semibold text-white",
        sizes[size],
        className
      )}
    >
      {initialsFrom(name)}
    </span>
  );
}
