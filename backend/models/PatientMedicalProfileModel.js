import mongoose from "mongoose";

const patientMedicalProfileSchema = new mongoose.Schema(
    {
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "patient",
            required: true,
            unique: true,
        },
        bloodGroup: { type: String },
        allergies: { type: [String], default: [] },
        currentMedications: { type: [String], default: [] },
        chronicConditions: { type: [String], default: [] },
        previousEyeSurgery: { type: [String], default: [] },
        familyEyeHistory: { type: String },
        emergencyContact: {
            name: { type: String },
            phone: { type: String },
        },
        generalNotes: { type: String },
    },
    { timestamps: true }
);

const PatientMedicalProfileModel =
    mongoose.models.patientMedicalProfile ||
    mongoose.model("patientMedicalProfile", patientMedicalProfileSchema);

export default PatientMedicalProfileModel;
