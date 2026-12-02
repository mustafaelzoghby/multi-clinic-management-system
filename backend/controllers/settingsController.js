import settingsModel from "../models/settingsModel.js";
import { cleanPaymentMethods } from "../utils/paymentMethods.js";

// public: what the storefront needs to render prices
export const getPublicSettings = async (req, res) => {
    try {
        const doc = await settingsModel.findOne({ key: "clinic" });
        res.json({ success: true, settings: {
            currency: doc ? doc.currency : "EGP",
            // only methods the clinic filled in are shown to patients
            paymentMethods: doc ? (doc.paymentMethods || []).filter(m => m.handle && m.handle.trim()) : [],
        } });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// admin only: update clinic-wide settings
export const updateSettings = async (req, res) => {
    try {
        const { currency } = req.body;
        if (typeof currency !== "string" || currency.trim().length === 0 || currency.trim().length > 12) {
            return res.json({ success: false, message: "Invalid currency" });
        }
        const doc = await settingsModel.findOneAndUpdate(
            { key: "clinic" },
            { currency: currency.trim() },
            { new: true, upsert: true }
        );
        res.json({ success: true, settings: { currency: doc.currency } });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// admin only: the clinic's payout number/handle per payment app
export const updatePaymentMethods = async (req, res) => {
    try {
        const { paymentMethods } = req.body;
        const clean = cleanPaymentMethods(paymentMethods);
        if (!clean) return res.json({ success: false, message: "Invalid payment methods" });
        const doc = await settingsModel.findOneAndUpdate(
            { key: "clinic" },
            { paymentMethods: clean },
            { new: true, upsert: true }
        );
        res.json({ success: true, paymentMethods: doc.paymentMethods });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};
