import Groq from "groq-sdk";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 250;

export function getGroqConfig(overrides = {}) {
  const apiKey =
    overrides.apiKey !== undefined ? overrides.apiKey : env.groqApiKey;
  const model =
    overrides.model !== undefined ? overrides.model : env.groqModel;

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
    cachedClient = new Groq({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function getErrorStatus(err) {
  return err?.status ?? err?.statusCode ?? err?.code ?? null;
}

function isRateLimitError(err) {
  const status = getErrorStatus(err);
  if (status === 429) return true;
  const message = String(err?.message || "").toLowerCase();
  return message.includes("429") || message.includes("rate_limit");
}

function isServiceUnavailableError(err) {
  return getErrorStatus(err) === 503;
}

function isTransientError(err) {
  const status = getErrorStatus(err);
  if ([429, 500, 502, 503, 504].includes(status)) return true;
  const code = String(err?.code || "").toUpperCase();
  if (["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(code)) return true;
  const name = String(err?.name || "");
  return name === "APIConnectionTimeoutError" || name === "APIConnectionError";
}

function redactSensitiveText(value, apiKey) {
  let safe = typeof value === "string" ? value : String(value || "");
  if (apiKey && safe.includes(apiKey)) {
    safe = safe.split(apiKey).join("[REDACTED]");
  }
  safe = safe
    .replace(/gsk_[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, "Bearer [REDACTED]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED]");
  return safe.slice(0, 500);
}

function logGroqError({ err, model, timeoutMs, attempt, apiKey }) {
  console.error("[groq] Upstream request failed:", {
    model,
    timeoutMs,
    attempt,
    errorName: err?.name || "Error",
    status: getErrorStatus(err),
    message: redactSensitiveText(err?.message || "Unknown error", apiKey),
  });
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateText({
  systemInstruction,
  contents,
  responseFormat,
  temperature = 0.3,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
  retryDelayMs = DEFAULT_RETRY_DELAY_MS,
  configOverrides,
  clientOverride,
} = {}) {
  if (
    contents === undefined ||
    contents === null ||
    (typeof contents === "string" && !contents.trim())
  ) {
    throw new AppError("Generation prompt content is required.", 400);
  }

  const { apiKey, model } = getGroqConfig(configOverrides);
  const client = clientOverride || getDefaultClient(apiKey);

  const messages = [];
  if (typeof systemInstruction === "string" && systemInstruction.trim()) {
    messages.push({ role: "system", content: systemInstruction.trim() });
  }
  messages.push({ role: "user", content: String(contents) });

  const requestPayload = {
    model,
    messages,
    temperature,
  };
  if (responseFormat && typeof responseFormat === "object") {
    requestPayload.response_format = responseFormat;
  }

  let response;
  let lastError;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      response = await withTimeout(
        client.chat.completions.create(requestPayload),
        timeoutMs
      );
      lastError = null;
      break;
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      lastError = err;
      logGroqError({ err, model, timeoutMs, attempt, apiKey });

      const shouldRetry = attempt <= maxRetries && isTransientError(err);
      if (shouldRetry && retryDelayMs > 0) {
        await sleep(retryDelayMs * 2 ** (attempt - 1));
      } else if (!shouldRetry) {
        break;
      }
    }
  }

  if (lastError) {
    if (getErrorStatus(lastError) === 413) {
      throw new AppError(
        "The selected document excerpt exceeds the AI provider token limit. Please try fewer questions or shorter material.",
        413
      );
    }
    if (isRateLimitError(lastError)) {
      throw new AppError(
        "AI service rate limit exceeded. Please wait and try again.",
        429
      );
    }
    if (isServiceUnavailableError(lastError)) {
      throw new AppError(
        "AI service is temporarily unavailable. Please try again later.",
        503
      );
    }
    throw new AppError(
      "AI service request failed. Please try again later.",
      502
    );
  }

  const rawContent = response?.choices?.[0]?.message?.content;
  const text = typeof rawContent === "string" ? rawContent.trim() : "";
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
