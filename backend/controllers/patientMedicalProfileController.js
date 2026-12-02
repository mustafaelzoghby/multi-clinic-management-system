import PatientMedicalProfileModel from "../models/PatientMedicalProfileModel.js";
import VisitModel from "../models/VisitModel.js";
import appointmentRequestModel from "../models/AppointmentRequestModel.js";
import { sendError } from '../utils/httpError.js'

// A doctor may access patients they have a visit or request with.
// A receptionist may access patients with a visit or request in one of their branches.
const canAccessPatient = async (user, patientId) => {
    if (!user) return false;
    if (user.role === "doctor") {
        const visit = await VisitModel.exists({ patientId, doctorId: user.id });
        if (visit) return true;
        return !!(await appointmentRequestModel.exists({ patientId, doctorId: user.id }));
    }
    if (user.role === "receptionist") {
        const branchIds = user.branchIds || [];
        if (branchIds.length === 0) return false;
        const visit = await VisitModel.exists({ patientId, branchId: { $in: branchIds } });
        if (visit) return true;
        return !!(await appointmentRequestModel.exists({ patientId, branchId: { $in: branchIds } }));
    }
    return false;
};

// upsertMedicalProfile - creates or updates a patient's medical profile (doctor only)
export const upsertMedicalProfile = async (req, res) => {
    try {
        const { patientId } = req.params;
        if (!(await canAccessPatient(req.user, patientId))) {
            return res.status(403).json({ success: false, message: "Access Denied: this patient is not assigned to you" });
        }
        const {
            bloodGroup,
            allergies,
            currentMedications,
            chronicConditions,
            previousEyeSurgery,
            familyEyeHistory,
            emergencyContact,
            generalNotes,
        } = req.body;

        const updateData = {};
        if (bloodGroup !== undefined) updateData.bloodGroup = bloodGroup;
        if (allergies !== undefined) updateData.allergies = allergies;
        if (currentMedications !== undefined) updateData.currentMedications = currentMedications;
        if (chronicConditions !== undefined) updateData.chronicConditions = chronicConditions;
        if (previousEyeSurgery !== undefined) updateData.previousEyeSurgery = previousEyeSurgery;
        if (familyEyeHistory !== undefined) updateData.familyEyeHistory = familyEyeHistory;
        if (emergencyContact !== undefined) updateData.emergencyContact = emergencyContact;
        if (generalNotes !== undefined) updateData.generalNotes = generalNotes;

        const profile = await PatientMedicalProfileModel.findOneAndUpdate(
            { patientId },
            { $set: updateData },
            { new: true, upsert: true, runValidators: true }
        );

        res.json({
            success: true,
            message: "Medical profile updated successfully",
            profile,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMedicalProfile - retrieves medical profile for a patientId (doctor or receptionist)
export const getMedicalProfile = async (req, res) => {
    try {
        const { patientId } = req.params;
        if (!(await canAccessPatient(req.user, patientId))) {
            return res.status(403).json({ success: false, message: "Access Denied: this patient is not assigned to you" });
        }

        const profile = await PatientMedicalProfileModel.findOne({ patientId }).populate(
            "patientId",
            "name email phone patientId dob gender"
        );

        if (!profile) {
            return res.status(404).json({ success: false, message: "Medical profile not found" });
        }

        res.json({ success: true, profile });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// getMyMedicalProfile - patient views their own medical profile (patient only)
export const getMyMedicalProfile = async (req, res) => {
    try {
        const patientId = req.user.id;

        const profile = await PatientMedicalProfileModel.findOne({ patientId });

        res.json({
            success: true,
            profile: profile || null,
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};
