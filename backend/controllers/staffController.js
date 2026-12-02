import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import staffModel from "../models/staffModel.js";
import branchModel from "../models/branchModel.js";
import { sendError } from '../utils/httpError.js'

// Register new receptionist (public self-registration)
const registerStaff = async (req, res) => {
    try {
        const { name, email, password, phone, branchId } = req.body;

        if (!name || !email || !password || !branchId) {
            return res.json({ success: false, message: "Missing required fields (name, email, password, branchId)" });
        }

        // Validate branch exists
        const branchExists = await branchModel.findById(branchId);
        if (!branchExists) {
            return res.json({ success: false, message: "Invalid branch selected" });
        }

        // Check if email already registered
        const existingStaff = await staffModel.findOne({ email });
        if (existingStaff) {
            return res.json({ success: false, message: "Staff user already exists with this email" });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Force role to "receptionist" and set branchIds array
        const newStaff = new staffModel({
            name,
            email,
            password: hashedPassword,
            phone: phone || "",
            role: "receptionist",
            branchIds: [branchId],
            isActive: true,
        });

        await newStaff.save();

        const token = jwt.sign(
            { id: newStaff._id, role: newStaff.role, branchIds: newStaff.branchIds || [] },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            success: true,
            message: "Receptionist registered successfully",
            token,
            role: newStaff.role,
            name: newStaff.name,
            branchIds: newStaff.branchIds || [],
        });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// Staff Login (supports receptionist, admin, clinic_admin)
const loginStaff = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.json({ success: false, message: "Missing email or password" });
        }

        const staff = await staffModel.findOne({ email });

        if (!staff) {
            return res.json({ success: false, message: "Invalid credentials" });
        }

        if (staff.isActive === false) {
            return res.json({ success: false, message: "Account is inactive" });
        }

        const isMatch = await bcrypt.compare(password, staff.password);

        if (isMatch) {
            const token = jwt.sign(
                { id: staff._id, role: staff.role, branchIds: staff.branchIds || [] },
                process.env.JWT_SECRET,
            { expiresIn: '1d' }
            );
            res.json({
                success: true,
                token,
                role: staff.role,
                name: staff.name,
                branchIds: staff.branchIds || []
            });
        } else {
            res.json({ success: false, message: "Invalid credentials" });
        }
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

// Get authenticated staff profile
const getStaffProfile = async (req, res) => {
    try {
        const staffId = req.user.id;
        const staff = await staffModel.findById(staffId).select("-password").populate("branchIds");
        if (!staff) {
            return res.json({ success: false, message: "Staff user not found" });
        }
        res.json({ success: true, staff });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};

export { registerStaff, loginStaff, getStaffProfile };
