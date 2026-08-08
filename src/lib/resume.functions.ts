import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const analyzeSchema = z.object({ resumeId: z.string().uuid() });
const jobMatchSchema = z.object({
  analysisId: z.string().uuid(),
  jobDescription: z.string().trim().min(60).max(20000),
});
const rewriteSchema = z.object({ analysisId: z.string().uuid() });

export const analyzeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analyzeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { runAnalysis } = await import("./resume.server");
    return runAnalysis(context.supabase, context.userId, data.resumeId);
  });

export const matchJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobMatchSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { runJobMatch } = await import("./resume.server");
    return runJobMatch(context.supabase, context.userId, data.analysisId, data.jobDescription);
  });

export const rewriteResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => rewriteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { runRewrite } = await import("./resume.server");
    return runRewrite(context.supabase, context.userId, data.analysisId);
  });
