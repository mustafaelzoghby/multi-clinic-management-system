import express from "express"
import cors from 'cors'
import helmet from "helmet"
import 'dotenv/config'
import connectDB from "./config/mongodb.js"
import connectCloudinary from "./config/cloudinary.js"
import userRouter from "./routes/userRoute.js"
import doctorRouter from "./routes/doctorRoute.js"
import adminRouter from "./routes/adminRoute.js"
import staffRouter from "./routes/staffRoute.js"
import appointmentRequestRouter from "./routes/appointmentRequestRoute.js"
import visitRouter from "./routes/visitRoute.js"
import patientMedicalProfileRouter from "./routes/patientMedicalProfileRoute.js"
import branchRouter from "./routes/branchRoute.js"
import settingsRouter from "./routes/settingsRoute.js"
import { buildCorsOptions, getAllowedOrigins } from "./config/cors.js"
import { notFound, errorHandler } from "./middleware/errorHandler.js"

// app config
const app = express()
const port = process.env.PORT || 4000
connectCloudinary()

if (!process.env.CORS_ORIGINS) {
  console.warn(`CORS_ORIGINS is not set, only local dev origins are allowed: ${getAllowedOrigins().join(', ')}`)
}

// middlewares
app.use(helmet())
app.use(express.json({ limit: "1mb" }))
app.use(cors(buildCorsOptions()))
app.use(async (req, res, next) => {
  if (req.path === '/') return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
})

// api endpoints
app.use("/api/user", userRouter)
app.use("/api/admin", adminRouter)
app.use("/api/doctor", doctorRouter)
app.use("/api/staff", staffRouter)
app.use("/api/appointment-request", appointmentRequestRouter)
app.use("/api/visit", visitRouter)
app.use("/api/medical-profile", patientMedicalProfileRouter)
app.use("/api/branch", branchRouter)
app.use("/api/settings", settingsRouter)

app.get("/", (req, res) => {
  res.send("API Working")
});

// unknown routes and central error handler (must come after all routes)
app.use(notFound)
app.use(errorHandler)

if (!process.env.VERCEL) {
  connectDB().catch((err) => console.error('Initial DB connection failed:', err))
  app.listen(port, () => console.log(`Server started on PORT:${port}`))
}

export default app