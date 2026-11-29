const NUMBER_WORDS = new Map([
  ["zero", 0], ["one", 1], ["a", 1], ["an", 1], ["two", 2], ["three", 3], ["four", 4], ["five", 5],
  ["six", 6], ["seven", 7], ["eight", 8], ["nine", 9], ["ten", 10], ["eleven", 11], ["twelve", 12],
  ["thirteen", 13], ["fourteen", 14], ["fifteen", 15], ["sixteen", 16], ["seventeen", 17],
  ["eighteen", 18], ["nineteen", 19], ["twenty", 20], ["thirty", 30], ["forty", 40], ["fifty", 50],
  ["sixty", 60], ["seventy", 70], ["eighty", 80], ["ninety", 90], ["hundred", 100], ["thousand", 1000],
  ["ஒன்று", 1], ["ஒரு", 1], ["இரண்டு", 2], ["மூன்று", 3], ["நான்கு", 4], ["ஐந்து", 5], ["ஆறு", 6],
  ["ஏழு", 7], ["எட்டு", 8], ["ஒன்பது", 9], ["பத்து", 10], ["இருபது", 20], ["முப்பது", 30],
  ["நாற்பது", 40], ["ஐம்பது", 50], ["அறுபது", 60], ["எழுபது", 70], ["எண்பது", 80], ["தொண்ணூறு", 90],
  ["நூறு", 100], ["நூற்று", 100], ["ஆயிரம்", 1000], ["ஆயிரத்து", 1000], ["நாலாயிரம்", 4000],
  ["நாலாயிரத்து", 4000], ["ஐநூறு", 500], ["ஐந்நூறு", 500], ["இரண்டாயிரம்", 2000],
  ["மூவாயிரம்", 3000], ["ஐயாயிரம்", 5000], ["ஆறாயிரம்", 6000], ["ஏழாயிரம்", 7000],
  ["ஒன்றாயிரம்", 1000], ["एक", 1], ["दो", 2], ["तीन", 3], ["चार", 4], ["पांच", 5], ["पाँच", 5],
  ["छह", 6], ["सात", 7], ["आठ", 8], ["नौ", 9], ["दस", 10], ["बीस", 20], ["तीस", 30],
  ["चालीस", 40], ["पचास", 50], ["साठ", 60], ["सत्तर", 70], ["अस्सी", 80], ["नब्बे", 90],
  ["सौ", 100], ["हजार", 1000], ["हज़ार", 1000],
  ["paanch", 5], ["panch", 5], ["sau", 100], ["hazaar", 1000], ["hazar", 1000]
]);

const DIGIT_WORDS = new Map([
  ["zero", "0"], ["oh", "0"], ["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"],
  ["five", "5"], ["six", "6"], ["seven", "7"], ["eight", "8"], ["nine", "9"],
  ["பூஜ்ஜியம்", "0"], ["பூஜ்யம்", "0"], ["ஒன்று", "1"], ["ஒரு", "1"], ["இரண்டு", "2"],
  ["மூன்று", "3"], ["நான்கு", "4"], ["ஐந்து", "5"], ["ஆறு", "6"], ["ஏழு", "7"],
  ["எட்டு", "8"], ["ஒன்பது", "9"],
  ["शून्य", "0"], ["एक", "1"], ["दो", "2"], ["तीन", "3"], ["चार", "4"],
  ["पांच", "5"], ["पाँच", "5"], ["छह", "6"], ["सात", "7"], ["आठ", "8"], ["नौ", "9"]
]);

const INTENTS = new Set(["service", "sale", "expense", "credit", "payment", "stock_in", "stock_out", "query", "undo", "assign", "job_update", "correction"]);

function stripPunctuation(value) {
  return value.replace(/[.,!?;:()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}

function numberWordsToNumber(value) {
  const words = stripPunctuation(value.toLocaleLowerCase()).split(/\s+/).filter(Boolean)
    .filter(word => !["and", "और", "மற்றும்"].includes(word));
  let total = 0;
  let current = 0;
  let found = false;
  for (const word of words) {
    const number = NUMBER_WORDS.get(word);
    if (number === undefined) continue;
    found = true;
    if (number === 1000) {
      total += (current || 1) * 1000;
      current = 0;
    } else if (number === 100) {
      current = (current || 1) * 100;
    } else {
      current += number;
    }
  }
  return found ? total + current : null;
}

function trailingNumberWords(text) {
  const withoutCurrency = text.replace(/\s*(?:rupees?|ரூபாய்|ரூபா|रुपये?)\s*$/iu, "");
  const words = stripPunctuation(withoutCurrency.toLocaleLowerCase()).split(/\s+/).filter(Boolean);
  let start = words.length;
  while (start > 0 && (NUMBER_WORDS.has(words[start - 1]) || ["and", "और", "மற்றும்"].includes(words[start - 1]))) start -= 1;
  return start === words.length ? null : numberWordsToNumber(words.slice(start).join(" "));
}

function stripAmountSuffix(value) {
  const withoutCurrency = value.replace(/\s*(?:rupees?|ரூபாய்|ரூபா|रुपये?)\s*$/iu, "");
  const parts = withoutCurrency.trim().split(/\s+/);
  let firstAmountPart = parts.length;
  while (firstAmountPart > 0) {
    const token = parts[firstAmountPart - 1].replace(/[.,!?;:()[\]{}]/g, "").toLocaleLowerCase();
    if (/^[\d,]+(?:\.\d{1,2})?$/.test(token) || NUMBER_WORDS.has(token)) firstAmountPart -= 1;
    else break;
  }
  if (firstAmountPart === parts.length) return value;
  return parts.slice(0, firstAmountPart).join(" ").replace(/\s+(?:for|at|க்கு|के लिए|ரூபாய்|रुपये?)$/iu, "").trim();
}

function amountFrom(text, intent) {
  const currency = text.match(/(?:₹|rs\.?|rupees?|ரூபாய்|ரூபா|रुपये?)\s*([\d,]+(?:\.\d{1,2})?)/i)
    || text.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:₹|rs\.?|rupees?|ரூபாய்|ரூபா|रुपये?)/i);
  if (currency) return Number(currency[1].replace(/,/g, ""));

  const contextualDigits = text.match(/(?:for|at|amount|owes?|owed|pay(?:ment)?|charg(?:e|ed)|cost|செலவு|கடன்|பாக்கி|செலுத்து|के|उधार|खर्च)\s+([\d,]+(?:\.\d{1,2})?)/i);
  if (contextualDigits) return Number(contextualDigits[1].replace(/,/g, ""));
  const beforeContextDigits = text.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:credit|கடன்|பாக்கி|உதார்|उधार|बाकी)/iu);
  if (beforeContextDigits) return Number(beforeContextDigits[1].replace(/,/g, ""));

  if (intent === "stock_in" || intent === "stock_out") {
    const stockQuantity = text.match(/(?:add|stock|restock|received|use|used|remove|சேர்|சரக்கு|கையிருப்பு|எடு|குறை|स्टॉक|जोड़|निकाल)\D{0,24}([\d,]+)/i);
    if (stockQuantity) return Number(stockQuantity[1].replace(/,/g, ""));
  }

  const trailingDigits = text.match(/(?:^|\s)([\d,]+(?:\.\d{1,2})?)\s*$/);
  if (trailingDigits) return Number(trailingDigits[1].replace(/,/g, ""));

  const wordValue = trailingNumberWords(text);
  if (wordValue !== null) return wordValue;
  if (intent === "expense") {
    const afterExpenseVerb = text.match(/(?:spent|paid|செலவு|செலவழித்தேன்|खर्च)\s+([\d,]+)/i);
    if (afterExpenseVerb) return Number(afterExpenseVerb[1].replace(/,/g, ""));
  }
  return null;
}

export function detectLanguage(text, requestedLanguage = "en-IN") {
  if (/[\u0B80-\u0BFF]/u.test(text)) return "ta-IN";
  if (/[\u0900-\u097F]/u.test(text)) return "hi-IN";
  return requestedLanguage;
}

export function classifyIntent(text) {
  const lower = text.toLocaleLowerCase();
  if (/\b(undo|undo last|take that back)\b/u.test(lower) || /ரத்து செய்|ரத்து செய்ய|ரத்துசெய்|முந்தையதை நீக்கு|वापस करो|रद्द करो/u.test(lower)) return "undo";
  if (/\b(change|correct|update)\b.*\b(phone|number|address|name|time)\b/u.test(lower) || /தொலைபேசி.*மாற்ற|மாற்று.*எண்|नंबर बदल|पता बदल/u.test(lower)) return "correction";
  if (/\b(how much|who owes|who is owing|which jobs|pending jobs|show me|list my)\b/u.test(lower) || /எவ்வளவு|யார்.*கடன்|நிலுவை வேலை|कितना|कितनी|कौन.*उधार|कौन.*काम|लंबित.*काम/u.test(lower)) return "query";
  if (/\b(received payment|payment received|paid me back|paid back|collected payment|got paid)\b/u.test(lower) || /பணம் வந்தது|திருப்பி கொடுத்த|செலுத்திவிட்டார்|செலுத்தினார்|கட்டினார்|கொடுத்தார்|भुगतान मिला|भुगतान किया|वापस चुकाया|जमा किया/u.test(lower)) return "payment";
  if (/\b(give it to|assign(?:ed)? to|assign job|send .*technician)\b/u.test(lower) || /ஒப்படை|சுரேஷிடம்|को दे दो|सौंप दो/u.test(lower)) return "assign";
  if (/\b(completed|job done|parts used|service charge|mark .*paid)\b/u.test(lower) || /வேலை முடிந்தது|பாகங்கள் பயன்படுத்தினேன்|काम पूरा|पुर्जे लगे/u.test(lower)) return "job_update";
  if (/\b(stock in|restock|add stock|received stock|stock out|used \d+|use \d+|remove stock)\b/u.test(lower) || /கையிருப்பு.*(சேர்|வந்தது|குறை|எடு)|சரக்கு.*(சேர்|வந்தது|குறை)|स्टॉक.*(आया|जोड़|निकाल)/u.test(lower)) {
    return /\b(stock out|used \d+|use \d+|remove stock)\b|குறை|நீக்கு|எடு|निकाल/u.test(lower) ? "stock_out" : "stock_in";
  }
  if (/\b(owes?|owed|on credit|credit|udhaar|add credit|balance due)\b/u.test(lower) || /கடன்|பாக்கி|கடனாக|उधार|बाकी|कर्ज/u.test(lower)) return "credit";
  if (/\b(expense|spent|purchase(?:d)?|bought|cost me|paid for)\b/u.test(lower) || /செலவு|செலவழித்தேன்|வாங்கினேன்|खर्च|खरीदा|लागत/u.test(lower)) return "expense";
  if (/\b(service request|repair|fix|broken|faulty|not working|not spinning|leaking|complaint|technician|service call)\b/u.test(lower) || /சேவை|ரிப்பேர்|பழுது|வேலை செய்யவில்லை|சுழலவில்லை|கசிகிறது|मरम्मत|खराब|काम नहीं कर|शिकायत/u.test(lower)) return "service";
  if (/\b(sold|sale|sales|selling)\b/u.test(lower) || /விற்றேன்|விற்பனை|बेचा|बेची|बिक्री/u.test(lower)) return "sale";
  return "unknown";
}

function extractPhone(text) {
  const marker = /(?:phone|mobile|number|தொலைபேசி|கைபேசி|எண்|फोन|मोबाइल|नंबर)\s*(?:number)?\s*(?:is|to|எண்)?\s*/iu;
  const markerMatch = text.match(marker);
  if (markerMatch) {
    const tail = text.slice(markerMatch.index + markerMatch[0].length);
    const digits = [];
    for (const token of stripPunctuation(tail.toLocaleLowerCase()).split(/\s+/)) {
      if (/^\d+$/.test(token)) digits.push(...token);
      else if (DIGIT_WORDS.has(token)) digits.push(DIGIT_WORDS.get(token));
      else if (token) break;
      if (digits.length >= 10) return digits.slice(0, 10).join("");
    }
  }
  const match = text.match(/(?:phone|mobile|number|தொலைபேசி|கைபேசி|எண்|फोन|मोबाइल|नंबर)\s*(?:number)?\s*(?:is|to|எண்)?\s*([+]?\d[\d\s()-]{8,}\d)/iu);
  const fallback = text.match(/(?:\+?91[\s-]?)?[6-9]\d{9}/);
  return match ? match[1].replace(/[^\d+]/g, "") : fallback ? fallback[0].replace(/[^\d+]/g, "") : "";
}

function extractName(text) {
  const match = text.match(/(?:customer(?:\s+name)?|name|for|வாடிக்கையாளர்|பெயர்|ग्राहक|नाम)\s+([^,;]+?)(?=,|;|\s+(?:phone|mobile|number|address|problem|issue|at|முகவரி|எண்|பிரச்சனை|समस्या|पता|फोन)\b|$)/i);
  if (match) return match[1].replace(/^(?:mr|mrs|ms)\.?\s+/i, "").trim();
  const hindi = text.match(/^\s*([^,;]+?)\s+के लिए(?:\s|,)/u);
  if (hindi) return hindi[1].trim();
  const tamil = text.match(/^\s*([\u0B80-\u0BFF]+?)வுக்கு/u);
  return tamil ? tamil[1].trim() : "";
}

function extractAppliance(text) {
  const appliances = [
    ["washing machine", /washing machine|washer|வாஷிங் மெஷின்|சலவை இயந்திரம்|वॉशिंग मशीन/iu],
    ["refrigerator", /refrigerator|fridge|குளிர்சாதனப் பெட்டி|ஃபிரிட்ஜ்|फ्रिज|रेफ्रिजरेटर/iu],
    ["mixer", /mixer(?: grinder)?|மிக்ஸர்|கலக்கி|मिक्सर/iu],
    ["air conditioner", /air conditioner|ac\b|ஏசி|குளிரூட்டி|एसी|एयर कंडीशनर/iu],
    ["television", /television|tv\b|தொலைக்காட்சி|டிவி|टीवी|टेलीविजन/iu],
    ["water purifier", /water purifier|purifier|தண்ணீர் சுத்திகரிப்பான்|वॉटर प्यूरीफायर/iu]
  ];
  return appliances.find(([, pattern]) => pattern.test(text))?.[0] || "";
}

function extractPreferredTime(text) {
  const explicitTime = text.match(/(?:tomorrow|today|tonight|morning|afternoon|evening|நாளை|இன்று|காலை|மாலை|कल|आज|सुबह|शाम)(?:\s+(?:at|around|காலை|மாலை|सुबह|रात))?\s+\d{1,2}(?::\d{2})?\s*(?:am|pm|மணி|बजे)?/iu);
  if (explicitTime) return explicitTime[0].trim();
  const match = text.match(/(?:preferred time|visit time|come|visit|at|நேரம்|வரவும்|நாளை|நேரத்தில்|समय|आना|कल)\s*(?:is|around|at|to|:)?\s*([^,;]+?)(?=,|;|\s+(?:phone|mobile|address|problem|issue|எண்|முகவரி|பிரச்சனை|पता|फोन|समस्या)\b|$)/i);
  return match ? match[1].trim() : "";
}

function extractAddress(text) {
  const labeled = text.match(/(?:address|முகவரி|வீடு|முகவரியில்|पता)\s*(?:is|:)?\s*([^,;]+)/iu);
  if (labeled) return labeled[1].trim();
  const street = text.match(/\bat\s+(\d{1,5}\s+[^,;]*(?:road|street|st\.?|avenue|lane|நகர்|தெரு|सड़क|रोड)[^,;]*)/iu);
  return street ? street[1].trim() : "";
}

function extractProblem(text) {
  const clauses = text.split(/[;,]/).map(part => part.trim()).filter(Boolean);
  let problem = clauses.find(part => /not working|not spinning|leak|noise|broken|cooling|repair|fault|பழுது|ரிப்பேர்|சுழலவில்லை|கசிகிறது|சத்தம்|வேலை செய்யவில்லை|மராமத்து|मरम्मत|खराब|काम नहीं कर|आवाज़|लीक|ठंडा नहीं/iu.test(part));
  if (!problem) problem = clauses.at(-1) || "";
  return problem
    .replace(/^\s*[^,;]+?\s+के लिए\s+/u, "")
    .replace(/^\s*[\u0B80-\u0BFF]+?வுக்கு\s*/u, "")
    .replace(/^(?:the problem is|problem|issue|பிரச்சனை|சிக்கல்|समस्या)\s*/i, "")
    .replace(/^(?:washing machine|washer|வாஷிங் மெஷின்|சலவை இயந்திரம்|वॉशिंग मशीन|refrigerator|fridge|குளிர்சாதனப் பெட்டி|ஃபிரிட்ஜ்|फ्रिज|mixer(?: grinder)?|மிக்ஸர்|मिक्सर)\s*/iu, "")
    .trim();
}

function parseCorrection(text) {
  const value = text.match(/\bto\s+(.+)$/i) || text.match(/(?:மாற்று|மாற்றவும்|बदलकर|बदलें)\s+(.+)$/u);
  if (!value) return null;
  const field = /phone|mobile|number|தொலைபேசி|எண்|फोन|मोबाइल|नंबर/i.test(text) ? "phone"
    : /address|முகவரி|पता/i.test(text) ? "address"
    : /name|பெயர்|नाम/i.test(text) ? "customerName"
    : /time|நேரம்|समय/i.test(text) ? "preferredTime" : "";
  const correctedValue = field === "phone" ? extractPhone(`phone number ${value[1]}`) || value[1].trim() : value[1].trim();
  return field ? { field, value: correctedValue } : null;
}

function parseServiceFields(text) {
  const appliance = extractAppliance(text);
  return {
    customerName: extractName(text),
    phone: extractPhone(text),
    address: extractAddress(text),
    appliance,
    problem: extractProblem(text),
    preferredTime: extractPreferredTime(text),
    technician: (text.match(/(?:give it to|assign(?:ed)? to|technician)\s+([A-Z][\w'-]*)/i) || [])[1] || ""
  };
}

export function parseWithRules(text, requestedLanguage = "en-IN") {
  const command = text.trim();
  const intent = classifyIntent(command);
  const language = detectLanguage(command, requestedLanguage);
  const amount = ["service", "query", "undo", "correction", "assign"].includes(intent) ? null : amountFrom(command, intent);
  const base = { intent, language, amount, raw: command };

  if (intent === "correction") return { ...base, correction: parseCorrection(command) };
  if (intent === "service") return { ...base, fields: parseServiceFields(command) };
  if (intent === "sale") {
    const item = stripAmountSuffix(command)
      .replace(/^(?:i\s+)?(?:sold|sale(?:\s+of)?|sales(?:\s+of)?|selling)\s*/iu, "")
      .replace(/\b(?:sold|sale|sales|selling)\b|விற்றேன்|விற்பனை|बेचा|बेची|बिक्री/giu, "")
      .replace(/\s+(?:for|at|க்கு|के लिए)$/iu, "").trim();
    const namedCustomer = command.match(/\bto\s+([A-Z][\w'-]*(?:\s+[A-Z][\w'-]*)?)(?=\s+(?:for|at|₹|rs\.?)|$)/i);
    return { ...base, description: item.replace(/\s+to\s+[A-Z][\w'-]*(?:\s+[A-Z][\w'-]*)?$/i, "").trim(), customerName: namedCustomer?.[1] || "" };
  }
  if (intent === "expense") {
    const description = command.replace(/^(?:i\s+)?(?:spent|paid for|expense|purchased|bought|செலவு|செலவழித்தேன்|வாங்கினேன்|खर्च|खरीदा)\s*/iu, "")
      .replace(/(?:₹|rs\.?\s*)?[\d,]+(?:\.\d{1,2})?/gi, "").replace(/^\s*(?:on|for|at)\s+/i, "").trim();
    return { ...base, description: description || command };
  }
  if (intent === "credit" || intent === "payment") {
    const customerFrom = command.match(/(?:from|customer|வாடிக்கையாளர்|பெயர்|ग्राहक)\s+([^,;]+?)(?=,|;|\s+(?:phone|mobile|number|for|amount|எண்|தொகை|फोन|नंबर|रुपये)\b|$)/iu);
    const prefixBeforeAmount = command.match(/^(.+?)\s+(?:से\s+)?[\d,]+/u)?.[1]?.replace(/\s+(?:के|का|की)$/u, "").trim();
    const leadingCustomer = command.match(/^(.+?)\s+(?:owes?|owed|paid|उधार|बाकी|கடன்|பாக்கி)/iu)?.[1]?.trim();
    const customerName = customerFrom?.[1]?.trim()
      || (intent === "payment" ? command.match(/^(.+?)\s+से\s+[\d,]+/u)?.[1]?.trim() : "")
      || extractName(command)
      || (language !== "en-IN" ? prefixBeforeAmount : "")
      || leadingCustomer
      || prefixBeforeAmount?.replace(/\s+(?:ku|க்கு|के लिए)$/iu, "")
      || "";
    return { ...base, customerName, phone: extractPhone(command) };
  }
  if (intent === "stock_in" || intent === "stock_out") {
    const quantity = amountFrom(command, intent);
    const item = extractAppliance(command) || command.replace(/^(?:stock in|restock|add stock|received stock|stock out|used|use|remove stock)\s*/i, "").replace(/[\d,]+/g, "").trim();
    return { ...base, quantity: quantity || 1, item };
  }
  if (intent === "assign") {
    const technician = command.match(/(?:give it to|assign(?:ed)? to|ஒப்படை|को दे दो|सौंप दो)\s+([^,;.]+)/iu);
    return { ...base, technician: technician ? technician[1].trim() : "" };
  }
  if (intent === "job_update") {
    return {
      ...base,
      parts: (command.match(/(?:parts?|materials?|பாகங்கள்|பொருட்கள்|पुर्जे|सामग्री)\s+(?:used|:|is)?\s*([^,;.]+)/iu) || [])[1]?.trim() || "",
      amount,
      paymentStatus: /\b(paid|received|செலுத்திவிட்டேன்|கட்டிவிட்டார்|भुगतान हो गया|जमा)\b/iu.test(command) ? "paid"
        : /\b(partial|some paid|பகுதி|आंशिक)\b/iu.test(command) ? "partial" : "pending"
    };
  }
  return base;
}

export async function parseWithLLM(text, language, apiKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Extract a small-business voice command. Return only JSON with keys intent, language, amount, description, customerName, phone, address, appliance, problem, preferredTime, technician, parts, paymentStatus, quantity, item, query. intent must be one of service, sale, expense, credit, payment, stock_in, stock_out, query, undo, assign, job_update, correction, unknown. Classify intent from verbs/context, never from appliance names alone. Preserve the user's language. Use null for unknown values. Do not invent missing fields. A request to change one field is intent correction and includes correctionField and correctionValue." },
          { role: "user", content: `Requested speech language: ${language}. Command: ${text}` }
        ]
      })
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`LLM request failed (${response.status}): ${detail.slice(0, 300)}`);
    }
    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    if (!content) throw new Error("LLM returned an empty extraction.");
    const result = JSON.parse(content);
    if (!INTENTS.has(result.intent) && result.intent !== "unknown") throw new Error("LLM returned an unsupported intent.");
    const detectedLanguage = detectLanguage(text, language);
    const resultLanguage = ["en-IN", "ta-IN", "hi-IN"].includes(result.language) ? result.language : detectedLanguage;
    return {
      ...result,
      language: resultLanguage,
      amount: result.amount != null && Number.isFinite(Number(result.amount)) ? Number(result.amount) : null,
      correction: result.correctionField ? { field: result.correctionField, value: result.correctionValue || "" } : undefined,
      fields: result.intent === "service" ? {
        customerName: result.customerName || "",
        phone: result.phone || "",
        address: result.address || "",
        appliance: result.appliance || "",
        problem: result.problem || "",
        preferredTime: result.preferredTime || "",
        technician: result.technician || ""
      } : result.fields,
      raw: text
    };
  } finally {
    clearTimeout(timeout);
  }
}
