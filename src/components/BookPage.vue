<template>
  <section class="bk">
    <div class="bk-container">
      <header v-if="isTherapy" class="bk-hero">
        <div class="eyebrow">Book a therapy session</div>
        <h1 class="bk-title">
          Book your therapy session,
          <em>in three simple steps.</em>
        </h1>
        <p class="bk-lead">
          Therapy sessions are for people Dr. Ashish has already assessed in a consultation, so each session builds on
          the plan you made together. Depending on that plan, sessions may use CBT, CBT for insomnia, and yogic
          breathing and mind-body practices.
        </p>
        <ul class="bk-facts">
          <li><span class="bk-facts-label">Length</span>50–60 minutes</li>
          <li><span class="bk-facts-label">Where</span>{{ modes.map((m) => m.label).join(', ') }}</li>
          <li><span class="bk-facts-label">Fee</span>{{ therapyFee }}</li>
          <li><span class="bk-facts-label">Who it's for</span>Patients already assessed by Dr. Ashish</li>
        </ul>
        <p class="bk-sameday">
          New to the clinic? <a href="/book" @click.prevent="emit('navigate', 'book')">Book a first consultation</a>
          first.
        </p>
      </header>

      <header v-else class="bk-hero">
        <div class="eyebrow">Book a consultation</div>
        <h1 class="bk-title">
          Book your consultation,
          <em>in three simple steps.</em>
        </h1>
        <p class="bk-lead">
          Choose your session, pick your exact time on the calendar, then pay securely. Paying by Razorpay confirms
          your appointment straight away.
        </p>
        <p class="bk-sameday">
          Need to be seen today? Please call or WhatsApp
          <a :href="PHONE_TEL">{{ PHONE_DISPLAY }}</a> instead.
        </p>
      </header>

      <!-- Step 1 -->
      <div class="bk-step">
        <div class="bk-step-head">
          <span class="bk-step-number">1</span>
          <h2 class="bk-step-title">Choose your session</h2>
        </div>

        <template v-if="!held">
          <fieldset v-if="isTherapy" class="bk-group">
            <legend class="bk-legend">Have you had a consultation with Dr. Ashish?</legend>
            <label :class="['bk-option', 'bk-check', { selected: assessed }]">
              <input v-model="assessed" type="checkbox" name="assessed" />
              <span class="bk-check-box" aria-hidden="true">{{ assessed ? '✓' : '' }}</span>
              <span>
                <span class="bk-option-label">Yes, Dr. Ashish has already assessed me</span>
                <span class="bk-option-hint">
                  Therapy bookings from people who have not been assessed yet are cancelled and refunded in full.
                </span>
              </span>
            </label>
          </fieldset>

          <fieldset v-else class="bk-group">
            <legend class="bk-legend">What do you need?</legend>
            <div class="bk-options bk-options-3">
              <label v-for="t in SESSION_TYPES" :key="t.id" :class="['bk-option', { selected: type === t.id }]">
                <input v-model="type" type="radio" name="type" :value="t.id" />
                <span class="bk-option-label">{{ t.label }}</span>
                <span class="bk-option-hint">{{ t.hint }}</span>
              </label>
            </div>
          </fieldset>

          <fieldset v-if="modes.length > 1" class="bk-group">
            <legend class="bk-legend">Where?</legend>
            <div class="bk-options bk-options-3">
              <label v-for="m in modes" :key="m.id" :class="['bk-option', { selected: mode === m.id }]">
                <input v-model="mode" type="radio" name="mode" :value="m.id" />
                <span class="bk-option-label">{{ m.label }}</span>
                <span class="bk-option-hint">{{ m.hint }}</span>
              </label>
            </div>
          </fieldset>

          <fieldset v-if="durations.length" class="bk-group">
            <legend class="bk-legend">How long?</legend>
            <div class="bk-options bk-options-2">
              <label v-for="d in durations" :key="d" :class="['bk-option', { selected: duration === d }]">
                <input v-model="duration" type="radio" name="duration" :value="d" />
                <span v-if="d === 60" class="bk-option-tag">Recommended</span>
                <span class="bk-option-label">{{ d }} minutes</span>
              </label>
            </div>
          </fieldset>
        </template>

        <div class="bk-summary" aria-live="polite">
          <div>
            <span class="bk-summary-label">Your session</span>
            <span class="bk-summary-text">{{ summary }}</span>
          </div>
          <span class="bk-summary-price">{{ formatPrice(price) }}</span>
        </div>
      </div>

      <!-- Step 2 -->
      <div class="bk-step">
        <div class="bk-step-head">
          <span class="bk-step-number">2</span>
          <h2 class="bk-step-title">Pick your time</h2>
        </div>

        <div v-if="held" class="bk-held" role="status">
          <span class="bk-held-icon" aria-hidden="true">✓</span>
          <div>
            <span class="bk-held-title">Slot held{{ heldWhen ? `: ${heldWhen}` : '' }}</span>
            <span class="bk-held-text">It is kept for you for {{ HOLD_HOURS }} hours while you pay.</span>
          </div>
        </div>

        <div v-else-if="isTherapy && !assessed" class="bk-gate">
          <p class="bk-step-text">
            Tick the box in step 1 to see the calendar. Not assessed yet? Therapy starts after a first consultation,
            where you and Dr. Ashish decide together whether therapy is the right next step.
          </p>
          <a href="/book" class="bk-gate-link" @click.prevent="emit('navigate', 'book')">Book a first consultation &rarr;</a>
        </div>

        <template v-else>
          <p class="bk-step-text bk-cal-intro">
            Pick a free slot and fill in the short form. Your slot is held for {{ HOLD_HOURS }} hours while you pay in
            the next step.
          </p>
          <div class="bk-cal">
            <iframe :key="calUrl" :src="calEmbedSrc" :title="`Pick a time: ${summary}`" loading="lazy"></iframe>
          </div>
          <p class="bk-policy-note">
            Calendar not loading?
            <a :href="calUrl" target="_blank" rel="noopener noreferrer">Open it in a new tab</a>, then send your
            booking details on <a :href="waLink(QUESTION_MSG)" target="_blank" rel="noopener noreferrer">WhatsApp</a>.
          </p>
        </template>
      </div>

      <!-- Step 3 -->
      <div ref="payEl" :class="['bk-step', { 'bk-step-muted': !held }]">
        <div class="bk-step-head">
          <span class="bk-step-number">3</span>
          <h2 class="bk-step-title">Pay to confirm</h2>
        </div>

        <p v-if="!held" class="bk-step-text">
          Once you have picked a slot, pay here by Razorpay or direct UPI to confirm your appointment.
        </p>

        <template v-else>
          <div class="bk-pay">
            <!-- Razorpay -->
            <div class="bk-pay-card">
              <div class="bk-pay-tag">Confirmed instantly</div>
              <h3 class="bk-pay-title">Pay with Razorpay</h3>
              <ul class="bk-pay-points">
                <li>Pay by card, UPI, wallet or net banking</li>
                <li>A small convenience fee and taxes are added, shown before you pay</li>
                <li>Your appointment is confirmed as soon as you pay</li>
              </ul>
              <p v-if="payError" class="bk-error" role="alert">{{ payError }}</p>
              <button class="bk-button" :disabled="paying" @click="payWithRazorpay">
                {{ paying ? 'Opening payment…' : `Pay ${formatPrice(price)} + fee →` }}
              </button>
            </div>

            <!-- Direct UPI -->
            <div class="bk-pay-card">
              <div class="bk-pay-tag bk-pay-tag-green">No extra fee</div>
              <h3 class="bk-pay-title">Pay directly by UPI</h3>
              <div class="bk-upi">
                <a v-if="qrImage" :href="qrImage" target="_blank" rel="noopener noreferrer" class="bk-qr" title="Open larger">
                  <img :src="qrImage" :alt="`UPI QR code to pay ${formatPrice(price)} to Dr. Ashish Yadav`" />
                </a>
                <div v-else class="bk-qr">
                  <span class="bk-qr-placeholder">QR code<br />coming soon</span>
                </div>
                <div class="bk-upi-info">
                  <span class="bk-upi-amount">Pay {{ formatPrice(price) }}</span>
                  <span class="bk-upi-label">UPI ID</span>
                  <span class="bk-upi-id">{{ UPI_ID }}</span>
                  <button class="bk-copy" @click="copyUpi">{{ copied ? 'Copied ✓' : 'Copy UPI ID' }}</button>
                  <a :href="upiLink(price, summary)" class="bk-upi-app">Open UPI app (on phone) &rarr;</a>
                </div>
              </div>
              <p class="bk-pay-note">
                Keep the UTR or transaction number. Confirmed once your payment is checked, usually within
                {{ CONFIRM_WINDOW }}.
              </p>
              <button class="bk-button" @click="continueAfterUpi">I've paid, continue &rarr;</button>
            </div>
          </div>
        </template>

        <p class="bk-policy-note">
          Slots left unpaid for {{ HOLD_HOURS }} hours are released for others to book.
          <a href="/cancellation-policy" target="_blank" rel="noopener noreferrer">Cancellation &amp; extra time policy</a>
        </p>
      </div>

      <!-- Other options on the therapy page -->
      <div v-if="isTherapy" class="bk-other">
        <h2 class="bk-other-title">Looking for something else?</h2>
        <div class="bk-other-grid">
          <a href="/book" class="bk-other-card" @click.prevent="emit('navigate', 'book')">
            <span class="bk-other-label">First consultation</span>
            <span class="bk-other-text">Not assessed yet? Start here. Online or at either clinic.</span>
            <span class="bk-other-link">Book a consultation &rarr;</span>
          </a>
          <a href="/book?type=follow-up" class="bk-other-card">
            <span class="bk-other-label">Follow-up consultation</span>
            <span class="bk-other-text">A review of your overall treatment plan with Dr. Ashish.</span>
            <span class="bk-other-link">Book a follow-up &rarr;</span>
          </a>
          <a :href="waLink(THERAPY_QUESTION_MSG)" target="_blank" rel="noopener noreferrer" class="bk-other-card">
            <span class="bk-other-label">Questions about therapy?</span>
            <span class="bk-other-text">Ask first. You'll get a reply before you pay anything.</span>
            <span class="bk-other-link">Ask on WhatsApp &rarr;</span>
          </a>
        </div>
      </div>

      <!-- WhatsApp-only options -->
      <div v-else class="bk-other">
        <h2 class="bk-other-title">Looking for something else?</h2>
        <div class="bk-other-grid">
          <a :href="waLink(HOME_VISIT_MSG)" target="_blank" rel="noopener noreferrer" class="bk-other-card">
            <span class="bk-other-label">Home visit</span>
            <span class="bk-other-text">Within Jaipur, in selected cases. ₹4,500 for 45–50 min.</span>
            <span class="bk-other-link">Request on WhatsApp &rarr;</span>
          </a>
          <a :href="waLink(SHALBY_MSG)" target="_blank" rel="noopener noreferrer" class="bk-other-card">
            <span class="bk-other-label">Shalby Hospital</span>
            <span class="bk-other-text">Evenings, by prior appointment only.</span>
            <span class="bk-other-link">Request on WhatsApp &rarr;</span>
          </a>
          <a :href="waLink(QUESTION_MSG)" target="_blank" rel="noopener noreferrer" class="bk-other-card">
            <span class="bk-other-label">Not sure what to book?</span>
            <span class="bk-other-text">Ask first. You'll get a reply before you pay anything.</span>
            <span class="bk-other-link">Ask on WhatsApp &rarr;</span>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  UPI_ID, UPI_QR_IMAGES, SESSION_TYPES, THERAPY, THERAPY_MODES, MODES, CONFIRM_WINDOW, HOLD_HOURS,
  priceFor, durationsFor, minutesFor, formatPrice, formatSlot, upiLink, calUrlFor, saveBooking, loadBooking,
} from '../data/booking.js'
import { PHONE_DISPLAY, PHONE_TEL, waLink } from '../data/clinics.js'

// "consultation" is /book; "therapy" is /book-therapy, for patients already assessed
const props = defineProps({ kind: { type: String, default: 'consultation' } })
const emit = defineEmits(['navigate'])

const isTherapy = props.kind === 'therapy'
const types = isTherapy ? [THERAPY] : SESSION_TYPES
// The "Where?" choice is hidden when there is only one place to book
const modes = isTherapy ? MODES.filter((m) => THERAPY_MODES.includes(m.id)) : MODES

// Therapy fee line in the page header, e.g. "₹2,000 online · ₹2,500 in person"
const therapyFee = [
  THERAPY_MODES.includes('online') && `${formatPrice(priceFor('therapy', 'online'))} online`,
  THERAPY_MODES.some((m) => m !== 'online') && `${formatPrice(priceFor('therapy', 'jhotwara'))} in person`,
].filter(Boolean).join(' · ')

const HOME_VISIT_MSG = "Hi Dr. Ashish, I'd like to book a home visit in Jaipur. My area is: "
const SHALBY_MSG = "Hi Dr. Ashish, I'd like an evening appointment at Shalby Hospital, Vaishali Nagar."
const QUESTION_MSG = "Hi Dr. Ashish, I'd like to book a consultation but I'm not sure which one I need."
const THERAPY_QUESTION_MSG = 'Hi Dr. Ashish, I have a question about booking a therapy session.'

// A slot booked earlier in this visit and not paid yet, so a page refresh goes straight back to payment
const stored = loadBooking()
// (only on the page it was booked from: a held therapy slot is not shown on /book, and the other way round)
const heldHere = stored?.uid && !stored.method && (stored.type === 'therapy') === isTherapy
const held = ref(heldHere && Date.now() - stored.at < HOLD_HOURS * 3600000 ? stored : null)

// A shared link can preselect the session, e.g. /book?type=adhd&mode=online
const params = new URLSearchParams(import.meta.env.SSR ? '' : window.location.search)
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

const type = ref(held.value?.type || pick(params.get('type'), types.map((t) => t.id), types[0].id))
const mode = ref(held.value?.mode || pick(params.get('mode'), modes.map((m) => m.id), modes[0].id))
const duration = ref(held.value?.duration || pick(Number(params.get('duration')), durationsFor(type.value), 60))

// Therapy page: the calendar shows only once the patient confirms they have been assessed
const assessed = ref(!!held.value)

const durations = computed(() => durationsFor(type.value))
const price = computed(() => priceFor(type.value, mode.value, duration.value))

watch(type, (t) => {
  if (!durationsFor(t).includes(duration.value)) duration.value = 60
})

const summary = computed(() => {
  const t = types.find((x) => x.id === type.value).label
  const m = MODES.find((x) => x.id === mode.value).label
  return [t, m, `${minutesFor(type.value, duration.value)} min`].join(' · ')
})

const qrImage = computed(() => UPI_QR_IMAGES[price.value])
const heldWhen = computed(() => formatSlot(held.value?.start))

// ---- Calendar ----
const calUrl = computed(() => calUrlFor(type.value, mode.value, duration.value))
const calEmbedSrc = computed(() => `${calUrl.value}?${new URLSearchParams({ embed: 'true', theme: 'light', layout: 'month_view' })}`)

// The embedded calendar posts messages to this page; a "bookingSuccessful" one carries the new booking
const payEl = ref(null)

const onCalMessage = async (event) => {
  let host = ''
  try {
    host = new URL(event.origin).hostname
  } catch {
    return
  }
  if (!/(^|\.)cal\.com$/.test(host) || held.value) return
  const msg = event.data
  const method = msg?.method || msg?.fullType || ''
  if (typeof method !== 'string' || !method.includes('bookingSuccessful')) return
  const data = msg.data || {}
  const uid = data.uid || data.booking?.uid
  if (!uid) return
  held.value = {
    uid,
    start: data.startTime || data.booking?.startTime || data.date || null,
    type: type.value,
    mode: mode.value,
    duration: duration.value,
    price: price.value,
    summary: summary.value,
    at: Date.now(),
  }
  saveBooking(held.value)
  await nextTick()
  payEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(() => window.addEventListener('message', onCalMessage))
onBeforeUnmount(() => window.removeEventListener('message', onCalMessage))

// ---- Payment ----
const finish = (method, confirmed = false, paymentId = '') => {
  saveBooking({ ...held.value, method, confirmed, paymentId })
  emit('navigate', 'confirmed')
}

const loadCheckout = () =>
  window.Razorpay
    ? Promise.resolve()
    : new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
        script.onload = resolve
        script.onerror = () => reject(new Error('Could not load Razorpay. Please check your connection and try again.'))
        document.head.appendChild(script)
      })

const postJson = async (url, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) }
}

const paying = ref(false)
const payError = ref('')

const payWithRazorpay = async () => {
  paying.value = true
  payError.value = ''
  try {
    const { ok, status, data } = await postJson('/api/booking-order', { uid: held.value.uid })
    if (data.error === 'already-paid') return finish('razorpay', true)
    if (status === 410) {
      // The hold ran out: start again from the calendar
      held.value = null
      saveBooking(null)
    }
    if (!ok) throw new Error(data.error || 'Payment could not be started. Please try again, or pay by direct UPI.')
    await loadCheckout()
    const checkout = new window.Razorpay({
      key: data.keyId,
      order_id: data.orderId,
      amount: data.amount,
      currency: 'INR',
      name: 'Dr. Ashish Yadav',
      description: data.label,
      prefill: { name: data.name, email: data.email },
      theme: { color: getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || undefined },
      handler: onPaid,
      modal: { ondismiss: () => { paying.value = false } },
    })
    checkout.open()
  } catch (e) {
    payError.value = e.message
    paying.value = false
  }
}

const onPaid = async (response) => {
  let confirmed = false
  try {
    const { data } = await postJson('/api/booking-verify', { uid: held.value.uid, ...response })
    confirmed = !!data.confirmed
  } catch {
    // The payment went through; the server confirms the slot from Razorpay's webhook
  }
  finish('razorpay', confirmed, response.razorpay_payment_id)
}

const continueAfterUpi = () => finish('upi')

const copied = ref(false)
const copyUpi = async () => {
  try {
    await navigator.clipboard.writeText(UPI_ID)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    copied.value = false
  }
}
</script>

<style scoped>
.bk {
  padding: clamp(3rem, 7vw, 5rem) clamp(1.25rem, 5vw, 4rem) clamp(3rem, 8vw, 5.5rem);
  background: var(--bg-page);
}

.bk-container {
  max-width: var(--container-md);
  margin: 0 auto;
}

.bk-title {
  font-family: var(--font-display);
  font-size: var(--fs-h1);
  font-weight: 700;
  letter-spacing: var(--ls-tight);
  margin: 1rem 0 1.25rem;
}

.bk-title em {
  display: block;
  font-style: italic;
  font-weight: 500;
  color: var(--brand);
}

.bk-lead {
  font-size: var(--fs-md);
  margin: 0 0 0.75rem;
}

.bk-sameday {
  display: inline-block;
  margin: 0;
  padding: 8px 16px;
  background: var(--camel-50);
  border: 1px solid var(--camel-200);
  border-radius: var(--radius-pill);
  font-size: var(--fs-sm);
}

.bk-sameday a {
  font-weight: 700;
}

/* ---- Therapy page: key facts ---- */
.bk-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
  margin: 1.25rem 0;
  padding: 0;
  list-style: none;
}

.bk-facts li {
  display: flex;
  flex-direction: column;
  font-weight: 600;
  color: var(--text-strong);
}

.bk-facts-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: var(--ls-wider);
  text-transform: uppercase;
  color: var(--brand-ink);
}

/* ---- Steps ---- */
.bk-step {
  margin-top: 2rem;
  padding: clamp(1.5rem, 4vw, 2.25rem);
  background: var(--surface-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.bk-step-muted {
  background: var(--stone-50);
  box-shadow: none;
}

.bk-step-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.bk-step-muted .bk-step-head {
  margin-bottom: 0.75rem;
}

.bk-step-number {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: var(--brand);
  color: var(--text-on-brand);
  font-weight: 700;
}

.bk-step-title {
  font-family: var(--font-display);
  font-size: 1.625rem;
  font-weight: 700;
  margin: 0;
}

.bk-step-text {
  margin: 0;
  font-size: 0.9375rem;
}

/* ---- Calendar ---- */
.bk-cal-intro {
  margin-bottom: 1rem;
}

.bk-cal {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.bk-cal iframe {
  display: block;
  width: 100%;
  height: 820px;
  border: 0;
}

.bk-held {
  display: flex;
  gap: 1rem;
  align-items: center;
  padding: 1rem 1.25rem;
  background: var(--sage-100);
  border: 1.5px solid var(--brand);
  border-radius: var(--radius-md);
}

.bk-held-icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: var(--brand);
  color: var(--white);
  font-weight: 700;
}

.bk-held-title {
  display: block;
  font-weight: 700;
  color: var(--text-strong);
}

.bk-held-text {
  font-size: var(--fs-sm);
}

/* ---- Options ---- */
.bk-group {
  border: none;
  margin: 0 0 1.5rem;
  padding: 0;
}

.bk-legend {
  font-weight: 700;
  color: var(--text-strong);
  margin-bottom: 0.75rem;
  padding: 0;
}

.bk-options {
  display: grid;
  gap: 0.75rem;
}

.bk-options-3 {
  grid-template-columns: repeat(3, 1fr);
}

.bk-options-2 {
  grid-template-columns: repeat(2, 1fr);
}

.bk-option {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.9rem 1rem;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-soft), background var(--dur-fast) var(--ease-soft);
}

.bk-option:hover {
  border-color: var(--border-brand);
}

.bk-option.selected {
  border-color: var(--brand);
  background: var(--sage-50);
}

.bk-option input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.bk-option:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.bk-option-label {
  font-weight: 700;
  color: var(--text-strong);
}

.bk-option-hint {
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

.bk-check {
  flex-direction: row;
  align-items: flex-start;
  gap: 0.75rem;
}

.bk-check > span:last-child {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.bk-check-box {
  flex: none;
  display: grid;
  place-items: center;
  width: 1.4rem;
  height: 1.4rem;
  margin-top: 0.1rem;
  border: 1.5px solid var(--border-brand);
  border-radius: var(--radius-xs);
  background: var(--surface-card);
  color: var(--white);
  font-size: 0.85rem;
  font-weight: 700;
}

.bk-check.selected .bk-check-box {
  background: var(--brand);
  border-color: var(--brand);
}

.bk-gate {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}

.bk-gate .bk-step-text {
  margin: 0;
}

.bk-gate-link {
  font-weight: 700;
}

.bk-option-tag {
  position: absolute;
  top: -0.6rem;
  right: 0.75rem;
  padding: 2px 10px;
  background: var(--accent);
  color: var(--white);
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: var(--ls-wide);
  border-radius: var(--radius-pill);
}

.bk-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--sage-100);
  border-radius: var(--radius-md);
}

.bk-summary-label {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: var(--ls-wider);
  text-transform: uppercase;
  color: var(--brand-ink);
}

.bk-summary-text {
  font-weight: 600;
  color: var(--text-strong);
}

.bk-summary-price {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ---- Payment ---- */
.bk-pay {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.bk-pay-card {
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-lg);
}

.bk-pay-tag {
  align-self: flex-start;
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: var(--stone-100);
  color: var(--text-body);
}

.bk-pay-tag-green {
  background: var(--sage-100);
  color: var(--brand-ink);
}

.bk-pay-title {
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 700;
  margin: 0.6rem 0 0.75rem;
}

.bk-pay-points {
  margin: 0 0 1.25rem;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.9375rem;
}

.bk-button {
  margin-top: auto;
  border: none;
  cursor: pointer;
  padding: 13px 22px;
  background: var(--brand);
  color: var(--text-on-brand);
  font-size: 0.9375rem;
  font-weight: 700;
  border-radius: var(--radius-pill);
}

.bk-button:hover {
  background: var(--brand-hover);
}

.bk-button:disabled {
  opacity: 0.7;
  cursor: wait;
}

.bk-error {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  background: #fdf0ee;
  border: 1px solid #e8b4ab;
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  color: #8a2b1d;
}

.bk-placeholder {
  margin: auto 0 0;
  padding: 0.9rem 1rem;
  background: var(--stone-50);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

.bk-upi {
  display: flex;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.bk-qr {
  flex-shrink: 0;
  width: 150px;
  aspect-ratio: 1440 / 2000;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--stone-50);
}

.bk-qr img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.bk-qr-placeholder {
  font-size: var(--fs-xs);
  text-align: center;
  color: var(--text-muted);
}

.bk-upi-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.2rem;
  min-width: 0;
}

.bk-upi-amount {
  font-weight: 700;
  font-size: 1.125rem;
  color: var(--text-strong);
}

.bk-upi-label {
  font-size: var(--fs-xs);
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.bk-upi-id {
  font-weight: 600;
  font-size: var(--fs-sm);
  color: var(--text-strong);
  word-break: break-all;
}

.bk-copy {
  margin-top: 0.3rem;
  border: 1px solid var(--border-brand);
  background: var(--sage-50);
  color: var(--brand-ink);
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  cursor: pointer;
}

.bk-upi-app {
  margin-top: 0.3rem;
  font-size: var(--fs-sm);
  font-weight: 600;
}

.bk-pay-note {
  font-size: var(--fs-sm);
  color: var(--text-muted);
  margin: 0 0 1.25rem;
}

.bk-policy-note {
  margin: 1.25rem 0 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

.bk-policy-note a {
  font-weight: 600;
}

/* ---- Other options ---- */
.bk-other {
  margin-top: 3rem;
}

.bk-other-title {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 1rem;
}

.bk-other-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.bk-other-card {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 1.25rem;
  background: var(--surface-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.bk-other-card:hover {
  border-color: var(--border-brand);
}

.bk-other-label {
  font-weight: 700;
  color: var(--text-strong);
}

.bk-other-text {
  font-size: var(--fs-sm);
  color: var(--text-body);
}

.bk-other-link {
  margin-top: auto;
  padding-top: 0.4rem;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--brand-ink);
}

@media (max-width: 720px) {
  .bk-options-3,
  .bk-pay,
  .bk-other-grid {
    grid-template-columns: 1fr;
  }

  .bk-cal iframe {
    height: 1000px;
  }
}
</style>
