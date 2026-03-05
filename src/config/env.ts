import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string(),
  TELEGRAM_ALLOWED_USER_IDS: z
    .string()
    .transform((val) => val.split(",").map((id) => parseInt(id.trim(), 10))),
  GROQ_API_KEY: z.string(),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default("openrouter/free"),
  DB_PATH: z.string().default("./memory.db"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Error cargando variables de entorno:",
    parsed.error.format(),
  );
  process.exit(1);
}

export const env = parsed.data;
