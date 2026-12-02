// Specialities and other DB-backed values stay as stored (English). When a
// translation exists for a known value we show it, otherwise the raw value.
export const dbLabel = (t, value) => {
  if (!value) return value
  const key = 'specialities.' + value
  const translated = t(key)
  return translated === key ? value : translated
}
