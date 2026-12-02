import branchModel from "../models/branchModel.js";
import { sendError } from '../utils/httpError.js'

// getActiveBranches - returns all active branches (public)
export const getActiveBranches = async (req, res) => {
    try {
        const branches = await branchModel.find({ isActive: true });
        res.json({ success: true, branches });
    } catch (error) {
        console.log(error);
        return sendError(res, error);
    }
};
