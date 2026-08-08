import { Link } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2.5", className)} aria-label="ResumeIQ home">
      <span className="gradient-brand grid size-9 shrink-0 place-items-center rounded-xl text-brand-foreground shadow-soft transition-transform duration-300 group-hover:scale-105">
        <ScanLine className="size-5" strokeWidth={2.2} />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">
        Resume<span className="text-gradient-brand">IQ</span>
      </span>
    </Link>
  );
}
