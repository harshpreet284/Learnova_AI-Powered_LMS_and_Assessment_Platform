import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const DEFAULT_TIMEOUT_MS = 30000;

export function getGeminiConfig(overrides = {}) {
  const apiKey =
    overrides.apiKey !== undefined ? overrides.apiKey : env.geminiApiKey;
  const model =
    overrides.model !== undefined ? overrides.model : env.geminiModel;

  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    throw new AppError("AI service is not configured on the server.", 503);
  }

  if (!model || typeof model !== "string" || !model.trim()) {
    throw new AppError("AI service is not configured on the server.", 503);
  }

  return {
    apiKey: apiKey.trim(),
    model: model.trim(),
  };
}

let cachedClient = null;
let cachedApiKey = null;

function getDefaultClient(apiKey) {
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function isRateLimitError(err) {
  const status = err?.status || err?.code;
  if (status === 429) return true;
  const message = String(err?.message || "").toLowerCase();
  return message.includes("429") || message.includes("resource_exhausted");
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AppError("AI service request timed out. Please try again.", 504)
      );
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export async function generateText({
  contents,
  config,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  configOverrides,
  clientOverride,
} = {}) {
  if (
    contents === undefined ||
    contents === null ||
    (typeof contents === "string" && !contents.trim()) ||
    (Array.isArray(contents) && contents.length === 0)
  ) {
    throw new AppError("Generation prompt content is required.", 400);
  }

  const { apiKey, model } = getGeminiConfig(configOverrides);
  const client = clientOverride || getDefaultClient(apiKey);

  let response;
  try {
    const requestPayload = { model, contents };
    if (config && typeof config === "object") {
      requestPayload.config = config;
    }

    response = await withTimeout(
      client.models.generateContent(requestPayload),
      timeoutMs
    );
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (isRateLimitError(err)) {
      throw new AppError(
        "AI service rate limit exceeded. Please wait and try again.",
        429
      );
    }
    throw new AppError(
      "AI service request failed. Please try again later.",
      502
    );
  }

  const text = typeof response?.text === "string" ? response.text.trim() : "";
  if (!text) {
    throw new AppError(
      "AI service returned an empty or unreadable response.",
      502
    );
  }

  return {
    text,
    model,
  };
}
