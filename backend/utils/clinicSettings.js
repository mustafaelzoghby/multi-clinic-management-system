import settingsModel from "../models/settingsModel.js";

// The clinic's current currency code or symbol ("EGP", "USD", "$", ...),
// read at booking time so each new appointment keeps the currency it was booked in.
export const getClinicCurrency = async () => {
    const doc = await settingsModel.findOne({ key: "clinic" }).select("currency")
    return doc && doc.currency ? doc.currency : "EGP"
}
