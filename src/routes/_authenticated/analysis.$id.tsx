import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Loader2,
  Sparkles,
  Target,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ScoreRing } from "@/components/analysis/ScoreRing";
import { ScoreBar } from "@/components/analysis/ScoreBar";
import { KeywordList } from "@/components/analysis/KeywordList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { matchJobDescription, rewriteResume } from "@/lib/resume.functions";
import {
  CATEGORY_KEYS,
  CATEGORY_LABELS,
  type AnalysisRecord,
  type CategoryScores,
} from "@/lib/analysis-types";

export const Route = createFileRoute("/_authenticated/analysis/$id")({
  head: () => ({
    meta: [
      { title: "Resume report — Resuvexa" },
      {
        name: "description",
        content: "Your ATS score breakdown, keyword gaps and AI improvement plan.",
      },
      { property: "og:title", content: "Resume report — Resuvexa" },
      { property: "og:description", content: "ATS score breakdown and AI improvement plan." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AnalysisPage,
});

const priorityStyles = {
  high: "border-destructive/30 bg-destructive/10 text-destructive",
  medium: "border-warning/30 bg-warning/10 text-warning",
  low: "border-border bg-secondary text-muted-foreground",
} as const;

function AnalysisPage() {
  const { id } = Route.useParams();
  const account = useAccount();
  const queryClient = useQueryClient();
  const [jobDescription, setJobDescription] = useState("");

  const runMatch = useServerFn(matchJobDescription);
  const runRewrite = useServerFn(rewriteResume);

  const analysis = useQuery({
    queryKey: ["analysis", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("analyses")
        .select("*, resumes(file_name, file_type)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as AnalysisRecord | null;
    },
  });

  const matchMutation = useMutation({
    mutationFn: () => runMatch({ data: { analysisId: id, jobDescription: jobDescription.trim() } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis", id] });
      toast.success("Job match ready");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Match failed"),
  });

  const rewriteMutation = useMutation({
    mutationFn: () => runRewrite({ data: { analysisId: id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis", id] });
      toast.success("Rewrite ready");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Rewrite failed"),
  });

  const record = analysis.data;

  return (
    <AppShell isAdmin={account.data?.isAdmin} userLabel={account.data?.label}>
      <div className="mx-auto max-w-5xl space-y-8">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All reports
        </Link>

        {analysis.isLoading ? (
          <Skeleton className="h-80 w-full rounded-2xl" />
        ) : !record ? (
          <Card className="rounded-2xl border-border/60">
            <CardContent className="p-10 text-center">
              <p className="font-medium">Report not found</p>
              <p className="mt-1 text-sm text-muted-foreground">It may have been deleted.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="rounded-2xl border-border/60 shadow-soft">
              <CardContent className="grid gap-8 p-6 md:grid-cols-[auto_1fr] md:items-center">
                <div className="mx-auto">
                  <ScoreRing score={record.overall_score} />
                </div>
                <div className="min-w-0 space-y-4">
                  <div>
                    <h1 className="truncate font-display text-2xl font-semibold tracking-tight">
                      {record.resumes?.file_name ?? "Resume report"}
                    </h1>
                    <p className="text-xs text-muted-foreground">
                      Analyzed {new Date(record.created_at).toLocaleString()}
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{record.summary}</p>
                </div>
              </CardContent>
            </Card>

            <Tabs defaultValue="breakdown">
              <TabsList className="flex-wrap rounded-full">
                <TabsTrigger value="breakdown" className="rounded-full">
                  Breakdown
                </TabsTrigger>
                <TabsTrigger value="suggestions" className="rounded-full">
                  Suggestions
                </TabsTrigger>
                <TabsTrigger value="match" className="rounded-full">
                  Job match
                </TabsTrigger>
                <TabsTrigger value="rewrite" className="rounded-full">
                  AI rewrite
                </TabsTrigger>
              </TabsList>

              <TabsContent value="breakdown" className="mt-6 space-y-5">
                <Card className="rounded-2xl border-border/60 shadow-soft">
                  <CardHeader>
                    <CardTitle className="text-base">Category scores</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-5 sm:grid-cols-2">
                    {CATEGORY_KEYS.map((key) => (
                      <ScoreBar
                        key={key}
                        label={CATEGORY_LABELS[key]}
                        score={(record.category_scores as CategoryScores)?.[key] ?? 0}
                      />
                    ))}
                  </CardContent>
                </Card>

                <div className="grid gap-5 md:grid-cols-2">
                  <Card className="rounded-2xl border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CheckCircle2 className="size-4 text-success" /> Strengths
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2.5 text-sm text-muted-foreground">
                        {record.strengths.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-success" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card className="rounded-2xl border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <AlertTriangle className="size-4 text-warning" /> Weaknesses
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2.5 text-sm text-muted-foreground">
                        {record.weaknesses.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <Card className="rounded-2xl border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="text-base">Keywords found</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <KeywordList items={record.matched_keywords} />
                    </CardContent>
                  </Card>
                  <Card className="rounded-2xl border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="text-base">Missing keywords</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <KeywordList
                        items={record.missing_keywords}
                        variant="missing"
                        empty="No obvious gaps."
                      />
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="suggestions" className="mt-6 space-y-4">
                {record.suggestions.map((suggestion) => (
                  <Card key={suggestion.title} className="rounded-2xl border-border/60 shadow-soft">
                    <CardContent className="p-5">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <p className="text-xs uppercase tracking-wider text-muted-foreground">
                            {suggestion.area}
                          </p>
                          <h3 className="mt-1 font-display text-base font-semibold">
                            {suggestion.title}
                          </h3>
                        </div>
                        <Badge
                          variant="outline"
                          className={`shrink-0 rounded-full ${priorityStyles[suggestion.priority]}`}
                        >
                          {suggestion.priority}
                        </Badge>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {suggestion.detail}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="match" className="mt-6 space-y-5">
                <Card className="rounded-2xl border-border/60 shadow-soft">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Target className="size-4 text-primary" /> Match against a job description
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Textarea
                      value={jobDescription || record.job_description || ""}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste the full job description here…"
                      className="min-h-48 rounded-xl"
                      maxLength={20000}
                    />
                    <Button
                      className="rounded-full"
                      disabled={
                        matchMutation.isPending ||
                        (jobDescription || record.job_description || "").trim().length < 60
                      }
                      onClick={() => matchMutation.mutate()}
                    >
                      {matchMutation.isPending ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : null}
                      Calculate match
                    </Button>
                  </CardContent>
                </Card>

                {record.job_match ? (
                  <Card className="rounded-2xl border-border/60 shadow-soft">
                    <CardContent className="grid gap-8 p-6 md:grid-cols-[auto_1fr] md:items-center">
                      <div className="mx-auto">
                        <ScoreRing
                          score={record.job_match.matchPercent}
                          size={170}
                          label="Job match"
                        />
                      </div>
                      <div className="min-w-0 space-y-5">
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {record.job_match.verdict}
                        </p>
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold">Missing skills</h4>
                          <KeywordList
                            items={record.job_match.missingSkills}
                            variant="missing"
                            empty="None — great fit."
                          />
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold">Missing keywords</h4>
                          <KeywordList
                            items={record.job_match.missingKeywords}
                            variant="missing"
                            empty="None."
                          />
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold">Do this next</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            {record.job_match.improvements.map((item) => (
                              <li key={item} className="flex gap-2.5">
                                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : null}
              </TabsContent>

              <TabsContent value="rewrite" className="mt-6 space-y-5">
                <Card className="rounded-2xl border-border/60 shadow-soft">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                        <Wand2 className="size-4 text-primary" /> AI rewrite
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        A sharper summary, skills line and quantified achievement bullets — grounded
                        in your resume.
                      </p>
                    </div>
                    <Button
                      className="rounded-full"
                      disabled={rewriteMutation.isPending}
                      onClick={() => rewriteMutation.mutate()}
                    >
                      {rewriteMutation.isPending ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 size-4" />
                      )}
                      {record.rewrite ? "Regenerate" : "Generate rewrite"}
                    </Button>
                  </CardContent>
                </Card>

                {record.rewrite ? (
                  <div className="space-y-5">
                    <RewriteBlock title="Professional summary" body={record.rewrite.summary} />
                    <RewriteBlock title="Skills" body={record.rewrite.skills.join(" · ")} />
                    <RewriteBlock
                      title="Achievement bullets"
                      body={record.rewrite.bulletPoints.map((b) => `• ${b}`).join("\n")}
                    />
                    <RewriteBlock title="Experience rewrite" body={record.rewrite.experience} />
                  </div>
                ) : null}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </AppShell>
  );
}

function RewriteBlock({ title, body }: { title: string; body: string }) {
  return (
    <Card className="rounded-2xl border-border/60 shadow-soft">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">{title}</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={() => {
            navigator.clipboard.writeText(body);
            toast.success("Copied");
          }}
        >
          <Copy className="mr-1.5 size-3.5" /> Copy
        </Button>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{body}</p>
      </CardContent>
    </Card>
  );
}
