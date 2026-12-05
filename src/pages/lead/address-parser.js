/**
 * Global Address Parser & Geocoding Engine
 * Supports addresses worldwide across all countries, states, cities, and postal formats.
 * Automatically parses single-string addresses into discrete components:
 * - Country
 * - State
 * - City
 * - Area
 * - Zip Code / Postal Code
 * - Street
 */

export const WORLD_COUNTRIES = [
  { name: "India", aliases: ["india", "bharat", "ind"] },
  { name: "United States", aliases: ["united states", "usa", "us", "america", "united states of america"] },
  { name: "United Kingdom", aliases: ["united kingdom", "uk", "great britain", "england", "scotland", "wales", "northern ireland", "gb"] },
  { name: "United Arab Emirates", aliases: ["united arab emirates", "uae", "emirates", "dubai", "abu dhabi", "sharjah", "ae"] },
  { name: "Canada", aliases: ["canada", "can"] },
  { name: "Australia", aliases: ["australia", "aus"] },
  { name: "Singapore", aliases: ["singapore", "sg"] },
  { name: "Germany", aliases: ["germany", "deutschland"] },
  { name: "France", aliases: ["france"] },
  { name: "Italy", aliases: ["italy", "italia"] },
  { name: "Spain", aliases: ["spain", "españa"] },
  { name: "Switzerland", aliases: ["switzerland", "schweiz", "suisse", "ch"] },
  { name: "Netherlands", aliases: ["netherlands", "holland", "nl"] },
  { name: "Belgium", aliases: ["belgium"] },
  { name: "Japan", aliases: ["japan", "nippon", "jp"] },
  { name: "China", aliases: ["china", "prc", "cn"] },
  { name: "Hong Kong", aliases: ["hong kong", "hk"] },
  { name: "Saudi Arabia", aliases: ["saudi arabia", "ksa", "saudi"] },
  { name: "Qatar", aliases: ["qatar", "qa"] },
  { name: "Kuwait", aliases: ["kuwait", "kw"] },
  { name: "Oman", aliases: ["oman", "om"] },
  { name: "Bahrain", aliases: ["bahrain", "bh"] },
  { name: "South Africa", aliases: ["south africa", "za"] },
  { name: "New Zealand", aliases: ["new zealand", "nz"] },
  { name: "Ireland", aliases: ["ireland"] },
  { name: "Sweden", aliases: ["sweden", "se"] },
  { name: "Norway", aliases: ["norway", "no"] },
  { name: "Denmark", aliases: ["denmark", "dk"] },
  { name: "Finland", aliases: ["finland", "fi"] },
  { name: "Austria", aliases: ["austria"] },
  { name: "Portugal", aliases: ["portugal"] },
  { name: "Greece", aliases: ["greece"] },
  { name: "Turkey", aliases: ["turkey", "türkiye", "tr"] },
  { name: "Israel", aliases: ["israel"] },
  { name: "Malaysia", aliases: ["malaysia", "my"] },
  { name: "Thailand", aliases: ["thailand", "th"] },
  { name: "Indonesia", aliases: ["indonesia"] },
  { name: "Vietnam", aliases: ["vietnam", "vn"] },
  { name: "Philippines", aliases: ["philippines", "ph"] },
  { name: "Brazil", aliases: ["brazil", "brasil", "br"] },
  { name: "Mexico", aliases: ["mexico", "méxico"] },
  { name: "Argentina", aliases: ["argentina"] },
  { name: "Russia", aliases: ["russia", "ru"] },
];

export const US_STATES = {
  alabama: "Alabama", al: "Alabama",
  alaska: "Alaska", ak: "Alaska",
  arizona: "Arizona", az: "Arizona",
  arkansas: "Arkansas", ar: "Arkansas",
  california: "California", ca: "California",
  colorado: "Colorado", co: "Colorado",
  connecticut: "Connecticut", ct: "Connecticut",
  delaware: "Delaware", de: "Delaware",
  florida: "Florida", fl: "Florida",
  georgia: "Georgia", ga: "Georgia",
  hawaii: "Hawaii", hi: "Hawaii",
  idaho: "Idaho", id: "Idaho",
  illinois: "Illinois", il: "Illinois",
  indiana: "Indiana", in: "Indiana",
  iowa: "Iowa", ia: "Iowa",
  kansas: "Kansas", ks: "Kansas",
  kentucky: "Kentucky", ky: "Kentucky",
  louisiana: "Louisiana", la: "Louisiana",
  maine: "Maine", me: "Maine",
  maryland: "Maryland", md: "Maryland",
  massachusetts: "Massachusetts", ma: "Massachusetts",
  michigan: "Michigan", mi: "Michigan",
  minnesota: "Minnesota", mn: "Minnesota",
  mississippi: "Mississippi", ms: "Mississippi",
  missouri: "Missouri", mo: "Missouri",
  montana: "Montana", mt: "Montana",
  nebraska: "Nebraska", ne: "Nebraska",
  nevada: "Nevada", nv: "Nevada",
  "new hampshire": "New Hampshire", nh: "New Hampshire",
  "new jersey": "New Jersey", nj: "New Jersey",
  "new mexico": "New Mexico", nm: "New Mexico",
  "new york": "New York", ny: "New York",
  "north carolina": "North Carolina", nc: "North Carolina",
  "north dakota": "North Dakota", nd: "North Dakota",
  ohio: "Ohio", oh: "Ohio",
  oklahoma: "Oklahoma", ok: "Oklahoma",
  oregon: "Oregon", or: "Oregon",
  pennsylvania: "Pennsylvania", pa: "Pennsylvania",
  "rhode island": "Rhode Island", ri: "Rhode Island",
  "south carolina": "South Carolina", sc: "South Carolina",
  "south dakota": "South Dakota", sd: "South Dakota",
  tennessee: "Tennessee", tn: "Tennessee",
  texas: "Texas", tx: "Texas",
  utah: "Utah", ut: "Utah",
  vermont: "Vermont", vt: "Vermont",
  virginia: "Virginia", va: "Virginia",
  washington: "Washington", wa: "Washington",
  "west virginia": "West Virginia", wv: "West Virginia",
  wisconsin: "Wisconsin", wi: "Wisconsin",
  wyoming: "Wyoming", wy: "Wyoming",
};

export const CANADIAN_PROVINCES = {
  ontario: "Ontario", on: "Ontario",
  quebec: "Quebec", qc: "Quebec",
  "british columbia": "British Columbia", bc: "British Columbia",
  alberta: "Alberta", ab: "Alberta",
  manitoba: "Manitoba", mb: "Manitoba",
  saskatchewan: "Saskatchewan", sk: "Saskatchewan",
  "nova scotia": "Nova Scotia", ns: "Nova Scotia",
  "new brunswick": "New Brunswick", nb: "New Brunswick",
  newfoundland: "Newfoundland and Labrador", nl: "Newfoundland and Labrador",
};

export const AUSTRALIAN_STATES = {
  "new south wales": "New South Wales", nsw: "New South Wales",
  victoria: "Victoria", vic: "Victoria",
  queensland: "Queensland", qld: "Queensland",
  "western australia": "Western Australia", wa: "Western Australia",
  "south australia": "South Australia", sa: "South Australia",
  tasmania: "Tasmania", tas: "Tasmania",
  "australian capital territory": "Australian Capital Territory", act: "Australian Capital Territory",
  "northern territory": "Northern Territory", nt: "Northern Territory",
};

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const STATE_ALIASES = {
  up: "Uttar Pradesh",
  mp: "Madhya Pradesh",
  ap: "Andhra Pradesh",
  hp: "Himachal Pradesh",
  wb: "West Bengal",
  tn: "Tamil Nadu",
  kl: "Kerala",
  mh: "Maharashtra",
  gj: "Gujarat",
  rj: "Rajasthan",
  dl: "Delhi",
  "new delhi": "Delhi",
  "nct of delhi": "Delhi",
  orissa: "Odisha",
  pondicherry: "Puducherry",
  uttaranchal: "Uttarakhand",
  "j&k": "Jammu and Kashmir",
};

export const GLOBAL_CITIES = {
  // India - Gujarat
  surat: { city: "Surat", state: "Gujarat", country: "India" },
  ahmedabad: { city: "Ahmedabad", state: "Gujarat", country: "India" },
  vadodara: { city: "Vadodara", state: "Gujarat", country: "India" },
  baroda: { city: "Vadodara", state: "Gujarat", country: "India" },
  rajkot: { city: "Rajkot", state: "Gujarat", country: "India" },
  bhavnagar: { city: "Bhavnagar", state: "Gujarat", country: "India" },
  jamnagar: { city: "Jamnagar", state: "Gujarat", country: "India" },
  gandhinagar: { city: "Gandhinagar", state: "Gujarat", country: "India" },
  junagadh: { city: "Junagadh", state: "Gujarat", country: "India" },
  anand: { city: "Anand", state: "Gujarat", country: "India" },
  navsari: { city: "Navsari", state: "Gujarat", country: "India" },
  bharuch: { city: "Bharuch", state: "Gujarat", country: "India" },
  vapi: { city: "Vapi", state: "Gujarat", country: "India" },
  valsad: { city: "Valsad", state: "Gujarat", country: "India" },
  morbi: { city: "Morbi", state: "Gujarat", country: "India" },
  mehsana: { city: "Mehsana", state: "Gujarat", country: "India" },
  bhuj: { city: "Bhuj", state: "Gujarat", country: "India" },
  porbandar: { city: "Porbandar", state: "Gujarat", country: "India" },
  surendranagar: { city: "Surendranagar", state: "Gujarat", country: "India" },
  amreli: { city: "Amreli", state: "Gujarat", country: "India" },
  palanpur: { city: "Palanpur", state: "Gujarat", country: "India" },
  ankleshwar: { city: "Ankleshwar", state: "Gujarat", country: "India" },
  gandhidham: { city: "Gandhidham", state: "Gujarat", country: "India" },

  // India - Maharashtra
  mumbai: { city: "Mumbai", state: "Maharashtra", country: "India" },
  bombay: { city: "Mumbai", state: "Maharashtra", country: "India" },
  pune: { city: "Pune", state: "Maharashtra", country: "India" },
  nagpur: { city: "Nagpur", state: "Maharashtra", country: "India" },
  nashik: { city: "Nashik", state: "Maharashtra", country: "India" },
  thane: { city: "Thane", state: "Maharashtra", country: "India" },
  "navi mumbai": { city: "Navi Mumbai", state: "Maharashtra", country: "India" },
  aurangabad: { city: "Aurangabad", state: "Maharashtra", country: "India" },
  "chhatrapati sambhajinagar": { city: "Aurangabad", state: "Maharashtra", country: "India" },
  solapur: { city: "Solapur", state: "Maharashtra", country: "India" },
  kolhapur: { city: "Kolhapur", state: "Maharashtra", country: "India" },
  panvel: { city: "Panvel", state: "Maharashtra", country: "India" },

  // India - Other Major Hubs
  delhi: { city: "Delhi", state: "Delhi", country: "India" },
  "new delhi": { city: "New Delhi", state: "Delhi", country: "India" },
  noida: { city: "Noida", state: "Uttar Pradesh", country: "India" },
  "greater noida": { city: "Greater Noida", state: "Uttar Pradesh", country: "India" },
  gurgaon: { city: "Gurugram", state: "Haryana", country: "India" },
  gurugram: { city: "Gurugram", state: "Haryana", country: "India" },
  faridabad: { city: "Faridabad", state: "Haryana", country: "India" },
  bangalore: { city: "Bengaluru", state: "Karnataka", country: "India" },
  bengaluru: { city: "Bengaluru", state: "Karnataka", country: "India" },
  mysore: { city: "Mysuru", state: "Karnataka", country: "India" },
  hyderabad: { city: "Hyderabad", state: "Telangana", country: "India" },
  secunderabad: { city: "Secunderabad", state: "Telangana", country: "India" },
  chennai: { city: "Chennai", state: "Tamil Nadu", country: "India" },
  coimbatore: { city: "Coimbatore", state: "Tamil Nadu", country: "India" },
  kolkata: { city: "Kolkata", state: "West Bengal", country: "India" },
  howrah: { city: "Howrah", state: "West Bengal", country: "India" },
  jaipur: { city: "Jaipur", state: "Rajasthan", country: "India" },
  jodhpur: { city: "Jodhpur", state: "Rajasthan", country: "India" },
  udaipur: { city: "Udaipur", state: "Rajasthan", country: "India" },
  lucknow: { city: "Lucknow", state: "Uttar Pradesh", country: "India" },
  kanpur: { city: "Kanpur", state: "Uttar Pradesh", country: "India" },
  agra: { city: "Agra", state: "Uttar Pradesh", country: "India" },
  varanasi: { city: "Varanasi", state: "Uttar Pradesh", country: "India" },
  chandigarh: { city: "Chandigarh", state: "Chandigarh", country: "India" },
  indore: { city: "Indore", state: "Madhya Pradesh", country: "India" },
  bhopal: { city: "Bhopal", state: "Madhya Pradesh", country: "India" },
  patna: { city: "Patna", state: "Bihar", country: "India" },
  kochi: { city: "Kochi", state: "Kerala", country: "India" },

  // USA Major Cities
  "new york": { city: "New York", state: "New York", country: "United States" },
  "los angeles": { city: "Los Angeles", state: "California", country: "United States" },
  chicago: { city: "Chicago", state: "Illinois", country: "United States" },
  houston: { city: "Houston", state: "Texas", country: "United States" },
  phoenix: { city: "Phoenix", state: "Arizona", country: "United States" },
  philadelphia: { city: "Philadelphia", state: "Pennsylvania", country: "United States" },
  "san antonio": { city: "San Antonio", state: "Texas", country: "United States" },
  "san diego": { city: "San Diego", state: "California", country: "United States" },
  dallas: { city: "Dallas", state: "Texas", country: "United States" },
  "san francisco": { city: "San Francisco", state: "California", country: "United States" },
  austin: { city: "Austin", state: "Texas", country: "United States" },
  seattle: { city: "Seattle", state: "Washington", country: "United States" },
  denver: { city: "Denver", state: "Colorado", country: "United States" },
  boston: { city: "Boston", state: "Massachusetts", country: "United States" },
  miami: { city: "Miami", state: "Florida", country: "United States" },
  atlanta: { city: "Atlanta", state: "Georgia", country: "United States" },
  "las vegas": { city: "Las Vegas", state: "Nevada", country: "United States" },

  // United Kingdom
  london: { city: "London", state: "England", country: "United Kingdom" },
  birmingham: { city: "Birmingham", state: "England", country: "United Kingdom" },
  manchester: { city: "Manchester", state: "England", country: "United Kingdom" },
  leeds: { city: "Leeds", state: "England", country: "United Kingdom" },
  glasgow: { city: "Glasgow", state: "Scotland", country: "United Kingdom" },
  liverpool: { city: "Liverpool", state: "England", country: "United Kingdom" },
  edinburgh: { city: "Edinburgh", state: "Scotland", country: "United Kingdom" },
  bristol: { city: "Bristol", state: "England", country: "United Kingdom" },

  // UAE
  dubai: { city: "Dubai", state: "Dubai", country: "United Arab Emirates" },
  "abu dhabi": { city: "Abu Dhabi", state: "Abu Dhabi", country: "United Arab Emirates" },
  sharjah: { city: "Sharjah", state: "Sharjah", country: "United Arab Emirates" },
  ajman: { city: "Ajman", state: "Ajman", country: "United Arab Emirates" },

  // Canada
  toronto: { city: "Toronto", state: "Ontario", country: "Canada" },
  montreal: { city: "Montreal", state: "Quebec", country: "Canada" },
  vancouver: { city: "Vancouver", state: "British Columbia", country: "Canada" },
  calgary: { city: "Calgary", state: "Alberta", country: "Canada" },
  ottawa: { city: "Ottawa", state: "Ontario", country: "Canada" },

  // Australia
  sydney: { city: "Sydney", state: "New South Wales", country: "Australia" },
  melbourne: { city: "Melbourne", state: "Victoria", country: "Australia" },
  brisbane: { city: "Brisbane", state: "Queensland", country: "Australia" },
  perth: { city: "Perth", state: "Western Australia", country: "Australia" },
  adelaide: { city: "Adelaide", state: "South Australia", country: "Australia" },

  // Europe & Asia
  paris: { city: "Paris", state: "Île-de-France", country: "France" },
  berlin: { city: "Berlin", state: "Berlin", country: "Germany" },
  munich: { city: "Munich", state: "Bavaria", country: "Germany" },
  frankfurt: { city: "Frankfurt", state: "Hesse", country: "Germany" },
  rome: { city: "Rome", state: "Lazio", country: "Italy" },
  milan: { city: "Milan", state: "Lombardy", country: "Italy" },
  madrid: { city: "Madrid", state: "Community of Madrid", country: "Spain" },
  barcelona: { city: "Barcelona", state: "Catalonia", country: "Spain" },
  zurich: { city: "Zurich", state: "Zurich", country: "Switzerland" },
  geneva: { city: "Geneva", state: "Geneva", country: "Switzerland" },
  amsterdam: { city: "Amsterdam", state: "North Holland", country: "Netherlands" },
  brussels: { city: "Brussels", state: "Brussels", country: "Belgium" },
  singapore: { city: "Singapore", state: "Central Region", country: "Singapore" },
  tokyo: { city: "Tokyo", state: "Tokyo", country: "Japan" },
  beijing: { city: "Beijing", state: "Beijing", country: "China" },
  shanghai: { city: "Shanghai", state: "Shanghai", country: "China" },
  "hong kong": { city: "Hong Kong", state: "Hong Kong", country: "Hong Kong" },
  riyadh: { city: "Riyadh", state: "Riyadh", country: "Saudi Arabia" },
  doha: { city: "Doha", state: "Doha", country: "Qatar" },
  johannesburg: { city: "Johannesburg", state: "Gauteng", country: "South Africa" },
  "cape town": { city: "Cape Town", state: "Western Cape", country: "South Africa" },
};

export const PINCODE_PREFIX_STATE = {
  "11": "Delhi", "12": "Haryana", "13": "Haryana", "14": "Punjab", "15": "Punjab",
  "16": "Chandigarh", "17": "Himachal Pradesh", "18": "Jammu and Kashmir", "19": "Jammu and Kashmir",
  "20": "Uttar Pradesh", "21": "Uttar Pradesh", "22": "Uttar Pradesh", "23": "Uttar Pradesh",
  "24": "Uttarakhand", "25": "Uttar Pradesh", "26": "Uttarakhand", "27": "Uttar Pradesh", "28": "Uttar Pradesh",
  "30": "Rajasthan", "31": "Rajasthan", "32": "Rajasthan", "33": "Rajasthan", "34": "Rajasthan",
  "36": "Gujarat", "37": "Gujarat", "38": "Gujarat", "39": "Gujarat",
  "40": "Maharashtra", "41": "Maharashtra", "42": "Maharashtra", "43": "Maharashtra", "44": "Maharashtra",
  "45": "Madhya Pradesh", "46": "Madhya Pradesh", "47": "Madhya Pradesh", "48": "Madhya Pradesh", "49": "Chhattisgarh",
  "50": "Telangana", "51": "Andhra Pradesh", "52": "Andhra Pradesh", "53": "Andhra Pradesh",
  "56": "Karnataka", "57": "Karnataka", "58": "Karnataka", "59": "Karnataka",
  "60": "Tamil Nadu", "61": "Tamil Nadu", "62": "Tamil Nadu", "63": "Tamil Nadu", "64": "Tamil Nadu",
  "67": "Kerala", "68": "Kerala", "69": "Kerala",
  "70": "West Bengal", "71": "West Bengal", "72": "West Bengal", "73": "West Bengal", "74": "West Bengal",
  "75": "Odisha", "76": "Odisha", "77": "Odisha", "78": "Assam", "79": "Meghalaya",
  "80": "Bihar", "81": "Bihar", "82": "Jharkhand", "83": "Jharkhand", "84": "Bihar", "85": "Bihar",
};

/**
 * Extracts postal codes across different international formats.
 */
function extractPostalCode(text) {
  // UK postal code: e.g. SW1A 2AA, EC1A 1BB
  const ukMatch = text.match(/\b([A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2})\b/);
  if (ukMatch) return { code: ukMatch[1].toUpperCase(), country: "United Kingdom" };

  // Canadian postal code: e.g. M5V 3L9
  const canMatch = text.match(/\b([A-Za-z]\d[A-Za-z]\s*\d[A-Za-z]\d)\b/);
  if (canMatch) return { code: canMatch[1].toUpperCase(), country: "Canada" };

  // Indian PIN code: 6 digits (e.g. 395003)
  const inMatch = text.match(/\b(\d{6})\b/);
  if (inMatch) return { code: inMatch[1], country: "India" };

  // US / European ZIP code: 5 digits or 5+4 (e.g. 10001, 90210-1234)
  const usMatch = text.match(/\b(\d{5}(?:-\d{4})?)\b/);
  if (usMatch) return { code: usMatch[1], country: "" };

  // 4-digit postal code (e.g. Australia 2000, Europe)
  const fourMatch = text.match(/\b(\d{4})\b/);
  if (fourMatch) return { code: fourMatch[1], country: "" };

  return null;
}

/**
 * Parses any address in the world into Country, State, City, Area, Zip Code, and Street.
 * @param {string} raw - The raw address text.
 * @returns {Record<string, string>} Extracted fields.
 */
export function parseAddress(raw) {
  if (!raw || typeof raw !== "string") return {};
  const trimmed = raw.trim();
  if (!trimmed) return {};

  const result = {
    Country: "",
    State: "",
    City: "",
    Area: "",
    "Zip Code / Postal Code": "",
    Street: "",
  };

  // 1. Extract International Postal Code
  const postal = extractPostalCode(trimmed);
  if (postal) {
    result["Zip Code / Postal Code"] = postal.code;
    if (postal.country && !result.Country) {
      result.Country = postal.country;
    }
  }

  // 2. Extract Country by matching known world countries
  for (const c of WORLD_COUNTRIES) {
    const matched = c.aliases.some((alias) =>
      new RegExp("\\b" + alias + "\\b", "i").test(trimmed),
    );
    if (matched) {
      result.Country = c.name;
      break;
    }
  }

  // 3. Extract US / Canadian / Australian / Indian State
  // Check US States
  for (const [key, stateName] of Object.entries(US_STATES)) {
    const reg = new RegExp("\\b" + key + "\\b", "i");
    if (reg.test(trimmed)) {
      result.State = stateName;
      result.Country = "United States";
      break;
    }
  }

  // Check Canadian Provinces
  if (!result.State) {
    for (const [key, provName] of Object.entries(CANADIAN_PROVINCES)) {
      const reg = new RegExp("\\b" + key + "\\b", "i");
      if (reg.test(trimmed)) {
        result.State = provName;
        if (!result.Country) result.Country = "Canada";
        break;
      }
    }
  }

  // Check Australian States
  if (!result.State) {
    for (const [key, stName] of Object.entries(AUSTRALIAN_STATES)) {
      const reg = new RegExp("\\b" + key + "\\b", "i");
      if (reg.test(trimmed)) {
        result.State = stName;
        if (!result.Country) result.Country = "Australia";
        break;
      }
    }
  }

  // Check Indian States
  if (!result.State) {
    for (const st of INDIAN_STATES) {
      const reg = new RegExp("\\b" + st + "\\b", "i");
      if (reg.test(trimmed)) {
        result.State = st;
        if (!result.Country) result.Country = "India";
        break;
      }
    }
  }

  // Check State Aliases (UP, MP, MH, etc.)
  if (!result.State) {
    for (const [alias, stName] of Object.entries(STATE_ALIASES)) {
      const reg = new RegExp("\\b" + alias + "\\b", "i");
      if (reg.test(trimmed)) {
        result.State = stName;
        if (!result.Country) result.Country = "India";
        break;
      }
    }
  }

  // 4. Check known global cities
  for (const [key, info] of Object.entries(GLOBAL_CITIES)) {
    const reg = new RegExp("\\b" + key + "\\b", "i");
    if (reg.test(trimmed)) {
      result.City = info.city;
      if (!result.State) result.State = info.state;
      if (!result.Country) result.Country = info.country;
      break;
    }
  }

  // 5. Structure parsing for Street & Area (using comma / newline segments)
  const hasSeparators = /[,;\n]/.test(trimmed);

  if (hasSeparators) {
    let parts = trimmed
      .split(/[,;\n]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    // Filter out matched postal code from parts
    if (result["Zip Code / Postal Code"]) {
      const pin = result["Zip Code / Postal Code"];
      parts = parts
        .map((p) =>
          p
            .replace(pin, "")
            .replace(/\b(pin|pincode|zip|zipcode|postal|postal code)\b\s*[:-]?/gi, "")
            .replace(/^[-,\s]+|[-,\s]+$/g, "")
            .trim(),
        )
        .filter(Boolean);
    }

    // Helper to test if a token is just a country/state name or abbreviation
    const isKnownLocationTag = (tok) => {
      const clean = tok.trim().toLowerCase();
      if (!clean) return true;
      if (/^(pin|pincode|zip|zip code|postal|postal code)$/i.test(clean)) return true;
      for (const c of WORLD_COUNTRIES) {
        if (c.name.toLowerCase() === clean || c.aliases.includes(clean)) return true;
      }
      if (US_STATES[clean] || CANADIAN_PROVINCES[clean] || AUSTRALIAN_STATES[clean] || STATE_ALIASES[clean]) {
        return true;
      }
      if (INDIAN_STATES.some((st) => st.toLowerCase() === clean)) {
        return true;
      }
      return false;
    };

    parts = parts.filter((p) => !isKnownLocationTag(p));

    // If city was already found, remove it from parts
    if (result.City) {
      const cityIdx = parts.findIndex((p) =>
        new RegExp("^" + result.City + "$", "i").test(p) ||
        new RegExp("\\b" + result.City + "\\b", "i").test(p)
      );
      if (cityIdx !== -1) {
        // If the part only contained the city, remove it
        if (new RegExp("^" + result.City + "$", "i").test(parts[cityIdx])) {
          parts.splice(cityIdx, 1);
        } else {
          parts[cityIdx] = parts[cityIdx].replace(new RegExp("\\b" + result.City + "\\b", "i"), "").trim();
          if (!parts[cityIdx] || isKnownLocationTag(parts[cityIdx])) {
            parts.splice(cityIdx, 1);
          }
        }
      }
    } else if (parts.length > 0) {
      // Last token is City
      result.City = parts.pop();
    }

    // Filter parts once more
    parts = parts.filter((p) => p && !isKnownLocationTag(p));

    // Remaining parts are Street & Area
    if (parts.length === 1) {
      result.Area = parts[0];
    } else if (parts.length === 2) {
      result.Street = parts[0];
      result.Area = parts[1];
    } else if (parts.length > 2) {
      if (parts.length <= 4) {
        result.Street = parts.slice(0, parts.length - 1).join(", ");
        result.Area = parts[parts.length - 1];
      } else {
        result.Street = parts.slice(0, parts.length - 2).join(", ");
        result.Area = parts.slice(parts.length - 2).join(", ");
      }
    }
  } else {
    // Unpunctuated address: split into tokens
    let remaining = trimmed;
    if (result["Zip Code / Postal Code"]) {
      remaining = remaining.replace(result["Zip Code / Postal Code"], "").trim();
    }
    if (result.Country) {
      remaining = remaining.replace(new RegExp("\\b" + result.Country + "\\b", "i"), "").trim();
    }
    if (result.State) {
      remaining = remaining.replace(new RegExp("\\b" + result.State + "\\b", "i"), "").trim();
    }
    if (result.City) {
      remaining = remaining.replace(new RegExp("\\b" + result.City + "\\b", "i"), "").trim();
    }

    if (remaining) {
      const words = remaining.split(/\s+/).filter(Boolean);
      if (words.length <= 3) {
        result.Area = words.join(" ");
      } else {
        result.Street = words.slice(0, words.length - 2).join(" ");
        result.Area = words.slice(words.length - 2).join(" ");
      }
    }
  }

  // 6. Indian Pincode prefix fallback
  if (!result.State && result["Zip Code / Postal Code"] && /^\d{6}$/.test(result["Zip Code / Postal Code"])) {
    const prefix = result["Zip Code / Postal Code"].slice(0, 2);
    if (PINCODE_PREFIX_STATE[prefix]) {
      result.State = PINCODE_PREFIX_STATE[prefix];
      if (!result.Country) result.Country = "India";
    }
  }

  // Clean empty strings
  const cleaned = {};
  for (const [k, v] of Object.entries(result)) {
    if (v && typeof v === "string" && v.trim()) {
      cleaned[k] = v.trim();
    }
  }

  return cleaned;
}

// In-memory cache for geocoded lookups
const geocodeCache = new Map();

/**
 * Global address lookup powered by OpenStreetMap Nominatim
 * Enriches addresses anywhere in the world.
 * @param {string} query
 * @returns {Promise<{ city?: string, state?: string, country?: string, area?: string, postalCode?: string, street?: string } | null>}
 */
export async function lookupGlobalAddress(query) {
  if (!query || typeof query !== "string") return null;
  const trimmed = query.trim();
  if (trimmed.length < 3) return null;

  if (geocodeCache.has(trimmed)) {
    return geocodeCache.get(trimmed);
  }

  // If 6-digit Indian pincode, try postalpincode.in first
  const pinMatch = trimmed.match(/\b\d{6}\b/);
  if (pinMatch && trimmed.length <= 10) {
    try {
      const pinRes = await fetch(`https://api.postalpincode.in/pincode/${pinMatch[0]}`);
      if (pinRes.ok) {
        const pinData = await pinRes.json();
        if (Array.isArray(pinData) && pinData[0]?.Status === "Success" && pinData[0]?.PostOffice?.length) {
          const first = pinData[0].PostOffice[0];
          const out = {
            city: first.District || first.Division || "",
            state: first.State || "",
            country: first.Country || "India",
            area: first.Name || "",
            postalCode: pinMatch[0],
          };
          geocodeCache.set(trimmed, out);
          return out;
        }
      }
    } catch {}
  }

  // OpenStreetMap Nominatim global query
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&accept-language=en&limit=1&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "HCJ-CRM-GlobalAddress/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && data[0]?.address) {
        const a = data[0].address;
        const out = {
          country: a.country || "",
          state: a.state || a.province || a.region || a.state_district || "",
          city: a.city || a.town || a.municipality || a.village || a.county || "",
          area: a.suburb || a.neighbourhood || a.residential || a.district || a.subdistrict || "",
          postalCode: a.postcode || "",
          street: [a.house_number, a.road].filter(Boolean).join(" "),
        };
        geocodeCache.set(trimmed, out);
        return out;
      }
    }
  } catch {}

  return null;
}
