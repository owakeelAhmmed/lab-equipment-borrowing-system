import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { equipmentController } from "../../dist/modules/equipment/equipment.controller.js";
import { equipmentRepository } from "../../dist/modules/equipment/equipment.repository.js";
import { equipmentService } from "../../dist/modules/equipment/equipment.service.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    locals: {},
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

describe("Equipment Module Unit Tests", () => {
  it("category service methods handle success and 404/409 errors", async () => {
    const listMock = mock.method(
      equipmentRepository,
      "findAllCategories",
      async () => [{ id: "c1" }],
    );
    assert.equal((await equipmentService.listCategories()).length, 1);
    listMock.mock.restore();

    const createCatMock = mock.method(
      equipmentRepository,
      "createCategory",
      async (d) => ({ id: "c1", ...d }),
    );
    assert.equal((await equipmentService.createCategory({ name: "Optics" })).id, "c1");
    createCatMock.mock.restore();

    const listEqMock = mock.method(
      equipmentRepository,
      "findAllEquipment",
      async () => ({ items: [{ id: "e1" }], total: 1 }),
    );
    const listed = await equipmentService.listEquipment({ page: 1, limit: 10 });
    assert.equal(listed.pagination.total, 1);
    listEqMock.mock.restore();

    const findMock = mock.method(
      equipmentRepository,
      "findCategoryById",
      async () => null,
    );
    await assert.rejects(() => equipmentService.getCategoryById("c1"), {
      statusCode: 404,
    });
    await assert.rejects(() => equipmentService.updateCategory("c1", {}), {
      statusCode: 404,
    });
    await assert.rejects(() => equipmentService.deleteCategory("c1"), {
      statusCode: 404,
    });

    findMock.mock.mockImplementation(async () => ({
      id: "c1",
      _count: { equipment: 2 },
    }));
    await assert.rejects(() => equipmentService.deleteCategory("c1"), {
      statusCode: 409,
      code: "CATEGORY_IN_USE",
    });

    findMock.mock.mockImplementation(async () => ({
      id: "c1",
      _count: { equipment: 0 },
    }));
    const updMock = mock.method(
      equipmentRepository,
      "updateCategory",
      async () => ({ id: "c1", name: "New" }),
    );
    const delMock = mock.method(
      equipmentRepository,
      "deleteCategory",
      async () => ({ id: "c1" }),
    );
    assert.equal((await equipmentService.updateCategory("c1", { name: "New" })).name, "New");
    assert.equal((await equipmentService.deleteCategory("c1")).id, "c1");

    findMock.mock.restore();
    updMock.mock.restore();
    delMock.mock.restore();
  });

  it("equipment service methods handle CRUD, validation, and 404/409 errors", async () => {
    await assert.rejects(
      () =>
        equipmentService.createEquipment({
          name: "Scope",
          code: "SC-1",
          categoryId: "c1",
          totalQuantity: 2,
          availableQuantity: 5,
        }),
      { statusCode: 400, code: "INVALID_QUANTITY" },
    );

    const catMock = mock.method(
      equipmentRepository,
      "findCategoryById",
      async () => null,
    );
    await assert.rejects(
      () =>
        equipmentService.createEquipment({
          name: "Scope",
          code: "SC-1",
          categoryId: "c1",
          totalQuantity: 2,
        }),
      { statusCode: 404, code: "CATEGORY_NOT_FOUND" },
    );

    catMock.mock.mockImplementation(async () => ({ id: "c1" }));
    const createMock = mock.method(
      equipmentRepository,
      "createEquipment",
      async (d) => ({ id: "e1", ...d }),
    );
    const created = await equipmentService.createEquipment({
      name: "Scope",
      code: "SC-1",
      categoryId: "c1",
      totalQuantity: 2,
    });
    assert.equal(created.availableQuantity, 2);
    catMock.mock.restore();
    createMock.mock.restore();

    const findEqMock = mock.method(
      equipmentRepository,
      "findEquipmentById",
      async () => null,
    );
    await assert.rejects(() => equipmentService.getEquipmentById("e1"), {
      statusCode: 404,
    });
    await assert.rejects(() => equipmentService.updateEquipment("e1", {}), {
      statusCode: 404,
    });
    await assert.rejects(() => equipmentService.deleteEquipment("e1"), {
      statusCode: 404,
    });

    findEqMock.mock.mockImplementation(async () => ({
      id: "e1",
      totalQuantity: 3,
      availableQuantity: 3,
      _count: { borrowRequests: 1 },
    }));
    await assert.rejects(
      () => equipmentService.updateEquipment("e1", { availableQuantity: 5 }),
      { statusCode: 400, code: "INVALID_QUANTITY" },
    );
    await assert.rejects(() => equipmentService.deleteEquipment("e1"), {
      statusCode: 409,
      code: "EQUIPMENT_IN_USE",
    });

    findEqMock.mock.mockImplementation(async () => ({
      id: "e1",
      totalQuantity: 3,
      availableQuantity: 3,
      _count: { borrowRequests: 0 },
    }));
    const updEqMock = mock.method(
      equipmentRepository,
      "updateEquipment",
      async () => ({ id: "e1", location: "Lab A" }),
    );
    const delEqMock = mock.method(
      equipmentRepository,
      "deleteEquipment",
      async () => ({ id: "e1" }),
    );
    assert.equal((await equipmentService.updateEquipment("e1", { location: "Lab A" })).location, "Lab A");
    assert.equal((await equipmentService.deleteEquipment("e1")).id, "e1");

    findEqMock.mock.restore();
    updEqMock.mock.restore();
    delEqMock.mock.restore();
  });

  it("EquipmentController delegates all category and equipment endpoints", async () => {
    const mocks = [
      mock.method(equipmentService, "listCategories", async () => []),
      mock.method(equipmentService, "getCategoryById", async () => ({ id: "c1" })),
      mock.method(equipmentService, "createCategory", async () => ({ id: "c1" })),
      mock.method(equipmentService, "updateCategory", async () => ({ id: "c1" })),
      mock.method(equipmentService, "deleteCategory", async () => ({ id: "c1" })),
      mock.method(equipmentService, "listEquipment", async () => ({ items: [] })),
      mock.method(equipmentService, "getEquipmentById", async () => ({ id: "e1" })),
      mock.method(equipmentService, "createEquipment", async () => ({ id: "e1" })),
      mock.method(equipmentService, "updateEquipment", async () => ({ id: "e1" })),
      mock.method(equipmentService, "deleteEquipment", async () => ({ id: "e1" })),
    ];

    const res = createMockRes();
    res.locals.validatedQuery = { page: 1, limit: 20 };
    const req = { params: { id: "1" }, body: {} };

    await equipmentController.listCategories(req, res, () => {});
    await equipmentController.getCategoryById(req, res, () => {});
    await equipmentController.createCategory(req, res, () => {});
    await equipmentController.updateCategory(req, res, () => {});
    await equipmentController.deleteCategory(req, res, () => {});
    await equipmentController.listEquipment(req, res, () => {});
    await equipmentController.getEquipmentById(req, res, () => {});
    await equipmentController.createEquipment(req, res, () => {});
    await equipmentController.updateEquipment(req, res, () => {});
    await equipmentController.deleteEquipment(req, res, () => {});
    assert.equal(res.statusCode, 200);

    mocks.forEach((m) => m.mock.restore());
  });
});
