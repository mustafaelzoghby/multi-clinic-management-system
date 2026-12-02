import mongoose from "mongoose";

const visitSchema = new mongoose.Schema(
    {
        visitNo: { type: String, required: true, unique: true },
        patientId: { type: mongoose.Schema.Types.ObjectId, ref: "patient", required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        branchId: { type: mongoose.Schema.Types.ObjectId, ref: "branch", required: true },
        appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "appointment", required: true },
        visitDate: { type: Date, default: Date.now },
        chiefComplaint: { type: String },
        diagnosisSummary: { type: String },
        doctorNotes: { type: String },
        status: {
            type: String,
            enum: ["open", "closed"],
            default: "open",
        },
    },
    { timestamps: true }
);

visitSchema.pre("validate", async function (next) {
    if (this.isNew && !this.visitNo) {
        try {
            const year = new Date().getFullYear();
            const prefix = `V-${year}-`;
            const lastVisit = await this.constructor
                .findOne({ visitNo: new RegExp(`^${prefix}`) })
                .sort({ visitNo: -1 });

            let count = 1;
            if (lastVisit && lastVisit.visitNo) {
                const parts = lastVisit.visitNo.split("-");
                const lastNum = parseInt(parts[parts.length - 1], 10);
                if (!isNaN(lastNum)) {
                    count = lastNum + 1;
                }
            }
            this.visitNo = `${prefix}${String(count).padStart(5, "0")}`;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

// indexes for the most common lookups
visitSchema.index({ patientId: 1, visitDate: -1 });
visitSchema.index({ doctorId: 1, status: 1 });
visitSchema.index({ branchId: 1, status: 1 });
visitSchema.index({ appointmentId: 1 });

const VisitModel =
    mongoose.models.visit || mongoose.model("visit", visitSchema);

export default VisitModel;
