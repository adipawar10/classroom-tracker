import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  OPEN: "bg-sky-500/15 text-sky-200 ring-sky-500/30",
  IN_PROGRESS: "bg-amber-500/15 text-amber-200 ring-amber-500/30",
  RESOLVED: "bg-emerald-500/15 text-emerald-200 ring-emerald-500/30",
  CLOSED: "bg-white/10 text-white/70 ring-white/15",
  LOW: "bg-white/5 text-white/60 ring-white/10",
  MEDIUM: "bg-violet-500/15 text-violet-200 ring-violet-500/30",
  HIGH: "bg-orange-500/15 text-orange-200 ring-orange-500/30",
  CRITICAL: "bg-rose-500/20 text-rose-100 ring-rose-500/35",
};

export function Badge({
  children,
  kind = "neutral",
}: {
  children: React.ReactNode;
  kind?: keyof typeof styles | "neutral";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        kind === "neutral" ? "bg-white/5 text-white/70 ring-white/10" : styles[kind] ?? styles.OPEN,
      )}
    >
      {children}
    </span>
  );
}
