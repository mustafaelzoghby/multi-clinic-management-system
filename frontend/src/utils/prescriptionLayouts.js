// Prescription layout per specialty family.
// "sections" is the ordered list of blocks printed on the page.
// Only blocks that have data are printed.
const LAYOUTS = {
    eye: {
        key: 'eye',
        match: /ophthalm|eye/i,
        accent: '#0e7490',
        sections: ['diagnosis', 'spectacle', 'medications', 'instructions'],
    },
    dental: {
        key: 'dental',
        match: /dent/i,
        accent: '#7c3aed',
        sections: ['diagnosis', 'medications', 'instructions'],
    },
    pediatric: {
        key: 'pediatric',
        match: /pediatric|paediatric/i,
        accent: '#ea580c',
        sections: ['diagnosis', 'medications', 'instructions'],
    },
    dermatology: {
        key: 'dermatology',
        match: /dermat/i,
        accent: '#be185d',
        sections: ['diagnosis', 'medications', 'instructions'],
    },
    default: {
        key: 'default',
        match: null,
        accent: '#4f46e5',
        sections: ['diagnosis', 'medications', 'instructions'],
    },
}

export const getPrescriptionLayout = (speciality) => {
    const s = String(speciality || '')
    return (
        Object.values(LAYOUTS).find((l) => l.match && l.match.test(s)) || LAYOUTS.default
    )
}
