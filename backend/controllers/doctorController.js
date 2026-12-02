import { cleanPaymentMethods } from '../utils/paymentMethods.js'
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import { sendError } from '../utils/httpError.js'

// API for doctor Login 
const loginDoctor = async (req, res) => {

    try {

        const { email, password } = req.body
        const user = await doctorModel.findOne({ email })

        if (!user) {
            return res.json({ success: false, message: "Invalid credentials" })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {
            const token = jwt.sign({ id: user._id, role: "doctor" }, process.env.JWT_SECRET, { expiresIn: "1d" })
            res.json({ success: true, token })
        } else {
            res.json({ success: false, message: "Invalid credentials" })
        }


    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to get doctor appointments for doctor panel
const appointmentsDoctor = async (req, res) => {
    try {

        const { docId } = req.body
        const appointments = await appointmentModel.find({ docId })

        res.json({ success: true, appointments })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to cancel appointment for doctor panel
const appointmentCancel = async (req, res) => {
    try {

        const { docId, appointmentId } = req.body

        const appointmentData = await appointmentModel.findById(appointmentId)
        if (appointmentData && appointmentData.docId === docId) {
            await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })
            return res.json({ success: true, message: 'Appointment Cancelled' })
        }

        res.json({ success: false, message: 'Appointment Cancelled' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

// API to mark appointment completed for doctor panel
const appointmentComplete = async (req, res) => {
    try {

        const { docId, appointmentId } = req.body

        const appointmentData = await appointmentModel.findById(appointmentId)
        if (appointmentData && appointmentData.docId === docId) {
            await appointmentModel.findByIdAndUpdate(appointmentId, { isCompleted: true })
            return res.json({ success: true, message: 'Appointment Completed' })
        }

        res.json({ success: false, message: 'Appointment Cancelled' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

// API to get all doctors list for Frontend
const doctorList = async (req, res) => {
    try {

        const doctors = await doctorModel.find({ hidden: { $ne: true } }).select(['-password', '-email', '-paymentMethods'])
        res.json({ success: true, doctors })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

// API to change doctor availablity for Admin and Doctor Panel
const changeAvailablity = async (req, res) => {
    try {

        const { docId } = req.body

        const docData = await doctorModel.findById(docId)
        await doctorModel.findByIdAndUpdate(docId, { available: !docData.available })
        res.json({ success: true, message: 'Availablity Changed' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to get doctor profile for  Doctor Panel
const doctorProfile = async (req, res) => {
    try {

        const { docId } = req.body
        const profileData = await doctorModel.findById(docId).select('-password')

        res.json({ success: true, profileData })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to update doctor profile data from Doctor Panel
const updateDoctorProfile = async (req, res) => {
    try {
        const docId = req.user?.id || req.body?.docId;
        const { name, email, password, fees, address, available, about, phone, image, currency, paymentMethods } = req.body;

        const updateData = {};
        if (fees !== undefined) updateData.fees = fees;
        if (currency !== undefined) {
            if (typeof currency !== "string" || currency.trim().length === 0 || currency.trim().length > 12) {
                return res.json({ success: false, message: "Invalid currency" });
            }
            updateData.currency = currency.trim();
        }
        if (paymentMethods !== undefined) {
            const clean = cleanPaymentMethods(paymentMethods);
            if (!clean) return res.json({ success: false, message: "Invalid payment methods" });
            updateData.paymentMethods = clean;
        }
        if (address !== undefined) updateData.address = address;
        if (available !== undefined) updateData.available = available;
        if (name !== undefined) updateData.name = name;
        if (about !== undefined) updateData.about = about;
        if (phone !== undefined) updateData.phone = phone;
        if (image !== undefined) updateData.image = image;

        if (email) {
            const existing = await doctorModel.findOne({ email, _id: { $ne: docId } });
            if (existing) {
                return res.json({ success: false, message: "Email is already in use by another doctor" });
            }
            updateData.email = email;
        }

        if (password && password.trim() !== '') {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        const updatedDoctor = await doctorModel.findByIdAndUpdate(docId, updateData, { new: true }).select('-password');

        res.json({ success: true, message: 'Profile Updated', profileData: updatedDoctor });

    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
}

// API to get dashboard data for doctor panel
const doctorDashboard = async (req, res) => {
    try {

        const { docId } = req.body

        const appointments = await appointmentModel.find({ docId })
        const docCur = await doctorModel.findById(docId).select('currency')

        let earnings = 0

        appointments.map((item) => {
            if (item.isCompleted || item.payment) {
                earnings += item.amount
            }
        })

        let patients = []

        appointments.map((item) => {
            if (!patients.includes(item.userId)) {
                patients.push(item.userId)
            }
        })



        const dashData = {
            earnings,
            currency: (docCur && docCur.currency) || 'EGP',
            appointments: appointments.length,
            patients: patients.length,
            latestAppointments: appointments.reverse()
        }

        res.json({ success: true, dashData })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

export {
    loginDoctor,
    appointmentsDoctor,
    appointmentCancel,
    doctorList,
    changeAvailablity,
    appointmentComplete,
    doctorDashboard,
    doctorProfile,
    updateDoctorProfile
}