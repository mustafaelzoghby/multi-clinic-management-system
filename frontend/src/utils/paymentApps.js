// The nine payment apps the clinic can use. Opening an app never prefills
// anything: the patient copies the number and pays inside the app.
export const PAYMENT_APPS = {
    instapay: { label: 'InstaPay', play: 'com.egyptianbanks.instapay', ios: 'https://apps.apple.com/eg/app/instapay-egypt/id1592108795' },
    vodafone_cash: { label: 'Vodafone Cash', play: 'com.emeint.android.myservices', ios: 'https://apps.apple.com/us/app/ana-vodafone/id437564823' },
    orange_cash: { label: 'Orange Cash', play: 'com.orange.mobinilandme', ios: 'https://apps.apple.com/search?term=Orange%20Cash' },
    etisalat_cash: { label: 'e& money (Etisalat Cash)', play: 'com.etisalat.flous', ios: 'https://apps.apple.com/search?term=Etisalat%20Cash' },
    stc_pay: { label: 'STC Pay', play: 'sa.com.stcpay', ios: 'https://apps.apple.com/us/app/stc-bank/id6458546150' },
    benefitpay: { label: 'BenefitPay', play: 'mobi.foo.benefit', ios: 'https://apps.apple.com/us/app/benefitpay/id1249328388' },
    revolut: { label: 'Revolut', play: 'com.revolut.revolut', ios: 'https://apps.apple.com/us/app/revolut-send-spend-and-save/id932493382' },
    wise: { label: 'Wise', play: 'com.transferwise.android', ios: 'https://apps.apple.com/us/app/wise-global-money-transfer/id612261027' },
    paypal: { label: 'PayPal', play: 'com.paypal.android.p2pmobile', ios: 'https://apps.apple.com/us/app/paypal-pay-send-save/id283646709' },
}

export const PAYMENT_KEYS = Object.keys(PAYMENT_APPS)
export const paymentLabel = (key) => PAYMENT_APPS[key]?.label || key

const playUrl = (id) => `https://play.google.com/store/apps/details?id=${id}`

// Android: intent link opens the installed app, falls back to its Play page.
// iPhone: App Store page for the app. Desktop: store page only.
export const openPaymentApp = (key) => {
    const app = PAYMENT_APPS[key]
    if (!app) return 'none'
    const ua = navigator.userAgent || ''
    if (/Android/i.test(ua)) {
        window.location.href = `intent://#Intent;package=${app.play};S.browser_fallback_url=${encodeURIComponent(playUrl(app.play))};end`
        return 'app'
    }
    if (/iPhone|iPad|iPod/i.test(ua)) {
        window.location.href = app.ios
        return 'app'
    }
    window.open(playUrl(app.play), '_blank', 'noopener')
    return 'store'
}

export const MAX_RECEIPT_CHARS = 700000
export const readReceipt = (file) => new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 500 * 1024) return reject(new Error('bad'))
    const r = new FileReader()
    r.onload = () => (String(r.result).length <= MAX_RECEIPT_CHARS ? resolve(r.result) : reject(new Error('bad')))
    r.onerror = () => reject(new Error('bad'))
    r.readAsDataURL(file)
})
