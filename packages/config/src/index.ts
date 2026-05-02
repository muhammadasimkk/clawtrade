import { z } from "zod";

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.string().default("info"),
  POSTGRES_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  TEMPORAL_ADDRESS: z.string().min(3),
  ENABLE_LIVE_TRADING: z.enum(["true", "false"]).default("false"),
  GLOBAL_KILL_SWITCH: z.enum(["true", "false"]).default("false"),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  DEFAULT_LLM_PROVIDER: z.enum(["openai", "anthropic"]).default("openai"),
  OPERATOR_API_TOKEN: z.string().default("change-me")
});

export type AppEnv = z.infer<typeof baseEnvSchema> & {
  liveTradingEnabled: boolean;
  killSwitchEnabled: boolean;
};

export function loadEnv(overrides: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = baseEnvSchema.parse(overrides);
  return {
    ...parsed,
    liveTradingEnabled: parsed.ENABLE_LIVE_TRADING === "true",
    killSwitchEnabled: parsed.GLOBAL_KILL_SWITCH === "true"
  };
}
