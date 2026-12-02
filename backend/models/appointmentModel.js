import mongoose from "mongoose"

const appointmentSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    docId: { type: String, required: true },
    slotDate: { type: String, required: true },
    slotTime: { type: String, required: true },
    userData: { type: Object, required: true },
    docData: { type: Object, required: true },
    amount: { type: Number, required: true },
    date: { type: Number, required: true },
    cancelled: { type: Boolean, default: false },
    payment: { type: Boolean, default: false },
    isCompleted: { type: Boolean, default: false },
    branchId: { type: String, required: false },
    // currency code/symbol the appointment was booked in (free text, e.g. "EGP", "USD", "$").
    // Records created before this field existed have no value here; display falls back to "EGP".
    // a patient's "I paid" claim, reviewed by a receptionist:
    // { method, handle, amount, currency, receipt?, status: pending|confirmed|rejected, at, reviewedAt? }
    paymentClaim: { type: Object, default: null },
    currency: { type: String, default: "EGP", maxlength: 12 }
})

// indexes for the most common lookups
appointmentSchema.index({ userId: 1 })
appointmentSchema.index({ docId: 1 })

const appointmentModel = mongoose.models.appointment || mongoose.model("appointment", appointmentSchema)
export default appointmentModel