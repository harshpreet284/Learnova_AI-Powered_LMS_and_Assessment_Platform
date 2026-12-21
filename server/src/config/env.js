import dotenv from "dotenv";

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "",
  groqApiKey: process.env.GROQ_API_KEY || "",
  groqModel: process.env.GROQ_MODEL || "",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  maxFileSizeMb: parsePositiveInt(process.env.MAX_FILE_SIZE_MB, 10),
  maxExtractedTextLength: parsePositiveInt(
    process.env.MAX_EXTRACTED_TEXT_LENGTH,
    50000
  ),
};
