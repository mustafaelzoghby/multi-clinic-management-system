import React from 'react'
import { useTranslation } from 'react-i18next'

// Public sales page for doctors and clinic owners: /for-doctors
// Arabic when the site language is Arabic, English otherwise.
const ForDoctors = () => {
    const { i18n } = useTranslation()
    const ar = i18n.language === 'ar'

    const t = ar ? {
        dir: 'rtl',
        badge: 'للدكاترة وأصحاب العيادات',
        h1: 'عيادتك كلها في مكان واحد',
        sub: 'Clinova بيدير الحجوزات والمرضى والروشتات والمتابعات، ليك وللاستقبال وللمرضى. جاهز يشتغل في يوم واحد.',
        cta: 'اطلب نسختك',
        feats: [
            ['حجوزات أونلاين', 'المرضى يحجزوا من الموقع، والاستقبال يأكد أو يرفض بطلب واحد.'],
            ['ملف لكل مريض', 'زيارات وروشتات ومتابعات محفوظة، تشوفها قبل ما المريض يدخل.'],
            ['بوابة استقبال جاهزة', 'طلبات الحجز والمواعيد المؤكدة في شاشة واحدة.'],
            ['أكتر من فرع', 'دكاترة وفروع وحجوزات كل فرع لوحده، ولوحة تحكم واحدة ليك.'],
            ['٦ لغات', 'عربي وإنجليزي وفرنسي وألماني وإيطالي وإسباني، من غير أي إعداد.'],
            ['بدون تطبيقات', 'شغال من المتصفح على الموبايل والكمبيوتر.'],
        ],
        contactH: 'جاهز تبدأ؟',
        contactP: 'كلمنا وهنجهزلك نسخة تجريبية على بيانات عيادتك.',
        contactBtn: 'تواصل معنا',
    } : {
        dir: 'ltr',
        badge: 'For doctors and clinic owners',
        h1: 'Your whole clinic in one place',
        sub: 'Clinova runs bookings, patients, prescriptions and follow-ups for you, your reception and your patients. Live in one day.',
        cta: 'Get your clinic online',
        feats: [
            ['Online booking', 'Patients book on your site; reception approves or declines in one tap.'],
            ['A record for every patient', 'Visits, prescriptions and follow-ups saved and ready before the patient walks in.'],
            ['Reception portal', 'Requests and confirmed appointments on one screen.'],
            ['Multiple branches', 'Doctors, branches and bookings per branch, one dashboard for you.'],
            ['6 languages', 'Arabic, English, French, German, Italian and Spanish out of the box.'],
            ['No apps to install', 'Runs in the browser on phone and desktop.'],
        ],
        contactH: 'Ready to start?',
        contactP: 'Message us and we will set up a trial with your clinic data.',
        contactBtn: 'Contact us',
    }

    return (
        <div dir={t.dir} className='pb-16'>
            <div className='bg-primary rounded-lg px-6 md:px-14 py-16 text-center text-white'>
                <p className='text-sm font-medium bg-white/20 inline-block px-4 py-1 rounded-full mb-6'>{t.badge}</p>
                <h1 className='text-3xl md:text-5xl font-semibold leading-tight'>{t.h1}</h1>
                <p className='mt-5 text-white/90 max-w-2xl mx-auto text-sm md:text-base'>{t.sub}</p>
                <a href='#contact' className='inline-block bg-white text-primary font-medium px-10 py-3 rounded-full mt-8 hover:scale-105 transition-all'>{t.cta}</a>
            </div>

            <div className='grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-14'>
                {t.feats.map(([h, p]) => (
                    <div key={h} className='border border-[#C9D8FF] rounded-xl p-6 hover:shadow-md transition-all'>
                        <p className='font-semibold text-lg text-[#262626]'>{h}</p>
                        <p className='text-sm text-gray-500 mt-2'>{p}</p>
                    </div>
                ))}
            </div>

            <div id='contact' className='mt-16 bg-[#F5F7FF] rounded-2xl p-10 text-center'>
                <h2 className='text-2xl font-medium text-[#262626]'>{t.contactH}</h2>
                <p className='text-sm text-gray-500 mt-3'>{t.contactP}</p>
                <div className='flex flex-wrap justify-center gap-3 mt-6'>
                    <a href='mailto:mustafaelzoghby7@gmail.com' className='inline-block bg-primary text-white px-8 py-3 rounded-full text-sm font-medium'>
                        {t.contactBtn}
                    </a>
                    <a href='tel:+201063636663' dir='ltr' className='inline-block border border-primary text-primary px-8 py-3 rounded-full text-sm font-medium'>
                        01063636663
                    </a>
                </div>
            </div>
        </div>
    )
}

export default ForDoctors
