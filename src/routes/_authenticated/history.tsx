import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { scoreTone } from "@/lib/analysis-types";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "History — ResumeIQ" },
      { name: "description", content: "Every resume analysis you have run, with scores over time." },
      { property: "og:title", content: "History — ResumeIQ" },
      { property: "og:description", content: "Every resume analysis you have run." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HistoryPage,
});

const toneClass = {
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  destructive: "border-destructive/30 bg-destructive/10 text-destructive",
} as const;

function HistoryPage() {
  const account = useAccount();
  const history = useQuery({
    queryKey: ["analyses", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analyses")
        .select("id, overall_score, summary, created_at, job_match, resumes(file_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const items = history.data ?? [];

  return (
    <AppShell isAdmin={account.data?.isAdmin} userLabel={account.data?.label}>
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Analysis history</h1>
          <p className="mt-1 text-sm text-muted-foreground">All of your reports, newest first.</p>
        </div>

        {history.isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Card className="rounded-2xl border-dashed shadow-none">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
              <FileText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No analyses yet.</p>
              <Button asChild className="rounded-full">
                <Link to="/upload">Analyze a resume</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Link key={item.id} to="/analysis/$id" params={{ id: item.id }} className="block">
                <Card className="card-hover rounded-2xl border-border/60 shadow-soft">
                  <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.resumes?.file_name ?? "Resume"}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleString()}
                        {item.job_match ? " · job match saved" : ""}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`shrink-0 rounded-full px-3 py-1 text-sm ${toneClass[scoreTone(item.overall_score)]}`}
                    >
                      {item.overall_score}%
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
