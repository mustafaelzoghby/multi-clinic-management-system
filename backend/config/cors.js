// CORS allow-list from the CORS_ORIGINS env var (comma separated).
// Example: CORS_ORIGINS=https://clinic.example.com,https://admin.example.com
// If it is not set, only local dev origins are allowed.
const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173']

export const getAllowedOrigins = (raw = process.env.CORS_ORIGINS) => {
    const list = (raw || '')
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    return list.length ? list : DEFAULT_ORIGINS
}

export const buildCorsOptions = (raw) => {
    const allowed = getAllowedOrigins(raw)
    return {
        origin: (origin, callback) => {
            // no Origin header: server-to-server calls, curl, payment webhooks
            if (!origin) return callback(null, true)
            return callback(null, allowed.includes(origin))
        },
    }
}
