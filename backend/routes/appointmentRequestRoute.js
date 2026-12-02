import express from "express";
import {
    createAppointmentRequest,
    getMyAppointmentRequests,
    getPendingRequestsForBranch,
    reviewAppointmentRequest,
    checkInAppointment,
    getConfirmedAppointmentsForBranch,
    getPendingPayments,
    reviewPayment,
} from "../controllers/appointmentRequestController.js";
import { authenticate, requireRole } from "../middleware/authRole.js";

const appointmentRequestRouter = express.Router();

appointmentRequestRouter.post(
    "/create",
    authenticate,
    requireRole("patient"),
    createAppointmentRequest
);

appointmentRequestRouter.get(
    "/my-requests",
    authenticate,
    requireRole("patient"),
    getMyAppointmentRequests
);

appointmentRequestRouter.get(
    "/pending",
    authenticate,
    requireRole("receptionist"),
    getPendingRequestsForBranch
);

// Specific named routes MUST come before parameterized /:id routes
appointmentRequestRouter.get("/payments/pending", authenticate, requireRole("receptionist"), getPendingPayments);
appointmentRequestRouter.patch("/payments/:appointmentId/review", authenticate, requireRole("receptionist"), reviewPayment);

appointmentRequestRouter.get(
    "/appointments/confirmed",
    authenticate,
    requireRole("receptionist"),
    getConfirmedAppointmentsForBranch
);

appointmentRequestRouter.patch(
    "/:id/review",
    authenticate,
    requireRole("receptionist"),
    reviewAppointmentRequest
);

appointmentRequestRouter.patch(
    "/:appointmentId/check-in",
    authenticate,
    requireRole("receptionist"),
    checkInAppointment
);

export default appointmentRequestRouter;

