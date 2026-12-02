import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema(
    {
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "patient", required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        branchId: { type: mongoose.Schema.Types.ObjectId, ref: "branch", required: true },
        sourceVisitId: { type: mongoose.Schema.Types.ObjectId, ref: "visit", required: true },
        dueDate: { type: Date, required: true },
        reason: { type: String },
        priority: {
            type: String,
            enum: ["low", "normal", "high"],
            default: "normal",
        },
        status: {
            type: String,
            enum: ["pending", "scheduled", "completed", "cancelled"],
            default: "pending",
        },
        linkedAppointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "appointment" },
        notes: { type: String },
    },
    { timestamps: true }
);

// indexes for the most common lookups
followUpSchema.index({ patientId: 1, dueDate: 1 });
followUpSchema.index({ doctorId: 1, status: 1 });

const FollowUpModel =
    mongoose.models.followUp || mongoose.model("followUp", followUpSchema);

export default FollowUpModel;
