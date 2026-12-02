import multer from "multer";
import crypto from "crypto";
import path from "path";

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }

const storage = multer.diskStorage({
    // random name, extension from the checked mime type (never trust the original name)
    filename: function (req, file, callback) {
        callback(null, crypto.randomBytes(16).toString('hex') + (ALLOWED[file.mimetype] || path.extname(file.originalname)))
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        if (!ALLOWED[file.mimetype]) {
            return callback(new Error('Only JPG, PNG or WEBP images are allowed'))
        }
        callback(null, true)
    }
})

export default upload
