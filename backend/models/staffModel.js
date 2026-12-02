import mongoose from "mongoose";

const staffSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    role: {
        type: String,
        enum: ["receptionist", "admin", "clinic_admin"],
        required: true,
    },
    branchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "branch" }],
    isActive: { type: Boolean, default: true },
});

// indexes for the most common lookups
staffSchema.index({ branchIds: 1 });

const staffModel = mongoose.models.staff || mongoose.model("staff", staffSchema);
export default staffModel;
