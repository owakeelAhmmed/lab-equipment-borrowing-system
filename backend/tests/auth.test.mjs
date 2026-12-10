/* global process, fetch, setTimeout, clearTimeout */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, describe, it } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import { PrismaClient } from "../dist/generated/prisma/client.js";

dotenv.config({ path: ".env" });

const BASE_URL = "http://localhost:5000";
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" });
const prisma = new PrismaClient({ adapter });

let serverProc;
const runId = Date.now();
const studentEmail = `auth-student-${runId}@example.com`;
const adminEmail = `auth-admin-${runId}@example.com`;
const password = "TestPassword123!";

let studentId = "";
let adminId = "";
let studentCookie = "";
let adminCookie = "";

function waitForServer(proc, pattern, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(
      () => reject(new Error(`Server timeout. Output:\n${buf}`)),
      timeoutMs,
    );
    const onData = (chunk) => {
      buf += chunk.toString();
      if (buf.includes(pattern)) {
        clearTimeout(timer);
        resolve();
      }
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
  });
}

describe("Authentication & Authorization Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    // Create admin user and promote via Prisma
    const adminSignUp = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ name: "Auth Admin", email: adminEmail, password }),
    });
    assert.equal(adminSignUp.status, 200);
    const adminData = await adminSignUp.json();
    adminId = adminData.user.id;
    await prisma.user.update({ where: { id: adminId }, data: { role: "ADMIN" } });

    const adminSignIn = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: adminEmail, password }),
    });
    adminCookie = adminSignIn.headers.get("set-cookie").split(";")[0];
  });

  after(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [studentEmail, adminEmail] } },
    });
    await prisma.$disconnect();

    if (serverProc) {
      serverProc.kill("SIGTERM");
      await new Promise((r) => serverProc.on("exit", r));
    }
  });

  it("1. Student registration succeeds with default STUDENT role", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({
        name: "Auth Student",
        email: studentEmail,
        password,
        role: "ADMIN", // Attempted privilege escalation must be ignored
      }),
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    studentId = json.user.id;
    const dbUser = await prisma.user.findUnique({ where: { id: studentId } });
    assert.equal(dbUser.role, "STUDENT");
  });

  it("2. Duplicate email registration fails", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ name: "Dup", email: studentEmail, password }),
    });
    assert.notEqual(res.status, 200);
  });

  it("3. Login with valid credentials succeeds", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: studentEmail, password }),
    });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get("set-cookie");
    assert.ok(setCookie);
    studentCookie = setCookie.split(";")[0];
  });

  it("4. Login with incorrect password fails", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: studentEmail, password: "WrongPassword!" }),
    });
    assert.notEqual(res.status, 200);
  });

  it("5. Session is returned after login", async () => {
    const sessionRes = await fetch(`${BASE_URL}/api/auth/get-session`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(sessionRes.status, 200);
    const sessionJson = await sessionRes.json();
    assert.equal(sessionJson.user.email, studentEmail);

    const meRes = await fetch(`${BASE_URL}/api/users/me`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(meRes.status, 200);
    const meJson = await meRes.json();
    assert.equal(meJson.data.role, "STUDENT");
  });

  it("6. Logout clears the session", async () => {
    const outRes = await fetch(`${BASE_URL}/api/auth/sign-out`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", Cookie: studentCookie },
      body: JSON.stringify({}),
    });
    assert.equal(outRes.status, 200);

    const afterRes = await fetch(`${BASE_URL}/api/auth/get-session`, {
      headers: { Cookie: studentCookie },
    });
    const afterJson = await afterRes.json();
    assert.equal(afterJson === null || !afterJson?.session, true);

    // Re-login for remaining tests
    const reLogin = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: studentEmail, password }),
    });
    studentCookie = reLogin.headers.get("set-cookie").split(";")[0];
  });

  it("7. Unauthenticated user receives 401 on protected routes", async () => {
    const res = await fetch(`${BASE_URL}/api/users/me`);
    assert.equal(res.status, 401);
  });

  it("8. Student cannot access ADMIN-only endpoints", async () => {
    const res = await fetch(`${BASE_URL}/api/users/${adminId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ role: "STUDENT" }),
    });
    assert.equal(res.status, 403);
  });

  it("9. Student cannot assign themselves ADMIN role via PATCH /api/users/me", async () => {
    const res = await fetch(`${BASE_URL}/api/users/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ role: "ADMIN" }),
    });
    assert.equal(res.status, 400);
  });

  it("10. Admin can manage authorized user roles", async () => {
    const res = await fetch(`${BASE_URL}/api/users/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ role: "STAFF" }),
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.data.role, "STAFF");
  });

  it("11. Inactive account cannot access protected APIs", async () => {
    await fetch(`${BASE_URL}/api/users/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ isActive: false }),
    });

    const res = await fetch(`${BASE_URL}/api/users/me`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(res.status, 403);
    const json = await res.json();
    assert.equal(json.error.code, "ACCOUNT_INACTIVE");

    // Reactivate for next test
    await fetch(`${BASE_URL}/api/users/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ isActive: true, role: "STUDENT" }),
    });
  });

  it("12. User cannot access another user's private profile", async () => {
    const res = await fetch(`${BASE_URL}/api/users/${adminId}`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(res.status, 403);
  });
});
