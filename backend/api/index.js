/**
 * Vercel serverless entry — routes all HTTP traffic to the Express app.
 * MongoDB is connected per request via middleware in src/app.js.
 */
import app from "../src/app.js";

export default app;