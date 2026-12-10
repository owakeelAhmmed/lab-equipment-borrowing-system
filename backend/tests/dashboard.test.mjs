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
const studentEmail = `dash-stu-${runId}@example.com`;
const staffEmail = `dash-stf-${runId}@example.com`;
const password = "TestPassword123!";

let stuCookie = "";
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
  await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ name, email, password }),
  });
  const signIn = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ email, password }),
  });
  return signIn.headers.get("set-cookie").split(";")[0];
}

describe("Dashboard & Reports Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    stuCookie = await signUpAndSignIn("Dash Student", studentEmail);
    staffCookie = await signUpAndSignIn("Dash Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });

    const catRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `DashCat-${runId}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const eqRes = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Logic Analyzer",
        code: `LA-${runId}`,
        categoryId,
        totalQuantity: 4,
      }),
    });
    equipmentId = (await eqRes.json()).data.id;

    const brRes = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        equipmentId,
        quantity: 1,
        purpose: "Dashboard test",
        requestedStart: new Date(Date.now() + 3600_000).toISOString(),
        requestedEnd: new Date(Date.now() + 7200_000).toISOString(),
      }),
    });
    borrowRequestId = (await brRes.json()).data.id;
  });

  after(async () => {
    if (borrowRequestId) {
      await prisma.borrowingHistory.deleteMany({ where: { borrowRequestId } });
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

  it("returns role-specific summary, recent-activities, equipment-status, and borrowing-statistics", async () => {
    // Staff summary
    const staffSum = await fetch(`${BASE_URL}/api/dashboard/summary`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal(staffSum.status, 200);
    const staffJson = await staffSum.json();
    assert.equal(staffJson.data.role, "STAFF");
    assert.ok(staffJson.data.totalRegisteredUsers >= 2);

    // Student summary
    const stuSum = await fetch(`${BASE_URL}/api/dashboard/summary`, {
      headers: { Cookie: stuCookie },
    });
    assert.equal(stuSum.status, 200);
    const stuJson = await stuSum.json();
    assert.equal(stuJson.data.role, "STUDENT");
    assert.equal(stuJson.data.myPending, 1);

    // Recent activities with pagination & no private email exposure
    const actRes = await fetch(
      `${BASE_URL}/api/dashboard/recent-activities?page=1&limit=5`,
      { headers: { Cookie: stuCookie } },
    );
    assert.equal(actRes.status, 200);
    const actJson = await actRes.json();
    assert.equal(actJson.data.items.length, 1);
    assert.equal(actJson.data.items[0].actor.email, undefined);

    // Equipment status breakdown
    const eqStatus = await fetch(`${BASE_URL}/api/dashboard/equipment-status`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal(eqStatus.status, 200);
    assert.ok(Array.isArray((await eqStatus.json()).data));

    // Borrowing statistics
    const statsRes = await fetch(
      `${BASE_URL}/api/dashboard/borrowing-statistics`,
      { headers: { Cookie: stuCookie } },
    );
    assert.equal(statsRes.status, 200);
    const statsJson = await statsRes.json();
    assert.equal(statsJson.data[0].status, "PENDING");
    assert.equal(statsJson.data[0].count, 1);
  });
});
