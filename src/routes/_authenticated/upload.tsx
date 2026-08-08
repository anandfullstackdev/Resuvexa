import { useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { analyzeResume } from "@/lib/resume.functions";
import {
  ACCEPTED_EXTENSIONS,
  extractResumeText,
  validateFile,
} from "@/lib/resume-text";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/upload")({
  head: () => ({
    meta: [
      {
        title: "New analysis — Resuvexa",
      },
      {
        name: "description",
        content:
          "Upload a resume and get an instant ATS score with AI suggestions.",
      },
      {
        property: "og:title",
        content: "New analysis — Resuvexa",
      },
      {
        property: "og:description",
        content: "Upload a resume and get an instant ATS score.",
      },
      {
        name: "robots",
        content: "noindex",
      },
    ],
  }),

  component: UploadPage,
});

const STAGES = [
  "Extracting text",
  "Saving resume",
  "Running AI analysis",
  "Scoring",
] as const;

function UploadPage() {
  const account = useAccount();
  const navigate = useNavigate();
  const analyze = useServerFn(analyzeResume);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<number | null>(null);

  const busy = stage !== null;

  function pickFile(next: File | null) {
    if (!next) return;

    const problem = validateFile(next);

    if (problem) {
      toast.error(problem);
      return;
    }

    setFile(next);
  }

  async function start(source: "file" | "text") {
    const userId = account.data?.user.id;

    if (!userId) {
      toast.error("You must be signed in.");
      return;
    }

    try {
      setStage(0);

      let text: string;
      let fileName: string;
      let fileType: string;
      let fileSize: number;

      if (source === "file") {
        if (!file) {
          throw new Error("Choose a resume file first.");
        }

        text = await extractResumeText(file);
        fileName = file.name;
        fileType =
          file.name.split(".").pop()?.toLowerCase() || "txt";
        fileSize = file.size;
      } else {
        text = pastedText.trim();
        fileName = "Pasted resume";
        fileType = "txt";
        fileSize = text.length;
      }

      if (text.trim().length < 200) {
        throw new Error(
          "We couldn't read enough text from the resume.",
        );
      }

      setStage(1);

      let storagePath: string | null = null;

      if (source === "file" && file) {
        const safeFileName = file.name.replace(
          /[^\w.-]+/g,
          "_",
        );

        const path =
          userId +
          "/" +
          crypto.randomUUID() +
          "-" +
          safeFileName;

        const upload = await supabase.storage
          .from("resumes")
          .upload(path, file, {
            upsert: false,
            contentType:
              file.type || "application/octet-stream",
          });

        if (upload.error) {
          throw new Error(
            "Upload failed: " + upload.error.message,
          );
        }

        storagePath = path;
      }

      const insert = await supabase
        .from("resumes")
        .insert({
          user_id: userId,
          file_name: fileName,
          file_type: fileType,
          file_size: fileSize,
          extracted_text: text.slice(0, 60000),
          storage_path: storagePath,
          status: "processing",
        })
        .select("id")
        .single();

      if (insert.error) {
        throw new Error(
          "Could not save resume: " + insert.error.message,
        );
      }

      if (!insert.data) {
        throw new Error("Resume was not saved.");
      }

      setStage(2);

      const result = await analyze({
        data: {
          resumeId: insert.data.id,
        },
      });

      if (!result || !result.analysisId) {
        throw new Error("Analysis was not created.");
      }

      setStage(3);

      toast.success("Analysis ready");

      navigate({
        to: "/analysis/$id",
        params: {
          id: result.analysisId,
        },
      });
    } catch (error) {
      console.error(error);

      setStage(null);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    }
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            New analysis
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            PDF, DOCX or plain text. Text is extracted in your
            browser before anything is stored.
          </p>
        </div>

        {busy ? (
          <Card className="rounded-2xl border-border/60 shadow-soft">
            <CardContent className="space-y-5 p-8">
              <div className="flex items-center gap-3">
                <Loader2 className="size-5 animate-spin text-primary" />

                <p className="font-medium">
                  {STAGES[stage]}
                </p>
              </div>

              <Progress
                value={
                  ((stage + 1) / STAGES.length) * 100
                }
              />

              <p className="text-sm text-muted-foreground">
                This usually takes 20–40 seconds. Keep this tab
                open.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="file">
            <TabsList className="rounded-full">
              <TabsTrigger
                value="file"
                className="rounded-full"
              >
                Upload file
              </TabsTrigger>

              <TabsTrigger
                value="text"
                className="rounded-full"
              >
                Paste text
              </TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="mt-6">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => {
                  setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);

                  pickFile(
                    event.dataTransfer.files?.[0] || null,
                  );
                }}
                className={cn(
                  "rounded-2xl border-2 border-dashed p-10 text-center transition-colors",
                  dragging
                    ? "border-brand bg-brand-soft"
                    : "border-border bg-card",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS.join(",")}
                  className="hidden"
                  onChange={(event) => {
                    pickFile(
                      event.target.files?.[0] || null,
                    );
                  }}
                />

                {file ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="size-5 text-primary" />

                    <span className="max-w-[220px] truncate text-sm font-medium">
                      {file.name}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setFile(null);
                      }}
                      aria-label="Remove file"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary">
                      <UploadCloud className="size-6" />
                    </span>

                    <p className="mt-4 font-medium">
                      Drag and drop your resume
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      PDF, DOCX or TXT · up to 8 MB
                    </p>
                  </>
                )}

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      inputRef.current?.click();
                    }}
                  >
                    {file
                      ? "Choose another file"
                      : "Browse files"}
                  </Button>

                  <Button
                    type="button"
                    className="rounded-full"
                    disabled={!file}
                    onClick={() => {
                      void start("file");
                    }}
                  >
                    Analyze resume
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="text"
              className="mt-6 space-y-4"
            >
              <Textarea
                value={pastedText}
                onChange={(event) => {
                  setPastedText(event.target.value);
                }}
                placeholder="Paste the full text of your resume here…"
                className="min-h-72 rounded-2xl"
                maxLength={60000}
              />

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  {pastedText.trim().length} characters
                </span>

                <Button
                  type="button"
                  className="rounded-full"
                  disabled={
                    pastedText.trim().length < 200
                  }
                  onClick={() => {
                    void start("text");
                  }}
                >
                  Analyze resume
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppShell>
  );
}