// Payment apps the clinic can accept manual transfers through.
// The key is what gets stored; app links live in the frontend.
export const PAYMENT_METHOD_KEYS = [
    "instapay", "vodafone_cash", "orange_cash", "etisalat_cash",
    "stc_pay", "benefitpay", "revolut", "wise", "paypal",
]

// validate and normalise a [{key, handle}] list; returns null when invalid
export const cleanPaymentMethods = (list) => {
    if (!Array.isArray(list) || list.length > PAYMENT_METHOD_KEYS.length) return null;
    const clean = [];
    for (const m of list) {
        if (!m || !PAYMENT_METHOD_KEYS.includes(m.key) || typeof m.handle !== "string" || m.handle.length > 80
            || clean.some(c => c.key === m.key)) return null;
        clean.push({ key: m.key, handle: m.handle.trim() });
    }
    return clean;
};

const filled = (list) => (list || []).filter(m => m && m.handle && m.handle.trim()).map(m => ({ key: m.key, handle: m.handle }));

// the doctor's own payout numbers; when the doctor has none, the clinic-wide default
export const effectivePaymentMethods = (doctor, settings) => {
    const own = filled(doctor && doctor.paymentMethods);
    return own.length ? own : filled(settings && settings.paymentMethods);
};
