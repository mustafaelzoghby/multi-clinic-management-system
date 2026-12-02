import rateLimit from "express-rate-limit"

// Limits login / register attempts per IP (brute force protection)
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts, please try again later" }
})
