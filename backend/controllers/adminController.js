import { cleanPaymentMethods } from '../utils/paymentMethods.js'
import jwt from "jsonwebtoken";
import crypto from "crypto";
import appointmentModel from "../models/appointmentModel.js";
import doctorModel from "../models/doctorModel.js";
import BookedSlotModel from "../models/BookedSlotModel.js";
import doctorBranchModel from "../models/doctorBranchModel.js";
import appointmentRequestModel from "../models/AppointmentRequestModel.js";
import VisitModel from "../models/VisitModel.js";
import PrescriptionModel from "../models/PrescriptionModel.js";
import FollowUpModel from "../models/FollowUpModel.js";
import EyeExaminationModel from "../models/EyeExaminationModel.js";
import bcrypt from "bcrypt";
import validator from "validator";
import { v2 as cloudinary } from "cloudinary";
import userModel from "../models/userModel.js";
import { sendError } from '../utils/httpError.js'
import { getClinicCurrency } from '../utils/clinicSettings.js'

// API for admin login
const loginAdmin = async (req, res) => {
    try {

        const { email, password } = req.body

        const safeEqual = (a, b) => {
            const ha = crypto.createHash('sha256').update(String(a)).digest()
            const hb = crypto.createHash('sha256').update(String(b)).digest()
            return crypto.timingSafeEqual(ha, hb)
        }
        const emailOk = safeEqual(email, process.env.ADMIN_EMAIL)
        // ADMIN_PASSWORD_HASH (bcrypt) is preferred; ADMIN_PASSWORD (plain) still works as a fallback
        const passwordOk = process.env.ADMIN_PASSWORD_HASH
            ? await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH)
            : safeEqual(password, process.env.ADMIN_PASSWORD)

        if (emailOk && passwordOk) {
            const token = jwt.sign({ id: 'admin', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' })
            res.json({ success: true, token })
        } else {
            res.json({ success: false, message: "Invalid credentials" })
        }

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}


// API to get all appointments list
const appointmentsAdmin = async (req, res) => {
    try {

        const appointments = await appointmentModel.find({})
        res.json({ success: true, appointments })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

// API for appointment cancellation
const appointmentCancel = async (req, res) => {
    try {

        const { appointmentId } = req.body
        await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

        res.json({ success: true, message: 'Appointment Cancelled' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }

}

// API for adding Doctor
const addDoctor = async (req, res) => {

    try {

        const { name, email, password, speciality, degree, experience, about, fees, address, currency } = req.body
        const imageFile = req.file

        // checking for all data to add doctor
        if (!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address) {
            return res.json({ success: false, message: "Missing Details" })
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

        let parsedAddress
        try {
            parsedAddress = typeof address === 'string' ? JSON.parse(address) : address
        } catch (e) {
            return res.status(400).json({ success: false, message: "Address must be valid JSON" })
        }

        // upload the photo to Cloudinary when a file was sent and Cloudinary is configured
        let imageUrl = ""
        if (imageFile && process.env.CLOUDINARY_NAME) {
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: "image" })
            imageUrl = imageUpload.secure_url
        }

        // optional per-doctor currency; defaults to the clinic-wide setting so a clinic
        // in another country only changes one setting before adding its doctors
        let doctorCurrency = await getClinicCurrency()
        if (currency !== undefined) {
            if (typeof currency !== "string" || currency.trim().length === 0 || currency.trim().length > 12) {
                return res.json({ success: false, message: "Invalid currency" })
            }
            doctorCurrency = currency.trim()
        }

        const doctorData = {
            name,
            email,
            image: imageUrl,
            password: hashedPassword,
            speciality,
            degree,
            experience,
            about,
            fees,
            currency: doctorCurrency,
            address: parsedAddress,
            date: Date.now()
        }

        const newDoctor = new doctorModel(doctorData)
        await newDoctor.save()
        res.json({ success: true, message: 'Doctor Added' })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to get all doctors list for admin panel
// admin: set a doctor's payout numbers (empty list = use the clinic default)
const setDoctorPaymentMethods = async (req, res) => {
    try {
        const { docId, paymentMethods } = req.body
        const clean = cleanPaymentMethods(paymentMethods)
        if (typeof docId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(docId) || !clean) {
            return res.json({ success: false, message: 'Invalid payment methods' })
        }
        const doc = await doctorModel.findByIdAndUpdate(docId, { paymentMethods: clean }, { new: true })
        if (!doc) return res.json({ success: false, message: 'Doctor not found' })
        res.json({ success: true, paymentMethods: doc.paymentMethods })
    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// admin: replace a doctor's photo (the doctor's other data is not touched)
const replaceDoctorPhoto = async (req, res) => {
    try {
        const { docId } = req.body
        const imageFile = req.file
        if (typeof docId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(docId)) {
            return res.json({ success: false, message: 'Invalid doctor' })
        }
        if (!imageFile) return res.json({ success: false, message: 'Missing Details' })
        if (!process.env.CLOUDINARY_NAME) return res.json({ success: false, message: 'Photo upload is not configured' })
        const doc = await doctorModel.findById(docId).select('_id')
        if (!doc) return res.json({ success: false, message: 'Doctor not found' })
        const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
        await doctorModel.findByIdAndUpdate(docId, { image: imageUpload.secure_url })
        res.json({ success: true, message: 'Photo updated', image: imageUpload.secure_url })
    } catch (error) {
        console.log(error)
        return sendError(res, error)
    }
}

const isObjectId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v)

// admin: hide a doctor from every public page (or show them again). Nothing is deleted.
const setDoctorHidden = async (req, res) => {
    try {
        const { docId, hidden } = req.body
        if (!isObjectId(docId) || typeof hidden !== 'boolean') {
            return res.json({ success: false, message: 'Invalid doctor' })
        }
        const doc = await doctorModel.findByIdAndUpdate(docId, { hidden }, { new: true }).select('_id hidden')
        if (!doc) return res.json({ success: false, message: 'Doctor not found' })
        res.json({ success: true, message: hidden ? 'Doctor hidden' : 'Doctor visible', hidden: doc.hidden })
    } catch (error) {
        console.log(error)
        return sendError(res, error)
    }
}

// what would be affected if this doctor were deleted (shown in the confirm dialog)
const deleteImpact = async (docId) => {
    const [appointments, activeAppointments, requests, visits, prescriptions, followUps, eyeExams] = await Promise.all([
        appointmentModel.countDocuments({ docId }),
        appointmentModel.countDocuments({ docId, cancelled: false, isCompleted: false }),
        appointmentRequestModel.countDocuments({ doctorId: docId }),
        VisitModel.countDocuments({ doctorId: docId }),
        PrescriptionModel.countDocuments({ doctorId: docId }),
        FollowUpModel.countDocuments({ doctorId: docId }),
        EyeExaminationModel.countDocuments({ doctorId: docId }),
    ])
    const medicalRecords = visits + prescriptions + followUps + eyeExams
    return { appointments, activeAppointments, requests, medicalRecords }
}

const doctorDeleteInfo = async (req, res) => {
    try {
        const { docId } = req.query
        if (!isObjectId(docId)) return res.json({ success: false, message: 'Invalid doctor' })
        const doc = await doctorModel.findById(docId).select('name')
        if (!doc) return res.json({ success: false, message: 'Doctor not found' })
        const impact = await deleteImpact(docId)
        res.json({ success: true, name: doc.name, ...impact, canDelete: impact.medicalRecords === 0 })
    } catch (error) {
        console.log(error)
        return sendError(res, error)
    }
}

// admin: delete a doctor for good.
// - A doctor with medical records (visits, prescriptions, follow-ups, eye exams) is refused: those belong to patients, hide the doctor instead.
// - Upcoming appointments are cancelled, finished and cancelled ones stay as history (each keeps a copy of the doctor's details).
// - The doctor's booking requests, reserved slots and branch assignments are removed so nothing points at a missing doctor.
const deleteDoctor = async (req, res) => {
    try {
        const { docId } = req.body
        if (!isObjectId(docId)) return res.json({ success: false, message: 'Invalid doctor' })
        const doc = await doctorModel.findById(docId).select('_id')
        if (!doc) return res.json({ success: false, message: 'Doctor not found' })
        const impact = await deleteImpact(docId)
        if (impact.medicalRecords > 0) {
            return res.json({ success: false, message: 'Doctor has medical records and cannot be deleted. Hide the doctor instead' })
        }
        const cancelled = await appointmentModel.updateMany({ docId, cancelled: false, isCompleted: false }, { cancelled: true })
        await BookedSlotModel.deleteMany({ doctorId: docId })
        await appointmentRequestModel.deleteMany({ doctorId: docId })
        await doctorBranchModel.deleteMany({ doctorId: docId })
        await doctorModel.deleteOne({ _id: docId })
        res.json({ success: true, message: 'Doctor deleted', cancelledAppointments: cancelled.modifiedCount ?? impact.activeAppointments })
    } catch (error) {
        console.log(error)
        return sendError(res, error)
    }
}

const allDoctors = async (req, res) => {
    try {

        const doctors = await doctorModel.find({}).select('-password')
        res.json({ success: true, doctors })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

// API to get dashboard data for admin panel
const adminDashboard = async (req, res) => {
    try {

        const doctors = await doctorModel.find({})
        const users = await userModel.find({})
        const appointments = await appointmentModel.find({})

        const dashData = {
            doctors: doctors.length,
            appointments: appointments.length,
            patients: users.length,
            latestAppointments: appointments.reverse()
        }

        res.json({ success: true, dashData })

    } catch (error) {
        console.log(error)
        return sendError(res, error);
    }
}

export {
    loginAdmin,
    appointmentsAdmin,
    appointmentCancel,
    addDoctor,
    allDoctors,
    setDoctorPaymentMethods,
    replaceDoctorPhoto,
    setDoctorHidden,
    doctorDeleteInfo,
    deleteDoctor,
    adminDashboard
}