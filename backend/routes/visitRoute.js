import express from "express";
import {
    addEyeExamination,
    closeVisit,
    getVisitDetails,
    addPrescription,
    getPrescriptionsForVisit,
    addFollowUp,
    getMyFollowUps,
    getFollowUpsForBranch,
    getMyPrescriptions,
    getMyOpenVisits,
    getPrescriptionDocument,
} from "../controllers/visitController.js";
import { authenticate, requireRole } from "../middleware/authRole.js";

const visitRouter = express.Router();

// Specific routes MUST be defined before parameterized /:visitId routes
visitRouter.get(
    "/doctor/open",
    authenticate,
    requireRole("doctor"),
    getMyOpenVisits
);

visitRouter.get(
    "/followups/mine",
    authenticate,
    requireRole("patient"),
    getMyFollowUps
);

visitRouter.get(
    "/followups/branch",
    authenticate,
    requireRole("receptionist"),
    getFollowUpsForBranch
);

visitRouter.get(
    "/prescriptions/mine",
    authenticate,
    requireRole("patient"),
    getMyPrescriptions
);

visitRouter.get(
    "/prescription/:prescriptionId/document",
    authenticate,
    requireRole("doctor", "receptionist", "patient"),
    getPrescriptionDocument
);

visitRouter.post(
    "/:visitId/exam",
    authenticate,
    requireRole("doctor"),
    addEyeExamination
);

visitRouter.patch(
    "/:visitId/close",
    authenticate,
    requireRole("doctor"),
    closeVisit
);

visitRouter.post(
    "/:visitId/prescription",
    authenticate,
    requireRole("doctor"),
    addPrescription
);

visitRouter.get(
    "/:visitId/prescriptions",
    authenticate,
    requireRole("doctor", "receptionist", "patient"),
    getPrescriptionsForVisit
);

visitRouter.post(
    "/:visitId/followup",
    authenticate,
    requireRole("doctor"),
    addFollowUp
);

visitRouter.get(
    "/:visitId",
    authenticate,
    requireRole("doctor", "receptionist"),
    getVisitDetails
);

export default visitRouter;
