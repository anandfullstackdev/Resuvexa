import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, Gauge, Sparkles, TrendingUp, ArrowUpRight, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { ScoreRing } from "@/components/analysis/ScoreRing";
import { ScoreBar } from "@/components/analysis/ScoreBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useAccount } from "@/hooks/use-account";
import {
  CATEGORY_KEYS,
  CATEGORY_LABELS,
  type CategoryScores,
  scoreTone,
} from "@/lib/analysis-types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Resuvexa" },
      {
        name: "description",
        content: "Your resume scores, recent analyses and improvement trend.",
      },
      { property: "og:title", content: "Dashboard — Resuvexa" },
      { property: "og:description", content: "Your resume scores and recent analyses." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const account = useAccount();

  const analyses = useQuery({
    queryKey: ["analyses", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analyses")
        .select("id, overall_score, category_scores, summary, created_at, resumes(file_name)")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });

  const list = analyses.data ?? [];
  const latest = list[0];
  const best = list.reduce((max, item) => Math.max(max, item.overall_score), 0);
  const average = list.length
    ? Math.round(list.reduce((sum, item) => sum + item.overall_score, 0) / list.length)
    : 0;
  const delta = list.length > 1 ? list[0].overall_score - list[list.length - 1].overall_score : 0;
  const firstName = (account.data?.profile?.full_name || account.data?.user.email || "there").split(
    /[\s@]/,
  )[0];

  return (
    <AppShell isAdmin={account.data?.isAdmin} userLabel={account.data?.label}>
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Here's how your resume is performing.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={FileText} label="Analyses" value={list.length} hint="Last 10 shown" />
          <StatCard
            icon={Gauge}
            label="Latest score"
            value={latest ? `${latest.overall_score}%` : "—"}
          />
          <StatCard icon={TrendingUp} label="Best score" value={best ? `${best}%` : "—"} />
          <StatCard
            icon={Sparkles}
            label="Progress"
            value={delta > 0 ? `+${delta}` : delta || "—"}
            hint="Since first analysis"
          />
        </div>

        {analyses.isLoading ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : latest ? (
          <Card className="rounded-2xl border-border/60 shadow-soft">
            <CardContent className="grid gap-8 p-6 md:grid-cols-[auto_1fr] md:items-center">
              <div className="mx-auto">
                <ScoreRing score={latest.overall_score} />
              </div>
              <div className="min-w-0 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">Latest analysis</h2>
                  <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                    {latest.summary ?? "Open the report for the full breakdown."}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CATEGORY_KEYS.slice(0, 4).map((key) => (
                    <ScoreBar
                      key={key}
                      label={CATEGORY_LABELS[key]}
                      score={(latest.category_scores as unknown as CategoryScores)?.[key] ?? 0}
                    />
                  ))}
                </div>
                <Button asChild className="rounded-full">
                  <Link to="/analysis/$id" params={{ id: latest.id }}>
                    View full report <ArrowUpRight className="ml-1 size-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-2xl border-dashed border-border shadow-none">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary">
                <Upload className="size-6" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold">No analyses yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload your resume to get your first ATS score in under a minute.
                </p>
              </div>
              <Button asChild className="rounded-full">
                <Link to="/upload">Analyze my resume</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {list.length > 1 ? (
          <Card className="rounded-2xl border-border/60 shadow-soft">
            <CardHeader>
              <CardTitle className="text-base">Recent reports</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {list.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to="/analysis/$id"
                  params={{ id: item.id }}
                  className="flex items-center justify-between gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-border hover:bg-secondary/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {item.resumes?.file_name ?? "Resume"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      scoreTone(item.overall_score) === "success"
                        ? "shrink-0 rounded-full border-success/30 bg-success/10 text-success"
                        : scoreTone(item.overall_score) === "warning"
                          ? "shrink-0 rounded-full border-warning/30 bg-warning/10 text-warning"
                          : "shrink-0 rounded-full border-destructive/30 bg-destructive/10 text-destructive"
                    }
                  >
                    {item.overall_score}%
                  </Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}
