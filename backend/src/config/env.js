import "dotenv/config";
import { z } from "zod";

const isTest = process.env.NODE_ENV === "test";

const optionalString = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() ? value.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  MONGODB_DB_NAME: optionalString,

  // Prefer JWT_ACCESS_SECRET; BETTER_AUTH_SECRET kept as a temporary alias
  // while the auth module still boots from the existing session adapter.
  JWT_ACCESS_SECRET: isTest
    ? z.string().default("test-secret-test-secret-test-secret-123")
    : optionalString,
  BETTER_AUTH_SECRET: optionalString,
  JWT_EXPIRES_IN: z.string().default("7d"),

  APP_URL: z.string().url().default("http://localhost:5000"),
  BETTER_AUTH_URL: optionalString,

  CLIENT_URL: z.string().default("http://localhost:3000"),

  PASS_DEFAULT_VALIDITY_HOURS: z.coerce.number().positive().max(72).default(8),

  ADMIN_EMAIL: optionalString,
  ADMIN_NAME: optionalString,
  ADMIN_PASSWORD: optionalString,
}).superRefine((data, ctx) => {
  if (isTest) return;
  const secret = data.JWT_ACCESS_SECRET || data.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["JWT_ACCESS_SECRET"],
      message: "JWT_ACCESS_SECRET must be at least 32 characters",
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

const values = parsed.data;
const accessSecret =
  values.JWT_ACCESS_SECRET ||
  values.BETTER_AUTH_SECRET ||
  "test-secret-test-secret-test-secret-123";
const appUrl = values.BETTER_AUTH_URL || values.APP_URL;

export const env = Object.freeze({
  ...values,
  JWT_ACCESS_SECRET: accessSecret,
  JWT_EXPIRES_IN: values.JWT_EXPIRES_IN,
  APP_URL: appUrl,
  // Temporary aliases for modules that still reference the old names.
  BETTER_AUTH_SECRET: accessSecret,
  BETTER_AUTH_URL: appUrl,
  isProduction: values.NODE_ENV === "production",
  isTest: values.NODE_ENV === "test",
  clientOrigins: values.CLIENT_URL.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  googleEnabled: false,
});
