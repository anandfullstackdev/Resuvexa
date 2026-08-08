import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Upload, History, User, LogOut, Menu, X, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/upload", label: "New analysis", icon: Upload },
  { to: "/history", label: "History", icon: History },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function AppShell({
  children,
  isAdmin = false,
  userLabel,
}: {
  children: ReactNode;
  isAdmin?: boolean;
  userLabel?: string | null;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const items = isAdmin ? [...navItems, { to: "/admin", label: "Admin", icon: Shield } as const] : navItems;

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-brand-soft text-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <item.icon className="size-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const initials = (userLabel ?? "You")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-border/60 px-4 py-6 lg:flex">
          <div className="space-y-8">
            <Logo />
            {nav}
          </div>
          <div className="space-y-3">
            <div className="flex min-w-0 items-center gap-3 rounded-xl bg-secondary/60 px-3 py-2.5">
              <Avatar className="size-8 shrink-0">
                <AvatarFallback className="bg-brand text-xs text-brand-foreground">{initials}</AvatarFallback>
              </Avatar>
              <span className="truncate text-sm font-medium">{userLabel ?? "Your account"}</span>
            </div>
            <Button variant="ghost" className="w-full justify-start gap-3 rounded-xl" onClick={signOut}>
              <LogOut className="size-[18px]" /> Sign out
            </Button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border/60 glass px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setOpen((v) => !v)}
                aria-label="Toggle navigation"
              >
                {open ? <X className="size-5" /> : <Menu className="size-5" />}
              </Button>
              <div className="lg:hidden">
                <Logo to="/dashboard" />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <Button asChild size="sm" className="rounded-full">
                <Link to="/upload">Analyze resume</Link>
              </Button>
            </div>
          </header>

          {open ? (
            <div className="border-b border-border/60 bg-background px-4 py-4 lg:hidden">
              {nav}
              <Button variant="ghost" className="mt-2 w-full justify-start gap-3 rounded-xl" onClick={signOut}>
                <LogOut className="size-[18px]" /> Sign out
              </Button>
            </div>
          ) : null}

          <main className="px-4 py-8 sm:px-6 lg:px-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
