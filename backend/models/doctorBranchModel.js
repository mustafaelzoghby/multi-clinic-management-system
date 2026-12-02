import mongoose from "mongoose";

const workingHoursSchema = new mongoose.Schema({
    day: { type: String, required: true },
    open: { type: String, required: true },
    close: { type: String, required: true },
}, { _id: false });

const doctorBranchSchema = new mongoose.Schema({
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "branch", required: true },
    consultationFees: { type: Number, required: true },
    workingDays: [{ type: String, required: true }],
    workingHours: [workingHoursSchema],
    slotDuration: { type: Number, required: true, default: 30 },
    isActive: { type: Boolean, default: true },
});

doctorBranchSchema.index({ doctorId: 1, branchId: 1 }, { unique: true });

const doctorBranchModel = mongoose.models.doctorBranch || mongoose.model("doctorBranch", doctorBranchSchema);
export default doctorBranchModel;
