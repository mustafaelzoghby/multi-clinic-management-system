import mongoose from "mongoose";

const workingHoursSchema = new mongoose.Schema({
    day: { type: String, required: true },
    open: { type: String, required: true },
    close: { type: String, required: true },
}, { _id: false });

const branchSchema = new mongoose.Schema({
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    address: { type: Object, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    workingDays: [{ type: String, required: true }],
    workingHours: [workingHoursSchema],
    isActive: { type: Boolean, default: true },
});

const branchModel = mongoose.models.branch || mongoose.model("branch", branchSchema);
export default branchModel;
