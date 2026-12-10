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
const studentEmail = `eq-student-${runId}@example.com`;
const staffEmail = `eq-staff-${runId}@example.com`;
const password = "TestPassword123!";

let studentCookie = "";
let staffCookie = "";
let categoryId = "";
let emptyCategoryId = "";
const createdEquipmentIds = [];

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

describe("Equipment & Category Management Tests", () => {
  before(async () => {
    serverProc = spawn("node", ["dist/server.js"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForServer(serverProc, "Server listening on http://localhost:5000");

    studentCookie = await signUpAndSignIn("Eq Student", studentEmail);
    staffCookie = await signUpAndSignIn("Eq Staff", staffEmail);
    await prisma.user.update({
      where: { email: staffEmail },
      data: { role: "STAFF" },
    });
  });

  after(async () => {
    if (createdEquipmentIds.length > 0) {
      await prisma.equipment.deleteMany({
        where: { id: { in: createdEquipmentIds } },
      });
    }
    const catIds = [categoryId, emptyCategoryId].filter(Boolean);
    if (catIds.length > 0) {
      await prisma.equipmentCategory.deleteMany({
        where: { id: { in: catIds } },
      });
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

  it("Category CRUD & safe deletion", async () => {
    // Student cannot create category
    const stuRes = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ name: `Blocked-${runId}` }),
    });
    assert.equal(stuRes.status, 403);

    // Staff creates two categories
    const c1 = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `Optics-${runId}`, description: "Optics lab" }),
    });
    assert.equal(c1.status, 201);
    categoryId = (await c1.json()).data.id;

    const c2 = await fetch(`${BASE_URL}/api/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: `Temp-${runId}` }),
    });
    assert.equal(c2.status, 201);
    emptyCategoryId = (await c2.json()).data.id;

    // Get category details
    const detail = await fetch(`${BASE_URL}/api/categories/${categoryId}`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).data.name, `Optics-${runId}`);

    // Update category
    const upd = await fetch(`${BASE_URL}/api/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ description: "Updated optics lab" }),
    });
    assert.equal(upd.status, 200);

    // Delete empty category succeeds
    const delEmpty = await fetch(`${BASE_URL}/api/categories/${emptyCategoryId}`, {
      method: "DELETE",
      headers: { Cookie: staffCookie },
    });
    assert.equal(delEmpty.status, 200);
    emptyCategoryId = "";
  });

  it("Equipment CRUD, duplicate code, invalid quantities, and student restrictions", async () => {
    // Student cannot create equipment
    const stuCreate = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        name: "Laser",
        code: `LAS-${runId}`,
        categoryId,
        totalQuantity: 2,
      }),
    });
    assert.equal(stuCreate.status, 403);

    // Invalid quantity (available > total)
    const badQty = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Laser",
        code: `LAS-${runId}`,
        categoryId,
        totalQuantity: 2,
        availableQuantity: 5,
      }),
    });
    assert.equal(badQty.status, 400);

    // Negative quantity
    const negQty = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Laser",
        code: `LAS-${runId}`,
        categoryId,
        totalQuantity: -1,
      }),
    });
    assert.equal(negQty.status, 400);

    // Staff creates two equipment items
    const eq1 = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Alpha Spectrometer",
        code: `SPEC-${runId}`,
        categoryId,
        totalQuantity: 4,
      }),
    });
    assert.equal(eq1.status, 201);
    const eq1Id = (await eq1.json()).data.id;
    createdEquipmentIds.push(eq1Id);

    // Duplicate equipment code returns 409 CONFLICT
    const dup = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Duplicate",
        code: `SPEC-${runId}`,
        categoryId,
        totalQuantity: 1,
      }),
    });
    assert.equal(dup.status, 409);

    const eq2 = await fetch(`${BASE_URL}/api/equipment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({
        name: "Beta Microscope",
        code: `MIC-${runId}`,
        categoryId,
        totalQuantity: 3,
      }),
    });
    assert.equal(eq2.status, 201);
    const eq2Id = (await eq2.json()).data.id;
    createdEquipmentIds.push(eq2Id);

    // Category deletion restricted when equipment is assigned
    const delCatInUse = await fetch(`${BASE_URL}/api/categories/${categoryId}`, {
      method: "DELETE",
      headers: { Cookie: staffCookie },
    });
    assert.equal(delCatInUse.status, 409);

    // Search, filter, pagination & sorting
    const searchRes = await fetch(
      `${BASE_URL}/api/equipment?search=Spectrometer&categoryId=${categoryId}&availableOnly=true&page=1&limit=1&sortBy=name&sortOrder=asc`,
      { headers: { Cookie: studentCookie } },
    );
    assert.equal(searchRes.status, 200);
    const searchJson = await searchRes.json();
    assert.equal(searchJson.data.items.length, 1);
    assert.equal(searchJson.data.items[0].id, eq1Id);

    // Update equipment
    const updEq = await fetch(`${BASE_URL}/api/equipment/${eq2Id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ location: "Room 204" }),
    });
    assert.equal(updEq.status, 200);
    assert.equal((await updEq.json()).data.location, "Room 204");

    // Delete unused equipment succeeds
    const delEq = await fetch(`${BASE_URL}/api/equipment/${eq2Id}`, {
      method: "DELETE",
      headers: { Cookie: staffCookie },
    });
    assert.equal(delEq.status, 200);
  });
});
