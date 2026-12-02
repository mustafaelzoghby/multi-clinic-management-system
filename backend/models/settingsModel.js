import mongoose from "mongoose";

// Singleton clinic settings (one document, key "clinic")
const settingsSchema = new mongoose.Schema({
    key: { type: String, unique: true, default: "clinic" },
    currency: { type: String, default: "EGP", maxlength: 12 },
    // where patients send money, one entry per payment app (number or handle)
    paymentMethods: {
        type: [{ _id: false, key: { type: String, required: true }, handle: { type: String, default: "", maxlength: 80 } }],
        default: [],
    },
});

const settingsModel = mongoose.models.settings || mongoose.model("settings", settingsSchema);
export default settingsModel;
