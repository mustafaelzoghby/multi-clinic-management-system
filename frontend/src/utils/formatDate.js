// Formats an appointment slot date for display.
// Two stored formats exist: direct bookings save "d_m_y" (month is 1-based),
// and appointments created from an approved request save ISO "yyyy-mm-dd".
export const formatSlotDate = (slotDate, months) => {
    if (!slotDate) return ''
    let day, month, year
    if (String(slotDate).includes('_')) {
        [day, month, year] = String(slotDate).split('_')
    } else {
        const iso = String(slotDate).split('T')[0]
        if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return String(slotDate)
        ;[year, month, day] = iso.split('-')
        day = String(Number(day))
        month = String(Number(month))
    }
    const monthName = months[Number(month) - 1]
    if (!monthName || !day || !year) return String(slotDate)
    return `${day} ${monthName} ${year}`
}
