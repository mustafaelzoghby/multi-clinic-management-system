import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectDB from './config/mongodb.js';
import branchModel from './models/branchModel.js';
import doctorModel from './models/doctorModel.js';
import doctorBranchModel from './models/doctorBranchModel.js';
import staffModel from './models/staffModel.js';
import settingsModel from './models/settingsModel.js';
import patientModel from './models/patientModel.js';

const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Clinova@2026';

async function seed() {
    await connectDB();
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    await settingsModel.findOneAndUpdate(
        { key: 'clinic' },
        {
            $set: {
                currency: 'EGP',
                paymentMethods: [
                    { key: 'instapay', handle: '01063636663' },
                    { key: 'vodafone_cash', handle: '01063636663' },
                ],
            },
        },
        { upsert: true, new: true }
    );

    const branchDefs = [
        {
            name: 'Main Branch — Nasr City',
            code: 'MAIN01',
            address: { line1: '123 Abbas El Akkad St', line2: 'Nasr City, Cairo' },
            phone: '01063636663 · +20 109 342 1310',
            email: 'mustafaelzoghby7@gmail.com',
            workingDays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            workingHours: [{ day: 'All', open: '09:00', close: '21:00' }],
            isActive: true,
        },
        {
            name: 'Maadi Branch',
            code: 'MAADI02',
            address: { line1: '45 Road 9', line2: 'Maadi, Cairo' },
            phone: '01063636663',
            email: 'mustafaelzoghby7@gmail.com',
            workingDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            workingHours: [{ day: 'All', open: '10:00', close: '22:00' }],
            isActive: true,
        },
    ];

    const branches = [];
    for (const b of branchDefs) {
        const doc = await branchModel.findOneAndUpdate(
            { code: b.code },
            { $set: b },
            { upsert: true, new: true }
        );
        branches.push(doc);
    }

    const staffDefs = [
        {
            name: 'Sara Ahmed (Nasr City Reception)',
            email: 'receptionist.main@clinova.com',
            phone: '01063636663',
            role: 'receptionist',
            branchIds: [branches[0]._id],
            isActive: true,
        },
        {
            name: 'Nourhan Tarek (Maadi Reception)',
            email: 'receptionist.maadi@clinova.com',
            phone: '+20 109 342 1310',
            role: 'receptionist',
            branchIds: [branches[1]._id],
            isActive: true,
        },
    ];

    for (const s of staffDefs) {
        await staffModel.findOneAndUpdate(
            { email: s.email },
            {
                $set: {
                    name: s.name,
                    phone: s.phone,
                    role: s.role,
                    branchIds: s.branchIds,
                    isActive: s.isActive,
                },
                $setOnInsert: { password: passwordHash },
            },
            { upsert: true, new: true }
        );
    }

    const doctorDefs = [
        {
            name: 'Dr. Ahmed Hassan',
            email: 'dr.ahmed@clinova.com',
            speciality: 'General physician',
            degree: 'MBBS, Cairo University',
            experience: '7 Years',
            about: 'General physician experienced in primary care, preventive check-ups, and chronic disease follow-up.',
            fees: 300,
            currency: 'EGP',
            address: { line1: '123 Abbas El Akkad St', line2: 'Nasr City, Cairo' },
        },
        {
            name: 'Dr. Mariam Adel',
            email: 'dr.mariam@clinova.com',
            speciality: 'Ophthalmologist',
            degree: 'MD Ophthalmology, Cairo University',
            experience: '8 Years',
            about: 'Ophthalmologist specializing in comprehensive eye exams, refraction, cataract screening, and dry eye care.',
            fees: 350,
            currency: 'EGP',
            address: { line1: '123 Abbas El Akkad St', line2: 'Nasr City, Cairo' },
        },
        {
            name: 'Dr. Tarek Wagdy',
            email: 'dr.tarek@clinova.com',
            speciality: 'Dentist',
            degree: 'BDS, Ain Shams University',
            experience: '9 Years',
            about: 'Dental specialist focused on restorative dentistry, root canal treatment, and cosmetic care.',
            fees: 300,
            currency: 'EGP',
            address: { line1: '45 Road 9', line2: 'Maadi, Cairo' },
        },
        {
            name: 'Dr. Salma Nabil',
            email: 'dr.salma@clinova.com',
            speciality: 'Pediatricians',
            degree: 'MD Pediatrics, Assiut University',
            experience: '6 Years',
            about: 'Pediatrician providing child wellness exams, vaccination guidance, and acute pediatric care.',
            fees: 250,
            currency: 'EGP',
            address: { line1: '123 Abbas El Akkad St', line2: 'Nasr City, Cairo' },
        },
        {
            name: 'Dr. Omar Fathy',
            email: 'dr.omar@clinova.com',
            speciality: 'Dermatologist',
            degree: 'MD Dermatology, Cairo University',
            experience: '10 Years',
            about: 'Dermatologist treating acne, eczema, hair loss, and clinical skin allergies.',
            fees: 400,
            currency: 'EGP',
            address: { line1: '45 Road 9', line2: 'Maadi, Cairo' },
        },
        {
            name: 'Dr. Youssef Mansour',
            email: 'dr.youssef@clinova.com',
            speciality: 'Cardiologist',
            degree: 'MD Cardiology, Mansoura University',
            experience: '10 Years',
            about: 'Cardiologist specializing in hypertension, arrhythmia assessment, and preventive heart check-ups.',
            fees: 500,
            currency: 'EGP',
            address: { line1: '123 Abbas El Akkad St', line2: 'Nasr City, Cairo' },
        },
    ];

    for (const d of doctorDefs) {
        const doc = await doctorModel.findOneAndUpdate(
            { email: d.email },
            {
                $set: {
                    name: d.name,
                    speciality: d.speciality,
                    degree: d.degree,
                    experience: d.experience,
                    about: d.about,
                    fees: d.fees,
                    currency: d.currency,
                    address: d.address,
                    available: true,
                    hidden: false,
                },
                $setOnInsert: {
                    password: passwordHash,
                    date: Date.now(),
                    image: '',
                    slots_booked: {},
                },
            },
            { upsert: true, new: true }
        );

        for (const branch of branches) {
            await doctorBranchModel.findOneAndUpdate(
                { doctorId: doc._id, branchId: branch._id },
                {
                    $set: {
                        consultationFees: d.fees,
                        workingDays: branch.workingDays,
                        workingHours: branch.workingHours,
                        slotDuration: 30,
                        isActive: true,
                    },
                },
                { upsert: true, new: true }
            );
        }
    }

    const existingPatient = await patientModel.findOne({ email: 'patient@clinova.com' });
    if (!existingPatient) {
        await patientModel.create({
            name: 'Mostafa Demo Patient',
            email: 'patient@clinova.com',
            password: passwordHash,
            phone: '01063636663',
            gender: 'Male',
            dob: '1998-01-01',
            address: { line1: 'Nasr City', line2: 'Cairo, Egypt' },
            registeredBranchId: branches[0]._id,
        });
    }

    console.log('\n=== Clinova Seed Complete ===');
    console.log(`Default Password for seeded accounts: ${DEFAULT_PASSWORD}`);
    console.log(`Admin (from .env): ${process.env.ADMIN_EMAIL || '(set ADMIN_EMAIL in .env)'}`);
    console.log('Receptionists:', staffDefs.map((s) => s.email).join(', '));
    console.log('Doctors:', doctorDefs.map((d) => d.email).join(', '));
    console.log('Patient: patient@clinova.com');
    console.log('=============================\n');

    await mongoose.disconnect();
}

seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
