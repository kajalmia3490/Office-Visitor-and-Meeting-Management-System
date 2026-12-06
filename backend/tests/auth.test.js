import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "@jest/globals";
import { setupTestApp, ROLE_EMAILS } from "./helpers/setup.js";

let ctx;

beforeAll(async () => {
  ctx = await setupTestApp();
});

beforeEach(async () => {
  await ctx.reset();
});

afterAll(async () => {
  await ctx.teardown();
});

describe("Authentication boundary", () => {
  test("rejects requests without a token with 401", async () => {
    const res = await ctx.request.get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      success: false,
      message: "Authentication required",
      error: { code: "UNAUTHENTICATED" },
    });
  });

  test("protects business endpoints", async () => {
    const res = await ctx.request.get("/api/v1/visitors");
    expect(res.status).toBe(401);
  });

  test("registers a new account and returns an access token", async () => {
    const res = await ctx.request.post("/api/v1/auth/register").send({
      name: "New Employee",
      email: "new.employee@test.com",
      password: "StrongPass123",
      phone: "+8801700000099",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe("new.employee@test.com");
    expect(res.body.data.user.role).toBe("employee");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test("rejects duplicate email on register", async () => {
    const res = await ctx.request.post("/api/v1/auth/register").send({
      name: "Duplicate Admin",
      email: ROLE_EMAILS.admin,
      password: "StrongPass123",
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_EXISTS");
  });

  test("logs in with email and password and returns an access token", async () => {
    const res = await ctx.request.post("/api/v1/auth/login").send({
      email: ROLE_EMAILS.admin,
      password: ctx.defaultPassword,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe(ROLE_EMAILS.admin);
    expect(res.body.data.user.role).toBe("admin");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test("rejects invalid credentials", async () => {
    const res = await ctx.request.post("/api/v1/auth/login").send({
      email: ROLE_EMAILS.admin,
      password: "wrong-password",
    });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  test("returns the current application user for a valid token", async () => {
    const res = await ctx.as("admin").get("/api/v1/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("admin@test.com");
    expect(res.body.data.user.role).toBe("admin");
  });

  test("blocks inactive users with 403", async () => {
    await ctx.models.User.updateOne(
      { email: "employee@test.com" },
      { isActive: false },
    );
    const res = await ctx.as("employee").get("/api/v1/auth/me");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ACCOUNT_INACTIVE");
  });

  test("logout succeeds for an authenticated user", async () => {
    const res = await ctx.as("employee").post("/api/v1/auth/logout");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test("unknown routes return a 404 in the standard error format", async () => {
    const res = await ctx.as("admin").get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
