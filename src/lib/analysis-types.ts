export const CATEGORY_KEYS = [
  "grammar",
  "formatting",
  "keywords",
  "skills",
  "experience",
  "education",
  "projects",
  "achievements",
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  grammar: "Grammar & clarity",
  formatting: "Formatting & structure",
  keywords: "Keyword coverage",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  achievements: "Achievements",
};

export type CategoryScores = Record<CategoryKey, number>;

export type Suggestion = {
  area: string;
  title: string;
  detail: string;
  priority: "high" | "medium" | "low";
};

export type JobMatch = {
  matchPercent: number;
  missingSkills: string[];
  missingKeywords: string[];
  recommendedSkills: string[];
  recommendedCertifications: string[];
  recommendedProjects: string[];
  improvements: string[];
  verdict: string;
};

export type Rewrite = {
  summary: string;
  skills: string[];
  bulletPoints: string[];
  experience: string;
};

export type AnalysisRecord = {
  id: string;
  resume_id: string;
  user_id: string;
  overall_score: number;
  category_scores: CategoryScores;
  strengths: string[];
  weaknesses: string[];
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: Suggestion[];
  summary: string | null;
  job_description: string | null;
  job_match: JobMatch | null;
  rewrite: Rewrite | null;
  created_at: string;
  updated_at: string;
  resumes?: { file_name: string; file_type: string } | null;
};

export function scoreTone(score: number): "success" | "warning" | "destructive" {
  if (score >= 75) return "success";
  if (score >= 50) return "warning";
  return "destructive";
}

export function scoreLabel(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Fair";
  return "Needs work";
}
