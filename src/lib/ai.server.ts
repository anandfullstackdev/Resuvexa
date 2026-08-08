import { GoogleGenAI } from "@google/genai";

type JsonSchema = Record<string, unknown>;

const MODEL = "gemini-3.6-flash";

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Gemini AI is not configured for this project.");
  }

  return new GoogleGenAI({
    apiKey,
  });
}

export async function callAiJson<T>(params: {
  system: string;
  user: string;
  schemaName: string;
  schema: JsonSchema;
}): Promise<T> {
  const ai = getAiClient();

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: params.user,
      config: {
        systemInstruction: params.system,
        responseMimeType: "application/json",
        responseSchema: params.schema,
      },
    });

    const content = response.text;

    if (!content) {
      throw new Error("The AI returned an empty response.");
    }

    return JSON.parse(content) as T;
  } catch (error) {
    console.error("[ai] Gemini error:", error);

    if (error instanceof Error) {
      throw new Error(`AI analysis failed: ${error.message}`);
    }

    throw new Error("The AI analysis service failed. Please try again.");
  }
}

export function stringArray(description: string) {
  return {
    type: "array",
    description,
    items: {
      type: "string",
    },
  };
}
