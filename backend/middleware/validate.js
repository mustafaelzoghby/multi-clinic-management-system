// Rejects requests where required fields are missing or are not plain strings
// (blocks NoSQL injection like { "email": { "$ne": null } } on login/register)
export const requireStrings = (...fields) => (req, res, next) => {
    const body = req.body || {}
    for (const f of fields) {
        if (typeof body[f] !== 'string' || body[f].trim() === '') {
            return res.status(400).json({ success: false, message: `Invalid or missing field: ${f}` })
        }
        // bcrypt only uses the first 72 bytes; also stops huge payloads
        if (body[f].length > 200) {
            return res.status(400).json({ success: false, message: `Field too long: ${f}` })
        }
    }
    next()
}
