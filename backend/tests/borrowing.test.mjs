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
const student1Email = `br-s1-${runId}@example.com`;
const student2Email = `br-s2-${runId}@example.com`;
const staffEmail = `br-staff-${runId}@example.com`;
const password = "TestPassword123!";

let s1Cookie = "";
let s2Cookie = "";
let staffCookie = "";
let categoryId = "";
let availableEqId = "";
let maintenanceEqId = "";
const createdRequestIds = [];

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

describe("Borrowing Management Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    s1Cookie = await signUpAndSignIn("Student One", student1Email);
    s2Cookie = await signUpAndSignIn("Student Two", student2Email);
    staffCookie = await signUpAndSignIn("Borrow Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });

    const catRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `BorrowCat-${runId}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const eq1 = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Digital Multimeter",
        code: `DMM-${runId}`,
        categoryId,
        totalQuantity: 3,
      }),
    });
    availableEqId = (await eq1.json()).data.id;

    const eq2 = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Broken Scope",
        code: `BRK-${runId}`,
        categoryId,
        totalQuantity: 1,
        status: "MAINTENANCE",
      }),
    });
    maintenanceEqId = (await eq2.json()).data.id;
  });

  after(async () => {
    if (createdRequestIds.length > 0) {
      await prisma.borrowingHistory.deleteMany({
        where: { borrowRequestId: { in: createdRequestIds } },
      });
      await prisma.borrowRequest.deleteMany({
        where: { id: { in: createdRequestIds } },
      });
    }
    const eqIds = [availableEqId, maintenanceEqId].filter(Boolean);
    if (eqIds.length > 0) {
      await prisma.equipment.deleteMany({ where: { id: { in: eqIds } } });
    }
    if (categoryId) {
      await prisma.equipmentCategory.deleteMany({ where: { id: categoryId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [student1Email, student2Email, staffEmail] } },
    });
    await prisma.$disconnect();

    if (serverProc) {
      serverProc.kill("SIGTERM");
      await new Promise((r) => serverProc.on("exit", r));
    }
  });

  it("validates quantity, dates, and unavailable equipment", async () => {
    const start = new Date(Date.now() + 3600_000).toISOString();
    const end = new Date(Date.now() + 7200_000).toISOString();

    // Invalid quantity (0)
    const badQty = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({
        equipmentId: availableEqId,
        quantity: 0,
        purpose: "Test",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    assert.equal(badQty.status, 400);

    // Invalid dates (end <= start)
    const badDates = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({
        equipmentId: availableEqId,
        quantity: 1,
        purpose: "Test",
        requestedStart: end,
        requestedEnd: start,
      }),
    });
    assert.equal(badDates.status, 400);

    // Unavailable equipment (MAINTENANCE)
    const unavail = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({
        equipmentId: maintenanceEqId,
        quantity: 1,
        purpose: "Test",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    assert.equal(unavail.status, 409);
  });

  it("handles submission, privacy, approval, rejection, cancellation, and invalid transitions", async () => {
    const start = new Date(Date.now() + 3600_000).toISOString();
    const end = new Date(Date.now() + 7200_000).toISOString();

    // Student 1 submits request 1
    const r1Res = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({
        equipmentId: availableEqId,
        quantity: 2,
        purpose: "Circuit lab",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    assert.equal(r1Res.status, 201);
    const r1Id = (await r1Res.json()).data.id;
    createdRequestIds.push(r1Id);

    // Student 1 views own requests with search
    const myRes = await fetch(`${BASE_URL}/api/borrowing/my?search=Circuit`, {
      headers: { Cookie: s1Cookie },
    });
    assert.equal(myRes.status, 200);
    assert.equal((await myRes.json()).data.items.length, 1);

    // Student 2 cannot view Student 1's request
    const s2Detail = await fetch(`${BASE_URL}/api/borrowing/${r1Id}`, {
      headers: { Cookie: s2Cookie },
    });
    assert.equal(s2Detail.status, 403);

    // Student 1 cannot approve own request
    const stuApprove = await fetch(`${BASE_URL}/api/borrowing/${r1Id}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({}),
    });
    assert.equal(stuApprove.status, 403);

    // Staff approves request 1 (stock remains 3 because deduction happens at issuance)
    const staffApprove = await fetch(`${BASE_URL}/api/borrowing/${r1Id}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ note: "Approved" }),
    });
    assert.equal(staffApprove.status, 200);
    assert.equal((await staffApprove.json()).data.status, "APPROVED");

    // Cannot reject an already APPROVED request (409)
    const invalidReject = await fetch(`${BASE_URL}/api/borrowing/${r1Id}/reject`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ note: "Too late" }),
    });
    assert.equal(invalidReject.status, 409);

    // Student 1 submits request 2 and cancels it
    const r2Res = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: s1Cookie },
      body: JSON.stringify({
        equipmentId: availableEqId,
        quantity: 1,
        purpose: "Cancelled lab",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    const r2Id = (await r2Res.json()).data.id;
    createdRequestIds.push(r2Id);

    // Student 2 cannot cancel Student 1's request
    const s2Cancel = await fetch(`${BASE_URL}/api/borrowing/${r2Id}/cancel`, {
      method: "PATCH",
      headers: { Cookie: s2Cookie },
    });
    assert.equal(s2Cancel.status, 403);

    // Student 1 cancels own request
    const s1Cancel = await fetch(`${BASE_URL}/api/borrowing/${r2Id}/cancel`, {
      method: "PATCH",
      headers: { Cookie: s1Cookie },
    });
    assert.equal(s1Cancel.status, 200);
    assert.equal((await s1Cancel.json()).data.status, "CANCELLED");
  });
});
