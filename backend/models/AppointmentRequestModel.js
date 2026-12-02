import mongoose from "mongoose";

const appointmentRequestSchema = new mongoose.Schema(
    {
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "patient", required: true },
        branchId: { type: mongoose.Schema.Types.ObjectId, ref: "branch", required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        preferredDate: { type: Date, required: true },
        preferredTime: { type: String, required: true },
        reason: { type: String },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "staff" },
        reviewedAt: { type: Date },
        rejectionReason: { type: String },
    },
    { timestamps: true }
);

// indexes for the most common lookups
appointmentRequestSchema.index({ patientId: 1, createdAt: -1 });
appointmentRequestSchema.index({ branchId: 1, status: 1 });
appointmentRequestSchema.index({ doctorId: 1, status: 1 });

const appointmentRequestModel =
    mongoose.models.appointmentRequest ||
    mongoose.model("appointmentRequest", appointmentRequestSchema);

export default appointmentRequestModel;
