import express from 'express';
import { loginUser, registerUser, getProfile, updateProfile, bookAppointment, submitPaymentClaim, listAppointment, cancelAppointment, paymentStripe, verifyStripe } from '../controllers/userController.js';
import upload from '../middleware/multer.js';
import { authenticate, requireRole } from '../middleware/authRole.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireStrings } from '../middleware/validate.js';
const userRouter = express.Router();

userRouter.post("/register", authLimiter, requireStrings("name", "email", "password"), registerUser)
userRouter.post("/login", authLimiter, requireStrings("email", "password"), loginUser)

userRouter.get("/get-profile", authenticate, requireRole('patient'), getProfile)
userRouter.post("/update-profile", upload.single('image'), authenticate, requireRole('patient'), updateProfile)
userRouter.post("/payment-claim", authenticate, requireRole('patient'), submitPaymentClaim)
userRouter.post("/book-appointment", authenticate, requireRole('patient'), bookAppointment)
userRouter.get("/appointments", authenticate, requireRole('patient'), listAppointment)
userRouter.post("/cancel-appointment", authenticate, requireRole('patient'), cancelAppointment)
userRouter.post("/payment-stripe", authenticate, requireRole('patient'), paymentStripe)
userRouter.post("/verifyStripe", authenticate, requireRole('patient'), verifyStripe)

export default userRouter;