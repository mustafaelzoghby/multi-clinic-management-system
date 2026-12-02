import multer from 'multer'
import { errorToResponse } from '../utils/httpError.js'

// unknown routes
export const notFound = (req, res) => {
    res.status(404).json({ success: false, message: 'Not found' })
}

// last-resort error handler (upload errors, bad JSON bodies, anything uncaught)
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError || (err && err.message && err.message.startsWith('Only JPG'))) {
        return res.status(400).json({ success: false, message: err.message })
    }
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Invalid JSON body' })
    }
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: 'Request body too large' })
    }
    console.error(err)
    const { status, message } = errorToResponse(err)
    res.status(status).json({ success: false, message })
}
