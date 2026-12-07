import { Router } from "express";
import { borrowingRouter } from "../modules/borrowing/borrowing.routes.js";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes.js";
import { categoriesRouter } from "../modules/equipment/categories.routes.js";
import { equipmentRouter } from "../modules/equipment/equipment.routes.js";
import { issuingRouter } from "../modules/issuing/issuing.routes.js";
import { returnsRouter } from "../modules/returns/returns.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";
import { healthRouter } from "./health.routes.js";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/categories", categoriesRouter);
apiRouter.use("/equipment", equipmentRouter);
apiRouter.use("/borrowing", borrowingRouter);
apiRouter.use("/issuing", issuingRouter);
apiRouter.use("/returns", returnsRouter);
apiRouter.use("/dashboard", dashboardRouter);
