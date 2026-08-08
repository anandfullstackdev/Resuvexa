import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, FileText, Gauge, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Resuvexa" },
      { name: "description", content: "Platform usage overview for Resuvexa administrators." },
      { property: "og:title", content: "Admin — Resuvexa" },
      { property: "og:description", content: "Platform usage overview." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const account = useAccount();
  const isAdmin = account.data?.isAdmin ?? false;

  const stats = useQuery({
    enabled: isAdmin,
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [users, resumes, analyses] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, plan, created_at")
          .order("created_at", { ascending: false })
          .limit(20),
        supabase.from("resumes").select("id", { count: "exact", head: true }),
        supabase
          .from("analyses")
          .select("id, overall_score, created_at")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);
      const scores = analyses.data ?? [];
      return {
        users: users.data ?? [],
        resumeCount: resumes.count ?? 0,
        analysisCount: scores.length,
        averageScore: scores.length
          ? Math.round(scores.reduce((sum, row) => sum + row.overall_score, 0) / scores.length)
          : 0,
      };
    },
  });

  return (
    <AppShell isAdmin={isAdmin} userLabel={account.data?.label}>
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Platform usage across all accounts.</p>
        </div>

        {account.isLoading ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : !isAdmin ? (
          <Card className="rounded-2xl border-border/60">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
              <ShieldAlert className="size-8 text-muted-foreground" />
              <div>
                <p className="font-medium">Admins only</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your account doesn't have access to this area.
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={Users}
                label="Users"
                value={stats.data?.users.length ?? 0}
                hint="Most recent 20"
              />
              <StatCard icon={FileText} label="Resumes" value={stats.data?.resumeCount ?? 0} />
              <StatCard
                icon={Gauge}
                label="Analyses"
                value={stats.data?.analysisCount ?? 0}
                hint="Last 200"
              />
              <StatCard
                icon={Gauge}
                label="Avg. score"
                value={`${stats.data?.averageScore ?? 0}%`}
              />
            </div>

            <Card className="rounded-2xl border-border/60 shadow-soft">
              <CardHeader>
                <CardTitle className="text-base">Recent users</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(stats.data?.users ?? []).map((user) => (
                  <div
                    key={user.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-3 py-2.5 hover:bg-secondary/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {user.full_name ?? user.email ?? "Unnamed"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    <span className="shrink-0 text-xs capitalize text-muted-foreground">
                      {user.plan}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
