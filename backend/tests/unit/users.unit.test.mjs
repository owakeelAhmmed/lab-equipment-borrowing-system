import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { Role } from "../../dist/generated/prisma/client.js";
import { usersController } from "../../dist/modules/users/users.controller.js";
import { usersRepository } from "../../dist/modules/users/users.repository.js";
import { usersService } from "../../dist/modules/users/users.service.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(p) {
      this.body = p;
      return this;
    },
  };
}

describe("Users Module Unit Tests", () => {
  it("UsersService covers listUsers, getUserById, updateOwnProfile, updateUser", async () => {
    const listMock = mock.method(usersRepository, "findAll", async () => [{ id: "u1" }]);
    assert.equal((await usersService.listUsers()).length, 1);
    listMock.mock.restore();

    await assert.rejects(
      () => usersService.getUserById("u2", { id: "u1", role: Role.STUDENT }),
      { statusCode: 403, code: "FORBIDDEN" },
    );

    const findMock = mock.method(usersRepository, "findById", async () => null);
    await assert.rejects(
      () => usersService.getUserById("u2", { id: "a1", role: Role.ADMIN }),
      { statusCode: 404, code: "NOT_FOUND" },
    );
    await assert.rejects(
      () => usersService.updateUser("missing", { role: Role.STAFF }),
      { statusCode: 404, code: "NOT_FOUND" },
    );

    findMock.mock.mockImplementation(async () => ({ id: "u2", role: Role.STUDENT }));
    const updMock = mock.method(usersRepository, "updateById", async (_id, d) => ({
      id: "u2",
      ...d,
    }));
    assert.equal((await usersService.getUserById("u2", { id: "a1", role: Role.ADMIN })).id, "u2");
    assert.equal((await usersService.updateOwnProfile("u2", { name: "New" })).name, "New");
    assert.equal((await usersService.updateUser("u2", { role: Role.STAFF })).role, Role.STAFF);

    findMock.mock.restore();
    updMock.mock.restore();
  });

  it("UsersController delegates all 5 endpoints", async () => {
    const mocks = [
      mock.method(usersService, "updateOwnProfile", async () => ({ id: "u1" })),
      mock.method(usersService, "listUsers", async () => []),
      mock.method(usersService, "getUserById", async () => ({ id: "u1" })),
      mock.method(usersService, "updateUser", async () => ({ id: "u1" })),
    ];
    const res = createMockRes();
    const req = { user: { id: "u1", role: Role.ADMIN }, params: { id: "u1" }, body: {} };
    usersController.getMe(req, res);
    await usersController.updateMe(req, res, () => {});
    await usersController.listUsers(req, res, () => {});
    await usersController.getUserById(req, res, () => {});
    await usersController.updateUser(req, res, () => {});
    assert.equal(res.statusCode, 200);
    mocks.forEach((m) => m.mock.restore());
  });
});
