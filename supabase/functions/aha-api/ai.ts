import type { AttachedFile } from "./types.ts";

export class AiServiceError extends Error {
  status: number;
  retryable: boolean;
  constructor(message: string, status = 502, retryable = false) {
    super(message);
    this.name = "AiServiceError";
    this.status = status;
    this.retryable = retryable;
  }
}

const AI_FETCH_TIMEOUT_MS = 50_000;
const AI_RETRY_DELAY_MS = 1_200;

interface ProviderConfig {
  provider: "gemini" | "openai" | "gateway";
  apiKey: string;
  model: string;
  baseUrl?: string;
}

function resolveProvider(): ProviderConfig {
  const explicit = (Deno.env.get("AI_PROVIDER") ?? "").trim().toLowerCase();
  const geminiKey = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
  const openaiKey = (Deno.env.get("OPENAI_API_KEY") ?? "").trim();
  const gatewayKey = (Deno.env.get("AI_GATEWAY_API_KEY") ?? "").trim();
  const customModel = (Deno.env.get("AI_MODEL") ?? "").trim();
  const customBaseUrl = (Deno.env.get("AI_BASE_URL") ?? "").trim();

  if (explicit === "gemini" || (!explicit && geminiKey)) {
    if (!geminiKey) {
      throw new AiServiceError("GEMINI_API_KEY is not configured on the server.", 503);
    }
    const normalizedModel = customModel.replace(/^(google\/|models\/)/i, "").trim();
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: normalizedModel || "gemini-4-hydrogen",
    };
  }

  if (explicit === "gateway" || (!explicit && gatewayKey)) {
    if (!gatewayKey) {
      throw new AiServiceError("AI_GATEWAY_API_KEY is not configured on the server.", 503);
    }
    return {
      provider: "gateway",
      apiKey: gatewayKey,
      model: customModel || "google/gemini-2.5-flash",
      baseUrl: customBaseUrl || "https://ai-gateway.vercel.sh/v1",
    };
  }

  if (explicit === "openai" || (!explicit && openaiKey)) {
    if (!openaiKey) {
      throw new AiServiceError("OPENAI_API_KEY is not configured on the server.", 503);
    }
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: customModel || "gpt-4o-mini",
      baseUrl: customBaseUrl || "https://api.openai.com/v1",
    };
  }

  throw new AiServiceError(
    "AHA's AI provider is not configured yet. Add GEMINI_API_KEY, OPENAI_API_KEY, or AI_GATEWAY_API_KEY in Supabase Edge Function secrets.",
    503,
  );
}

function toBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function isPlainTextMime(mimeType: string, fileName: string): boolean {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  return (
    lowerMime.startsWith("text/") ||
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md") ||
    lowerName.endsWith(".markdown")
  );
}

function summarizeUpstreamError(bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as {
      error?: { status?: string; code?: string | number; message?: string };
    };
    const code = parsed?.error?.status ?? parsed?.error?.code ?? "";
    const msg = typeof parsed?.error?.message === "string" ? parsed.error.message : "";
    return `${code ? `${code}: ` : ""}${msg}`.replace(/\s+/g, " ").trim().slice(0, 180) || "no_detail";
  } catch {
    return bodyText.replace(/\s+/g, " ").trim().slice(0, 120) || "no_detail";
  }
}

function mapHttpError(status: number, bodyText: string): AiServiceError {
  if (status === 402 || /quota|insufficient_quota|billing|credit/i.test(bodyText)) {
    return new AiServiceError(
      "AHA has reached its AI usage limit right now. Your work is saved — try again once capacity is restored.",
      503,
      false,
    );
  }
  if (status === 429) {
    return new AiServiceError(
      "AHA is handling a lot of requests right now. Try again in a moment.",
      429,
      false,
    );
  }
  if (status === 503 || /UNAVAILABLE|overloaded|high demand/i.test(bodyText)) {
    return new AiServiceError(
      "AHA's AI model is experiencing temporary high demand. Your work is saved — try again in a moment.",
      503,
      true,
    );
  }
  if (status === 401 || status === 403) {
    return new AiServiceError("AHA could not authenticate with its AI provider.", 502, false);
  }
  return new AiServiceError("The AI could not complete that step. Please try again.", 502, status >= 500);
}

async function fetchWithTimeout(url: string, init: RequestInit, config: ProviderConfig): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(AI_FETCH_TIMEOUT_MS) });
  } catch (error) {
    const isTimeout =
      error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
    console.error(
      `[aha-api] AI fetch failed: provider=${config.provider} model=${config.model} timeout=${isTimeout} detail=${error instanceof Error ? error.message.slice(0, 120) : "unknown"}`,
    );
    if (isTimeout) {
      throw new AiServiceError(
        "The AI provider took too long to respond. Your work is saved — please try again.",
        504,
        true,
      );
    }
    throw new AiServiceError(
      "Could not reach the AI provider right now. Your work is saved — please try again.",
      502,
      true,
    );
  }
}

function parseJsonPayload(text: string): Record<string, unknown> {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected JSON object");
  }
  return parsed as Record<string, unknown>;
}

async function callGemini(
  config: ProviderConfig,
  prompt: string,
  schema: Record<string, unknown>,
  file?: AttachedFile,
): Promise<Record<string, unknown>> {
  const parts: Array<Record<string, unknown>> = [];

  if (file) {
    if (isPlainTextMime(file.mimeType, file.fileName)) {
      const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes).slice(0, 60_000);
      parts.push({ text: `Attached file "${file.fileName}":\n---\n${text}\n---\n\n${prompt}` });
    } else {
      const mimeType =
        file.mimeType ||
        (file.fileName.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : file.fileName.toLowerCase().endsWith(".png")
            ? "image/png"
            : "image/jpeg");
      parts.push({
        inlineData: {
          mimeType,
          data: toBase64(file.bytes),
        },
      });
      parts.push({ text: prompt });
    }
  } else {
    parts.push({ text: prompt });
  }

  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    responseJsonSchema: schema,
  };
  if (/^gemini-(4|3\.5|3\.6|3\.7|3\.8)-/i.test(config.model)) {
    generationConfig.thinkingConfig = { thinkingLevel: "low" };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig,
      }),
    },
    config,
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error(
      `[aha-api] AI request failed: provider=${config.provider} model=${config.model} status=${response.status} detail=${summarizeUpstreamError(errText)}`,
    );
    throw mapHttpError(response.status, errText);
  }

  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.filter((p: { thought?: boolean; text?: string }) => !p.thought && typeof p.text === "string")
      .map((p: { text?: string }) => p.text ?? "")
      .join("") ?? "";

  if (!text) {
    throw new AiServiceError("The AI returned an empty response. Please try again.", 502);
  }
  return parseJsonPayload(text);
}

async function callOpenAiCompatible(
  config: ProviderConfig,
  prompt: string,
  schema: Record<string, unknown>,
  file?: AttachedFile,
): Promise<Record<string, unknown>> {
  const schemaInstruction = `${prompt}\n\nRespond ONLY with a single valid JSON object matching this JSON Schema:\n${JSON.stringify(schema)}`;
  const userContent: Array<Record<string, unknown>> = [];

  if (file) {
    if (isPlainTextMime(file.mimeType, file.fileName)) {
      const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes).slice(0, 60_000);
      userContent.push({
        type: "text",
        text: `Attached file "${file.fileName}":\n---\n${text}\n---\n\n${schemaInstruction}`,
      });
    } else if (file.mimeType.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.fileName)) {
      const mime =
        file.mimeType || (file.fileName.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");
      userContent.push({ type: "text", text: schemaInstruction });
      userContent.push({
        type: "image_url",
        image_url: { url: `data:${mime};base64,${toBase64(file.bytes)}` },
      });
    } else {
      userContent.push({
        type: "file",
        file: {
          filename: file.fileName,
          file_data: `data:${file.mimeType || "application/pdf"};base64,${toBase64(file.bytes)}`,
        },
      });
      userContent.push({ type: "text", text: schemaInstruction });
    }
  } else {
    userContent.push({ type: "text", text: schemaInstruction });
  }

  const response = await fetchWithTimeout(
    `${config.baseUrl}/chat/completions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are AHA, an evidence-first diagnostic learning engine for high school students. Always return strictly valid JSON matching the requested schema.",
          },
          {
            role: "user",
            content:
              userContent.length === 1 && userContent[0].type === "text" ? userContent[0].text : userContent,
          },
        ],
      }),
    },
    config,
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error(
      `[aha-api] AI request failed: provider=${config.provider} model=${config.model} status=${response.status} detail=${summarizeUpstreamError(errText)}`,
    );
    throw mapHttpError(response.status, errText);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  if (typeof text !== "string" || !text.trim()) {
    throw new AiServiceError("The AI returned an empty response. Please try again.", 502);
  }
  return parseJsonPayload(text);
}

export async function invokeStructuredJSON(
  prompt: string,
  schema: Record<string, unknown>,
  file?: AttachedFile,
): Promise<Record<string, unknown>> {
  const config = resolveProvider();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw =
        config.provider === "gemini"
          ? await callGemini(config, prompt, schema, file)
          : await callOpenAiCompatible(config, prompt, schema, file);
      if (raw && typeof raw === "object") return raw;
    } catch (error) {
      if (error instanceof AiServiceError && !error.retryable) {
        throw error;
      }
      if (attempt === 1) {
        if (error instanceof AiServiceError) throw error;
        throw new AiServiceError("The AI could not complete that step. Please try again.", 502, false);
      }
      await new Promise((resolve) => setTimeout(resolve, AI_RETRY_DELAY_MS));
      continue;
    }
  }

  throw new AiServiceError("The AI returned an unreadable response. Please try again.", 502);
}
