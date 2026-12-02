import jwt from 'jsonwebtoken';

// Unified authentication middleware
export const authenticate = async (req, res, next) => {
    const token = req.headers.token || req.headers.atoken || req.headers.dtoken || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

    if (!token) {
        return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    try {
        const token_decode = jwt.verify(token, process.env.JWT_SECRET);

        if (!token_decode || typeof token_decode !== 'object') {
            return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
        }

        const role = token_decode.role || 'patient';
        const branchIds = token_decode.branchIds || [];

        req.user = {
            id: token_decode.id,
            role,
            branchIds
        };

        // always take the user id from the verified token, never from the client
        if (req.body) {
            req.body.userId = token_decode.id;
            // doctor controllers read the doctor id from req.body.docId
            if (role === 'doctor') {
                req.body.docId = token_decode.id;
            }
        }

        next();
    } catch (error) {
        const message = error && error.name === 'TokenExpiredError'
            ? 'Session expired, please login again'
            : 'Not Authorized Login Again';
        return res.status(401).json({ success: false, message });
    }
};

// Middleware to restrict access to specific roles
export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ success: false, message: 'Not Authorized' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access Denied: Required role (${allowedRoles.join(', ')})`
            });
        }

        next();
    };
};

// Helper to check if a branch is permitted for a user
export const isBranchAllowed = (user, branchId) => {
    if (!user) return false;
    if (user.role !== 'receptionist') return true;
    if (!branchId) return false;
    const targetId = branchId.toString();
    return (user.branchIds || []).some(id => id.toString() === targetId);
};

// Middleware to enforce receptionist branch scoping
export const requireBranchAccess = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not Authorized' });
    }

    if (req.user.role === 'receptionist') {
        const branchId = req.params.branchId || req.query.branchId || req.body.branchId;
        if (!branchId || !isBranchAllowed(req.user, branchId)) {
            return res.status(403).json({
                success: false,
                message: 'Access Denied: Receptionist not assigned to this branch'
            });
        }
    }

    next();
};
