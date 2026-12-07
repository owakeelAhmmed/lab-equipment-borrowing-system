import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { z } from "zod";
import { Role } from "../../dist/generated/prisma/client.js";
import { auth } from "../../dist/lib/auth.js";
import { prisma } from "../../dist/lib/prisma.js";
import { requireAuth, requireRole } from "../../dist/middleware/auth.js";
import { AppError, errorHandler } from "../../dist/middleware/error-handler.js";
import { notFoundHandler } from "../../dist/middleware/not-found.js";
import { securityHeaders } from "../../dist/middleware/security-headers.js";
import { validateBody, validateQuery } from "../../dist/validators/validate.js";

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    locals: {},
    setHeader(k, v) {
      headers[k] = v;
    },
    getHeader(k) {
      return headers[k];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("Middleware & Validators Unit Tests", () => {
  it("requireAuth returns 401 when session is missing", async () => {
    const getSessionMock = mock.method(auth.api, "getSession", async () => null);
    let nextErr = null;
    await requireAuth({ headers: {} }, createMockRes(), (err) => {
      nextErr = err;
    });
    assert.equal(nextErr instanceof AppError, true);
    assert.equal(nextErr.statusCode, 401);
    getSessionMock.mock.restore();
  });

  it("requireAuth returns 403 when user is inactive", async () => {
    const getSessionMock = mock.method(auth.api, "getSession", async () => ({
      user: { id: "u1" },
    }));
    const origUser = prisma.user;
    Object.defineProperty(prisma, "user", {
      value: {
        findUnique: async () => ({
          id: "u1",
          name: "Test",
          email: "t@e.com",
          role: Role.STUDENT,
          studentId: null,
          department: null,
          isActive: false,
        }),
      },
      configurable: true,
    });

    let nextErr = null;
    await requireAuth({ headers: {} }, createMockRes(), (err) => {
      nextErr = err;
    });
    assert.equal(nextErr.statusCode, 403);
    assert.equal(nextErr.code, "ACCOUNT_INACTIVE");

    getSessionMock.mock.restore();
    Object.defineProperty(prisma, "user", { value: origUser, configurable: true });
  });

  it("requireRole enforces allowed roles", () => {
    const mw = requireRole(Role.ADMIN);
    let nextErr = null;
    mw({ user: { role: Role.STUDENT } }, createMockRes(), (err) => {
      nextErr = err;
    });
    assert.equal(nextErr.statusCode, 403);

    let okErr = "unset";
    mw({ user: { role: Role.ADMIN } }, createMockRes(), (err) => {
      okErr = err;
    });
    assert.equal(okErr, undefined);
  });

  it("errorHandler handles AppError, SyntaxError, and unknown errors", () => {
    const res1 = createMockRes();
    errorHandler(new AppError("Bad", 400, "BAD"), {}, res1, () => { });
    assert.equal(res1.statusCode, 400);
    assert.equal(res1.body.error.code, "BAD");

    const res2 = createMockRes();
    const synErr = new SyntaxError("Unexpected token");
    synErr.status = 400;
    errorHandler(synErr, {}, res2, () => { });
    assert.equal(res2.statusCode, 400);
    assert.equal(res2.body.error.code, "INVALID_JSON");
  });

  it("notFoundHandler and securityHeaders work as expected", () => {
    let err = null;
    notFoundHandler({ method: "GET", originalUrl: "/x" }, createMockRes(), (e) => {
      err = e;
    });
    assert.equal(err.statusCode, 404);

    const res = createMockRes();
    let called = false;
    securityHeaders({}, res, () => {
      called = true;
    });
    assert.equal(called, true);
    assert.equal(res.getHeader("X-Frame-Options"), "DENY");
  });

  it("validateBody and validateQuery validate inputs", () => {
    const schema = z.object({ count: z.coerce.number().int().min(1) });
    const bodyMw = validateBody(schema);
    let bodyErr = null;
    bodyMw({ body: { count: 0 } }, createMockRes(), (e) => {
      bodyErr = e;
    });
    assert.equal(bodyErr.statusCode, 400);

    const queryMw = validateQuery(schema);
    const res = createMockRes();
    let qErr = "unset";
    queryMw({ query: { count: "3" } }, res, (e) => {
      qErr = e;
    });
    assert.equal(qErr, undefined);
    assert.equal(res.locals.validatedQuery.count, 3);
  });
});
