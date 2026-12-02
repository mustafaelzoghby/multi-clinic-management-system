import express from 'express';
import { loginDoctor, appointmentsDoctor, appointmentCancel, doctorList, changeAvailablity, appointmentComplete, doctorDashboard, doctorProfile, updateDoctorProfile } from '../controllers/doctorController.js';
import { authenticate, requireRole } from '../middleware/authRole.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireStrings } from '../middleware/validate.js';
const doctorRouter = express.Router();

doctorRouter.post("/login", authLimiter, requireStrings("email", "password"), loginDoctor)
doctorRouter.post("/cancel-appointment", authenticate, requireRole('doctor'), appointmentCancel)
doctorRouter.get("/appointments", authenticate, requireRole('doctor'), appointmentsDoctor)
doctorRouter.get("/list", doctorList)
doctorRouter.post("/change-availability", authenticate, requireRole('doctor'), changeAvailablity)
doctorRouter.post("/complete-appointment", authenticate, requireRole('doctor'), appointmentComplete)
doctorRouter.get("/dashboard", authenticate, requireRole('doctor'), doctorDashboard)
doctorRouter.get("/profile", authenticate, requireRole('doctor'), doctorProfile)
doctorRouter.post("/update-profile", authenticate, requireRole('doctor'), updateDoctorProfile)
doctorRouter.put("/update-profile", authenticate, requireRole('doctor'), updateDoctorProfile)

export default doctorRouter;