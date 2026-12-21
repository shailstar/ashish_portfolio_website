// Booking settings: prices, calendars and UPI details.
// Razorpay payments go through the server functions in /netlify (see netlify/lib/payments.mjs).

export const UPI_ID = 'ashishyadav0210-5@okhdfcbank'
export const UPI_PAYEE = 'Dr Ashish Yadav'
// UPI QR card per price, in /public/upi. Each QR has its amount built in (the older ₹…99 amounts,
// kept on purpose). A price with no card here shows "QR code coming soon".
export const UPI_QR_IMAGES = {
  800: '/upi/upi-799.png',
  1500: '/upi/upi-1499.png',
  500: '/upi/upi-499.png',
  3500: '/upi/upi-3499.png',
  4000: '/upi/upi-3999.png',
  2000: '/upi/upi-2000.jpg',
}

// Cal.com booking calendar for each session. Each event must have "Requires confirmation" on:
// a new booking stays pending until it is paid, and unpaid ones are released after HOLD_HOURS.
const CAL_BASE = 'https://cal.com/drashishyadav/'
const CAL_EVENTS = {
  'first-online-30': 'online-consultation-30min',
  'first-online-60': 'online-consultation-60-min',
  'first-jhotwara-30': 'clinic-consultation-jhotwara',
  'first-jhotwara-60': 'clinic-consultation-jhotwara-60-minutes',
  'first-vaishali-30': 'clinic-consultation-vaishali-nagar-30-minutes',
  'first-vaishali-60': 'clinic-consultation-vaishali-nagar-60-minutes',
  'follow-up-online': 'follow-up-consultation-online',
  'follow-up-jhotwara': 'follow-up-consultation-jhotwara',
  'follow-up-vaishali': 'follow-up-consultation-vaishali-nagar',
  'adhd-online': 'adult-adhd-assessment-online',
  'adhd-jhotwara': 'adult-adhd-assessment-jhotwara',
  'adhd-vaishali': 'adult-adhd-assessment-vaishali-nagar',
  'therapy-online': 'online-therapy-60-min',
  'therapy-jhotwara': 'therapy-session-jhotwara',
  'therapy-vaishali': 'therapy-session-vaishali-nagar',
}

export const calUrlFor = (type, mode, duration) => {
  const key = type === 'first' ? `${type}-${mode}-${duration}` : `${type}-${mode}`
  return CAL_BASE + CAL_EVENTS[key]
}

export const CONFIRM_WINDOW = 'a few hours'

// How long a booked slot is held while the patient pays (matches HOLD_MS on the server)
export const HOLD_HOURS = 2

// A slot's start time in Jaipur time, e.g. "Sat, 1 Nov, 11:00 am"
export const formatSlot = (iso) => {
  const d = new Date(iso)
  if (!iso || Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
  })
}

export const SESSION_TYPES = [
  { id: 'first', label: 'First consultation', hint: 'Your first visit' },
  { id: 'follow-up', label: 'Follow-up', hint: 'Already under my care' },
  { id: 'adhd', label: 'Adult ADHD assessment', hint: '60-min evaluation and report' },
]

// Therapy is booked on its own page (/book-therapy), only by patients already assessed
export const THERAPY = { id: 'therapy', label: 'Therapy session', hint: 'For patients already assessed' }

// Where therapy can be booked for now. Add 'jhotwara' and 'vaishali' once their Cal.com events exist.
export const THERAPY_MODES = ['online']

// Every session the payment server can take a booking for
export const ALL_SESSION_TYPES = [...SESSION_TYPES, THERAPY]

export const MODES = [
  { id: 'online', label: 'Online', hint: 'Google Meet' },
  { id: 'jhotwara', label: 'Jhotwara clinic', hint: 'Shri Ram Hospital' },
  { id: 'vaishali', label: 'Vaishali Nagar clinic', hint: 'Asha Clinic' },
]

// Price for a choice of type, mode and duration (minutes)
export const priceFor = (type, mode, duration) => {
  if (type === 'follow-up') return 500
  if (type === 'adhd') return mode === 'online' ? 3500 : 4000
  if (type === 'therapy') return mode === 'online' ? 2000 : 2500
  return duration === 60 ? 1500 : 800
}

export const durationsFor = (type) => (type === 'first' ? [30, 60] : [])

// Length shown in summaries
export const minutesFor = (type, duration) =>
  type === 'first' ? duration : type === 'adhd' ? 60 : type === 'therapy' ? '50–60' : 30

export const formatPrice = (amount) => `₹${amount.toLocaleString('en-IN')}`

// UPI deep link: opens the patient's UPI app with the amount filled in (works on phones)
export const upiLink = (amount, note) =>
  `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_PAYEE)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`

// Remembers the chosen session between the booking page and the confirmation page
const STORAGE_KEY = 'pendingBooking'

export const saveBooking = (booking) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(booking))
  } catch {
    // Storage blocked: the confirmation page falls back to asking again
  }
}

export const loadBooking = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}
