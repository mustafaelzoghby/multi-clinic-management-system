import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    image: { type: String, default: '' },
    speciality: { type: String, required: true },
    degree: { type: String, required: true },
    experience: { type: String, required: true },
    about: { type: String, required: true },
    fees: { type: Number, required: true },
    // this doctor's own currency code/symbol (free text, e.g. "EGP", "USD", "$").
    // Doctors created before this field existed read back the EGP default.
    currency: { type: String, default: "EGP", maxlength: 12 },
    // payout number/handle per payment app; empty means "use the clinic default"
    paymentMethods: { type: [{ _id: false, key: String, handle: String }], default: [] },
    address: { type: Object, required: true },
    date: { type: Number, required: true },
    available: { type: Boolean, default: true },
    // hidden doctors stay in the admin panel but do not appear on any public page and cannot be booked
    hidden: { type: Boolean, default: false },
    slots_booked: { type: Object, default: {} },
}, { minimize: false })

const doctorModel = mongoose.models.doctor || mongoose.model("doctor", doctorSchema);
export default doctorModel;