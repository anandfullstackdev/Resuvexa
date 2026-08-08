import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  FileSearch,
  Sparkles,
  Target,
  Upload,
  Wand2,
  ShieldCheck,
  Gauge,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import heroImage from "@/assets/hero-scan.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ResumeIQ — AI Resume Analyzer & ATS Score Calculator" },
      {
        name: "description",
        content:
          "Upload your resume, get an instant ATS score, keyword gaps, job-description match and AI rewrites that get you past the filters.",
      },
      { property: "og:title", content: "ResumeIQ — AI Resume Analyzer & ATS Score Calculator" },
      {
        property: "og:description",
        content:
          "Instant ATS scoring, keyword gap analysis, job matching and AI rewrites for your resume.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Gauge,
    title: "ATS score in seconds",
    body: "A 0–100 score modelled on how real applicant tracking systems parse, rank and reject resumes.",
  },
  {
    icon: BarChart3,
    title: "Category breakdown",
    body: "Formatting, keywords, impact, experience, skills and readability — each scored and explained.",
  },
  {
    icon: Target,
    title: "Job description matching",
    body: "Paste any job post and see your match percentage, matched keywords and the gaps costing you interviews.",
  },
  {
    icon: Wand2,
    title: "AI rewrites",
    body: "Turn flat duties into quantified achievement bullets and a summary tailored to the role.",
  },
  {
    icon: FileSearch,
    title: "PDF, DOCX & text",
    body: "Text is extracted right in your browser, so parsing is fast and your file stays private.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    body: "Every resume and analysis is locked to your account with row-level security.",
  },
];

const steps = [
  { icon: Upload, title: "Upload your resume", body: "Drop in a PDF, DOCX or paste plain text." },
  { icon: Sparkles, title: "AI reads it like an ATS", body: "We score structure, keywords, impact and clarity." },
  { icon: ArrowRight, title: "Fix and re-score", body: "Apply suggestions, rewrite bullets and watch the score climb." },
];

const testimonials = [
  {
    quote:
      "I went from zero callbacks to four interviews in three weeks. The keyword gaps were embarrassingly obvious once ResumeIQ pointed them out.",
    name: "Priya S.",
    role: "Product Designer",
  },
  {
    quote:
      "The job match score is the killer feature. I tailor every application in about five minutes instead of an hour.",
    name: "Marcus L.",
    role: "Backend Engineer",
  },
  {
    quote:
      "I coach 40 students a semester. The category breakdown gives me something concrete to teach from.",
    name: "Dana R.",
    role: "Career Coach",
  },
];

const faqs = [
  {
    q: "What exactly is an ATS score?",
    a: "Applicant tracking systems parse your resume into structured fields and rank it against a job. Our score estimates how cleanly your resume parses and how well it signals relevance — formatting, keywords, measurable impact, experience clarity, skills coverage and readability.",
  },
  {
    q: "Which file types are supported?",
    a: "PDF, DOCX and plain text. Text extraction happens in your browser, so large files are processed quickly and only the extracted text is analyzed.",
  },
  {
    q: "Will the AI rewrite invent experience?",
    a: "No. Rewrites are grounded in the content of your resume — they sharpen phrasing, add structure and surface quantified impact you already described.",
  },
  {
    q: "Is my resume private?",
    a: "Yes. Files and analyses are stored in a private bucket and database rows scoped to your account with row-level security. Nobody else can read them.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 hero-glow" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
            <div className="animate-rise">
              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Beat the filter.
                <br />
                <span className="text-gradient-brand">Land the interview.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                75% of resumes are rejected before a human ever sees them. ResumeIQ scores yours the way an
                applicant tracking system does — then rewrites the parts that are holding you back.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-full px-7 text-base shadow-glow">
                  <Link to="/auth" search={{ mode: "register" }}>
                    Analyze my resume <ArrowRight className="ml-1 size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-full px-7 text-base">
                  <a href="#how">See how it works</a>
                </Button>
              </div>
              <dl className="mt-12 grid max-w-md grid-cols-3 gap-6">
                {[
                  ["30s", "to full report"],
                  ["8", "scored categories"],
                  ["100%", "private to you"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="font-display text-2xl font-semibold">{value}</dt>
                    <dd className="text-xs text-muted-foreground">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-brand-soft blur-3xl" aria-hidden="true" />
              <img
                src={heroImage}
                alt="Resume being scanned by AI with an ATS score ring"
                width={1408}
                height={1104}
                className="relative w-full rounded-3xl border border-border/60 shadow-lift"
              />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-t border-border/60 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything a recruiter's software checks — before they do
              </h2>
              <p className="mt-4 text-muted-foreground">
                One upload, one report, and a clear list of what to change next.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <Card key={feature.title} className="card-hover rounded-2xl border-border/60 shadow-soft">
                  <CardContent className="p-6">
                    <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-primary">
                      <feature.icon className="size-5" />
                    </span>
                    <h3 className="mt-5 font-display text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 bg-secondary/40 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Three steps, thirty seconds</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="rounded-2xl border border-border/60 bg-card p-7 shadow-soft">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-brand text-brand-foreground">
                      <step.icon className="size-[18px]" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Step {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="scroll-mt-20 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Job seekers who stopped guessing
            </h2>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {testimonials.map((testimonial) => (
                <figure
                  key={testimonial.name}
                  className="flex h-full flex-col justify-between rounded-2xl border border-border/60 bg-card p-7 shadow-soft"
                >
                  <blockquote className="text-sm leading-relaxed">“{testimonial.quote}”</blockquote>
                  <figcaption className="mt-6">
                    <div className="text-sm font-semibold">{testimonial.name}</div>
                    <div className="text-xs text-muted-foreground">{testimonial.role}</div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-20 lg:py-28">
          <div className="mx-auto max-w-3xl px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Questions, answered</h2>
            <Accordion type="single" collapsible className="mt-10">
              {faqs.map((faq) => (
                <AccordionItem key={faq.q} value={faq.q}>
                  <AccordionTrigger className="text-left text-base font-medium">{faq.q}</AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* CTA */}
        <section className="px-6 pb-24">
          <div className="gradient-brand relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-8 py-16 text-center text-brand-foreground shadow-lift">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Your next application deserves a better resume
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-brand-foreground/85">
              Get your ATS score and a prioritized fix list in under a minute. No credit card required.
            </p>
            <Button asChild size="lg" variant="secondary" className="mt-8 rounded-full px-8 text-base">
              <Link to="/auth" search={{ mode: "register" }}>
                Analyze my resume <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
