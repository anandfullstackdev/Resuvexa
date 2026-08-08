import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { callAiJson, stringArray } from "./ai.server";
import { CATEGORY_KEYS, type CategoryScores, type JobMatch, type Rewrite, type Suggestion } from "./analysis-types";

type Client = SupabaseClient<Database>;

const MAX_TEXT = 18000;

const scoreProps = Object.fromEntries(
  CATEGORY_KEYS.map((key) => [key, { type: "integer", description: `0-100 score for ${key}` }]),
);

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "overallScore",
    "categoryScores",
    "summary",
    "strengths",
    "weaknesses",
    "matchedKeywords",
    "missingKeywords",
    "suggestions",
  ],
  properties: {
    overallScore: { type: "integer", description: "Overall ATS readiness score from 0 to 100" },
    categoryScores: {
      type: "object",
      additionalProperties: false,
      required: [...CATEGORY_KEYS],
      properties: scoreProps,
    },
    summary: { type: "string", description: "Two-sentence verdict on the resume" },
    strengths: stringArray("4-6 concrete strengths"),
    weaknesses: stringArray("4-6 concrete weaknesses"),
    matchedKeywords: stringArray("10-18 relevant keywords already present"),
    missingKeywords: stringArray("8-15 high-value keywords that are missing"),
    suggestions: {
      type: "array",
      description: "8-12 actionable improvement suggestions",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["area", "title", "detail", "priority"],
        properties: {
          area: { type: "string", description: "e.g. Summary, Skills, Experience, Formatting, Keywords" },
          title: { type: "string" },
          detail: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
        },
      },
    },
  },
} as const;

const jobMatchSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "matchPercent",
    "missingSkills",
    "missingKeywords",
    "recommendedSkills",
    "recommendedCertifications",
    "recommendedProjects",
    "improvements",
    "verdict",
  ],
  properties: {
    matchPercent: { type: "integer", description: "0-100 match between resume and job description" },
    missingSkills: stringArray("Skills the job wants that the resume lacks"),
    missingKeywords: stringArray("ATS keywords from the job description missing in the resume"),
    recommendedSkills: stringArray("Skills worth adding or highlighting"),
    recommendedCertifications: stringArray("Certifications that would strengthen the application"),
    recommendedProjects: stringArray("Project ideas that would close the gap"),
    improvements: stringArray("Specific resume edits for this role"),
    verdict: { type: "string", description: "Short verdict on fit" },
  },
} as const;

const rewriteSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "skills", "bulletPoints", "experience"],
  properties: {
    summary: { type: "string", description: "Rewritten professional summary, 3-4 sentences" },
    skills: stringArray("Rewritten, ATS-friendly skills list"),
    bulletPoints: stringArray("8-10 quantified, action-verb achievement bullets"),
    experience: { type: "string", description: "Rewritten experience section in plain text" },
  },
} as const;

function clampScore(value: unknown): number {
  const num = Math.round(Number(value) || 0);
  return Math.min(100, Math.max(0, num));
}

export async function runAnalysis(supabase: Client, userId: string, resumeId: string) {
  const { data: resume, error } = await supabase
    .from("resumes")
    .select("id, file_name, extracted_text")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!resume) throw new Error("Resume not found.");
  if (!resume.extracted_text || resume.extracted_text.length < 120) {
    throw new Error("We could not read enough text from that file. Try a text-based PDF, DOCX or TXT.");
  }

  const result = await callAiJson<{
    overallScore: number;
    categoryScores: CategoryScores;
    summary: string;
    strengths: string[];
    weaknesses: string[];
    matchedKeywords: string[];
    missingKeywords: string[];
    suggestions: Suggestion[];
  }>({
    schemaName: "resume_analysis",
    schema: analysisSchema,
    system:
      "You are a senior technical recruiter and ATS specialist. You audit resumes the way Workday, Greenhouse and Taleo parse them. Be specific, critical and practical. Never invent facts that are not in the resume.",
    user: `Analyse this resume and return scores plus improvement guidance.\n\nRESUME (${resume.file_name}):\n"""\n${resume.extracted_text.slice(0, MAX_TEXT)}\n"""`,
  });

  const categoryScores = Object.fromEntries(
    CATEGORY_KEYS.map((key) => [key, clampScore(result.categoryScores?.[key])]),
  ) as CategoryScores;

  const { data: inserted, error: insertError } = await supabase
    .from("analyses")
    .insert({
      resume_id: resume.id,
      user_id: userId,
      overall_score: clampScore(result.overallScore),
      category_scores: categoryScores,
      strengths: result.strengths ?? [],
      weaknesses: result.weaknesses ?? [],
      matched_keywords: result.matchedKeywords ?? [],
      missing_keywords: result.missingKeywords ?? [],
      suggestions: result.suggestions ?? [],
      summary: result.summary ?? null,
    })
    .select("id")
    .single();

  if (insertError) throw new Error(insertError.message);

  await supabase.from("resumes").update({ status: "analyzed" }).eq("id", resume.id).eq("user_id", userId);

  return { analysisId: inserted.id };
}

async function loadAnalysisWithText(supabase: Client, userId: string, analysisId: string) {
  const { data, error } = await supabase
    .from("analyses")
    .select("id, resume_id, resumes(extracted_text, file_name)")
    .eq("id", analysisId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data?.resumes) throw new Error("Analysis not found.");
  return data as { id: string; resume_id: string; resumes: { extracted_text: string; file_name: string } };
}

export async function runJobMatch(supabase: Client, userId: string, analysisId: string, jobDescription: string) {
  const analysis = await loadAnalysisWithText(supabase, userId, analysisId);

  const jobMatch = await callAiJson<JobMatch>({
    schemaName: "job_match",
    schema: jobMatchSchema,
    system:
      "You compare resumes against job descriptions like an ATS plus a hiring manager. Be concrete about gaps and never invent experience.",
    user: `RESUME:\n"""\n${analysis.resumes.extracted_text.slice(0, MAX_TEXT)}\n"""\n\nJOB DESCRIPTION:\n"""\n${jobDescription.slice(0, 8000)}\n"""`,
  });

  const clean: JobMatch = { ...jobMatch, matchPercent: clampScore(jobMatch.matchPercent) };

  const { error } = await supabase
    .from("analyses")
    .update({ job_description: jobDescription, job_match: clean })
    .eq("id", analysisId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);

  return clean;
}

export async function runRewrite(supabase: Client, userId: string, analysisId: string) {
  const analysis = await loadAnalysisWithText(supabase, userId, analysisId);

  const rewrite = await callAiJson<Rewrite>({
    schemaName: "resume_rewrite",
    schema: rewriteSchema,
    system:
      "You are an elite resume writer. Rewrite content using strong action verbs, quantified impact and ATS-safe phrasing. Only use facts present in the source resume; where a metric is unknown, use a clearly bracketed placeholder such as [X%].",
    user: `Rewrite the key sections of this resume.\n\nRESUME:\n"""\n${analysis.resumes.extracted_text.slice(0, MAX_TEXT)}\n"""`,
  });

  const { error } = await supabase
    .from("analyses")
    .update({ rewrite })
    .eq("id", analysisId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);

  return rewrite;
}
