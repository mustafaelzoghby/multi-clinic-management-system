import mongoose from "mongoose";

const eyeExaminationSchema = new mongoose.Schema(
    {
        visitId: { type: mongoose.Schema.Types.ObjectId, ref: "visit", required: true },
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "patient", required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        examDate: { type: Date, default: Date.now },
        visualAcuity: {
            OD: { type: String },
            OS: { type: String },
        },
        refraction: {
            OD: {
                sphere: { type: Number },
                cylinder: { type: Number },
                axis: { type: Number },
                add: { type: Number },
            },
            OS: {
                sphere: { type: Number },
                cylinder: { type: Number },
                axis: { type: Number },
                add: { type: Number },
            },
        },
        iop: {
            OD: { type: Number },
            OS: { type: Number },
        },
        pupilReaction: { type: String },
        slitLampFindings: { type: String },
        fundusFindings: { type: String },
        octNotes: { type: String },
        otherTests: { type: String },
        clinicalImpression: { type: String },
        recommendations: { type: String },
    },
    { timestamps: true }
);

// indexes for the most common lookups
eyeExaminationSchema.index({ visitId: 1 });
eyeExaminationSchema.index({ patientId: 1 });

const EyeExaminationModel =
    mongoose.models.eyeExamination ||
    mongoose.model("eyeExamination", eyeExaminationSchema);

export default EyeExaminationModel;
