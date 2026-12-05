import { parseAddress } from './address-parser.js'

/**
 * Capitalizes every word in a string cleanly (Title Case)
 */
export function toTitleCase(str) {
  if (!str) return ''
  return str
    .toLowerCase()
    .replace(/(?:^|\s|-|\.)\S/g, (c) => c.toUpperCase())
}

/**
 * Splits a full name into First Name, Middle Name, Last Name
 */
export function splitFullName(fullName) {
  const trimmed = (fullName || '').trim()
  if (!trimmed) return { 'First Name': '', 'Middle Name': '', 'Last Name': '' }
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return { 'First Name': parts[0], 'Middle Name': '', 'Last Name': '' }
  } else if (parts.length === 2) {
    return { 'First Name': parts[0], 'Middle Name': '', 'Last Name': parts[1] }
  } else {
    return {
      'First Name': parts[0],
      'Middle Name': parts.slice(1, -1).join(' '),
      'Last Name': parts[parts.length - 1],
    }
  }
}

/**
 * Intelligent Lead Text Parser
 * Takes raw text, comma-separated lists, key-value lines, or paragraphs
 * and extracts structured lead attributes.
 */
export function parseLeadParagraph(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return {
      values: {},
      contactMethods: { phones: [], emails: [] },
    }
  }

  const values = {
    'Full Name': '',
    'First Name': '',
    'Middle Name': '',
    'Last Name': '',
    Gender: '',
    'Company Name': '',
    'Business Category': '',
    'Company Type': '',
    'Company Register No': '',
    Address: '',
    'Address Type': 'Office',
    Country: '',
    State: '',
    City: '',
    Area: '',
    'Zip Code / Postal Code': '',
    Street: '',
    'LinkedIn URL': '',
    'Facebook URL': '',
    'Instagram URL': '',
    'Twitter / X URL': '',
    Website: '',
    WhatsApp: '',
    'Assigned To': '',
    'Assigned By': '',
    Notes: '',
    Remarks: '',
    'Calling Status': '',
    Status: 'New',
  }

  const detectedEmails = []
  const detectedPhones = []

  // Normalize delimiters & spacing
  const normalized = rawText
    .replace(/,+(?=https?:\/\/)/gi, ', ')
    .replace(/,+/g, ', ')
    .replace(/[\u2013\u2014]/g, '-')
    .trim()

  // 1. Extract Emails globally
  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g
  const matchedEmails = normalized.match(emailRegex) || []
  matchedEmails.forEach((email, idx) => {
    if (!detectedEmails.some((e) => e.value.toLowerCase() === email.toLowerCase())) {
      detectedEmails.push({
        id: `email-${idx}`,
        value: email,
        type: idx === 0 ? 'Primary' : 'Work',
        primary: idx === 0,
      })
    }
  })

  // 2. Extract URLs & Social Media globally
  const urlRegex = /(https?:\/\/[^\s,;)]+)/g
  const matchedUrls = normalized.match(urlRegex) || []
  matchedUrls.forEach((url) => {
    const cleanUrl = url.replace(/[.,;)]+$/, '')
    if (/linkedin\.com/i.test(cleanUrl) && !values['LinkedIn URL']) {
      values['LinkedIn URL'] = cleanUrl
    } else if (/facebook\.com/i.test(cleanUrl) && !values['Facebook URL']) {
      values['Facebook URL'] = cleanUrl
    } else if (/instagram\.com/i.test(cleanUrl) && !values['Instagram URL']) {
      values['Instagram URL'] = cleanUrl
    } else if (/(twitter\.com|x\.com)/i.test(cleanUrl) && !values['Twitter / X URL']) {
      values['Twitter / X URL'] = cleanUrl
    } else if (!values['Website'] && !/linkedin|facebook|instagram|twitter|x\.com/i.test(cleanUrl)) {
      values['Website'] = cleanUrl
    }
  })

  // Check generic domain without http (e.g. www.example.com or example.com)
  if (!values['Website']) {
    const domainMatch = normalized.match(/\b(?:www\.)?([a-zA-Z0-9-]+\.(?:com|org|net|in|co|io|biz|ae|uk))\b/i)
    if (domainMatch && !/@/.test(domainMatch[0]) && !/linkedin|facebook|instagram|twitter/i.test(domainMatch[0])) {
      values['Website'] = domainMatch[0].startsWith('http') ? domainMatch[0] : `https://${domainMatch[0]}`
    }
  }

  // 3. Extract Phones & WhatsApp globally (prioritizing valid formatted telephone numbers)
  const phonePattern = /(?:\+?1[\s.-]?)?\(?([2-9]\d{2})\)?[\s.-]?([2-9]\d{2})[\s.-]?(\d{4})\b|(?:\+|00)(\d{1,3})[\s.-]?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}\b/g
  let phoneMatch
  while ((phoneMatch = phonePattern.exec(normalized)) !== null) {
    const rawMatch = phoneMatch[0].trim()
    const prefixContext = normalized.slice(Math.max(0, phoneMatch.index - 25), phoneMatch.index).toLowerCase()
    if (/apn|parcel|lot\s*sq|tax|pin|recorded|built/i.test(prefixContext)) {
      continue
    }
    const digits = rawMatch.replace(/\D/g, '')
    if (digits.length >= 7 && digits.length <= 15) {
      let dial = '+91'
      let num = digits

      if (rawMatch.startsWith('+1') || (digits.length === 11 && digits.startsWith('1'))) {
        dial = '+1'
        num = digits.slice(-10)
      } else if (rawMatch.startsWith('+44')) {
        dial = '+44'  
        num = digits.slice(-10)
      } else if (rawMatch.startsWith('+971')) {
        dial = '+971'
        num = digits.slice(-9)
      } else if (rawMatch.startsWith('+91') || (digits.length === 12 && digits.startsWith('91'))) {
        dial = '+91'
        num = digits.slice(-10)
      } else if (digits.length === 10) {
        dial = '+1'
        num = digits
      }

      if (!detectedPhones.some((p) => p.value === num && p.dial === dial)) {
        const isWhatsAppContext = new RegExp('whatsapp.*' + rawMatch.replace(/[+()]/g, '\\$&'), 'i').test(normalized)
        detectedPhones.push({
          id: `phone-${detectedPhones.length}`,
          dial,
          value: num,
          type: isWhatsAppContext ? 'WhatsApp' : detectedPhones.length === 0 ? 'Mobile' : 'Office',
          primary: detectedPhones.length === 0,
        })

        if (isWhatsAppContext && !values['WhatsApp']) {
          values['WhatsApp'] = `${dial} ${num}`
        }
      }
    }
  }

  if (!values['WhatsApp'] && detectedPhones.length > 0) {
    const primaryPhone = detectedPhones.find((p) => p.primary) || detectedPhones[0]
    values['WhatsApp'] = `${primaryPhone.dial} ${primaryPhone.value}`
  }

  // 4. Try Line-by-Line Key-Value Extraction first
  const lines = normalized.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  let kvMatchedCount = 0

  lines.forEach((line) => {
    const kvMatch = line.match(/^([^:\-–]+)[:\-–]\s*(.+)$/i)
    if (kvMatch) {
      const rawKey = kvMatch[1].trim().toLowerCase()
      const val = kvMatch[2].trim()

      if (/^(name|full name|client|customer|lead name)$/i.test(rawKey)) {
        values['Full Name'] = toTitleCase(val)
        kvMatchedCount++
      } else if (/^(first name|fname)$/i.test(rawKey)) {
        values['First Name'] = toTitleCase(val)
        kvMatchedCount++
      } else if (/^(middle name|mname)$/i.test(rawKey)) {
        values['Middle Name'] = toTitleCase(val)
        kvMatchedCount++
      } else if (/^(last name|lname|surname)$/i.test(rawKey)) {
        values['Last Name'] = toTitleCase(val)
        kvMatchedCount++
      } else if (/^(company|company name|firm|organization|business)$/i.test(rawKey)) {
        values['Company Name'] = val
        kvMatchedCount++
      } else if (/^(category|business category|industry)$/i.test(rawKey)) {
        values['Business Category'] = val
        kvMatchedCount++
      } else if (/^(company type|org type)$/i.test(rawKey)) {
        values['Company Type'] = val
        kvMatchedCount++
      } else if (/^(company reg|register no|registration no|gst|gstin|tan|cin)$/i.test(rawKey)) {
        values['Company Register No'] = val
        kvMatchedCount++
      } else if (/^(address|office address|location)$/i.test(rawKey)) {
        values['Address'] = val
        kvMatchedCount++
      } else if (/^(city)$/i.test(rawKey)) {
        values['City'] = val
        kvMatchedCount++
      } else if (/^(state|province)$/i.test(rawKey)) {
        values['State'] = val
        kvMatchedCount++
      } else if (/^(country)$/i.test(rawKey)) {
        values['Country'] = val
        kvMatchedCount++
      } else if (/^(pincode|pin code|zip|zip code|postal code)$/i.test(rawKey)) {
        values['Zip Code / Postal Code'] = val
        kvMatchedCount++
      } else if (/^(area|locality)$/i.test(rawKey)) {
        values['Area'] = val
        kvMatchedCount++
      } else if (/^(street|road)$/i.test(rawKey)) {
        values['Street'] = val
        kvMatchedCount++
      } else if (/^(whatsapp|wa)$/i.test(rawKey)) {
        values['WhatsApp'] = val
        kvMatchedCount++
      } else if (/^(calling status|call status)$/i.test(rawKey)) {
        values['Calling Status'] = val
        kvMatchedCount++
      } else if (/^(status|lead status)$/i.test(rawKey)) {
        values['Status'] = val
        kvMatchedCount++
      } else if (/^(assigned to|assignee|agent)$/i.test(rawKey)) {
        values['Assigned To'] = val
        kvMatchedCount++
      } else if (/^(assigned by)$/i.test(rawKey)) {
        values['Assigned By'] = val
        kvMatchedCount++
      } else if (/^(gender|sex)$/i.test(rawKey)) {
        values['Gender'] = toTitleCase(val)
        kvMatchedCount++
      } else if (/^(notes|note|requirement|details)$/i.test(rawKey)) {
        values['Notes'] = val
        kvMatchedCount++
      } else if (/^(remarks|remark)$/i.test(rawKey)) {
        values['Remarks'] = val
        kvMatchedCount++
      }
    }
  })

  // 5. If Key-Value matched fewer than 3 fields, use Segment-Based Delimited & Freeform Extraction
  if (kvMatchedCount < 3) {
    const segments = normalized
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const gstRegex = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i
    const panRegex = /^[A-Z]{5}\d{4}[A-Z]$/i
    const cinRegex = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i
    const tanRegex = /^[A-Z]{4}\d{5}[A-Z]$/i

    const companyTypeRegex = /^(private limited|pvt\.?\s*ltd\.?|public limited|llp|limited liability partnership|partnership|sole proprietorship|proprietorship|llc|corporation|inc\.?)$/i
    const callingStatusRegex = /^(interested|intrested|intersted|intrest|not interested|not intrested|busy|follow up|call back|not reachable|ringing|wrong number)$/i
    const leadStatusRegex = /^(new|in progress|converted|follow up|contacted|not interested|lost|won)$/i
    const businessCatRegex = /^(b2b|b2c|d2c|wholesale|retail|diamond manufacturer|jewellery manufacturer|jewelry manufacturer|diamond wholesaler|jewellery wholesaler|diamond retailer|jewellery retailer|diamond trader|diamond merchant|gemstone dealer|gemstone merchant|bullion dealer|manufacturer|wholesaler|retailer|trader|merchant|dealer|broker|exporter|importer|distributor|e-commerce|supplier)$/i

    const isPhoneSegment = (s) => {
      const digits = s.replace(/\D/g, '')
      return digits.length >= 7 && digits.length <= 15 && /(?:(?:\+|00)\d{1,3})?[\s.-]?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}/.test(s)
    }

    const isCorporateName = (s) => {
      if (gstRegex.test(s) || companyTypeRegex.test(s) || businessCatRegex.test(s) || callingStatusRegex.test(s) || leadStatusRegex.test(s)) return false
      if (/\b(bourse|street|road|avenue|complex|tekri|apt|apartment|nagar)\b/i.test(s)) return false
      return (
        /\b(pvt\.?\s*ltd\.?|limited|llc|inc|corp|co\.|enterprises|jewel|gem|diamond|traders|exports|imports|studios|group|holdings|solutions|technologies|associates|brothers|sons)\b/i.test(s) ||
        /(tech|infotech|soft|technologies|solutions|enterprises|systems|works|industries|gems|jewels|jewellery|diamonds|agency|media)$/i.test(s)
      )
    }

    const isPersonName = (s) => {
      const words = s.split(/\s+/).filter(Boolean)
      if (words.length < 2 || words.length > 4) return false
      if (/[@\d/:_]/.test(s)) return false
      if (
        isCorporateName(s) ||
        companyTypeRegex.test(s) ||
        businessCatRegex.test(s) ||
        callingStatusRegex.test(s) ||
        leadStatusRegex.test(s)
      ) {
        return false
      }
      if (/\b(bourse|complex|mumbai|delhi|surat|india|street|road|avenue|tower|plaza|nagar|bazaar|floor|flat|apt|apartment|tekri)\b/i.test(s)) {
        return false
      }
      return words.every((w) => /^[a-zA-Z][a-zA-Z.-]*$/.test(w))
    }

    const isAddressToken = (s) => {
      return (
        /\b(india|bharat|usa|united states|uk|uae|maharashtra|gujarat|mumbai|surat|delhi|bourse|complex|street|road|bkc|bandra|nagar|avenue|tower|building|floor|flat|apt|apartment|tekri|society|rander|pincode|pin|postal|\d{5,6})\b/i.test(s) ||
        /^[a-z0-9-]+\s+(?:narayan|buag|apt|apartment|building|tower|street|road|plaza|complex|nagar)/i.test(s)
      )
    }

    const addressSegments = []

    for (const seg of segments) {
      if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(seg)) {
        continue
      } else if (/^https?:\/\//i.test(seg)) {
        continue
      } else if (isPhoneSegment(seg)) {
        continue
      } else if (/^(male|female|m|f|others|prefer not to say)$/i.test(seg)) {
        values['Gender'] = /^f/i.test(seg) ? 'Female' : 'Male'
      } else if (gstRegex.test(seg) || panRegex.test(seg) || cinRegex.test(seg) || tanRegex.test(seg)) {
        if (!values['Company Register No']) values['Company Register No'] = seg
      } else if (companyTypeRegex.test(seg)) {
        if (!values['Company Type']) values['Company Type'] = toTitleCase(seg)
      } else if (callingStatusRegex.test(seg)) {
        values['Calling Status'] = /not/i.test(seg) ? 'Not Interested' : 'Interested'
      } else if (leadStatusRegex.test(seg)) {
        values['Status'] = toTitleCase(seg)
      } else if (businessCatRegex.test(seg)) {
        if (!values['Business Category']) {
          values['Business Category'] = /b2b|b2c|d2c/i.test(seg) ? seg.toUpperCase() : toTitleCase(seg)
        }
      } else if (isCorporateName(seg)) {
        if (!values['Company Name']) values['Company Name'] = seg
      } else if (isPersonName(seg)) {
        if (!values['Full Name']) values['Full Name'] = toTitleCase(seg)
      } else if (isAddressToken(seg)) {
        addressSegments.push(seg)
      } else if (/^(i want|looking for|need|require|interested in|please|client|inquiry|budget)\b/i.test(seg) || (!isAddressToken(seg) && seg.split(/\s+/).length >= 4)) {
        if (!values['Notes']) values['Notes'] = seg
      } else {
        if (!values['Company Name'] && /^[A-Z][a-zA-Z0-9&.-]+$/.test(seg)) {
          values['Company Name'] = seg
        } else if (isAddressToken(seg) || /\b(apt|road|street|nagar|house|plot|flat)\b/i.test(seg)) {
          addressSegments.push(seg)
        }
      }
    }

    if (addressSegments.length > 0 && !values['Address']) {
      values['Address'] = addressSegments.join(', ')
    }
  }

  // 6. Natural Language / Fallback Keyword Detection (if fields still empty)
  if (!values['Company Type']) {
    if (/private limited|pvt\.?\s*ltd/i.test(normalized)) values['Company Type'] = 'Private Limited'
    else if (/public limited/i.test(normalized)) values['Company Type'] = 'Public Limited'
    else if (/partnership/i.test(normalized)) values['Company Type'] = 'Partnership'
    else if (/sole proprietorship|proprietor/i.test(normalized)) values['Company Type'] = 'Sole Proprietorship'
    else if (/llc/i.test(normalized)) values['Company Type'] = 'LLC'
  }

  if (!values['Calling Status']) {
    if (/not interested|not intrested/i.test(normalized)) values['Calling Status'] = 'Not Interested'
    else if (/interested|intrested/i.test(normalized)) values['Calling Status'] = 'Interested'
    else if (/busy/i.test(normalized)) values['Calling Status'] = 'Busy'
  }

  if (values['Status'] === 'New') {
    if (/converted|won/i.test(normalized)) values['Status'] = 'Converted'
    else if (/in progress|working/i.test(normalized)) values['Status'] = 'In Progress'
    else if (/follow up|callback/i.test(normalized)) values['Status'] = 'Follow Up'
    else if (/contacted/i.test(normalized)) values['Status'] = 'Contacted'
  }

  if (!values['Business Category']) {
    const catMatch = normalized.match(/\b(b2b|b2c|d2c|diamond manufacturer|jewellery manufacturer|jewelry manufacturer|diamond wholesaler|jewellery wholesaler|diamond retailer|jewellery retailer|diamond trader|diamond merchant|gemstone dealer|gemstone merchant|bullion dealer|manufacturer|wholesaler|retailer|trader|broker|exporter|importer)\b/i)
    if (catMatch) {
      values['Business Category'] = /b2b|b2c|d2c/i.test(catMatch[0]) ? catMatch[0].toUpperCase() : toTitleCase(catMatch[0])
    }
  }

  // 7. Sync Name Fields & Gender
  if (values['Full Name']) {
    const split = splitFullName(values['Full Name'])
    values['First Name'] = split['First Name']
    values['Middle Name'] = split['Middle Name']
    values['Last Name'] = split['Last Name']

    if (!values['Gender']) {
      if (/\b(bhai|mr\.|kumar|singh|lal|raj|rohan|prince|david|alex|rahul|amit|suresh)\b/i.test(values['Full Name'])) {
        values['Gender'] = 'Male'
      } else if (/\b(ben|mrs\.|ms\.|devi|kumari|kaur|priya|anita|pooja)\b/i.test(values['Full Name'])) {
        values['Gender'] = 'Female'
      }
    }
  }

  if (!values['Gender']) {
    if (/\b(mr\.|male|gentleman|sir)\b/i.test(normalized)) values['Gender'] = 'Male'
    else if (/\b(mrs\.|ms\.|female|madam|lady)\b/i.test(normalized)) values['Gender'] = 'Female'
  }

  // 8. Address Geocoding & Parsing
  const addressSource = values['Address'] || normalized
  const parsedAddr = parseAddress(addressSource)
  if (parsedAddr) {
    if (!values['Country'] && parsedAddr.Country) values['Country'] = parsedAddr.Country
    if (!values['State'] && parsedAddr.State) values['State'] = parsedAddr.State
    if (!values['City'] && parsedAddr.City) values['City'] = parsedAddr.City
    if (!values['Area'] && parsedAddr.Area) values['Area'] = parsedAddr.Area
    if (!values['Zip Code / Postal Code'] && parsedAddr['Zip Code / Postal Code']) {
      values['Zip Code / Postal Code'] = parsedAddr['Zip Code / Postal Code']
    }
    if (!values['Street'] && parsedAddr.Street) values['Street'] = parsedAddr.Street
  }

  // 9. Integrate Full Dossier Details if present
  const fullDossier = parseFullDossierDetails(rawText);
  if (fullDossier && Object.keys(fullDossier).length > 0) {
    if (fullDossier["Full Name"] && !values["Full Name"]) values["Full Name"] = fullDossier["Full Name"];
    if (fullDossier["First Name"] && !values["First Name"]) values["First Name"] = fullDossier["First Name"];
    if (fullDossier["Middle Name"] && !values["Middle Name"]) values["Middle Name"] = fullDossier["Middle Name"];
    if (fullDossier["Last Name"] && !values["Last Name"]) values["Last Name"] = fullDossier["Last Name"];
    if (fullDossier["Current Employer / Company"] && (!values["Company Name"] || values["Company Name"] === "IL")) {
      values["Company Name"] = fullDossier["Current Employer / Company"];
    }
    if (fullDossier["Job Title / Designation"] && !values["Designation"]) {
      values["Designation"] = fullDossier["Job Title / Designation"];
    }
    if (fullDossier["Current Residence Address"] && !values["Address"]) values["Address"] = fullDossier["Current Residence Address"];
    if (fullDossier["Street Address"] && !values["Street"]) values["Street"] = fullDossier["Street Address"];
    if (fullDossier["City"] && (!values["City"] || values["City"].includes("IL"))) values["City"] = fullDossier["City"];
    if (fullDossier["State"] && !values["State"]) values["State"] = fullDossier["State"];
    if (fullDossier["Country"]) values["Country"] = fullDossier["Country"];
    if (fullDossier["Zip Code / Postal Code"] && !values["Zip Code / Postal Code"]) {
      values["Zip Code / Postal Code"] = fullDossier["Zip Code / Postal Code"];
    }
    if (!values["Website"] && (fullDossier["Instagram"] || fullDossier["Linktree"] || fullDossier["Website"])) {
      values["Website"] = fullDossier["Instagram"] || fullDossier["Linktree"] || fullDossier["Website"];
    }

    // Phone numbers from dossier
    Object.keys(fullDossier).forEach((k) => {
      if (/^(Primary Phone|Alternate Phone \d+)/i.test(k)) {
        const pRaw = fullDossier[k];
        const pDigits = pRaw.replace(/\D/g, "").slice(-10);
        if (pDigits.length === 10 && !detectedPhones.some((p) => p.value === pDigits)) {
          const isPrimary = /Primary/i.test(k);
          const pObj = {
            id: `phone-dossier-${k.toLowerCase().replace(/\s+/g, "-")}`,
            dial: "+1",
            value: pDigits,
            type: /wireless|mobile/i.test(pRaw) ? "Mobile" : "Office",
            primary: isPrimary,
          };
          if (isPrimary) detectedPhones.unshift(pObj);
          else detectedPhones.push(pObj);
        }
      }
    });

    // Emails from dossier
    Object.keys(fullDossier).forEach((k) => {
      if (/email/i.test(k)) {
        const em = String(fullDossier[k]).trim();
        if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(em)) {
          if (!detectedEmails.some((e) => e.value.toLowerCase() === em.toLowerCase())) {
            detectedEmails.push({
              id: `email-dossier-${detectedEmails.length}`,
              value: em,
              type: /primary/i.test(k) ? "Work" : "Personal",
              primary: detectedEmails.length === 0,
            });
          }
        }
      }
    });
  }

  return {
    values,
    extraFields: fullDossier,
    contactMethods: {
      phones: detectedPhones,
      emails: detectedEmails,
    },
  };
}

/**
 * Intelligent Lead Extractor for complex background reports, unstructured text,
 * profiles, and freeform notes.
 */
export function extractIntelligentLeadInfo(rawText) {
  const text = (rawText || '').trim();
  if (!text) return { fullName: '', companyName: '', city: '', emails: [], phones: [] };

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let fullName = '';
  let companyName = '';
  let city = '';

  const label = (pattern) => {
    const m = text.match(new RegExp(`(?:^|[\\n;,]|\\band\\s+)\\s*(?:${pattern})\\s*:\\s*([^\\n;,]+)`, 'i'));
    return m ? m[1].replace(/^(?:and\s+)/i, '').trim() : '';
  };

  // 1. Check explicit labels first
  fullName = label('full name|name|client|contact person|customer');
  companyName = label('company|company name|business|organization|firm');
  city = label('city');

  // Explicit label with newline (e.g. "Full Name:\n  Hammad X Asghar")
  if (!fullName) {
    const fnMatch = text.match(/(?:^|\n)\s*(?:and\s+)?Full Name:\s*\n+([^\n]+)/i);
    if (fnMatch && fnMatch[1].trim()) fullName = fnMatch[1].trim();
  }

  // 2. Intelligent Full Name Detection
  if (!fullName && lines.length > 0) {
    const firstLineClean = lines[0]
      .replace(/^(?:and\s+)?(?:full\s*name|name|client|contact(?:\s*person)?)\s*:\s*/i, '')
      .replace(/#[a-zA-Z0-9_-]+/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .trim();
    if (!/^(age\s*\d|born\b|lives\s*in|in\s+[a-z]+|also\s*seen|also\s*known|full\s*background)/i.test(firstLineClean)) {
      const words = firstLineClean.split(/\s+/).filter(Boolean);
      if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[a-zA-Z][a-zA-Z.'-]*$/.test(w))) {
        fullName = words.join(' ');
      }
    }
  }

  if (!fullName) {
    const bgMatch = text.match(/(?:Background Profile on|public records filings for|Report for)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,3})/i);
    if (bgMatch) {
      fullName = bgMatch[1].trim();
    } else {
      const ageMatch = text.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,3}),\s*now\s+\d{1,3}/i);
      if (ageMatch) {
        fullName = ageMatch[1].trim();
      } else {
        const spokeMatch = text.match(/\b(?:spoke with|talked to|met)\s+([^\n,;]+?)(?=\s+(?:from|at)\s|[,;\n]|$)/i);
        if (spokeMatch) fullName = spokeMatch[1].trim();
      }
    }
  }

  // 3. Intelligent Company Detection
  if (!companyName) {
    const compHeaderMatches = [...text.matchAll(/Company\s*\n+([^\n]+)\s*\n+Job Title\s*\n+([^\n]+)(?:\s*\n+From\s*\n+([^\n]+)\s*\n+To\s*\n+([^\n]+))?/gi)];
    if (compHeaderMatches.length > 0) {
      const activeJob = compHeaderMatches.find((m) => /present/i.test(m[4] || '')) || compHeaderMatches[0];
      if (activeJob && activeJob[1]) companyName = activeJob[1].trim();
    }
  }

  if (!companyName) {
    const curEmpMatch = text.match(/Current Employment\s*\n+(?:for\s+[^\n]+\n+)?([^\n]+)/i);
    if (curEmpMatch && curEmpMatch[1] && !/^(for\s|work\s|title:)/i.test(curEmpMatch[1])) {
      companyName = curEmpMatch[1].trim();
    }
  }

  if (!companyName) {
    const firstLineParen = lines[0]?.match(/\(([^)]+)\)/);
    if (firstLineParen) {
      const rawParen = firstLineParen[1].replace(/^(?:dad|father of|owner|ceo|founder|at|from)\s+/i, '').trim();
      if (rawParen && !/^\d+$/.test(rawParen) && !/^(?:illinois|texas|california|florida|new york|cook county|\d{3})$/i.test(rawParen)) {
        companyName = rawParen.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      }
    }
  }

  if (!companyName) {
    const compHeaderMatch = text.match(/(?:^|\n)\s*Company\s*\n+([^\n]+)/i);
    if (compHeaderMatch) {
      const val = compHeaderMatch[1].trim();
      if (val && !/^(PRESENT|N\/A|None|Unknown|From|To|Job Title)$/i.test(val)) {
        companyName = val;
      }
    }
  }

  if (!companyName) {
    const bizSection = text.match(/Business Connections[\s\S]*?(?:Education|Background|$)/i);
    if (bizSection) {
      const bizLines = bizSection[0]
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !/^(Business Connections|Includes|Since|\d|http)/i.test(l));
      if (bizLines.length > 0) {
        companyName = bizLines[0];
      }
    }
  }

  if (!companyName) {
    const corporateMatch = text.match(/\b([A-Z][a-zA-Z0-9\s&.-]{2,40}(?:Jewel\w*|Diamond\w*|Gems?\b|Luxury\b|Gold\b|Pvt\.?\s*Ltd|Inc\.?|LLC|Corp\.?))\b/);
    if (corporateMatch) {
      companyName = corporateMatch[1].trim();
    }
  }

  // 4. Intelligent City Detection
  if (!city) {
    const livesMatch = text.match(/(?:Lives in|resided in|residence is located at[^\n,;]*?in)\s+([A-Z][a-zA-Z\s.-]+),\s*([A-Z]{2})\b/i);
    if (livesMatch) {
      city = livesMatch[1].trim();
    } else {
      const inMatch = text.match(/(?:^|\n)\s*in\s+([A-Z][a-zA-Z\s.-]+),\s*([A-Z]{2})\b/i);
      if (inMatch) {
        city = inMatch[1].trim();
      } else {
        const cityStateZip = text.match(/\b([A-Z][a-zA-Z\s.-]+),\s*([A-Z]{2})\s+\d{5}\b/);
        if (cityStateZip) {
          city = cityStateZip[1].trim();
        }
      }
    }
  }

  // 5. Emails and primary phones
  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  const emails = Array.from(new Set(text.match(emailRegex) || []));

  const phoneRegex = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\+\d{1,3}[\s.-]?\d{4,14}/g;
  const phones = Array.from(new Set(text.match(phoneRegex) || []));

  return { fullName, companyName, city, emails, phones };
}

/**
 * Prepares raw paragraph/report text for backend extraction by adding
 * Full Name, Company, City, Phone and Email headers if not already explicitly present.
 */
export function prepareLeadTextForExtraction(rawText) {
  const text = (rawText || '').trim();
  if (!text) return text;

  const info = extractIntelligentLeadInfo(text);

  const hasName = Boolean(
    text.match(new RegExp('(?:^|[\\n;,]|\\band\\s+)\\s*(?:full name|name|client|contact person|customer)\\s*:\\s*([^\\n;,]+)', 'i')) ||
    text.match(/\b(?:spoke with|talked to|met)\s+([^\n,;]+?)(?=\s+(?:from|at)\s|[,;\n]|$)/i)
  );

  const hasCompany = Boolean(
    text.match(new RegExp('(?:^|[\\n;,]|\\band\\s+)\\s*(?:company|company name|business|organization|firm)\\s*:\\s*([^\\n;,]+)', 'i')) ||
    text.match(/\b(?:spoke with|talked to|met)\s+[^\n,;]+?\s+(?:from|at)\s+([^\n,;]+?)(?=[,;\n]|$)/i)
  );

  const hasCity = Boolean(
    text.match(new RegExp('(?:^|[\\n;,]|\\band\\s+)\\s*city\\s*:\\s*([^\\n;,]+)', 'i'))
  );

  const headers = [];
  if (info.fullName && !hasName) headers.push(`Full Name: ${info.fullName}`);
  if (info.companyName && !hasCompany) headers.push(`Company: ${info.companyName}`);
  if (info.city && !hasCity) headers.push(`City: ${info.city}`);
  if (info.phones?.[0] && !text.match(/(?:^|[\n;,])\s*(?:phone|mobile|contact)\s*:/i)) {
    headers.push(`Phone: ${info.phones[0]}`);
  }
  if (info.emails?.[0] && !text.match(/(?:^|[\n;,])\s*(?:email)\s*:/i)) {
    headers.push(`Email: ${info.emails[0]}`);
  }

  if (headers.length > 0) {
    return `${headers.join('\n')}\n\n${text}`;
  }
  return text;
}

const STATE_MAP = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

export function stripMarkdown(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1 ').replace(/\s{2,}/g, ' ');
}

export function cleanGluedPersonLine(line) {
  if (!line || typeof line !== 'string') return null;
  const stripped = stripMarkdown(line).trim();
  if (!stripped) return null;
  if (/^(?:possible|relatives?|family|associates?|roommate|previous|addresses?|education|employment|includes|since|\d+|public\s*records\s*data|show\s*more|ad|sponsored|recorded|may\s*include|view\s*all)/i.test(stripped)) {
    return null;
  }
  const m = stripped.match(/^(.+?)(?:\s*,?\s*Age\s*|\s*,?\s*Age:?\s*|Age\s*)(\d{1,3})(?:\s*\(([^)]+)\))?$/i) ||
            stripped.match(/^([a-zA-Z\s.'-]+?)(?:Age)?(\d{1,3})$/);
  if (m) {
    const rawName = m[1].replace(/Age$/i, '').trim();
    const age = m[3] ? `${m[2].trim()}, ${m[3].trim()}` : m[2].trim();
    if (isValidPersonName(rawName)) {
      return { name: rawName, age };
    }
  }
  if (isValidPersonName(stripped)) {
    return { name: stripped, age: '' };
  }
  return null;
}

export const JUNK_DOSSIER_TEXT_REGEX =
  /public\s*records|bankruptc|judgment|lien|background\s*check|criminal|court\s*record|property\s*record|current\s*residence\s*property|bedroom|bathroom|square\s*feet|sq\s*ft|year\s*built|estimated\s*value|equity|sale\s*amount|sale\s*date|occupancy|ownership|land\s*use|property\s*class|subdivision|apn\b|school\s*district|http|www\.|search|view\s*details|sponsored|click\s*here|learn\s*more|report\b|details\s*for/i;

export function isValidPersonName(str) {
  if (!str || typeof str !== 'string') return false;
  const clean = stripMarkdown(str).trim();
  if (clean.length < 3 || clean.length > 55) return false;
  if (JUNK_DOSSIER_TEXT_REGEX.test(clean)) return false;
  if (/^(?:possible|relatives?|family|associates?|roommate|previous|addresses?|education|employment|includes|since|\d+|public\s*records\s*data|show\s*more|ad|sponsored|recorded|view\s*all|may\s*include)/i.test(clean)) return false;
  const withoutAge = clean
    .replace(/(?:\s*,?\s*Age\s*\d+)?\s*\((?:age:?\s*\d+|born\s*[a-zA-Z0-9\s]+|possible\s*(?:spouse|relative|associate)|\d+|[a-zA-Z]{3}\s*\d{4})[^)]*\)/gi, '')
    .replace(/(?:\s*,?\s*Age|\bAge)\s*\d+\b/gi, '')
    .replace(/Age\s*\d+$/i, '')
    .trim();
  if (/\d/.test(withoutAge)) return false;
  if (/\b(?:property|address|residence|street|ave|avenue|road|suite|apt|unit|county|owner|occupied|occupancy|sale|details|date|amount|equity|value|records?|background|check|liens?|judgments?|bankruptc\w*|current|previous|public|data|district|school|subdivision|single family|multiple|residential|land use|apn)\b/i.test(withoutAge)) {
    return false;
  }
  const words = withoutAge.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return false;
  for (const w of words) {
    if (!/^[a-zA-Z][a-zA-Z'.-]*$/.test(w)) return false;
  }
  return true;
}

export function parseFullDossierDetails(rawText) {
  const text = (rawText || '').trim();
  if (!text) return {};

  const details = {};
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Personal Information (Full Name, Aliases, Age & DOB)
  let cleanName = '';
  let parenNote = '';
  let tagList = [];

  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const rawLine = lines[i];
    const line = stripMarkdown(rawLine);
    if (!parenNote) {
      const pm = line.match(/\(([^)]+)\)/);
      if (
        pm &&
        !/sponsored|truthfinder|instantcheckmate|intelius|peoplefinders|ancestry|report|ad|advertise|review|warning|verify|browser/i.test(pm[1]) &&
        !/^\s*(?:apr|may|jun|jul|aug|sep|oct|nov|dec|\d{3,4}|illinois|georgia|texas|california|florida|new york|cook county)/i.test(pm[1]) &&
        !/^\d+$/.test(pm[1].trim())
      ) {
        parenNote = pm[1].trim();
      }
    }
    const t = line.match(/#[a-zA-Z][a-zA-Z0-9_-]*/g);
    if (t) tagList.push(...t);

    if (!cleanName) {
      const stripped = line
        .replace(/^(?:and\s+)?(?:full\s*name|name|client|contact(?:\s*person)?)\s*:\s*/i, '')
        .replace(/#[a-zA-Z0-9_-]+/g, '')
        .replace(/\([^)]*\)/g, '')
        .trim();
      if (
        stripped &&
        !/^(age\s*\d|born\b|lives\s*in|in\s+[a-z]+|also\s*seen|also\s*known|current\s*address|phone\s*numbers?|email\s*addresses?|full\s*background)/i.test(stripped)
      ) {
        const words = stripped.split(/\s+/).filter(Boolean);
        if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[a-zA-Z][a-zA-Z.'-]*$/.test(w))) {
          cleanName = stripped;
        }
      }
    }
  }

  const explicitName = text.match(/(?:^|\n)\s*(?:and\s+)?Full Name:\s*([^\n]+)/i);
  if (explicitName) {
    const candidate = stripMarkdown(explicitName[1]).trim();
    if (isValidPersonName(candidate)) cleanName = candidate;
  }

  if (cleanName) {
    details['Full Name'] = cleanName;
    const parts = cleanName.split(/\s+/).filter(Boolean);
    details['First Name'] = parts[0] || '';
    if (parts.length === 3) {
      details['Middle Name'] = parts[1];
      details['Last Name'] = parts[2];
    } else if (parts.length > 3) {
      details['Middle Name'] = parts.slice(1, -1).join(' ');
      details['Last Name'] = parts[parts.length - 1];
    } else if (parts.length === 2) {
      details['Last Name'] = parts[1];
    }
  }

  // Age & DOB
  const ageMatch = text.match(/Age\s*(\d{1,3})(?:[,\s]+Born\s*([a-zA-Z]+\s*\d{4}))?/i);
  if (ageMatch) {
    const ageStr = `${ageMatch[1]} Years`;
    const dobStr = ageMatch[2] ? `Born ${ageMatch[2].trim()}` : '';
    details['Age'] = ageStr;
    if (ageMatch[2]) details['Date of Birth'] = ageMatch[2].trim();
    details['Age & Date of Birth'] = [ageStr, dobStr].filter(Boolean).join(' · ');
  }

  // Aliases (Also Seen As / Also Known As / AKAs)
  const akaSection = text.match(/(?:Also Seen As|Also Known As|AKAs|Other Names)\b[\s\S]*?(?=(?:Current Address|Phone Numbers|Sponsored|Full Background|Current Address Property Details|Property Details|Previous Addresses|$))/i);
  if (akaSection) {
    const rawAkaLines = akaSection[0]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(?:Also Seen As|Also Known As|AKAs|Other Names|Includes)/i.test(l));
    const validAkas = [];
    for (const l of rawAkaLines) {
      const candidates = l.includes(',') ? l.split(',').map((s) => s.trim()) : [l];
      for (const cand of candidates) {
        const cleanCand = stripMarkdown(cand).trim();
        if (isValidPersonName(cleanCand) && !validAkas.includes(cleanCand) && cleanCand.toLowerCase() !== (cleanName || '').toLowerCase()) {
          validAkas.push(cleanCand);
        }
      }
    }
    if (validAkas.length > 0) {
      details['Also Seen As (Aliases)'] = validAkas.join(', ');
      if (!details['Middle Name']) {
        for (const aka of validAkas) {
          const akaParts = aka.split(/\s+/);
          if (akaParts.length === 3 && akaParts[0].toLowerCase() === details['First Name']?.toLowerCase()) {
            details['Middle Name'] = akaParts[1];
            break;
          }
        }
      }
    }
  }

  if (parenNote) details['Profile Note / Relation'] = parenNote;
  if (tagList.length > 0) details['Tags / Categories'] = Array.from(new Set(tagList)).join(', ');

  // Web & Social Links (Linktree, Instagram, LinkedIn, etc.)
  const igMatch = text.match(/https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9_.]+)/i);
  if (igMatch) {
    details['Instagram'] = igMatch[0].split('?')[0];
    details['Instagram Handle'] = `@${igMatch[1]}`;
  }
  const linktreeMatch = text.match(/https?:\/\/(?:www\.)?linktr\.ee\/([a-zA-Z0-9_.]+)/i);
  if (linktreeMatch) {
    details['Linktree'] = linktreeMatch[0].split('?')[0];
  }
  const linkedinMatch = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/(?:in|company)\/([a-zA-Z0-9_.-]+)/i);
  if (linkedinMatch) {
    details['LinkedIn'] = linkedinMatch[0].split('?')[0];
  }
  const fbMatch = text.match(/https?:\/\/(?:www\.)?facebook\.com\/([a-zA-Z0-9_.-]+)/i);
  if (fbMatch) {
    details['Facebook'] = fbMatch[0].split('?')[0];
  }

  const socialProfiles = [
    details['Instagram Handle'] ? `Instagram: ${details['Instagram Handle']}` : (details['Instagram'] ? `Instagram: ${details['Instagram']}` : ''),
    details['Linktree'] ? `Linktree: ${details['Linktree']}` : '',
    details['LinkedIn'] ? `LinkedIn: ${details['LinkedIn']}` : '',
    details['Facebook'] ? `Facebook: ${details['Facebook']}` : '',
  ].filter(Boolean);
  if (socialProfiles.length > 0) {
    details['Social Profiles'] = socialProfiles.join(' · ');
  }

  // 2. Current Address & Location
  const currAddrSection = text.match(/(?:Current Address|Current Residence)(?:\s*\([^)]*\))?[\s\S]*?(?=Phone Numbers|Email Addresses|Current Address Property Details|Property Details|Previous Addresses|Possible Relatives|Relatives|Full Name:|$)/i);
  if (currAddrSection) {
    const rawLines = currAddrSection[0]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(Current Address|Current Residence|This is the most)/i.test(l));

    let street = '';
    let city = '';
    let state = '';
    let zip = '';
    let county = '';
    let period = '';

    const combinedText = rawLines.map(stripMarkdown).join('\n');
    const fullAddrMatch = combinedText.match(/(\d+[\s\w.,#-]+?\b(?:Ave|Avenue|St|Street|Road|Rd|Drive|Dr|Blvd|Boulevard|Way|Ct|Court|Lane|Ln|Circle|Cir|Pkwy|Parkway|Place|Pl|Trail|Trl|Hwy|Highway)\b[\s\w.,#-]*?)[,\s]+([A-Za-z\s.-]+?)[,\s]+([A-Z]{2})\s*(\d{5}(?:-\d{4})?)(.*)/i);

    if (fullAddrMatch) {
      street = fullAddrMatch[1].trim();
      city = fullAddrMatch[2].trim();
      state = fullAddrMatch[3].trim();
      zip = fullAddrMatch[4].trim();
      const extraPart = fullAddrMatch[5].trim();
      const cMatch = extraPart.match(/([A-Za-z\s]+County)/i);
      if (cMatch) county = cMatch[1].trim();

      const propPreview = extraPart.match(/(?:\$([0-9,]+)\s*\|\s*)?(\d+(?:\.\d+)?\s*Beds?)?(?:\s*\|\s*(\d+(?:\.\d+)?\s*Baths?))?(?:\s*\|\s*([0-9,]+\s*Sq\s*Ft))?(?:\s*\|\s*Built\s*(\d{4}))?/i);
      if (propPreview) {
        if (propPreview[1] && !details['Estimated Property Value']) details['Estimated Property Value'] = `$${propPreview[1]}`;
        if (propPreview[2] && !details['Bedrooms']) details['Bedrooms'] = propPreview[2].replace(/\D/g, '');
        if (propPreview[3] && !details['Bathrooms']) details['Bathrooms'] = propPreview[3].replace(/[^\d.]/g, '');
        if (propPreview[4] && !details['Property Square Feet']) details['Property Square Feet'] = propPreview[4];
        if (propPreview[5] && !details['Year Built']) details['Year Built'] = propPreview[5];
      }
    } else {
      // Fallback for lines without street type
      const simpleMatch = combinedText.match(/(\d+[\s\w.,#-]+?)[,\s]+([A-Za-z\s.-]+?)[,\s]+([A-Z]{2})\s*(\d{5}(?:-\d{4})?)/i);
      if (simpleMatch) {
        street = simpleMatch[1].trim();
        city = simpleMatch[2].trim();
        state = simpleMatch[3].trim();
        zip = simpleMatch[4].trim();
      }
    }

    if (!county) {
      const countyMatch = currAddrSection[0].match(/([A-Za-z\s]+County)/i);
      if (countyMatch) county = countyMatch[1].trim();
    }

    const residencyDates = currAddrSection[0].match(/\(([A-Za-z]{3}\s*\d{4}\s*-\s*[A-Za-z]{3}\s*\d{4})\)/i) ||
      currAddrSection[0].match(/\((?:Since|recorded)\s+([A-Za-z]+\s*\d{4})\)/i) ||
      currAddrSection[0].match(/Since\s+([A-Za-z]+\s*\d{4})/i);
    period = residencyDates ? (residencyDates[1] ? `Since ${residencyDates[1].trim()}` : residencyDates[0].trim()) : '';

    if (street) details['Street Address'] = street;
    if (city) details['City'] = city;
    if (state) {
      details['State'] = STATE_MAP[state.toUpperCase()] || state;
      details['State Code'] = state.toUpperCase();
    }
    if (zip) details['Zip Code'] = zip;
    details['Country'] = 'United States';
    if (county) details['County'] = county;
    if (period) details['Residency Period'] = period;

    const formattedAddress = [street, city, state && zip ? `${state} ${zip}` : state || zip].filter(Boolean).join(', ');
    if (formattedAddress) {
      details['Current Residence Address'] = formattedAddress;
      details['Address'] = formattedAddress;
    }
  }

  // 3. Phone Numbers
  const phoneSection = text.match(/Phone Numbers[\s\S]*?(?=Email Addresses|Current Address Property Details|Property Details|Previous Addresses|Possible Relatives|Relatives|Business Connections|Employment|Education|$)/i);
  if (phoneSection) {
    const rawPhoneLines = phoneSection[0].split(/\r?\n/).map(stripMarkdown).map((l) => l.trim()).filter(Boolean);
    const phoneBlocks = [];
    let currentPhone = null;

    for (let i = 0; i < rawPhoneLines.length; i++) {
      const l = rawPhoneLines[i];
      const m = l.match(/(?:\+?1[\s.-]?)?\(?([2-9]\d{2})\)?[\s.-]?([2-9]\d{2})[\s.-]?(\d{4})/);
      if (m) {
        if (currentPhone) phoneBlocks.push(currentPhone);
        let tag = '';
        if (l.includes(' - ')) {
          tag = l.split(' - ').slice(1).join(' - ').trim();
        } else {
          const afterPhone = l.slice(l.indexOf(m[0]) + m[0].length).trim();
          const tagMatch = afterPhone.match(/^\(([^)]+)\)$/);
          if (tagMatch) {
            tag = tagMatch[1].trim();
          }
        }
        let formattedNum = `(${m[1]}) ${m[2]}-${m[3]}`;
        if (m[0].startsWith('+1')) {
          formattedNum = m[0].trim();
        }
        currentPhone = { number: formattedNum, carrier: tag, extra: [] };
      } else if (currentPhone) {
        if (/t-mobile|verizon|at&t|sprint|comcast|bandwidth|wireless|landline|mobile/i.test(l)) {
          if (!currentPhone.carrier) currentPhone.carrier = l;
          else if (!currentPhone.carrier.toLowerCase().includes(l.toLowerCase())) {
            currentPhone.carrier += ` • ${l}`;
          }
        } else if (/last reported|primary/i.test(l)) {
          currentPhone.extra.push(l.replace(/last reported/i, 'Reported').trim());
        }
      }
    }
    if (currentPhone) phoneBlocks.push(currentPhone);

    const allPhoneNumbers = [];
    phoneBlocks.forEach((pb, idx) => {
      allPhoneNumbers.push(pb.number);
      const label = idx === 0 ? 'Primary Phone' : `Alternate Phone ${idx}`;
      const tagStr = pb.carrier ? ` (${pb.carrier})` : '';
      details[label] = `${pb.number}${tagStr}`;
      if (idx === 0) {
        if (pb.carrier) details['Primary Phone Carrier'] = pb.carrier;
        if (/wireless|mobile/i.test(pb.carrier)) details['Primary Phone Type'] = 'Wireless / Mobile';
        else if (/landline/i.test(pb.carrier)) details['Primary Phone Type'] = 'Landline';
      }
    });

    if (allPhoneNumbers.length > 0) {
      details['All Known Phones'] = allPhoneNumbers.join(', ');
    }
  }

  // 4. Email Addresses
  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  const emails = Array.from(new Set(text.match(emailRegex) || []));
  if (emails.length > 0) {
    emails.forEach((em, idx) => {
      if (idx === 0) {
        details['Primary Email'] = em;
        details['Email'] = em;
      } else {
        details[`Alternate Email ${idx}`] = em;
      }
    });
    details['All Email Addresses'] = emails.join(', ');
  }

  // 5. Property Details
  const propSection = text.match(/(?:Current Address Property Details|Property Details)[\s\S]*?(?=Previous Addresses|Possible Relatives|Relatives|Business Connections|Employment|Education|Full Name:|$)/i);
  if (propSection) {
    const propText = propSection[0];
    const extractPropField = (name) => {
      const m = propText.match(new RegExp(`${name}\\s*\\n+([^\\n]+)`, 'i')) || propText.match(new RegExp(`${name}\\s*[:\\-–]\\s*([^\\n,;]+)`, 'i'));
      const val = m ? stripMarkdown(m[1]).trim() : '';
      if (!val || /^(n\/a|none|null|undefined|—)$/i.test(val)) return '';
      return val;
    };

    const beds = extractPropField('Bedrooms');
    const baths = extractPropField('Bathrooms');
    if (beds) details['Bedrooms'] = beds;
    if (baths) details['Bathrooms'] = baths;
    if (beds || baths) details['Bedrooms / Bathrooms'] = [beds ? `${beds} Bed` : '', baths ? `${baths} Bath` : ''].filter(Boolean).join(' • ');

    const sqFt = extractPropField('Square Feet');
    if (sqFt) details['Property Square Feet'] = `${sqFt} Sq Ft`;

    const yr = extractPropField('Year Built');
    if (yr) details['Year Built'] = yr;

    const estVal = extractPropField('Estimated Value');
    if (estVal) details['Estimated Property Value'] = estVal;

    const equity = extractPropField('Estimated Equity');
    if (equity) details['Estimated Equity'] = equity;

    const saleAmt = extractPropField('Last Sale Amount');
    const saleDate = extractPropField('Last Sale Date');
    if (saleAmt) details['Last Sale Amount'] = saleDate ? `${saleAmt} (${saleDate})` : saleAmt;
    if (saleDate) details['Last Sale Date'] = saleDate;

    const occ = extractPropField('Occupancy Type');
    const own = extractPropField('Ownership Type');
    if (occ) details['Occupancy Type'] = occ;
    if (own) details['Ownership Type'] = own;
    if (occ || own) details['Occupancy & Ownership'] = [occ, own].filter(Boolean).join(' • ');

    const landUse = extractPropField('Land Use');
    const propClass = extractPropField('Property Class');
    if (landUse) details['Land Use'] = landUse;
    if (propClass) details['Property Class'] = propClass;
    if (landUse || propClass) details['Property Class / Land Use'] = [propClass, landUse].filter(Boolean).join(' • ');

    const subdiv = extractPropField('Subdivision');
    if (subdiv) details['Subdivision'] = subdiv;

    const lotSqFt = extractPropField('Lot (?:Square Feet|SqFt\\.?)');
    if (lotSqFt) details['Lot Square Feet'] = `${lotSqFt} Sq Ft`;

    const schoolDist = extractPropField('School District');
    if (schoolDist) details['School District'] = schoolDist;

    const apn = extractPropField('APN') || extractPropField('Parcel ID');
    if (apn) details['APN / Parcel ID'] = apn;
  }

  // 6. Previous Addresses
  const prevAddrSection = text.match(/Previous (?:Addresses|Locations)[\s\S]*?(?=(?:^|\n)\s*(?:Possible Relatives|Relatives(?:\s*\r?\n\s*of[^\r\n]+)?|Family Members|Family|Possible Associates|Associates|Primary Associates|Is\s+[A-Za-z\s]+Currently\s+Married|Education|Employment|Current Employment|Criminal|Sponsored|$))/i);
  if (prevAddrSection) {
    const rawPrevLines = prevAddrSection[0].split(/\r?\n/).map(stripMarkdown).map((l) => l.trim()).filter((l) => l && !/^(Previous (?:Addresses|Locations)|All previously|used by)/i.test(l));

    const formattedPrevAddrs = [];
    let idx = 1;

    for (let i = 0; i < rawPrevLines.length; i++) {
      const l = rawPrevLines[i];
      const streetTypeRegex = /^\d+[\s\w.,#-]+?\b(?:Ave|Avenue|St|Street|Road|Rd|Drive|Dr|Blvd|Boulevard|Way|Ct|Court|Lane|Ln|Circle|Cir|Pkwy|Parkway|Place|Pl|Trail|Trl|Hwy|Highway)\b/i;
      if (streetTypeRegex.test(l)) {
        const m = l.match(/^(\d+[\s\w.,#-]+?\b(?:Ave|Avenue|St|Street|Road|Rd|Drive|Dr|Blvd|Boulevard|Way|Ct|Court|Lane|Ln|Circle|Cir|Pkwy|Parkway|Place|Pl|Trail|Trl|Hwy|Highway)\b[\s\w.,#-]*?)[,\s]+([A-Za-z\s.-]+?)[,\s]+([A-Z]{2})\s*(\d{5}(?:-\d{4})?)(.*)/i);
        if (m) {
          const street = m[1].trim();
          const city = m[2].trim();
          const state = m[3].trim();
          const zip = m[4].trim();
          let county = '';
          const cMatch = m[5].match(/([A-Za-z\s]+County)/i);
          if (cMatch) county = cMatch[1].trim();
          else if (rawPrevLines[i + 1] && /county/i.test(rawPrevLines[i + 1])) {
            county = rawPrevLines[i + 1].trim();
          }

          let dateRange = '';
          for (let k = 1; k <= 2; k++) {
            if (rawPrevLines[i + k]) {
              const dkMatch = rawPrevLines[i + k].match(/\(?([A-Za-z]{3}\s*\d{4}\s*-\s*[A-Za-z]{3}\s*\d{4})\)?/i) ||
                              rawPrevLines[i + k].match(/\(?([A-Za-z]{3}\s*\d{4})\)?/i) ||
                              rawPrevLines[i + k].match(/(?:Recorded\s+)?([A-Za-z]+\s*\d{4})/i);
              if (dkMatch) {
                dateRange = dkMatch[1].trim();
                break;
              }
            }
          }

          const addrPart = `${street}, ${city}, ${state} ${zip}`;
          const metaParts = [county, dateRange].filter(Boolean);
          const fullPrev = metaParts.length > 0 ? `${addrPart} (${metaParts.join(' · ')})` : addrPart;
          formattedPrevAddrs.push(fullPrev);
          details[`Previous Address ${idx}`] = fullPrev;
          idx++;
        } else {
          // Multi-line address format (e.g. Line 1: street, Line 2: city, state, zip)
          const street = l;
          const nextLine = rawPrevLines[i + 1] || '';
          const czMatch = nextLine.match(/^([A-Za-z\s.-]+?)[,\s]+([A-Z]{2})\s*(\d{5}(?:-\d{4})?)?/);
          if (czMatch) {
            const city = czMatch[1].trim();
            const state = czMatch[2].trim();
            const zip = czMatch[3] ? czMatch[3].trim() : '';
            let county = '';
            let dateRange = '';
            for (let k = 2; k <= 3; k++) {
              if (rawPrevLines[i + k]) {
                const cMatch = rawPrevLines[i + k].match(/([A-Za-z\s]+County)/i);
                if (cMatch && !county) county = cMatch[1].trim();
                const dkMatch = rawPrevLines[i + k].match(/\(?([A-Za-z]{3}\s*\d{4}\s*-\s*[A-Za-z]{3}\s*\d{4})\)?/i) ||
                                rawPrevLines[i + k].match(/\(?([A-Za-z]{3}\s*\d{4})\)?/i) ||
                                rawPrevLines[i + k].match(/(?:Recorded\s+)?([A-Za-z]+\s*\d{4})/i);
                if (dkMatch && !dateRange) dateRange = dkMatch[1].trim();
              }
            }

            const addrPart = `${street}, ${city}${state ? (zip ? `, ${state} ${zip}` : `, ${state}`) : ''}`;
            const metaParts = [county, dateRange].filter(Boolean);
            const fullPrev = metaParts.length > 0 ? `${addrPart} (${metaParts.join(' · ')})` : addrPart;
            formattedPrevAddrs.push(fullPrev);
            details[`Previous Address ${idx}`] = fullPrev;
            idx++;
          }
        }
      }
    }

    if (formattedPrevAddrs.length > 0) {
      details['Previous Locations'] = formattedPrevAddrs.join('; ');
    }
  }

  // 7. Relatives & Family
  const relSection = text.match(/(?:^|\n)\s*(?:Possible Relatives|Relatives(?:\s*\r?\n\s*of[^\r\n]+)?|Immediate Family)(?!\s+and\s+Associates)\b[\s\S]*?(?=(?:^|\n)\s*(?:Associates|Possible Associates|Primary Associates|Is\s+[A-Za-z\s]+Currently\s+Married|Previous Addresses|Current Employment|Education|Employment|Work Experience|Sponsored|$))/i);
  if (relSection) {
    const rawRelLines = relSection[0]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(Possible Relatives|Relatives|Family Members|Family|May include|of\s+[A-Za-z\s]+in|Show More)/i.test(l));

    let explicitSpouse = '';
    const validRelatives = [];

    for (let i = 0; i < rawRelLines.length; i++) {
      const line = rawRelLines[i];
      const spouseMatch = line.match(/^(?:Spouse|Husband|Wife)\s*[:\-–]\s*([^\n,;]+)/i);
      if (spouseMatch && isValidPersonName(spouseMatch[1])) {
        explicitSpouse = spouseMatch[1].trim();
      } else {
        const parsed = cleanGluedPersonLine(line);
        if (parsed) {
          let age = parsed.age;
          if (!age && rawRelLines[i + 1]) {
            const nextAge = rawRelLines[i + 1].match(/^(?:Age\s*)?(\d{1,3})(?:\s*\(([^)]+)\))?/i);
            if (nextAge) {
              age = nextAge[2] ? `${nextAge[1]}, ${nextAge[2].trim()}` : nextAge[1];
              i++;
            }
          }
          if (!validRelatives.some((r) => r.startsWith(parsed.name))) {
            const tag = age ? `${parsed.name} (Age ${age})` : parsed.name;
            validRelatives.push(tag);
          }
        }
      }
    }

    if (explicitSpouse) details['Spouse'] = explicitSpouse;
    if (validRelatives.length > 0) {
      details['Possible Relatives'] = validRelatives.join(', ');
      details['Total Relatives on Record'] = `${validRelatives.length} Relatives Identified`;
    }
  }

  // 8. Associates & Network
  const assocSection = text.match(/(?:^|\n)\s*(?:Primary Associates|Possible Associates|Associates(?:\s*\r?\n\s*of[^\r\n]+)?)\b[\s\S]*?(?=(?:^|\n)\s*(?:Background Profile|Background Report|Criminal|Is\s+[A-Za-z\s]+Currently\s+Married|Current Employment|Education|Employment|Work Experience|Previous Addresses|Previous Locations|Business Connections|Sponsored|$))/i);
  if (assocSection) {
    const rawAssocLines = assocSection[0]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(Primary Associates|Possible Associates|Associates|May include|of\s+[A-Za-z\s]+in|Show More)/i.test(l));

    const validAssociates = [];
    for (let i = 0; i < rawAssocLines.length; i++) {
      const line = rawAssocLines[i];
      const parsed = cleanGluedPersonLine(line);
      if (parsed) {
        let age = parsed.age;
        if (!age && rawAssocLines[i + 1]) {
          const nextAge = rawAssocLines[i + 1].match(/^(?:Age\s*)?(\d{1,3})(?:\s*\(([^)]+)\))?/i);
          if (nextAge) {
            age = nextAge[2] ? `${nextAge[1]}, ${nextAge[2].trim()}` : nextAge[1];
            i++;
          }
        }
        if (!validAssociates.some((a) => a.startsWith(parsed.name))) {
          const tag = age ? `${parsed.name} (Age ${age})` : parsed.name;
          validAssociates.push(tag);
        }
      }
    }

    if (validAssociates.length > 0) {
      details['Primary Associates'] = validAssociates.join(', ');
      details['Total Associates on Record'] = `${validAssociates.length} Associates Identified`;
    }
  }

  // 9. Marital Status
  const marriedMatch = text.match(/Is\s+[A-Za-z\s]+Currently\s+Married\?[\s\n]*([^\n.]+)/i);
  if (marriedMatch) {
    if (/not likely|can not find|no public records/i.test(marriedMatch[1])) {
      details['Marital Status'] = 'Unmarried / Single (No public records found)';
    } else {
      details['Marital Status'] = marriedMatch[1].trim();
    }
  }

  // 10. Employment & Work History
  const empSection = text.match(/(?:Education and Employment|Current Employment|Employment History|Employment)[\s\S]*?(?=(?:\r?\n\s*(?:Education History|Education\s*\n|Background Report|Trouble viewing|FREE Background|Background Profile|Social media)|$))/i);
  if (empSection) {
    const empText = empSection[0];
    const compMatches = [...empText.matchAll(/Company\s*\n+([^\n]+)/gi)];
    const titleMatches = [...empText.matchAll(/Job Title\s*\n+([^\n]+)/gi)];
    const fromMatches = [...empText.matchAll(/From\s*\n+([^\n]+)/gi)];
    const toMatches = [...empText.matchAll(/To\s*\n+([^\n]+)/gi)];

    if (compMatches.length > 0) {
      const primaryIdx = compMatches.length - 1;
      details['Current Employer / Company'] = compMatches[primaryIdx][1].trim();
      if (titleMatches[primaryIdx]) details['Job Title / Designation'] = titleMatches[primaryIdx][1].trim();
      const fromVal = fromMatches[primaryIdx] ? fromMatches[primaryIdx][1].trim() : '';
      const toVal = toMatches[primaryIdx] ? toMatches[primaryIdx][1].trim() : '';
      if (fromVal && toVal && !/n\/a/i.test(fromVal)) {
        details['Employment Tenure'] = `${fromVal} to ${toVal}`;
      }
      if (compMatches.length > 1) {
        details['Previous Employer'] = compMatches[0][1].trim();
        if (titleMatches[0]) details['Previous Job Title'] = titleMatches[0][1].trim();
      }
    } else {
      const hEmp = empText.match(/Current Employment(?:\s*\n+for[^\n]+)?\s*\n+([^\n]+)\s*\n+([^\n]+)\s*\n+Title:\s*([^\n]+)/i);
      if (hEmp) {
        details['Current Employer / Company'] = hEmp[1].trim();
        details['Employment Location'] = hEmp[2].trim();
        details['Job Title / Designation'] = hEmp[3].trim();
      } else {
        const empLines = empText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !/^(Current Employment|Employment History|Employment|Work History|Education and Employment|May include)/i.test(l));
        if (empLines.length > 0) {
          details['Current Employer / Company'] = empLines[0];
          if (empLines[1]) details['Job Title / Designation'] = empLines[1];
          if (empLines[2]) details['Employment Tenure'] = empLines[2];
          if (empLines[3]) details['Industry / Sector'] = empLines[3];
        }
      }
    }

    const workExpMatch = empText.match(/Work Experience(?:\s*\n+for[^\n]+)?\s*\n+([^\n]+)\s*\n+([^\n]+)/i);
    if (workExpMatch) {
      details['Work Experience'] = `${workExpMatch[1].trim()} · ${workExpMatch[2].trim()}`;
    }
  }

  // 11. Education History
  const eduSection = text.match(/(?:Education History|Education)[\s\S]*?(?=Business Connections|Possible Relatives|Relatives|Previous Addresses|Employment|$)/i);
  if (eduSection) {
    const eduLines = eduSection[0]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(Education History|Education)/i.test(l));
    if (eduLines.length > 0) {
      details['Education'] = eduLines.join(' • ');
    }
  }

  // 12. Business Connections
  const bizSection = text.match(/Business Connections[\s\S]*?(?=Background Profile|Background Report|Possible Relatives|Relatives|Previous Addresses|Education|Employment|$)/i);
  if (bizSection) {
    const bizLines = bizSection[0]
      .split(/\r?\n/)
      .map(stripMarkdown)
      .map((l) => l.trim())
      .filter((l) => l && !/^(Business Connections|Includes|Since|\d|http)/i.test(l));

    const formattedBiz = [];
    for (let i = 0; i < bizLines.length; i++) {
      const line = bizLines[i];
      if (/^[A-Za-z0-9\s&.,'-]+(?:Inc|LLC|Corp|Co|Ltd|Communications)\b/i.test(line)) {
        let sinceStr = '';
        for (let k = 1; k <= 3; k++) {
          if (bizLines[i + k] && /since\s+[A-Za-z]+\s*\d{4}/i.test(bizLines[i + k])) {
            sinceStr = bizLines[i + k];
            break;
          }
        }
        formattedBiz.push(sinceStr ? `${line} (${sinceStr})` : line);
        if (!details['Current Employer / Company']) {
          details['Current Employer / Company'] = line;
          details['Company'] = line;
        }
      }
    }

    if (formattedBiz.length > 0) {
      details['Business Connections'] = formattedBiz.join('; ');
    }
  }

  // Also check role in narrative: e.g. "since Apr 2004 as an Agent"
  const agentMatch = text.match(/as an?\s+([A-Z][a-zA-Z\s]{2,25})(?=\.|\s+in\b|\s+since\b)/i);
  if (agentMatch && !details['Job Title / Designation']) {
    details['Job Title / Designation'] = agentMatch[1].trim();
  }

  // 13. Profile Summary / Background narrative paragraph
  const summaryMatch = text.match(/(?:Background Profile on [^\n]+|FREE Background Report for [^\n]+)\s*\n+([\s\S]*?)(?=(?:\n\s*Social media links|\n\s*Public records do not indicate|\n\s*A full criminal records|\n\s*The property at|\n\s*A more in-depth|\n\s*Sponsored|$))/i);
  if (summaryMatch) {
    const sLines = summaryMatch[1].split(/\r?\n/).map(stripMarkdown).map(l => l.trim()).filter(l => l && !/^(Trouble viewing|Verify your browser)/i.test(l));
    if (sLines.length > 0) {
      details['Profile Summary / Background'] = sLines.join(' ');
    }
  }

  return details;
}

