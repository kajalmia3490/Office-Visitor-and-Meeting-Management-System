import { MongoMemoryServer } from "mongodb-memory-server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import supertest from "supertest";

export const ROLE_EMAILS = {
  admin: "admin@test.com",
  receptionist: "reception@test.com",
  security: "security@test.com",
  employee: "employee@test.com",
  employee2: "employee2@test.com",
  management: "management@test.com",
};

const TEST_JWT_SECRET = "test-secret-test-secret-test-secret-123";

/**
 * Boots the app against an in-memory MongoDB. Authenticated requests use a
 * JWT access token minted for a seeded user.
 */
export async function setupTestApp() {
  process.env.NODE_ENV = "test";
  process.env.JWT_ACCESS_SECRET = TEST_JWT_SECRET;
  process.env.JWT_EXPIRES_IN = "1h";
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB_NAME = "office_test";

  const { default: mongoose } = await import("mongoose");
  const { default: app } = await import("../../src/app.js");
  const { connectDB, disconnectDB } = await import("../../src/config/db.js");
  const models = await loadModels();

  await connectDB(process.env.MONGODB_URI);
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.syncIndexes()),
  );

  const users = {};
  const defaultPassword = "Test@12345";
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  async function seedUsers() {
    const { User } = models;
    const definitions = [
      ["admin", "admin", "EMP-001"],
      ["receptionist", "receptionist", "EMP-002"],
      ["security", "security", "EMP-003"],
      ["employee", "employee", "EMP-004"],
      ["employee2", "employee", "EMP-005"],
      ["management", "management", "EMP-006"],
    ];
    for (const [key, role, employeeId] of definitions) {
      users[key] = await User.create({
        name: `${key[0].toUpperCase()}${key.slice(1)} User`,
        email: ROLE_EMAILS[key],
        role,
        employeeId,
        passwordHash,
      });
    }
  }

  async function reset() {
    await Promise.all(
      Object.values(mongoose.connection.collections).map((collection) =>
        collection.deleteMany({}),
      ),
    );
    for (const key of Object.keys(users)) delete users[key];
    await seedUsers();
  }

  function tokenFor(who) {
    const email = ROLE_EMAILS[who] ?? who;
    const user = Object.values(users).find((u) => u.email === email);
    if (!user) throw new Error(`Unknown test user: ${who}`);
    return jwt.sign(
      { sub: String(user._id), email: user.email, role: user.role },
      TEST_JWT_SECRET,
      { expiresIn: "1h" },
    );
  }

  function as(who) {
    const token = tokenFor(who);
    const request = supertest(app);
    const wrap = (method) => (url) =>
      request[method](url).set("Authorization", `Bearer ${token}`);
    return {
      get: wrap("get"),
      post: wrap("post"),
      patch: wrap("patch"),
      delete: wrap("delete"),
    };
  }

  async function teardown() {
    await disconnectDB();
    await mongo.stop();
  }

  await seedUsers();

  return {
    app,
    request: supertest(app),
    as,
    users,
    models,
    reset,
    teardown,
    defaultPassword,
    tokenFor,
  };
}

async function loadModels() {
  const [
    { User },
    { Department },
    { Visitor },
    { Appointment },
    { Meeting },
    { MeetingRoom },
    { Visit },
    { Notification },
    { VisitorPass },
    { AuditLog },
  ] = await Promise.all([
    import("../../src/modules/users/user.model.js"),
    import("../../src/modules/departments/department.model.js"),
    import("../../src/modules/visitors/visitor.model.js"),
    import("../../src/modules/appointments/appointment.model.js"),
    import("../../src/modules/meetings/meeting.model.js"),
    import("../../src/modules/meetingRooms/meetingRoom.model.js"),
    import("../../src/modules/visits/visit.model.js"),
    import("../../src/modules/notifications/notification.model.js"),
    import("../../src/modules/visitorPasses/visitorPass.model.js"),
    import("../../src/modules/auditLogs/auditLog.model.js"),
  ]);
  return {
    User,
    Department,
    Visitor,
    Appointment,
    Meeting,
    MeetingRoom,
    Visit,
    Notification,
    VisitorPass,
    AuditLog,
  };
}

export function tomorrowAt(hours, minutes = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
}

export const sampleVisitor = (overrides = {}) => ({
  fullName: "Jane Visitor",
  phone: "+8801700000001",
  email: "jane@visitor.com",
  organization: "Acme Ltd",
  identityType: "national_id",
  identityNumber: "NID123456789",
  ...overrides,
});
