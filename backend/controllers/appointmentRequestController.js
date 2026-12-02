import appointmentRequestModel from "../models/AppointmentRequestModel.js";
import doctorModel from "../models/doctorModel.js";
import branchModel from "../models/branchModel.js";
import patientModel from "../models/patientModel.js";
import appointmentModel from "../models/appointmentModel.js";
import BookedSlotModel from "../models/BookedSlotModel.js";
import VisitModel from "../models/VisitModel.js";
import { sendError } from '../utils/httpError.js'
import { getClinicCurrency } from '../utils/clinicSettings.js'

// createAppointmentRequest - patient submits a request
export const createAppointmentRequest = async (req, res) => {
    try {
        const patientId = req.user.id;
        const { branchId, preferredDate, preferredTime, reason } = req.body;

        if (!branchId || !preferredDate || !preferredTime) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        // use the doctor the patient chose; if none was sent and the clinic has exactly one doctor, use that one
        let doctor;
        if (req.body.doctorId !== undefined) {
            if (typeof req.body.doctorId !== "string") {
                return res.status(400).json({ success: false, message: "Invalid doctorId" });
            }
            doctor = await doctorModel.findById(req.body.doctorId);
            if (!doctor || doctor.hidden) {
                return res.status(404).json({ success: false, message: "Doctor not found" });
            }
        } else {
            const doctors = await doctorModel.find({ hidden: { $ne: true } }).select("_id").limit(2);
            if (doctors.length === 0) {
                return res.status(404).json({ success: false, message: "No doctor found in system" });
            }
            if (doctors.length > 1) {
                return res.status(400).json({ success: false, message: "doctorId is required when the clinic has more than one doctor" });
            }
            doctor = doctors[0];
        }

        const newRequest = new appointmentRequestModel({
            patientId,
            branchId,
            doctorId: doctor._id,
            preferredDate,
            preferredTime,
            reason,
        });

        await newRequest.save();

        res.json({ success: true, message: "Appointment request created successfully", request: newRequest });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMyAppointmentRequests - patient views their own requests
export const getMyAppointmentRequests = async (req, res) => {
    try {
        const patientId = req.user.id;

        const requests = await appointmentRequestModel
            .find({ patientId })
            .populate("branchId", "name code address phone")
            .populate("doctorId", "name speciality image")
            .sort({ createdAt: -1 });

        res.json({ success: true, requests });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getPendingRequestsForBranch - receptionist views pending requests for their branches
export const getPendingRequestsForBranch = async (req, res) => {
    try {
        const userBranchIds = req.user.branchIds || [];

        const requests = await appointmentRequestModel
            .find({
                status: "pending",
                branchId: { $in: userBranchIds },
            })
            .populate("patientId", "name email phone patientId")
            .populate("branchId", "name code address phone")
            .populate("doctorId", "name speciality image")
            .sort({ createdAt: -1 });

        res.json({ success: true, requests });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// reviewAppointmentRequest - receptionist approves or rejects a request
export const reviewAppointmentRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status. Must be 'approved' or 'rejected'" });
        }

        const request = await appointmentRequestModel.findById(id);
        if (!request) {
            return res.status(404).json({ success: false, message: "Appointment request not found" });
        }

        if (request.status !== "pending") {
            return res.status(400).json({ success: false, message: "Request has already been reviewed" });
        }

        // Verify branch access for receptionist
        const userBranchIds = (req.user.branchIds || []).map((bId) => bId.toString());
        if (req.user.role !== "admin" && !userBranchIds.includes(request.branchId.toString())) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Not authorized for this branch",
            });
        }

        if (status === "approved") {
            // Store d_m_y (1-based month), the same format direct bookings use,
            // so display formatting and slot-booking keys stay consistent
            const pd = request.preferredDate instanceof Date
                ? request.preferredDate
                : new Date(request.preferredDate);
            const formattedSlotDate = isNaN(pd.getTime())
                ? String(request.preferredDate).split("T")[0]
                : `${pd.getUTCDate()}_${pd.getUTCMonth() + 1}_${pd.getUTCFullYear()}`;

            // the doctor must be free at that date and time
            const slotTaken = await BookedSlotModel.findOne({
                doctorId: request.doctorId,
                slotDate: formattedSlotDate,
                slotTime: request.preferredTime,
                isBlocked: true,
            });
            if (slotTaken) {
                return res.status(409).json({ success: false, message: "This doctor already has an appointment at that time" });
            }

            // claim the request atomically so two receptionists cannot approve it twice
            const claimed = await appointmentRequestModel.findOneAndUpdate(
                { _id: id, status: "pending" },
                { status: "approved", reviewedBy: req.user.id, reviewedAt: new Date() },
                { new: true }
            );
            if (!claimed) {
                return res.status(400).json({ success: false, message: "Request has already been reviewed" });
            }

            // Fetch patient and doctor details to populate appointment document
            const userData = await patientModel.findById(request.patientId).select("-password");
            const docData = await doctorModel.findById(request.doctorId).select("-password");

            // Create Appointment document, freezing the currency it was booked in
            const bookedCurrency = (docData && docData.currency) || await getClinicCurrency()
            const newAppointment = new appointmentModel({
                userId: request.patientId.toString(),
                docId: request.doctorId.toString(),
                branchId: request.branchId ? request.branchId.toString() : undefined,
                slotDate: formattedSlotDate,
                slotTime: request.preferredTime,
                userData: userData || {},
                docData: docData || {},
                amount: docData ? docData.fees : 0,
                currency: bookedCurrency,
                date: Date.now(),
            });
            await newAppointment.save();

            // Create BookedSlot document (a unique index on doctor + date + time backs the check above)
            const newBookedSlot = new BookedSlotModel({
                doctorId: request.doctorId,
                branchId: request.branchId,
                slotDate: formattedSlotDate,
                slotTime: request.preferredTime,
                appointmentId: newAppointment._id,
                isBlocked: true,
            });
            try {
                await newBookedSlot.save();
            } catch (slotError) {
                // lost a race for the same slot: undo and report a conflict
                await appointmentModel.findByIdAndDelete(newAppointment._id);
                await appointmentRequestModel.findByIdAndUpdate(id, { status: "pending", $unset: { reviewedBy: 1, reviewedAt: 1 } });
                if (slotError && slotError.code === 11000) {
                    return res.status(409).json({ success: false, message: "This doctor already has an appointment at that time" });
                }
                throw slotError;
            }

            return res.json({
                success: true,
                message: "Appointment request approved and appointment created",
                request: claimed,
                appointment: newAppointment,
            });
        } else if (status === "rejected") {
            request.status = "rejected";
            request.reviewedBy = req.user.id;
            request.reviewedAt = new Date();
            if (rejectionReason) {
                request.rejectionReason = rejectionReason;
            }
            await request.save();

            return res.json({
                success: true,
                message: "Appointment request rejected",
                request,
            });
        }
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// checkInAppointment - receptionist checks in a patient for an approved appointment
export const checkInAppointment = async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { chiefComplaint } = req.body;

        const appointment = await appointmentModel.findById(appointmentId);
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found" });
        }

        // Find associated bookedSlot to verify branchId
        const bookedSlot = await BookedSlotModel.findOne({ appointmentId: appointment._id });
        const branchId = bookedSlot ? bookedSlot.branchId : req.body.branchId;

        if (!branchId) {
            return res.status(400).json({ success: false, message: "Branch reference not found for this appointment" });
        }

        // Verify receptionist branch access
        const userBranchIds = (req.user.branchIds || []).map((bId) => bId.toString());
        if (req.user.role !== "admin" && !userBranchIds.includes(branchId.toString())) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Receptionist not assigned to this branch",
            });
        }

        // Check if visit already exists
        const existingVisit = await VisitModel.findOne({ appointmentId: appointment._id });
        if (existingVisit) {
            return res.status(400).json({
                success: false,
                message: "Appointment already checked in",
                visit: existingVisit,
            });
        }

        // Create new visit record
        const newVisit = new VisitModel({
            patientId: appointment.userId,
            doctorId: appointment.docId,
            branchId: branchId,
            appointmentId: appointment._id,
            visitDate: new Date(),
            chiefComplaint: chiefComplaint || "",
            status: "open",
        });

        await newVisit.save();

        res.json({
            success: true,
            message: "Patient checked in successfully",
            visit: newVisit,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getConfirmedAppointmentsForBranch - receptionist views confirmed, not-yet-checked-in appointments
export const getConfirmedAppointmentsForBranch = async (req, res) => {
    try {
        const userBranchIds = (req.user.branchIds || []).map((bId) => bId.toString());

        // Find all non-cancelled, non-completed appointments for this branch
        const appointments = await appointmentModel.find({
            branchId: { $in: userBranchIds },
            cancelled: false,
            isCompleted: false,
        }).sort({ slotDate: 1, slotTime: 1 });

        if (appointments.length === 0) {
            return res.json({ success: true, appointments: [] });
        }

        // Find which appointments already have a Visit (already checked in)
        const appointmentIds = appointments.map((a) => a._id);
        const existingVisits = await VisitModel.find({
            appointmentId: { $in: appointmentIds },
        }).select("appointmentId");

        const checkedInIds = new Set(
            existingVisits.map((v) => v.appointmentId.toString())
        );

        // Filter out already-checked-in appointments and enrich with fresh patient/doctor data
        const results = [];
        for (const appt of appointments) {
            if (checkedInIds.has(appt._id.toString())) continue;

            const patient = await patientModel.findById(appt.userId).select("name phone patientId");
            const doctor = await doctorModel.findById(appt.docId).select("name speciality");

            results.push({
                _id: appt._id,
                branchId: appt.branchId,
                slotDate: appt.slotDate,
                slotTime: appt.slotTime,
                amount: appt.amount,
                payment: appt.payment,
                date: appt.date,
                patient: patient || null,
                doctor: doctor || null,
            });
        }

        res.json({ success: true, appointments: results });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// receptionist: payment claims waiting for confirmation (own branches, plus direct bookings with no branch)
export const getPendingPayments = async (req, res) => {
    try {
        const userBranchIds = (req.user.branchIds || []).map((b) => b.toString());
        const appointments = await appointmentModel.find({
            "paymentClaim.status": "pending",
            cancelled: false,
            $or: [{ branchId: { $in: userBranchIds } }, { branchId: { $exists: false } }, { branchId: null }],
        }).sort({ "paymentClaim.at": 1 });
        res.json({ success: true, appointments });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// receptionist: confirm (marks the appointment paid) or reject a payment claim
export const reviewPayment = async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { status } = req.body;
        if (!["confirmed", "rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status. Must be 'confirmed' or 'rejected'" });
        }
        const appointment = await appointmentModel.findById(appointmentId);
        if (!appointment || !appointment.paymentClaim) {
            return res.status(404).json({ success: false, message: "Payment claim not found" });
        }
        if (appointment.branchId) {
            const userBranchIds = (req.user.branchIds || []).map((b) => b.toString());
            if (req.user.role !== "admin" && !userBranchIds.includes(appointment.branchId.toString())) {
                return res.status(403).json({ success: false, message: "Access Denied: Not authorized for this branch" });
            }
        }
        if (appointment.paymentClaim.status !== "pending") {
            return res.status(400).json({ success: false, message: "Payment was already reviewed" });
        }
        appointment.paymentClaim = { ...appointment.paymentClaim, status, reviewedAt: Date.now(), reviewedBy: String(req.user.id) };
        appointment.markModified("paymentClaim");
        if (status === "confirmed") appointment.payment = true;
        await appointment.save();
        res.json({ success: true, message: status === "confirmed" ? "Payment confirmed" : "Payment rejected" });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};
