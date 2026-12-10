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
const studentEmail = `iss-stu-${runId}@example.com`;
const staffEmail = `iss-stf-${runId}@example.com`;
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

describe("Equipment Issuing Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    stuCookie = await signUpAndSignIn("Iss Student", studentEmail);
    staffCookie = await signUpAndSignIn("Iss Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });

    const catRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `IssCat-${runId}` }),
    });
    categoryId = (await catRes.json()).data.id;

    const eqRes = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Signal Generator",
        code: `SIG-${runId}`,
        categoryId,
        totalQuantity: 2,
      }),
    });
    equipmentId = (await eqRes.json()).data.id;
  });

  after(async () => {
    if (requestIds.length > 0) {
      await prisma.borrowingHistory.deleteMany({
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

  it("enforces role, status, duplicate prevention, and concurrent stock safety", async () => {
    const start = new Date(Date.now() + 3600_000).toISOString();
    const end = new Date(Date.now() + 7200_000).toISOString();
    const dueAt = new Date(Date.now() + 86400_000).toISOString();

    // Create two requests for quantity 2 each (total stock = 2)
    const r1 = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        equipmentId,
        quantity: 2,
        purpose: "Concurrent test 1",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    const r1Id = (await r1.json()).data.id;
    requestIds.push(r1Id);

    const r2 = await fetch(`${BASE_URL}/api/borrowing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        equipmentId,
        quantity: 2,
        purpose: "Concurrent test 2",
        requestedStart: start,
        requestedEnd: end,
      }),
    });
    const r2Id = (await r2.json()).data.id;
    requestIds.push(r2Id);

    // Student cannot issue
    const stuIssue = await fetch(`${BASE_URL}/api/issuing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({ borrowRequestId: r1Id, dueAt }),
    });
    assert.equal(stuIssue.status, 403);

    // Pending request cannot be issued
    const pendingIssue = await fetch(`${BASE_URL}/api/issuing`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ borrowRequestId: r1Id, dueAt }),
    });
    assert.equal(pendingIssue.status, 409);

    // Approve both requests
    await fetch(`${BASE_URL}/api/borrowing/${r1Id}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({}),
    });
    await fetch(`${BASE_URL}/api/borrowing/${r2Id}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({}),
    });

    // Concurrent issuance: only ONE can succeed (stock = 2, each needs 2)
    const [res1, res2] = await Promise.all([
      fetch(`${BASE_URL}/api/issuing`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: staffCookie },
        body: JSON.stringify({ borrowRequestId: r1Id, dueAt }),
      }),
      fetch(`${BASE_URL}/api/issuing`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: staffCookie },
        body: JSON.stringify({ borrowRequestId: r2Id, dueAt }),
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    // Verify stock is 0 (never negative)
    const eqRes = await fetch(`${BASE_URL}/api/equipment/${equipmentId}`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal((await eqRes.json()).data.availableQuantity, 0);

    // Verify GET /api/issuing/my and GET /api/issuing
    const myRes = await fetch(`${BASE_URL}/api/issuing/my`, {
      headers: { Cookie: stuCookie },
    });
    assert.equal(myRes.status, 200);
    assert.equal((await myRes.json()).data.items.length, 1);

    const allRes = await fetch(`${BASE_URL}/api/issuing`, {
      headers: { Cookie: staffCookie },
    });
    assert.equal(allRes.status, 200);
  });
});
