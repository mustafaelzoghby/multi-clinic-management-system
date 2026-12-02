import express from "express";
import {
    upsertMedicalProfile,
    getMedicalProfile,
    getMyMedicalProfile,
} from "../controllers/patientMedicalProfileController.js";
import { authenticate, requireRole } from "../middleware/authRole.js";

const patientMedicalProfileRouter = express.Router();

patientMedicalProfileRouter.get(
    "/me",
    authenticate,
    requireRole("patient"),
    getMyMedicalProfile
);

patientMedicalProfileRouter.put(
    "/:patientId",
    authenticate,
    requireRole("doctor"),
    upsertMedicalProfile
);

patientMedicalProfileRouter.get(
    "/:patientId",
    authenticate,
    requireRole("doctor", "receptionist"),
    getMedicalProfile
);

export default patientMedicalProfileRouter;
