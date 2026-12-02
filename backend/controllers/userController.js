import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import { v2 as cloudinary } from 'cloudinary'
import stripe from "stripe";
import { sendError } from '../utils/httpError.js'
import { getClinicCurrency } from '../utils/clinicSettings.js'
import settingsModel from '../models/settingsModel.js'
import { PAYMENT_METHOD_KEYS, effectivePaymentMethods } from '../utils/paymentMethods.js'

// Gateway Initialize
const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY)
// API to register user
const registerUser = async (req, res) => {

    try {
        const { name, email, password } = req.body;

        // checking for all data to register user
        if (!name || !email || !password) {
            return res.json({ success: false, message: 'Missing Details' })
        }

        // validating email format
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Please enter a valid email" })
        }

        // validating strong password
        if (password.length < 8) {
            return res.json({ success: false, message: "Please enter a strong password" })
        }

        // hashing user password
        const salt = await bcrypt.genSalt(10); // the more no. round the more time it will take
        const hashedPassword = await bcrypt.hash(password, salt)

        const userData = {
            name,
            email,
            password: hashedPassword,
        }

        const newUser = new userModel(userData)
        const user = await newUser.save()
            const token = jwt.sign({ id: user._id, role: 'patient' }, process.env.JWT_SECRET, { expiresIn: '7d' })

        res.json({ success: true, token })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to login user
const loginUser = async (req, res) => {

    try {
        const { email, password } = req.body;
        const user = await userModel.findOne({ email })

        if (!user) {
            return res.json({ success: false, message: "User does not exist" })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {
                const token = jwt.sign({ id: user._id, role: 'patient' }, process.env.JWT_SECRET, { expiresIn: '7d' })
            res.json({ success: true, token })
        }
        else {
            res.json({ success: false, message: "Invalid credentials" })
        }
    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to get user profile data
const getProfile = async (req, res) => {

    try {
        const { userId } = req.body
        const userData = await userModel.findById(userId).select('-password')

        res.json({ success: true, userData })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to update user profile
const updateProfile = async (req, res) => {

    try {

        const { userId, name, phone, address, dob, gender } = req.body
        const imageFile = req.file

        if (!name || !phone || !dob || !gender) {
            return res.json({ success: false, message: "Data Missing" })
        }

        await userModel.findByIdAndUpdate(userId, { name, phone, address: JSON.parse(address), dob, gender })

        if (imageFile) {

            // upload image to cloudinary
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: "image" })
            const imageURL = imageUpload.secure_url

            await userModel.findByIdAndUpdate(userId, { image: imageURL })
        }

        res.json({ success: true, message: 'Profile Updated' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to book appointment
const bookAppointment = async (req, res) => {

    try {

        const { userId, docId, slotDate, slotTime } = req.body

        if (typeof docId !== 'string' || typeof slotDate !== 'string' || typeof slotTime !== 'string'
            || !/^[0-9A-Za-z_-]{1,20}$/.test(slotDate) || slotTime.length === 0 || slotTime.length > 20) {
            return res.status(400).json({ success: false, message: 'Invalid booking details' })
        }

        const docCheck = await doctorModel.findById(docId).select("available hidden")
        if (!docCheck || docCheck.hidden) {
            return res.status(404).json({ success: false, message: 'Doctor not found' })
        }
        if (!docCheck.available) {
            return res.json({ success: false, message: 'Doctor Not Available' })
        }

        const userData = await userModel.findById(userId).select("-password")
        if (!userData) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }

        // reserve the slot in ONE atomic update: it only succeeds if the slot is still free,
        // so two people booking the same slot at the same moment cannot both win
        const slotKey = `slots_booked.${slotDate}`
        const docData = await doctorModel.findOneAndUpdate(
            { _id: docId, available: true, hidden: { $ne: true }, [slotKey]: { $ne: slotTime } },
            { $push: { [slotKey]: slotTime } },
            { new: true }
        ).select("-password")

        if (!docData) {
            return res.json({ success: false, message: 'Slot Not Available' })
        }

        const docInfo = docData.toObject()
        delete docInfo.slots_booked

        // freeze the doctor's currency on the booking, so a later currency change
        // (on the doctor or the clinic) never re-labels what this appointment was priced in
        const bookedCurrency = docData.currency || await getClinicCurrency()

        try {
            const newAppointment = new appointmentModel({
                userId,
                docId,
                userData,
                docData: docInfo,
                amount: docData.fees,
                currency: bookedCurrency,
                slotTime,
                slotDate,
                date: Date.now()
            })
            await newAppointment.save()
        } catch (saveError) {
            // give the slot back if the appointment could not be saved
            await doctorModel.updateOne({ _id: docId }, { $pull: { [slotKey]: slotTime } })
            throw saveError
        }

        res.json({ success: true, message: 'Appointment Booked' })

    } catch (error) {
        return sendError(res, error)
    }

}

// API to cancel appointment
const cancelAppointment = async (req, res) => {
    try {

        const { userId, appointmentId } = req.body
        const appointmentData = await appointmentModel.findById(appointmentId)

        if (!appointmentData) {
            return res.status(404).json({ success: false, message: 'Appointment not found' })
        }

        // verify appointment user
        if (String(appointmentData.userId) !== String(userId)) {
            return res.json({ success: false, message: 'Unauthorized action' })
        }

        if (appointmentData.cancelled) {
            return res.json({ success: false, message: 'Appointment already cancelled' })
        }

        await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

        // releasing doctor slot (safe even if the doctor or the slot no longer exists)
        const { docId, slotDate, slotTime } = appointmentData
        await doctorModel.updateOne({ _id: docId }, { $pull: { [`slots_booked.${slotDate}`]: slotTime } })

        res.json({ success: true, message: 'Appointment Cancelled' })

    } catch (error) {
        return sendError(res, error)
    }
}

// API to get user appointments for frontend my-appointments page
// API: patient says "I paid" for an appointment (optional receipt image), a receptionist then confirms or rejects
const submitPaymentClaim = async (req, res) => {
    try {
        const { userId, appointmentId, method, receipt } = req.body

        if (typeof appointmentId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(appointmentId)
            || typeof method !== 'string' || !PAYMENT_METHOD_KEYS.includes(method)) {
            return res.status(400).json({ success: false, message: 'Invalid payment details' })
        }
        if (receipt !== undefined && receipt !== null && receipt !== '') {
            if (typeof receipt !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(receipt) || receipt.length > 700000) {
                return res.status(400).json({ success: false, message: 'Invalid receipt image' })
            }
        }

        const appointment = await appointmentModel.findById(appointmentId)
        if (!appointment || appointment.userId !== userId) {
            return res.status(404).json({ success: false, message: 'Appointment not found' })
        }
        if (appointment.cancelled || appointment.isCompleted || appointment.payment) {
            return res.json({ success: false, message: 'This appointment cannot be paid now' })
        }
        if (appointment.paymentClaim && appointment.paymentClaim.status === 'pending') {
            return res.json({ success: false, message: 'Payment is already waiting for confirmation' })
        }

        const settings = await settingsModel.findOne({ key: 'clinic' })
        const apptDoctor = await doctorModel.findById(appointment.docId).select('paymentMethods')
        const entry = effectivePaymentMethods(apptDoctor, settings).find(m => m.key === method)
        if (!entry) {
            return res.json({ success: false, message: 'This payment method is not available' })
        }

        appointment.paymentClaim = {
            method,
            handle: entry.handle,
            amount: appointment.amount,
            currency: appointment.currency || 'EGP',
            receipt: receipt || null,
            status: 'pending',
            at: Date.now(),
        }
        appointment.markModified('paymentClaim')
        await appointment.save()

        res.json({ success: true, message: 'Payment sent for confirmation' })
    } catch (error) {
        console.log(error)
        return sendError(res, error)
    }
}

const listAppointment = async (req, res) => {
    try {

        const { userId } = req.body
        const found = await appointmentModel.find({ userId }).lean()
        // the receipt image can be large and is only for the receptionist: send a flag instead
        const settings = await settingsModel.findOne({ key: 'clinic' })
        const docIds = [...new Set(found.filter(a => !a.payment && !a.cancelled && !a.isCompleted).map(a => a.docId))]
        const docs = await doctorModel.find({ _id: { $in: docIds } }).select('paymentMethods').lean()
        const appointments = found.map(a => {
            let out = a
            if (a.paymentClaim) {
                const { receipt, ...claim } = a.paymentClaim
                out = { ...a, paymentClaim: { ...claim, hasReceipt: !!receipt } }
            }
            if (!a.payment && !a.cancelled && !a.isCompleted) {
                // this doctor's payout numbers, or the clinic default when the doctor has none
                out = { ...out, payOptions: effectivePaymentMethods(docs.find(d => d._id.toString() === a.docId), settings) }
            }
            return out
        })

        res.json({ success: true, appointments })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to make payment of appointment using Stripe
const paymentStripe = async (req, res) => {
    try {

        const { appointmentId } = req.body
        const { origin } = req.headers

        const appointmentData = await appointmentModel.findById(appointmentId)

        if (!appointmentData || appointmentData.cancelled) {
            return res.json({ success: false, message: 'Appointment Cancelled or not found' })
        }

        const currency = process.env.CURRENCY.toLocaleLowerCase()

        const line_items = [{
            price_data: {
                currency,
                product_data: {
                    name: "Appointment Fees"
                },
                unit_amount: appointmentData.amount * 100
            },
            quantity: 1
        }]

        const session = await stripeInstance.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&appointmentId=${appointmentData._id}`,
            cancel_url: `${origin}/verify?success=false&appointmentId=${appointmentData._id}`,
            line_items: line_items,
            mode: 'payment',
        })

        res.json({ success: true, session_url: session.url });

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

const verifyStripe = async (req, res) => {
    try {

        const { appointmentId, success } = req.body

        if (success === "true") {
            await appointmentModel.findByIdAndUpdate(appointmentId, { payment: true })
            return res.json({ success: true, message: 'Payment Successful' })
        }

        res.json({ success: false, message: 'Payment Failed' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

export {
    loginUser,
    registerUser,
    getProfile,
    updateProfile,
    bookAppointment,
    listAppointment,
    submitPaymentClaim,
    cancelAppointment,
    paymentStripe,
    verifyStripe
}