import VisitModel from "../models/VisitModel.js";
import EyeExaminationModel from "../models/EyeExaminationModel.js";
import PrescriptionModel from "../models/PrescriptionModel.js";
import FollowUpModel from "../models/FollowUpModel.js";
import patientModel from "../models/patientModel.js";
import doctorModel from "../models/doctorModel.js";
import branchModel from "../models/branchModel.js";
import { isBranchAllowed } from "../middleware/authRole.js";
import { sendError } from '../utils/httpError.js'

// doctor: own visits only; receptionist: visits of their own branches only
const canViewVisit = (user, visit) => {
    if (!user) return false;
    if (user.role === "doctor") return user.id === visit.doctorId.toString();
    if (user.role === "receptionist") return isBranchAllowed(user, visit.branchId);
    return true;
};

// addEyeExamination - doctor submits exam data for an open Visit
export const addEyeExamination = async (req, res) => {
    try {
        const { visitId } = req.params;

        const visit = await VisitModel.findById(visitId);
        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }

        if (visit.status !== "open") {
            return res.status(400).json({ success: false, message: "Cannot add examination to a closed visit" });
        }

        const currentDoctorId = req.user?.id || req.body?.docId;
        if (currentDoctorId && currentDoctorId.toString() !== visit.doctorId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Not the assigned doctor for this visit",
            });
        }

        const {
            visualAcuity,
            refraction,
            iop,
            pupilReaction,
            slitLampFindings,
            fundusFindings,
            octNotes,
            otherTests,
            clinicalImpression,
            recommendations,
        } = req.body;

        const newExam = new EyeExaminationModel({
            visitId: visit._id,
            patientId: visit.patientId,
            doctorId: visit.doctorId,
            visualAcuity,
            refraction,
            iop,
            pupilReaction,
            slitLampFindings,
            fundusFindings,
            octNotes,
            otherTests,
            clinicalImpression,
            recommendations,
        });

        await newExam.save();

        res.json({
            success: true,
            message: "Eye examination recorded successfully",
            examination: newExam,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// closeVisit - doctor closes the Visit and optionally updates summary/notes
export const closeVisit = async (req, res) => {
    try {
        const { visitId } = req.params;
        const { diagnosisSummary, doctorNotes } = req.body;

        const visit = await VisitModel.findById(visitId);
        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }

        const currentDoctorId = req.user?.id || req.body?.docId;
        if (currentDoctorId && currentDoctorId.toString() !== visit.doctorId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Not the assigned doctor for this visit",
            });
        }

        visit.status = "closed";
        if (diagnosisSummary !== undefined) visit.diagnosisSummary = diagnosisSummary;
        if (doctorNotes !== undefined) visit.doctorNotes = doctorNotes;

        await visit.save();

        res.json({
            success: true,
            message: "Visit closed successfully",
            visit,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getVisitDetails - returns Visit populated with EyeExamination, patient, doctor, branch
export const getVisitDetails = async (req, res) => {
    try {
        const { visitId } = req.params;

        const visit = await VisitModel.findById(visitId)
            .populate("patientId", "name email phone patientId dob gender")
            .populate("doctorId", "name speciality degree image")
            .populate("branchId", "name code address phone");

        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }
        if (!canViewVisit(req.user, { doctorId: visit.doctorId._id || visit.doctorId, branchId: visit.branchId._id || visit.branchId })) {
            return res.status(403).json({ success: false, message: "Access Denied" });
        }

        const examination = await EyeExaminationModel.findOne({ visitId: visit._id });

        res.json({
            success: true,
            visit,
            examination: examination || null,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// addPrescription - doctor adds a prescription to a Visit
export const addPrescription = async (req, res) => {
    try {
        const { visitId } = req.params;
        const { medications, spectacleRx, instructions, validUntil } = req.body;

        const visit = await VisitModel.findById(visitId);
        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }

        const currentDoctorId = req.user?.id || req.body?.docId;
        if (currentDoctorId && currentDoctorId.toString() !== visit.doctorId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Not the assigned doctor for this visit",
            });
        }

        const newPrescription = new PrescriptionModel({
            visitId: visit._id,
            patientId: visit.patientId,
            doctorId: visit.doctorId,
            medications: medications || [],
            spectacleRx: spectacleRx || {},
            instructions,
            validUntil,
        });

        await newPrescription.save();

        res.json({
            success: true,
            message: "Prescription added successfully",
            prescription: newPrescription,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getPrescriptionsForVisit - returns all prescriptions for a given visitId
export const getPrescriptionsForVisit = async (req, res) => {
    try {
        const { visitId } = req.params;

        const visit = await VisitModel.findById(visitId);
        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }

        if (req.user && req.user.role !== "patient" && !canViewVisit(req.user, visit)) {
            return res.status(403).json({ success: false, message: "Access Denied" });
        }

        // Verify patient access if role is patient
        if (req.user && req.user.role === "patient" && req.user.id !== visit.patientId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: You can only view your own prescriptions",
            });
        }

        const prescriptions = await PrescriptionModel.find({ visitId: visit._id })
            .populate("doctorId", "name speciality degree image")
            .populate("patientId", "name email phone patientId")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            prescriptions,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getPrescriptionDocument - everything needed to print one prescription (doctor, patient, branch, visit)
export const getPrescriptionDocument = async (req, res) => {
    try {
        const { prescriptionId } = req.params;
        if (!/^[a-f\d]{24}$/i.test(prescriptionId)) {
            return res.status(404).json({ success: false, message: "Prescription not found" });
        }

        const prescription = await PrescriptionModel.findById(prescriptionId)
            .populate("doctorId", "name speciality degree experience")
            .populate("patientId", "name patientId gender dob phone")
            .populate({ path: "visitId", select: "visitNo visitDate diagnosisSummary branchId", populate: { path: "branchId", select: "name code address phone email" } });

        if (!prescription || !prescription.visitId || !prescription.doctorId || !prescription.patientId) {
            return res.status(404).json({ success: false, message: "Prescription not found" });
        }

        const user = req.user;
        const doctorId = (prescription.doctorId._id || prescription.doctorId).toString();
        const patientId = (prescription.patientId._id || prescription.patientId).toString();
        const branch = prescription.visitId.branchId;
        const branchId = branch ? (branch._id || branch) : null;

        let allowed = false;
        if (user.role === "doctor") allowed = user.id === doctorId;
        else if (user.role === "patient") allowed = user.id === patientId;
        else if (user.role === "receptionist") allowed = !!branchId && isBranchAllowed(user, branchId);
        if (!allowed) {
            return res.status(403).json({ success: false, message: "Access Denied" });
        }

        const visit = prescription.visitId;
        res.json({
            success: true,
            document: {
                _id: prescription._id,
                prescriptionDate: prescription.prescriptionDate || prescription.createdAt,
                validUntil: prescription.validUntil,
                medications: prescription.medications || [],
                spectacleRx: prescription.spectacleRx || {},
                instructions: prescription.instructions || "",
                doctor: {
                    name: prescription.doctorId.name,
                    speciality: prescription.doctorId.speciality,
                    degree: prescription.doctorId.degree,
                    experience: prescription.doctorId.experience,
                },
                patient: {
                    name: prescription.patientId.name,
                    patientId: prescription.patientId.patientId,
                    gender: prescription.patientId.gender,
                    dob: prescription.patientId.dob,
                    phone: prescription.patientId.phone,
                },
                visit: {
                    visitNo: visit.visitNo,
                    visitDate: visit.visitDate,
                    diagnosisSummary: visit.diagnosisSummary || "",
                },
                branch: branch
                    ? { name: branch.name, code: branch.code, address: branch.address, phone: branch.phone, email: branch.email }
                    : null,
            },
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// addFollowUp - doctor creates a FollowUp linked to a Visit
export const addFollowUp = async (req, res) => {
    try {
        const { visitId } = req.params;
        const { dueDate, reason, priority, notes } = req.body;

        if (!dueDate) {
            return res.status(400).json({ success: false, message: "dueDate is required" });
        }

        const visit = await VisitModel.findById(visitId);
        if (!visit) {
            return res.status(404).json({ success: false, message: "Visit not found" });
        }

        const currentDoctorId = req.user?.id || req.body?.docId;
        if (currentDoctorId && currentDoctorId.toString() !== visit.doctorId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: Not the assigned doctor for this visit",
            });
        }

        const newFollowUp = new FollowUpModel({
            patientId: visit.patientId,
            doctorId: visit.doctorId,
            branchId: visit.branchId,
            sourceVisitId: visit._id,
            dueDate,
            reason,
            priority: priority || "normal",
            notes,
        });

        await newFollowUp.save();

        res.json({
            success: true,
            message: "Follow-up scheduled successfully",
            followUp: newFollowUp,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMyFollowUps - patient views their own follow-ups
export const getMyFollowUps = async (req, res) => {
    try {
        const patientId = req.user.id;

        const followUps = await FollowUpModel.find({ patientId })
            .populate("doctorId", "name speciality degree image")
            .populate("branchId", "name code address phone")
            .populate("sourceVisitId", "visitNo visitDate status")
            .sort({ dueDate: 1 });

        res.json({
            success: true,
            followUps,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getFollowUpsForBranch - receptionist views follow-ups for branches in their branchIds
export const getFollowUpsForBranch = async (req, res) => {
    try {
        const userBranchIds = req.user.branchIds || [];
        const { status } = req.query;

        const filter = { branchId: { $in: userBranchIds } };
        if (status) {
            filter.status = status;
        }

        const followUps = await FollowUpModel.find(filter)
            .populate("patientId", "name email phone patientId")
            .populate("doctorId", "name speciality degree image")
            .populate("branchId", "name code address phone")
            .populate("sourceVisitId", "visitNo visitDate status")
            .sort({ dueDate: 1 });

        res.json({
            success: true,
            followUps,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMyPrescriptions - patient views all their own prescriptions across all visits
export const getMyPrescriptions = async (req, res) => {
    try {
        const patientId = req.user.id;

        const prescriptions = await PrescriptionModel.find({ patientId })
            .populate("visitId", "visitNo visitDate")
            .populate("doctorId", "name speciality")
            .sort({ prescriptionDate: -1 });

        res.json({
            success: true,
            prescriptions,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMyOpenVisits - doctor views their own open visits
export const getMyOpenVisits = async (req, res) => {
    try {
        const doctorId = req.user?.id || req.body?.docId;

        const visits = await VisitModel.find({ doctorId, status: "open" })
            .populate("patientId", "name phone patientId")
            .populate("branchId", "name")
            .sort({ visitDate: 1 });

        res.json({
            success: true,
            visits,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};
