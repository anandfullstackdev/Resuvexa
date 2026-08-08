import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/layout/Logo";

const searchSchema = z.object({
  mode: z.enum(["login", "register"]).optional().default("login"),
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,

  head: () => ({
    meta: [
      { title: "Sign in — Resuvexa" },
      {
        name: "description",
        content: "Sign in or create your Resuvexa account to analyze your resume.",
      },
      {
        property: "og:title",
        content: "Sign in — Resuvexa",
      },
      {
        property: "og:description",
        content: "Sign in or create your Resuvexa account.",
      },
      {
        name: "robots",
        content: "noindex",
      },
    ],
  }),

  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();

  const isRegister = mode === "register";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate({
          to: "/dashboard",
          replace: true,
        });
      }
    });
  }, [navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const parsed = credentials.safeParse({
      email,
      password,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setBusy("email");

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim() || null,
            },
          },
        });

        if (error) {
          throw error;
        }

        toast.success("Account created. Welcome to Resuvexa.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (error) {
          throw error;
        }
      }

      const { data } = await supabase.auth.getSession();

      if (data.session) {
        navigate({
          to: "/dashboard",
          replace: true,
        });
      } else {
        toast.info("Check your inbox to confirm your email address.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setBusy(null);
    }
  }

  async function handleGoogle() {
    setBusy("google");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        throw error;
      }

      // Supabase will redirect the browser to Google.
    } catch (error) {
      setBusy(null);

      toast.error(
        error instanceof Error ? error.message : "Google sign-in failed. Please try again.",
      );
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="hidden bg-muted/30 lg:flex lg:flex-col lg:justify-center lg:px-16">
          <Logo />

          <div className="mt-12 max-w-lg">
            <h1 className="font-display text-4xl font-semibold tracking-tight">
              Your resume, scored the way recruiters&apos; software scores it.
            </h1>

            <p className="mt-5 text-lg text-muted-foreground">
              ATS scoring, keyword gaps, job-description matching and AI rewrites — all in one
              place.
            </p>

            <p className="mt-8 text-sm text-muted-foreground">
              Private by design. Your files never leave your account.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center px-6 py-12">
          <div className="mx-auto w-full max-w-sm">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              Back to home
            </Link>

            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {isRegister ? "Create your account" : "Welcome back"}
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {isRegister
                ? "Free forever for your first analyses."
                : "Sign in to pick up where you left off."}
            </p>

            <Card className="mt-8 rounded-2xl border-border/60 shadow-soft">
              <CardContent className="p-6">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-xl"
                  onClick={handleGoogle}
                  disabled={busy !== null}
                >
                  {busy === "google" ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                  Continue with Google
                </Button>

                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" />

                  <span className="text-xs uppercase tracking-wider text-muted-foreground">or</span>

                  <span className="h-px flex-1 bg-border" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {isRegister ? (
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full name</Label>

                      <Input
                        id="fullName"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Morgan"
                        maxLength={100}
                        autoComplete="name"
                      />
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>

                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>

                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full rounded-xl" disabled={busy !== null}>
                    {busy === "email" ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}

                    {isRegister ? "Create account" : "Sign in"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {isRegister ? "Already have an account?" : "New to Resuvexa?"}{" "}
              <Link
                to="/auth"
                search={{
                  mode: isRegister ? "login" : "register",
                }}
                className="font-medium text-primary hover:underline"
              >
                {isRegister ? "Sign in" : "Create one free"}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
