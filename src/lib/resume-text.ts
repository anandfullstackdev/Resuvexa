export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt"] as const;
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

export type ResumeFileKind = "pdf" | "docx" | "txt";

export function detectKind(file: File): ResumeFileKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".docx")) return "docx";
  if (name.endsWith(".txt")) return "txt";
  return null;
}

export function validateFile(file: File): string | null {
  if (!detectKind(file)) return "Unsupported file. Upload a PDF, DOCX or TXT resume.";
  if (file.size > MAX_FILE_BYTES) return "File is too large. The maximum size is 8 MB.";
  if (file.size === 0) return "That file appears to be empty.";
  return null;
}

/** Extracts plain text from a resume file, in the browser. */
export async function extractResumeText(file: File): Promise<string> {
  const kind = detectKind(file);
  if (!kind) throw new Error("Unsupported file type");

  if (kind === "txt") {
    return (await file.text()).trim();
  }

  if (kind === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return String(result.value ?? "").trim();
  }

  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " "),
    );
  }
  return pages.join("\n\n").trim();
}
