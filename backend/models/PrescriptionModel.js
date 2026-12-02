import mongoose from "mongoose";

const medicationSchema = new mongoose.Schema(
    {
        name: { type: String },
        dose: { type: String },
        frequency: { type: String },
        duration: { type: String },
    },
    { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
    {
        visitId: { type: mongoose.Schema.Types.ObjectId, ref: "visit", required: true },
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "patient", required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        prescriptionDate: { type: Date, default: Date.now },
        medications: [medicationSchema],
        spectacleRx: {
            OD: {
                sphere: { type: Number },
                cylinder: { type: Number },
                axis: { type: Number },
            },
            OS: {
                sphere: { type: Number },
                cylinder: { type: Number },
                axis: { type: Number },
            },
        },
        instructions: { type: String },
        validUntil: { type: Date },
    },
    { timestamps: true }
);

// indexes for the most common lookups
prescriptionSchema.index({ visitId: 1 });
prescriptionSchema.index({ patientId: 1, prescriptionDate: -1 });

const PrescriptionModel =
    mongoose.models.prescription ||
    mongoose.model("prescription", prescriptionSchema);

export default PrescriptionModel;
