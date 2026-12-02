import express from "express";
import { getPublicSettings, updateSettings, updatePaymentMethods } from "../controllers/settingsController.js";
import { authenticate, requireRole } from "../middleware/authRole.js";

const settingsRouter = express.Router();

settingsRouter.get("/public", getPublicSettings);
settingsRouter.put("/", authenticate, requireRole("admin"), updateSettings);

settingsRouter.put("/payment-methods", authenticate, requireRole("admin"), updatePaymentMethods);

export default settingsRouter;
