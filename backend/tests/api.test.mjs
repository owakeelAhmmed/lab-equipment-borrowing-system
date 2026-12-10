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
let serverLogs = "";
const runId = Date.now();
const studentEmail = `test-student-${runId}@example.com`;
const staffEmail = `test-staff-${runId}@example.com`;
const password = "TestPassword123!";

let studentCookie = "";
let staffCookie = "";
let categoryId = "";
let equipmentId = "";
let borrowRequestId = "";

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

async function signUpAndSignIn(name, email) {
  const signUp = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ name, email, password }),
  });
  if (signUp.status !== 200) {
    const errBody = await signUp.text();
    assert.fail(`Sign-up failed with ${signUp.status}: ${errBody}\nServer logs:\n${serverLogs}`);
  }

  const signIn = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(signIn.status, 200);
  const setCookie = signIn.headers.get("set-cookie");
  assert.ok(setCookie, "Expected session cookie");
  return setCookie.split(";")[0];
}

describe("Backend API Integration Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    serverProc.stdout.on("data", (c) => {
      serverLogs += c.toString();
    });
    serverProc.stderr.on("data", (c) => {
      serverLogs += c.toString();
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    studentCookie = await signUpAndSignIn("Test Student", studentEmail);
    staffCookie = await signUpAndSignIn("Test Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });
  });

  after(async () => {
    if (borrowRequestId) {
      await prisma.borrowingHistory.deleteMany({ where: { borrowRequestId } });
      await prisma.returnRecord.deleteMany({ where: { borrowRequestId } });
      await prisma.issuance.deleteMany({ where: { borrowRequestId } });
      await prisma.borrowRequest.deleteMany({ where: { id: borrowRequestId } });
    }
    if (equipmentId) {
      await prisma.equipment.deleteMany({ where: { id: equipmentId } });
    }
    if (categoryId) {
      await prisma.equipmentCategory.deleteMany({ where: { id: categoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [studentEmail, staffEmail] } },
    });
    await prisma.$disconnect();

    if (serverProc) {
      serverProc.kill("SIGTERM");
      await new Promise((r) => serverProc.on("exit", r));
    }
  });

  it("GET /api/health returns 200", async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.status, "ok");
  });

  it("rejects unauthenticated access to protected routes", async () => {
    const res = await fetch(`${BASE_URL}/api/equipment`);
    assert.equal(res.status, 401);
  });

  it("enforces RBAC: student cannot create category, staff can", async () => {
    const studentRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ name: `Cat-${runId}` }),
    });
    assert.equal(studentRes.status, 403);

    const staffRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `Cat-${runId}`, description: "Test category" }),
    });
    assert.equal(staffRes.status, 201);
    const staffJson = await staffRes.json();
    categoryId = staffJson.data.id;
  });

  it("staff creates equipment and student submits borrowing request", async () => {
    const eqRes = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Oscilloscope",
        code: `OSC-${runId}`,
        categoryId,
        totalQuantity: 5,
      }),
    });
    assert.equal(eqRes.status, 201);
    const eqJson = await eqRes.json();
    equipmentId = eqJson.data.id;
    assert.equal(eqJson.data.availableQuantity, 5);

    const reqRes = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        equipmentId,
        quantity: 2,
        purpose: "Lab experiment",
        requestedStart: new Date(Date.now() + 3600_000).toISOString(),
        requestedEnd: new Date(Date.now() + 7200_000).toISOString(),
      }),
    });
    assert.equal(reqRes.status, 201);
    const reqJson = await reqRes.json();
    borrowRequestId = reqJson.data.id;
    assert.equal(reqJson.data.status, "PENDING");
  });

  it("handles approval, atomic issuance, duplicate prevention, return, and dashboard", async () => {
    // Approve
    const approveRes = await fetch(
      `${BASE_URL}/api/borrowing/${borrowRequestId}/approve`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: staffCookie },
        body: JSON.stringify({ note: "Approved for lab" }),
      },
    );
    assert.equal(approveRes.status, 200);

    // Issue
    const issueRes = await fetch(`${BASE_URL}/api/issuing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        borrowRequestId,
        dueAt: new Date(Date.now() + 86400_000).toISOString(),
        conditionOut: "GOOD",
      }),
    });
    assert.equal(issueRes.status, 201);

    // Duplicate issuance blocked
    const dupRes = await fetch(`${BASE_URL}/api/issuing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        borrowRequestId,
        dueAt: new Date(Date.now() + 86400_000).toISOString(),
      }),
    });
    assert.equal(dupRes.status, 409);

    // Verify stock decremented from 5 to 3
    const eqAfterIssue = await fetch(`${BASE_URL}/api/equipment/${equipmentId}`, {
      headers: { Cookie: staffCookie },
    });
    const eqAfterIssueJson = await eqAfterIssue.json();
    assert.equal(eqAfterIssueJson.data.availableQuantity, 3);

    // Return
    const returnRes = await fetch(`${BASE_URL}/api/returns`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ borrowRequestId, conditionIn: "GOOD" }),
    });
    assert.equal(returnRes.status, 201);

    // Verify stock restored to 5
    const eqAfterReturn = await fetch(`${BASE_URL}/api/equipment/${equipmentId}`, {
      headers: { Cookie: staffCookie },
    });
    const eqAfterReturnJson = await eqAfterReturn.json();
    assert.equal(eqAfterReturnJson.data.availableQuantity, 5);

    // Dashboard summary
    const dashRes = await fetch(`${BASE_URL}/api/dashboard/summary`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal(dashRes.status, 200);
    const dashJson = await dashRes.json();
    assert.equal(dashJson.data.role, "STAFF");
  });
});
