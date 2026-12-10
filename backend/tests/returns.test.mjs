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
const studentEmail = `ret-stu-${runId}@example.com`;
const staffEmail = `ret-stf-${runId}@example.com`;
const password = "TestPassword123!";

let stuCookie = "";
let staffCookie = "";
let categoryId = "";
let equipmentId = "";
const requestIds = [];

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

async function createAndIssue(quantity) {
  const start = new Date(Date.now() + 3600_000).toISOString();
  const end = new Date(Date.now() + 7200_000).toISOString();
  const dueAt = new Date(Date.now() + 86400_000).toISOString();

  const br = await fetch(`${BASE_URL}/api/borrowing`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: stuCookie },
    body: JSON.stringify({
      equipmentId,
      quantity,
      purpose: "Return test",
      requestedStart: start,
      requestedEnd: end,
    }),
  });
  const brId = (await br.json()).data.id;
  requestIds.push(brId);

  await fetch(`${BASE_URL}/api/borrowing/${brId}/approve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: staffCookie },
    body: JSON.stringify({}),
  });

  await fetch(`${BASE_URL}/api/issuing`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: staffCookie },
    body: JSON.stringify({ borrowRequestId: brId, dueAt }),
  });

  return brId;
}

describe("Equipment Returns & Overdue Management Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    stuCookie = await signUpAndSignIn("Ret Student", studentEmail);
    staffCookie = await signUpAndSignIn("Ret Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });

    const catRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `RetCat-${runId}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const eqRes = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Power Supply",
        code: `PSU-${runId}`,
        categoryId,
        totalQuantity: 5,
      }),
    });
    equipmentId = (await eqRes.json()).data.id;
  });

  after(async () => {
    if (requestIds.length > 0) {
      await prisma.borrowingHistory.deleteMany({
        where: { borrowRequestId: { in: requestIds } },
      });
      await prisma.returnRecord.deleteMany({
        where: { borrowRequestId: { in: requestIds } },
      });
      await prisma.issuance.deleteMany({
        where: { borrowRequestId: { in: requestIds } },
      });
      await prisma.borrowRequest.deleteMany({
        where: { id: { in: requestIds } },
      });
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

  it("handles normal return, concurrent duplicate safety, LOST condition, overdue, and listing", async () => {
    const br1 = await createAndIssue(2);

    // Student cannot process return
    const stuRet = await fetch(`${BASE_URL}/api/returns`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({ borrowRequestId: br1 }),
    });
    assert.equal(stuRet.status, 403);

    // Invalid borrowRequestId
    const invalidRet = await fetch(`${BASE_URL}/api/returns`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ borrowRequestId: "non-existent-id" }),
    });
    assert.equal(invalidRet.status, 404);

    // Concurrent duplicate return safety: only one succeeds, stock restored once (3 -> 5)
    const [rA, rB] = await Promise.all([
      fetch(`${BASE_URL}/api/returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: staffCookie },
        body: JSON.stringify({ borrowRequestId: br1, conditionIn: "GOOD" }),
      }),
      fetch(`${BASE_URL}/api/returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: staffCookie },
        body: JSON.stringify({ borrowRequestId: br1, conditionIn: "GOOD" }),
      }),
    ]);
    assert.deepEqual([rA.status, rB.status].sort(), [201, 409]);

    const eqAfterNormal = await fetch(`${BASE_URL}/api/equipment/${equipmentId}`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal((await eqAfterNormal.json()).data.availableQuantity, 5);

    // LOST return does not restore stock (5 -> issue 1 -> 4 -> LOST -> stays 4)
    const br2 = await createAndIssue(1);
    const lostRet = await fetch(`${BASE_URL}/api/returns`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ borrowRequestId: br2, conditionIn: "LOST" }),
    });
    assert.equal(lostRet.status, 201);

    const eqAfterLost = await fetch(`${BASE_URL}/api/equipment/${equipmentId}`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal((await eqAfterLost.json()).data.availableQuantity, 4);

    // Overdue marking & idempotency
    const br3 = await createAndIssue(1);
    await prisma.issuance.update({
      where: { borrowRequestId: br3 },
      data: { dueAt: new Date(Date.now() - 60_000) },
    });

    const overdue1 = await fetch(`${BASE_URL}/api/returns/mark-overdue`, {
      method: "POST",
      headers: { Cookie: staffCookie },
    });
    assert.equal(overdue1.status, 200);
    assert.equal((await overdue1.json()).data.updatedCount, 1);

    // Repeated overdue processing does not duplicate
    const overdue2 = await fetch(`${BASE_URL}/api/returns/mark-overdue`, {
      method: "POST",
      headers: { Cookie: staffCookie },
    });
    assert.equal(overdue2.status, 200);
    assert.equal((await overdue2.json()).data.updatedCount, 0);

    // Return listing & authorization
    const stuAll = await fetch(`${BASE_URL}/api/returns`, {
      headers: { Cookie: stuCookie },
    });
    assert.equal(stuAll.status, 403);

    const myReturns = await fetch(`${BASE_URL}/api/returns/my`, {
      headers: { Cookie: stuCookie },
    });
    assert.equal(myReturns.status, 200);
    const myJson = await myReturns.json();
    assert.equal(myJson.data.items.length, 2);

    const detail = await fetch(
      `${BASE_URL}/api/returns/${myJson.data.items[0].id}`,
      { headers: { Cookie: stuCookie } },
    );
    assert.equal(detail.status, 200);
  });
});
