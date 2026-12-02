import express from 'express';
import { loginAdmin, appointmentsAdmin, appointmentCancel, addDoctor, allDoctors, adminDashboard, setDoctorPaymentMethods, replaceDoctorPhoto, setDoctorHidden, doctorDeleteInfo, deleteDoctor } from '../controllers/adminController.js';
import { changeAvailablity } from '../controllers/doctorController.js';
import { authenticate, requireRole } from '../middleware/authRole.js';
import upload from '../middleware/multer.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireStrings } from '../middleware/validate.js';
const adminRouter = express.Router();

adminRouter.post("/login", authLimiter, requireStrings("email", "password"), loginAdmin)
adminRouter.post("/add-doctor", authenticate, requireRole('admin'), upload.single('image'), addDoctor)
adminRouter.get("/appointments", authenticate, requireRole('admin'), appointmentsAdmin)
adminRouter.post("/cancel-appointment", authenticate, requireRole('admin'), appointmentCancel)
adminRouter.get("/all-doctors", authenticate, requireRole('admin'), allDoctors)
adminRouter.put("/doctor-payment-methods", authenticate, requireRole('admin'), setDoctorPaymentMethods)
adminRouter.post("/doctor-photo", authenticate, requireRole('admin'), upload.single('image'), replaceDoctorPhoto)
adminRouter.post("/change-availability", authenticate, requireRole('admin'), changeAvailablity)
adminRouter.post("/doctor-hidden", authenticate, requireRole('admin'), setDoctorHidden)
adminRouter.get("/doctor-delete-info", authenticate, requireRole('admin'), doctorDeleteInfo)
adminRouter.post("/delete-doctor", authenticate, requireRole('admin'), deleteDoctor)
adminRouter.get("/dashboard", authenticate, requireRole('admin'), adminDashboard)

export default adminRouter;