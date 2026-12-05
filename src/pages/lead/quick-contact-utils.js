export function getWhatsAppUrl(raw, country) {
  if (!raw) return ''
  let digits = String(raw).replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `https://wa.me/${digits}`
  }
  // If 10 digits without international country prefix, default based on country
  if (digits.length === 10) {
    if (country && /united states|usa|us\b/i.test(country)) {
      digits = '1' + digits
    } else {
      digits = '91' + digits
    }
  }
  return `https://wa.me/${digits}`
}

export function getLeadContacts(lead) {
  const phones = []
  const emails = []

  // Structured contact methods: phones
  const seenLast10 = new Set()
  const isSampleDigits = (d) => /^(.)\1{7,}$/.test(d) || d === '1234567890' || d === '0123456789'

  if (Array.isArray(lead?.contactMethods?.phones) && lead.contactMethods.phones.length > 0) {
    const rawList = lead.contactMethods.phones.filter((p) => p?.value && String(p.value).trim())
    rawList.forEach((p, idx) => {
      const dial = p.dial ? String(p.dial).trim() : ''
      const val = String(p.value).trim()
      const full = dial ? `${dial} ${val}` : val
      const digits = `${dial}${val}`.replace(/\D/g, '')
      const last10 = digits.slice(-10)

      if (!digits) return
      if (seenLast10.has(last10)) return
      // If there are other numbers on the lead, skip phantom dummy sample number
      if (rawList.length > 1 && isSampleDigits(digits)) return

      seenLast10.add(last10)
      phones.push({
        id: `phone-${idx}`,
        value: full,
        digits,
        type: p.type || (p.primary ? 'Primary' : 'Phone'),
        primary: !!p.primary,
      })
    })
  }

  // Fallback to lead.data (Contact, Phone, Mobile, Contact Number, Phone Number, WhatsApp)
  if (phones.length === 0) {
    const rawContact =
      lead?.data?.Contact ||
      lead?.data?.contact ||
      lead?.data?.Phone ||
      lead?.data?.phone ||
      lead?.data?.['Phone Number'] ||
      lead?.data?.['Contact Number'] ||
      lead?.data?.Mobile ||
      lead?.data?.mobile ||
      lead?.data?.WhatsApp ||
      lead?.data?.whatsapp ||
      lead?.extraFields?.["Primary Phone"] ||
      lead?.extraFields?.["Phone"] ||
      lead?.extraFields?.["Contact"] ||
      lead?.extraFields?.["Phone 1"] ||
      lead?.profile?.fieldSources?.["Primary Phone"] ||
      lead?.profile?.fieldSources?.["Phone"] ||
      lead?.profile?.fieldSources?.["Contact"] ||
      lead?.profile?.fieldSources?.["Phone 1"] ||
      (Array.isArray(lead?.profile?.phones) && lead.profile.phones[0])
    if (rawContact && String(rawContact).trim()) {
      const val = String(rawContact).trim()
      const digits = val.replace(/\D/g, '')
      if (digits) {
        seenLast10.add(digits.slice(-10))
        phones.push({
          id: 'phone-fallback',
          value: val,
          digits,
          type: (lead?.data?.WhatsApp || lead?.data?.whatsapp) ? 'WhatsApp' : 'Primary Phone',
          primary: true,
        })
      }
    }
  }

  // Dedicated WhatsApp number in lead.data if not already present
  const rawWa = lead?.data?.WhatsApp || lead?.data?.whatsapp
  if (rawWa && String(rawWa).trim()) {
    const waVal = String(rawWa).trim()
    const waDigits = waVal.replace(/\D/g, '')
    const waLast10 = waDigits.slice(-10)

    if (waDigits && !(phones.length > 0 && isSampleDigits(waDigits))) {
      const alreadyExists =
        seenLast10.has(waLast10) ||
        phones.some(
          (p) =>
            p.digits &&
            (p.digits === waDigits ||
              p.digits.endsWith(waDigits) ||
              waDigits.endsWith(p.digits) ||
              p.digits.slice(-10) === waLast10)
        )

      if (!alreadyExists) {
        seenLast10.add(waLast10)
        phones.push({
          id: 'phone-wa-data',
          value: waVal,
          digits: waDigits,
          type: 'WhatsApp',
          primary: false,
        })
      }
    }
  }

  // Structured contact methods: emails
  if (Array.isArray(lead?.contactMethods?.emails) && lead.contactMethods.emails.length > 0) {
    lead.contactMethods.emails.forEach((e, idx) => {
      if (e?.value && String(e.value).trim()) {
        const val = String(e.value).trim()
        emails.push({
          id: `email-${idx}`,
          value: val,
          type: e.type || (e.primary ? 'Primary' : 'Email'),
          primary: !!e.primary,
        })
      }
    })
  }

  // Fallback to lead.data (Email, email, Email Address, Email ID)
  if (emails.length === 0) {
    const rawEmail =
      lead?.data?.Email ||
      lead?.data?.email ||
      lead?.data?.['Email Address'] ||
      lead?.data?.['Email ID'] ||
      lead?.extraFields?.["Email"] ||
      lead?.extraFields?.["Primary Email"] ||
      lead?.extraFields?.["email"] ||
      lead?.profile?.fieldSources?.["Email"] ||
      lead?.profile?.fieldSources?.["Primary Email"] ||
      lead?.profile?.fieldSources?.["email"]
    if (rawEmail && String(rawEmail).trim()) {
      const val = String(rawEmail).trim()
      emails.push({
        id: 'email-fallback',
        value: val,
        type: 'Primary Email',
        primary: true,
      })
    }
  }

  return { phones, emails }
}

export const AUTOMATION_STORAGE_KEY = 'hcj_lead_email_automation_config_v1'
export const AUTOMATION_QUEUE_KEY = 'hcj_email_automation_queue_v1'

export function getEmailAutomationConfig(email) {
  if (!email) return { segment: 'B2B' }
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AUTOMATION_STORAGE_KEY) : null
    const store = raw ? JSON.parse(raw) : {}
    const key = String(email).trim().toLowerCase()
    return store[key] || { segment: 'B2B' }
  } catch {
    return { segment: 'B2B' }
  }
}

export function saveEmailAutomationConfig(email, config = {}) {
  if (!email) return
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AUTOMATION_STORAGE_KEY) : null
    const store = raw ? JSON.parse(raw) : {}
    const key = String(email).trim().toLowerCase()
    const prev = store[key] || {}
    const updated = {
      ...prev,
      ...config,
      updatedAt: new Date().toISOString(),
    }
    store[key] = updated
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTOMATION_STORAGE_KEY, JSON.stringify(store))
      window.dispatchEvent(
        new CustomEvent('hcj:email-automation-updated', {
          detail: { email: key, config: updated },
        })
      )
    }
    return updated
  } catch (err) {
    console.error('Failed to save email automation config:', err)
  }
}

export function getAllEmailAutomationConfigs() {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AUTOMATION_STORAGE_KEY) : null
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function enqueueEmailForAutomation(entry = {}) {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AUTOMATION_QUEUE_KEY) : null
    const queue = raw ? JSON.parse(raw) : []
    const item = {
      id: `auto_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ...entry,
      queuedAt: new Date().toISOString(),
      status: 'pending',
    }
    queue.unshift(item)
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTOMATION_QUEUE_KEY, JSON.stringify(queue.slice(0, 500)))
      window.dispatchEvent(
        new CustomEvent('hcj:email-automation-send', {
          detail: item,
        })
      )
    }
    return item
  } catch (err) {
    console.error('Failed to enqueue email for automation:', err)
    return null
  }
}

export function getAutomationQueue() {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AUTOMATION_QUEUE_KEY) : null
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

if (typeof window !== 'undefined') {
  window.__HCJ_EMAIL_AUTOMATION__ = {
    getConfig: getEmailAutomationConfig,
    getAllConfigs: getAllEmailAutomationConfigs,
    saveConfig: saveEmailAutomationConfig,
    enqueue: enqueueEmailForAutomation,
    getQueue: getAutomationQueue,
  }
}

const COUNTRY_MAP = {
  // United States & Territories
  us: { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'u.s.': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'u.s': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  usa: { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'u.s.a.': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'u.s.a': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'united states': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  'united states of america': { name: 'United States', flag: '🇺🇸', tz: 'America/New_York' },
  // India
  india: { name: 'India', flag: '🇮🇳', tz: 'Asia/Kolkata' },
  in: { name: 'India', flag: '🇮🇳', tz: 'Asia/Kolkata' },
  // UAE
  uae: { name: 'UAE', flag: '🇦🇪', tz: 'Asia/Dubai' },
  'united arab emirates': { name: 'UAE', flag: '🇦🇪', tz: 'Asia/Dubai' },
  dubai: { name: 'UAE (Dubai)', flag: '🇦🇪', tz: 'Asia/Dubai' },
  'abu dhabi': { name: 'UAE', flag: '🇦🇪', tz: 'Asia/Dubai' },
  // United Kingdom
  uk: { name: 'United Kingdom', flag: '🇬🇧', tz: 'Europe/London' },
  'united kingdom': { name: 'United Kingdom', flag: '🇬🇧', tz: 'Europe/London' },
  england: { name: 'United Kingdom', flag: '🇬🇧', tz: 'Europe/London' },
  london: { name: 'United Kingdom', flag: '🇬🇧', tz: 'Europe/London' },
  // Canada
  canada: { name: 'Canada', flag: '🇨🇦', tz: 'America/Toronto' },
  toronto: { name: 'Canada', flag: '🇨🇦', tz: 'America/Toronto' },
  vancouver: { name: 'Canada', flag: '🇨🇦', tz: 'America/Vancouver' },
  // Australia
  australia: { name: 'Australia', flag: '🇦🇺', tz: 'Australia/Sydney' },
  sydney: { name: 'Australia', flag: '🇦🇺', tz: 'Australia/Sydney' },
  melbourne: { name: 'Australia', flag: '🇦🇺', tz: 'Australia/Melbourne' },
  // Singapore
  singapore: { name: 'Singapore', flag: '🇸🇬', tz: 'Asia/Singapore' },
  // European Countries
  germany: { name: 'Germany', flag: '🇩🇪', tz: 'Europe/Berlin' },
  berlin: { name: 'Germany', flag: '🇩🇪', tz: 'Europe/Berlin' },
  france: { name: 'France', flag: '🇫🇷', tz: 'Europe/Paris' },
  paris: { name: 'France', flag: '🇫🇷', tz: 'Europe/Paris' },
  italy: { name: 'Italy', flag: '🇮🇹', tz: 'Europe/Rome' },
  rome: { name: 'Italy', flag: '🇮🇹', tz: 'Europe/Rome' },
  spain: { name: 'Spain', flag: '🇪🇸', tz: 'Europe/Madrid' },
  madrid: { name: 'Spain', flag: '🇪🇸', tz: 'Europe/Madrid' },
  switzerland: { name: 'Switzerland', flag: '🇨🇭', tz: 'Europe/Zurich' },
  netherlands: { name: 'Netherlands', flag: '🇳🇱', tz: 'Europe/Amsterdam' },
  amsterdam: { name: 'Netherlands', flag: '🇳🇱', tz: 'Europe/Amsterdam' },
  turkey: { name: 'Turkey', flag: '🇹🇷', tz: 'Europe/Istanbul' },
  // Middle East
  saudi: { name: 'Saudi Arabia', flag: '🇸🇦', tz: 'Asia/Riyadh' },
  'saudi arabia': { name: 'Saudi Arabia', flag: '🇸🇦', tz: 'Asia/Riyadh' },
  qatar: { name: 'Qatar', flag: '🇶🇦', tz: 'Asia/Qatar' },
  kuwait: { name: 'Kuwait', flag: '🇰🇼', tz: 'Asia/Kuwait' },
  oman: { name: 'Oman', flag: '🇴🇲', tz: 'Asia/Muscat' },
  // East & Southeast Asia
  japan: { name: 'Japan', flag: '🇯🇵', tz: 'Asia/Tokyo' },
  tokyo: { name: 'Japan', flag: '🇯🇵', tz: 'Asia/Tokyo' },
  china: { name: 'China', flag: '🇨🇳', tz: 'Asia/Shanghai' },
  'hong kong': { name: 'Hong Kong', flag: '🇭🇰', tz: 'Asia/Hong_Kong' },
  thailand: { name: 'Thailand', flag: '🇹🇭', tz: 'Asia/Bangkok' },
  malaysia: { name: 'Malaysia', flag: '🇲🇾', tz: 'Asia/Kuala_Lumpur' },
  indonesia: { name: 'Indonesia', flag: '🇮🇩', tz: 'Asia/Jakarta' },
  philippines: { name: 'Philippines', flag: '🇵🇭', tz: 'Asia/Manila' },
  pakistan: { name: 'Pakistan', flag: '🇵🇰', tz: 'Asia/Karachi' },
  bangladesh: { name: 'Bangladesh', flag: '🇧🇩', tz: 'Asia/Dhaka' },
  nepal: { name: 'Nepal', flag: '🇳🇵', tz: 'Asia/Kathmandu' },
  'new zealand': { name: 'New Zealand', flag: '🇳🇿', tz: 'Pacific/Auckland' },
  brazil: { name: 'Brazil', flag: '🇧🇷', tz: 'America/Sao_Paulo' },
  mexico: { name: 'Mexico', flag: '🇲🇽', tz: 'America/Mexico_City' },
  'south africa': { name: 'South Africa', flag: '🇿🇦', tz: 'Africa/Johannesburg' },
  egypt: { name: 'Egypt', flag: '🇪🇬', tz: 'Africa/Cairo' },
}

const US_STATE_ZONES = {
  // Eastern Time
  GA: 'America/New_York', GEORGIA: 'America/New_York',
  NY: 'America/New_York', 'NEW YORK': 'America/New_York',
  FL: 'America/New_York', FLORIDA: 'America/New_York',
  NC: 'America/New_York', 'NORTH CAROLINA': 'America/New_York',
  SC: 'America/New_York', 'SOUTH CAROLINA': 'America/New_York',
  VA: 'America/New_York', VIRGINIA: 'America/New_York',
  PA: 'America/New_York', PENNSYLVANIA: 'America/New_York',
  OH: 'America/New_York', OHIO: 'America/New_York',
  MI: 'America/New_York', MICHIGAN: 'America/New_York',
  NJ: 'America/New_York', 'NEW JERSEY': 'America/New_York',
  MA: 'America/New_York', MASSACHUSETTS: 'America/New_York',
  MD: 'America/New_York', MARYLAND: 'America/New_York',
  CT: 'America/New_York', CONNECTICUT: 'America/New_York',
  DC: 'America/New_York',
  // Central Time
  TX: 'America/Chicago', TEXAS: 'America/Chicago',
  IL: 'America/Chicago', ILLINOIS: 'America/Chicago',
  MN: 'America/Chicago', MINNESOTA: 'America/Chicago',
  WI: 'America/Chicago', WISCONSIN: 'America/Chicago',
  MO: 'America/Chicago', MISSOURI: 'America/Chicago',
  TN: 'America/Chicago', TENNESSEE: 'America/Chicago',
  LA: 'America/Chicago', LOUISIANA: 'America/Chicago',
  AL: 'America/Chicago', ALABAMA: 'America/Chicago',
  OK: 'America/Chicago', OKLAHOMA: 'America/Chicago',
  KS: 'America/Chicago', KANSAS: 'America/Chicago',
  IA: 'America/Chicago', IOWA: 'America/Chicago',
  // Mountain Time
  CO: 'America/Denver', COLORADO: 'America/Denver',
  AZ: 'America/Phoenix', ARIZONA: 'America/Phoenix',
  UT: 'America/Denver', UTAH: 'America/Denver',
  NM: 'America/Denver', 'NEW MEXICO': 'America/Denver',
  // Pacific Time
  CA: 'America/Los_Angeles', CALIFORNIA: 'America/Los_Angeles',
  WA: 'America/Los_Angeles', WASHINGTON: 'America/Los_Angeles',
  OR: 'America/Los_Angeles', OREGON: 'America/Los_Angeles',
  NV: 'America/Los_Angeles', NEVADA: 'America/Los_Angeles',
  // AK & HI
  AK: 'America/Anchorage', ALASKA: 'America/Anchorage',
  HI: 'Pacific/Honolulu', HAWAII: 'Pacific/Honolulu',
}

export function getLeadCountryAndTime(lead, refDate = new Date()) {
  let countryName = 'United States'
  let flag = '🇺🇸'
  let timeZone = 'America/New_York'

  if (!lead) {
    return formatTimeForZone(timeZone, countryName, flag, refDate)
  }

  // 1. Check direct country field
  const rawCountry = (
    lead?.data?.Country ||
    lead?.data?.country ||
    lead?.data?.['Current Country'] ||
    lead?.data?.['Country / Region'] ||
    lead?.profile?.country ||
    lead?.country ||
    lead?.profile?.fieldSources?.['Country'] ||
    lead?.extraFields?.['Country'] ||
    ''
  ).trim().toLowerCase()

  // 2. Check state
  const rawState = (
    lead?.data?.State ||
    lead?.data?.state ||
    lead?.data?.['State / Province'] ||
    lead?.profile?.state ||
    lead?.profile?.fieldSources?.['State'] ||
    ''
  ).trim().toUpperCase()

  // 3. Check city
  const rawCity = (
    lead?.data?.City ||
    lead?.data?.city ||
    lead?.profile?.city ||
    lead?.profile?.fieldSources?.['City'] ||
    ''
  ).trim().toLowerCase()

  // 4. Check address / remarks pool
  const pool = [
    lead?.data?.Address,
    lead?.data?.Location,
    lead?.data?.Remarks,
    lead?.profile?.description,
  ].filter(Boolean).join(' ').toLowerCase()

  // 5. Check phone numbers for international dial codes
  const rawPhones = [
    lead?.data?.Phone,
    lead?.data?.phone,
    lead?.data?.Contact,
    lead?.data?.Mobile,
    ...(Array.isArray(lead?.contactMethods?.phones) ? lead.contactMethods.phones.map((p) => p?.value) : []),
  ].filter(Boolean)

  let phonePrefixMatch = null
  for (const ph of rawPhones) {
    const digits = String(ph).replace(/\D/g, '')
    if (ph.includes('+91') || (digits.startsWith('91') && digits.length === 12)) {
      phonePrefixMatch = { country: 'India', flag: '🇮🇳', tz: 'Asia/Kolkata' }
      break
    } else if (ph.includes('+44') || (digits.startsWith('44') && digits.length >= 11)) {
      phonePrefixMatch = { country: 'United Kingdom', flag: '🇬🇧', tz: 'Europe/London' }
      break
    } else if (ph.includes('+971') || (digits.startsWith('971') && digits.length >= 11)) {
      phonePrefixMatch = { country: 'UAE', flag: '🇦🇪', tz: 'Asia/Dubai' }
      break
    } else if (ph.includes('+61') || (digits.startsWith('61') && digits.length >= 10)) {
      phonePrefixMatch = { country: 'Australia', flag: '🇦🇺', tz: 'Australia/Sydney' }
      break
    } else if (ph.includes('+1') || (digits.startsWith('1') && digits.length === 11)) {
      phonePrefixMatch = { country: 'United States', flag: '🇺🇸', tz: 'America/New_York' }
      break
    }
  }

  // Explicit Time Zone on lead
  const savedTz =
    lead?.data?.['Time Zone'] ||
    lead?.data?.Timezone ||
    lead?.data?.timezone ||
    lead?.profile?.timeZone

  // Resolve matching state for US timezone
  if (rawState && US_STATE_ZONES[rawState]) {
    countryName = 'United States'
    flag = '🇺🇸'
    timeZone = US_STATE_ZONES[rawState]
  } else if (rawCountry && COUNTRY_MAP[rawCountry]) {
    const match = COUNTRY_MAP[rawCountry]
    countryName = match.name
    flag = match.flag
    timeZone = match.tz
  } else if (rawCity && COUNTRY_MAP[rawCity]) {
    const match = COUNTRY_MAP[rawCity]
    countryName = match.name
    flag = match.flag
    timeZone = match.tz
  } else if (phonePrefixMatch) {
    countryName = phonePrefixMatch.country
    flag = phonePrefixMatch.flag
    timeZone = phonePrefixMatch.tz
  } else if (pool.includes('atlanta') || pool.includes('georgia') || pool.includes(' ga ')) {
    countryName = 'United States'
    flag = '🇺🇸'
    timeZone = 'America/New_York'
  } else if (pool.includes('houston') || pool.includes('texas') || pool.includes(' tx ')) {
    countryName = 'United States'
    flag = '🇺🇸'
    timeZone = 'America/Chicago'
  } else if (pool.includes('california') || pool.includes('los angeles') || pool.includes(' ca ')) {
    countryName = 'United States'
    flag = '🇺🇸'
    timeZone = 'America/Los_Angeles'
  } else if (pool.includes('surat') || pool.includes('mumbai') || pool.includes('india')) {
    countryName = 'India'
    flag = '🇮🇳'
    timeZone = 'Asia/Kolkata'
  } else if (pool.includes('dubai') || pool.includes('uae')) {
    countryName = 'UAE'
    flag = '🇦🇪'
    timeZone = 'Asia/Dubai'
  } else if (pool.includes('london') || pool.includes('uk') || pool.includes('england')) {
    countryName = 'United Kingdom'
    flag = '🇬🇧'
    timeZone = 'Europe/London'
  }

  // If lead has an explicitly saved time zone, respect it
  if (savedTz && savedTz !== '—') {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: savedTz })
      timeZone = savedTz
    } catch {}
  }

  return formatTimeForZone(timeZone, countryName, flag, refDate)
}

function formatTimeForZone(timeZone, countryName, flag, dateObj) {
  try {
    const now = dateObj instanceof Date ? dateObj : new Date(dateObj)

    const time = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(now)

    const date = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(now)

    const tzAbbr =
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        timeZoneName: 'short',
      })
        .formatToParts(now)
        .find((p) => p.type === 'timeZoneName')?.value || ''

    const hour = parseInt(
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour: 'numeric',
        hourCycle: 'h23',
      }).format(now),
      10
    )

    const isBusinessHours = hour >= 9 && hour < 18

    let cleanTzAbbr = tzAbbr
    const KNOWN_TZ_ABBR = {
      'Asia/Kolkata': 'IST',
      'Asia/Calcutta': 'IST',
      'Asia/Dubai': 'GST',
      'Europe/London': 'GMT',
      'Asia/Singapore': 'SGT',
      'Asia/Tokyo': 'JST',
      'Australia/Sydney': 'AEST',
      'Australia/Melbourne': 'AEST',
      'America/New_York': 'EST',
      'America/Chicago': 'CST',
      'America/Denver': 'MST',
      'America/Phoenix': 'MST',
      'America/Los_Angeles': 'PST',
      'America/Anchorage': 'AKST',
      'Pacific/Honolulu': 'HST',
      'America/Toronto': 'EST',
      'America/Vancouver': 'PST',
    }
    if (KNOWN_TZ_ABBR[timeZone]) {
      cleanTzAbbr = KNOWN_TZ_ABBR[timeZone]
    } else if (cleanTzAbbr.startsWith('GMT+') || cleanTzAbbr.startsWith('GMT-')) {
      if (timeZone.includes('Kolkata')) cleanTzAbbr = 'IST'
      else if (timeZone.includes('Dubai')) cleanTzAbbr = 'GST'
      else if (timeZone.includes('London')) cleanTzAbbr = 'GMT'
    }

    let countryCode = 'US'
    const cn = String(countryName || '').toLowerCase()
    if (cn.includes('india')) countryCode = 'IN'
    else if (cn.includes('united kingdom') || cn.includes('uk') || cn.includes('england')) countryCode = 'GB'
    else if (cn.includes('uae') || cn.includes('emirates') || cn.includes('dubai')) countryCode = 'AE'
    else if (cn.includes('canada')) countryCode = 'CA'
    else if (cn.includes('australia')) countryCode = 'AU'
    else if (cn.includes('germany')) countryCode = 'DE'
    else if (cn.includes('france')) countryCode = 'FR'
    else if (cn.includes('singapore')) countryCode = 'SG'
    else if (cn.includes('united states') || cn.includes('usa') || cn.includes('us')) countryCode = 'US'

    let shortCountry = countryName
    if (countryCode === 'US' || countryName === 'United States' || cn === 'us' || cn === 'usa' || cn.includes('united states') || cn.startsWith('u.s')) {
      shortCountry = 'USA'
    } else if (countryCode === 'GB' || countryName === 'United Kingdom' || cn.includes('united kingdom')) {
      shortCountry = 'UK'
    } else if (countryCode === 'AE' || countryName.includes('UAE') || countryName.includes('United Arab Emirates')) {
      shortCountry = 'UAE'
    } else if (countryCode === 'IN' || countryName === 'India') {
      shortCountry = 'India'
    }

    return {
      countryName,
      shortCountry,
      countryCode,
      flag,
      timeZone,
      time,
      date,
      tzAbbr: cleanTzAbbr,
      hour,
      isBusinessHours,
    }
  } catch (err) {
    return {
      countryName,
      shortCountry: countryName === 'United States' ? 'USA' : countryName,
      countryCode: 'US',
      flag,
      timeZone,
      time: '—',
      date: '',
      tzAbbr: '',
      hour: 12,
      isBusinessHours: true,
    }
  }
}

