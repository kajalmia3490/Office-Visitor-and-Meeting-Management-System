import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";

import { connectDB, dbReadyState } from "./config/db.js";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { openApiSpec } from "./docs/swagger.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { morganStream } from "./utils/logger.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin))
        return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  }),
);

if (!env.isTest) {
  app.use(
    morgan(env.isProduction ? "combined" : "dev", { stream: morganStream }),
  );
}

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Office Visitor API",
    data: {
      health: "/health",
      documentation: "/api-docs",
      openApi: "/api-docs.json",
      apiBase: "/api/v1",
      exampleLogin: "POST /api/v1/auth/login",
    },
  });
});

app.get("/health", async (req, res) => {
  try {
    await connectDB();
    res.json({
      success: true,
      message: "OK",
      data: {
        uptime: process.uptime(),
        database: "connected",
        dbReadyState: dbReadyState(),
      },
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      message: "Database unavailable",
      error: {
        code: "DB_UNAVAILABLE",
        details: env.isProduction ? undefined : String(err?.message ?? err),
      },
    });
  }
});

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, { customSiteTitle: "Office Visitor API" }),
);
app.get("/api-docs.json", (req, res) => res.json(openApiSpec));

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api/v1", apiLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
