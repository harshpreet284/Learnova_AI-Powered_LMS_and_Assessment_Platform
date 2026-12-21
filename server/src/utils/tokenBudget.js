import { AppError } from "./appError.js";

// Conservative Groq free-tier budget for openai/gpt-oss-120b (8,000 TPM)
export const GROQ_TPM_LIMIT = 8000;
export const SAFETY_MARGIN_TOKENS = 700;
export const PROMPT_FRAMING_TOKENS = 120;
export const BASE_OUTPUT_OVERHEAD_TOKENS = 150;
export const OUTPUT_TOKENS_PER_QUESTION = 210;
export const MAX_QUESTIONS_PER_CALL = 5;
export const MIN_SOURCE_TOKENS = 400;
export const MIN_WORDS_PER_QUESTION = 10;

/**
 * Conservative BPE token estimator (no heavy WASM tokenizer dependency).
 * Accounts for dense technical/code text, punctuation, and subword splits,
 * then applies a 15% safety multiplier.
 */
export function estimateTokens(text) {
  if (typeof text !== "string" || !text.length) return 0;
  const charEstimate = text.length / 3.0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wordEstimate = words * 1.45;
  return Math.ceil(Math.max(charEstimate, wordEstimate) * 1.15);
}

export function estimateTotalRequestTokens({
  systemInstruction,
  userPrompt,
  responseFormat,
  questionCount,
}) {
  const systemTokens = estimateTokens(systemInstruction);
  const promptTokens = estimateTokens(userPrompt);
  const schemaTokens = estimateTokens(
    responseFormat ? JSON.stringify(responseFormat) : ""
  );
  const outputTokens =
    BASE_OUTPUT_OVERHEAD_TOKENS + questionCount * OUTPUT_TOKENS_PER_QUESTION;

  return {
    systemTokens,
    promptTokens,
    schemaTokens,
    outputTokens,
    totalTokens:
      systemTokens +
      promptTokens +
      schemaTokens +
      outputTokens +
      PROMPT_FRAMING_TOKENS,
  };
}

export function computeMaxSourceTokens({
  systemInstruction,
  responseFormat,
  questionCount,
  tpmLimit = GROQ_TPM_LIMIT,
}) {
  const fixedOverhead =
    estimateTokens(systemInstruction) +
    estimateTokens(responseFormat ? JSON.stringify(responseFormat) : "") +
    BASE_OUTPUT_OVERHEAD_TOKENS +
    questionCount * OUTPUT_TOKENS_PER_QUESTION +
    PROMPT_FRAMING_TOKENS +
    SAFETY_MARGIN_TOKENS;

  return Math.max(0, tpmLimit - fixedOverhead);
}

function isLikelyHeading(paragraph) {
  const trimmed = paragraph.trim();
  if (!trimmed || trimmed.length > 100 || trimmed.includes("\n")) return false;
  if (/^#{1,6}\s+/.test(trimmed)) return true;
  if (/^\d+(\.\d+)*[.)]?\s+[A-Z]/.test(trimmed) && !trimmed.endsWith(".")) {
    return true;
  }
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  if (
    letters.length >= 4 &&
    trimmed.length <= 70 &&
    letters === letters.toUpperCase() &&
    !/[.!?]$/.test(trimmed)
  ) {
    return true;
  }
  return false;
}

function splitLongParagraphBySentences(paragraph, maxTokens) {
  const sentences = paragraph
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const pieces = [];
  let current = "";

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (estimateTokens(candidate) <= maxTokens) {
      current = candidate;
    } else {
      if (current) {
        pieces.push(current);
        current = "";
      }
      if (estimateTokens(sentence) <= maxTokens) {
        current = sentence;
      } else {
        // Hard fallback only if a single sentence exceeds the entire chunk budget
        const approxChars = Math.max(200, Math.floor(maxTokens * 2.2));
        for (let i = 0; i < sentence.length; i += approxChars) {
          pieces.push(sentence.slice(i, i + approxChars).trim());
        }
      }
    }
  }

  if (current) pieces.push(current);
  return pieces;
}

/**
 * Splits source text into verbatim chunks preserving heading context and
 * sentence/paragraph boundaries wherever possible.
 */
export function splitIntoChunks(sourceText, maxChunkTokens) {
  if (maxChunkTokens <= 0) {
    throw new AppError(
      "Unable to allocate sufficient token budget for source material.",
      422
    );
  }

  const rawParagraphs = sourceText
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  let currentHeading = "";
  let currentParts = [];

  const flush = () => {
    if (currentParts.length > 0) {
      chunks.push({
        text: currentParts.join("\n\n"),
        heading: currentHeading,
        index: chunks.length,
      });
      currentParts = [];
    }
  };

  for (const para of rawParagraphs) {
    if (isLikelyHeading(para)) {
      currentHeading = para;
      if (currentParts.length > 0) {
        const candidateWithHeading = [...currentParts, para].join("\n\n");
        if (estimateTokens(candidateWithHeading) > maxChunkTokens) {
          flush();
        }
      }
      currentParts.push(para);
      continue;
    }

    const units =
      estimateTokens(para) <= maxChunkTokens
        ? [para]
        : splitLongParagraphBySentences(para, Math.max(200, maxChunkTokens - 60));

    for (const unit of units) {
      const candidate = [...currentParts, unit].join("\n\n");
      if (estimateTokens(candidate) <= maxChunkTokens) {
        currentParts.push(unit);
      } else {
        flush();
        if (currentHeading && unit !== currentHeading) {
          const withHeading = `${currentHeading}\n\n${unit}`;
          currentParts =
            estimateTokens(withHeading) <= maxChunkTokens
              ? [currentHeading, unit]
              : [unit];
        } else {
          currentParts = [unit];
        }
      }
    }
  }

  flush();
  return chunks;
}

function scoreChunkInformationalValue(chunk) {
  const words = chunk.text.split(/\s+/).filter(Boolean).length;
  const hasHeading = Boolean(chunk.heading) ? 20 : 0;
  const hasDefinitions = /\b(is defined as|refers to|consists of|used to|causes|results in|because|therefore|algorithm|method|principle|theorem|process)\b/i.test(
    chunk.text
  )
    ? 25
    : 0;
  const lengthScore = Math.min(words, 400) / 4;
  return lengthScore + hasHeading + hasDefinitions;
}

/**
 * Selects up to `targetChunkCount` chunks spread across the document,
 * favoring informative sections while keeping original verbatim text.
 */
export function selectRepresentativeChunks(chunks, targetChunkCount) {
  if (chunks.length <= targetChunkCount) {
    return chunks;
  }

  const bucketSize = chunks.length / targetChunkCount;
  const selected = [];

  for (let i = 0; i < targetChunkCount; i += 1) {
    const start = Math.floor(i * bucketSize);
    const end = Math.max(start + 1, Math.floor((i + 1) * bucketSize));
    const bucket = chunks.slice(start, end);
    bucket.sort(
      (a, b) => scoreChunkInformationalValue(b) - scoreChunkInformationalValue(a)
    );
    selected.push(bucket[0]);
  }

  return selected.sort((a, b) => a.index - b.index);
}

/**
 * Builds bounded generation plan batches, each strictly respecting the
 * per-request token budget.
 */
export function buildGenerationPlan({
  sourceText,
  totalCount,
  systemInstruction,
  responseFormat,
  tpmLimit = GROQ_TPM_LIMIT,
}) {
  const trimmed = String(sourceText || "").trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;

  if (wordCount < Math.max(20, totalCount * MIN_WORDS_PER_QUESTION)) {
    throw new AppError(
      "Source material is too short to reliably generate the requested number of grounded questions.",
      422
    );
  }

  const batchCounts = [];
  let remaining = totalCount;
  while (remaining > 0) {
    const take = Math.min(MAX_QUESTIONS_PER_CALL, remaining);
    batchCounts.push(take);
    remaining -= take;
  }

  // Compute safe chunk ceiling using the largest batch count in the plan.
  const largestBatch = Math.max(...batchCounts);
  const maxSourceTokens = computeMaxSourceTokens({
    systemInstruction,
    responseFormat,
    questionCount: largestBatch,
    tpmLimit,
  });

  if (maxSourceTokens < MIN_SOURCE_TOKENS) {
    throw new AppError(
      "Unable to fit the prompt and source material within the AI provider token budget.",
      422
    );
  }

  const fullSourceTokens = estimateTokens(trimmed);
  if (fullSourceTokens <= maxSourceTokens && batchCounts.length === 1) {
    return batchCounts.map((count) => ({
      count,
      sourceExcerpt: trimmed,
      chunkIndex: 0,
    }));
  }

  const allChunks = splitIntoChunks(trimmed, maxSourceTokens);
  const selectedChunks = selectRepresentativeChunks(
    allChunks,
    batchCounts.length
  );

  return batchCounts.map((count, idx) => {
    const chunk = selectedChunks[idx % selectedChunks.length];
    return {
      count,
      sourceExcerpt: chunk.text,
      chunkIndex: chunk.index,
    };
  });
}
