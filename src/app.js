import { parseWithRules } from "./parser.js";
import { customerAssignmentMessage, openWhatsApp, paymentReminderMessage, receiptMessage, technicianAssignmentMessage } from "./dispatch.js";
import { getAttentionItems, seedDemoServiceJobs } from "./attention.js";
import { canUndo, getState, getStorageError, makeId, resetState, undoState, updateState } from "./storage.js";
import { listenOnce, speak, speakThenListen, supportsRecognition } from "./speech.js";

const translations = {
  en: {
    tagline: "One simple service workflow", title: "Turn a complaint into a completed job",
    intro: "Speak or type a service complaint, review and confirm it, then assign the job and track it through completion.",
    tapSpeak: "Tap to speak", listening: "Listening… speak now", voiceHint: "Speak close to the microphone in a quiet place. Tap to repeat if anything is unclear, or type below.",
    review: "Review command", voiceLanguage: "Speak in", offlineNote: "Speech recognition works best in Chrome or Edge. Speak close to the microphone in a quiet place; tap to repeat if unclear. Tamil support varies. Firefox and Safari can use typed commands.",
    todaySales: "Today’s sales", todayExpenses: "Today’s expenses", pendingPayments: "Pending payments", lowStock: "Low-stock items",
    lastRecord: "Last confirmed record", lastRecordSub: "Your latest saved business activity", export: "Export CSV", noRecords: "No records yet. Try a voice or text command.",
    jobs: "Service jobs", jobsSub: "Review → confirm → assign → complete", newJob: "＋ New job", recentActivity: "Recent activity",
    activitySub: "Sales, expenses, and customer balances", undo: "Undo last", customerCredit: "Customer credit",
    creditSub: "Outstanding balances and reminders", addCredit: "＋ Add credit", inventory: "Inventory",
    inventorySub: "Stock on hand and reorder levels", addStock: "Add stock", customers: "Customers",
    customersSub: "Tap a customer to review their job and payment history", printSummary: "Print daily summary",
    paymentReminders: "Payment reminders", clearLocal: "Clear local data", technicians: "Technicians", settings: "Settings",
    voiceFollowup: "Add or correct a detail by voice", followupExample: "For example, say “change the phone number to 9876543210”.",
    applyDetail: "Apply detail", speakConfirm: "Read details & listen for yes/no", confirmSave: "Confirm & save",
    attentionTitle: "Job attention", attentionSub: "Jobs and payments that may need follow-up",
    attentionEmpty: "Nothing needs attention right now.", attentionAssign: "Assign technician",
    attentionUpdate: "Update / complete", attentionPayment: "Record payment", attentionReminder: "WhatsApp reminder",
    loadDemo: "Load demo jobs", demoLoaded: "Fictional service jobs loaded.",
    demoAlreadyLoaded: "The service demo jobs are already loaded.", otherTools: "Other business tools"
  },
  ta: {
    tagline: "ஒரே சேவைப் பணி", title: "புகாரை முடிந்த பணியாக மாற்றுங்கள்",
    intro: "சேவைப் புகாரைப் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்; சரிபார்த்து உறுதிசெய்து, தொழில்நுட்பருக்கு ஒதுக்கி முடிக்கும் வரை கண்காணிக்கவும்.",
    tapSpeak: "பேச தொடவும்", listening: "கேட்கிறது… இப்போது பேசுங்கள்", voiceHint: "அமைதியான இடத்தில் மைக்ரோஃபோனுக்கு அருகில் பேசுங்கள். தெளிவில்லையெனில் மீண்டும் பேசவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
    review: "கட்டளையைச் சரிபார்க்க", voiceLanguage: "பேசும் மொழி", offlineNote: "Chrome அல்லது Edge-இல் குரல் சிறப்பாகச் செயல்படும். அமைதியான இடத்தில் மைக்ரோஃபோனுக்கு அருகில் பேசுங்கள்; தெளிவில்லையெனில் மீண்டும் பேசுங்கள். தமிழ்க் குரல் ஆதரவு மாறுபடும். Firefox மற்றும் Safari-இல் தட்டச்சு செய்யலாம்.",
    todaySales: "இன்றைய விற்பனை", todayExpenses: "இன்றைய செலவுகள்", pendingPayments: "நிலுவைத் தொகை", lowStock: "குறைந்த சரக்கு",
    lastRecord: "கடைசி உறுதிப்படுத்திய பதிவு", lastRecordSub: "சமீபத்தில் சேமித்த வணிகச் செயல்", export: "CSV ஏற்றுமதி", noRecords: "பதிவுகள் இல்லை. குரல் அல்லது உரைக் கட்டளையை முயற்சிக்கவும்.",
    jobs: "சேவைப் பணிகள்", jobsSub: "சரிபார்த்து → உறுதிசெய்து → ஒதுக்கி → முடிக்கவும்", newJob: "＋ புதிய பணி", recentActivity: "சமீபத்திய செயல்கள்",
    activitySub: "விற்பனை, செலவு மற்றும் வாடிக்கையாளர் நிலுவைகள்", undo: "கடைசியை மீளமை", customerCredit: "வாடிக்கையாளர் கடன்",
    creditSub: "நிலுவைத் தொகைகளும் நினைவூட்டல்களும்", addCredit: "＋ கடன் சேர்", inventory: "சரக்கு",
    inventorySub: "கையிருப்பு மற்றும் குறைந்தபட்ச அளவு", addStock: "சரக்கு சேர்", customers: "வாடிக்கையாளர்கள்",
    customersSub: "வேலை மற்றும் பண வரலாற்றைக் காண பெயரைத் தொடவும்", printSummary: "தினசரி சுருக்கம் அச்சிடு",
    paymentReminders: "பணம் நினைவூட்டல்", clearLocal: "உள்ளூர் தரவை அழி", technicians: "தொழில்நுட்பர்கள்", settings: "அமைப்புகள்",
    voiceFollowup: "குரலில் விவரம் சேர்க்கவும் அல்லது திருத்தவும்", followupExample: "எடுத்துக்காட்டு: “தொலைபேசி எண்ணை 9876543210 என மாற்று”.",
    applyDetail: "விவரத்தைச் சேர்", speakConfirm: "விவரங்களைச் சொல்லி ஆம்/இல்லை கேள்", confirmSave: "உறுதிசெய்து சேமி",
    attentionTitle: "கவனம் தேவைப்படும் பணிகள்", attentionSub: "பின்தொடர வேண்டிய பணிகளும் பண நிலைகளும்",
    attentionEmpty: "இப்போது கவனம் தேவைப்படுவது எதுவுமில்லை.", attentionAssign: "தொழில்நுட்பரை ஒதுக்கு",
    attentionUpdate: "பணியைப் புதுப்பி / முடி", attentionPayment: "பணத்தைப் பதிவு செய்", attentionReminder: "WhatsApp நினைவூட்டல்",
    loadDemo: "டெமோ பணிகளை ஏற்று", demoLoaded: "கற்பனை சேவைப் பணிகள் ஏற்றப்பட்டன.",
    demoAlreadyLoaded: "சேவை டெமோ பணிகள் ஏற்கனவே ஏற்றப்பட்டுள்ளன.", otherTools: "பிற வணிக கருவிகள்"
  }
};

const elements = Object.fromEntries([
  "command-form", "command-input", "voice-language", "mic-button", "mic-label", "voice-status", "voice-wave",
  "record-dialog", "record-dialog-title", "record-dialog-copy", "record-original", "record-original-label", "record-original-text", "record-fields", "record-fields-form",
  "missing-fields", "followup-section", "followup-question", "followup-input", "confirm-record", "speak-confirmation",
  "utility-dialog", "utility-title", "utility-content", "toast"
].map(id => [id, document.getElementById(id)]));

let pendingRecord = null;
let activeRecognition = null;
let voiceMode = "command";
let voiceSession = 0;
let toastTimeout;
let lastFollowupQuestion = "";
let pendingFollowupField = "";

const language = () => elements["voice-language"].value;
const currency = value => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const todayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const t = key => translations[getState().settings.interfaceLanguage === "ta" ? "ta" : "en"][key] || key;
const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };

function showToast(message, error = false) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  elements.toast.classList.toggle("error", error);
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { elements.toast.hidden = true; }, 5000);
}

function withStorage(action) {
  try {
    action();
    render();
    return true;
  } catch (error) {
    showToast(error.message || "Could not save your change on this device.", true);
    return false;
  }
}

function applyLanguage() {
  const lang = getState().settings.interfaceLanguage === "ta" ? "ta" : "en";
  document.documentElement.lang = lang === "ta" ? "ta" : "en";
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (translations[lang][key]) node.textContent = translations[lang][key];
  });
  document.getElementById("language-toggle").textContent = lang === "ta" ? "English" : "தமிழ்";
  elements["command-input"].placeholder = lang === "ta"
    ? "எ.கா. பிரியாவுக்கு வாஷிங் மெஷின் பழுது சேவை"
    : "Ravi's washing machine not draining, 9876543210, Anna Nagar, tomorrow at 11 AM";
  elements["mic-button"].setAttribute("aria-label", lang === "ta" ? "குரல் கட்டளையைப் பேசத் தொடங்கவும்" : "Start voice input");
}

function voiceError(error) {
  const messages = {
    "en-IN": {
      blocked: "Microphone permission is blocked. Allow access in browser settings or type your command.",
      silent: "No speech heard. Try again, speak a little closer, or type the command.",
      missing: "No microphone was found. Connect a microphone or type the command.",
      failed: "Voice input failed. Retry or type your command."
    },
    "ta-IN": {
      blocked: "மைக்ரோஃபோன் அனுமதி இல்லை. உலாவி அமைப்பில் அனுமதிக்கவும் அல்லது கட்டளையைத் தட்டச்சு செய்யவும்.",
      silent: "குரல் கேட்கவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது கட்டளையைத் தட்டச்சு செய்யவும்.",
      missing: "மைக்ரோஃபோன் கிடைக்கவில்லை. இணைக்கவும் அல்லது கட்டளையைத் தட்டச்சு செய்யவும்.",
      failed: "குரல் உள்ளீடு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும் அல்லது தட்டச்சு செய்யவும்."
    },
    "hi-IN": {
      blocked: "माइक्रोफ़ोन अनुमति बंद है। ब्राउज़र सेटिंग में अनुमति दें या कमांड टाइप करें।",
      silent: "आवाज़ नहीं मिली। फिर कोशिश करें या कमांड टाइप करें।",
      missing: "माइक्रोफ़ोन नहीं मिला। उसे जोड़ें या कमांड टाइप करें।",
      failed: "वॉइस इनपुट विफल हुआ। फिर कोशिश करें या टाइप करें।"
    }
  };
  const lang = language();
  const copy = messages[lang] || messages["en-IN"];
  if (error === "not-allowed" || error === "service-not-allowed") return copy.blocked;
  if (error === "NotAllowedError") return copy.blocked;
  if (error === "no-speech") return copy.silent;
  if (error === "audio-capture" || error === "NotFoundError" || error === "DevicesNotFoundError") return copy.missing;
  return copy.failed;
}

function field(name, label, value = "", options = {}) {
  const wrapper = document.createElement("div");
  wrapper.className = `field${options.full ? " full" : ""}`;
  const id = `record-field-${name}`;
  const labelNode = document.createElement("label");
  labelNode.htmlFor = id;
  labelNode.textContent = label;
  let control;
  if (options.type === "textarea") {
    control = document.createElement("textarea");
    control.value = value || "";
  } else if (options.type === "select") {
    control = document.createElement("select");
    options.choices.forEach(([optionValue, optionLabel]) => {
      const option = document.createElement("option");
      option.value = optionValue;
      option.textContent = optionLabel;
      control.append(option);
    });
    control.value = value || options.choices[0][0];
  } else {
    control = document.createElement("input");
    control.type = options.type || "text";
    control.value = value ?? "";
    if (options.type === "number") {
      control.min = options.min ?? "0";
      control.step = "any";
      control.inputMode = "decimal";
    }
    if (options.type === "tel") control.inputMode = "tel";
  }
  control.id = id;
  control.name = name;
  control.required = Boolean(options.required);
  if (options.placeholder) control.placeholder = options.placeholder;
  wrapper.append(labelNode, control);
  return wrapper;
}

function showRecordDialog(record, jobId = "") {
  pendingRecord = { ...record, jobId };
  lastFollowupQuestion = "";
  pendingFollowupField = "";
  const formFields = elements["record-fields"];
  formFields.replaceChildren();
  const intent = record.intent;
  const languageIsTamil = record.language === "ta-IN" || getState().settings.interfaceLanguage === "ta";
  const languageIsHindi = record.language === "hi-IN" && !languageIsTamil;
  const labels = languageIsTamil ? {
    name: "வாடிக்கையாளர் பெயர்", phone: "தொலைபேசி எண்", address: "முகவரி", appliance: "சாதனம்",
    problem: "பிரச்சனை", time: "வர விரும்பும் நேரம்", description: "விவரம்", amount: "தொகை (₹)",
    customer: "வாடிக்கையாளர்", item: "பொருள்", quantity: "எண்ணிக்கை", parts: "பயன்படுத்திய பாகங்கள்",
    status: "பணம் நிலை", paid: "செலுத்தப்பட்டது", pending: "நிலுவை", partial: "பகுதி செலுத்தப்பட்டது"
  } : languageIsHindi ? {
    name: "ग्राहक का नाम", phone: "फ़ोन नंबर", address: "पता", appliance: "उपकरण",
    problem: "समस्या का विवरण", time: "आने का पसंदीदा समय", description: "विवरण", amount: "राशि (₹)",
    customer: "ग्राहक का नाम", item: "वस्तु", quantity: "मात्रा", parts: "इस्तेमाल किए गए पुर्ज़े",
    status: "भुगतान की स्थिति", paid: "भुगतान हुआ", pending: "बाकी", partial: "आंशिक भुगतान"
  } : {
    name: "Customer name", phone: "Phone number", address: "Address", appliance: "Appliance",
    problem: "Problem description", time: "Preferred visit time", description: "Description", amount: "Amount (₹)",
    customer: "Customer name", item: "Item", quantity: "Quantity", parts: "Parts or materials used",
    status: "Payment status", paid: "Paid", pending: "Pending", partial: "Partial"
  };
  const titles = languageIsTamil
    ? { service: "சேவை கோரிக்கையைச் சரிபார்க்கவும்", job_update: "சேவைப் பணியைப் புதுப்பிக்கவும்", credit: "வாடிக்கையாளர் கடன் சேர்", payment: "பெற்ற பணத்தைப் பதிவு செய்", stock: "சரக்கைப் புதுப்பிக்கவும்", expense: "செலவைச் சரிபார்க்கவும்", sale: "விற்பனையைச் சரிபார்க்கவும்" }
    : languageIsHindi
      ? { service: "सेवा अनुरोध की जाँच करें", job_update: "सेवा कार्य अपडेट करें", credit: "ग्राहक उधार जोड़ें", payment: "प्राप्त भुगतान दर्ज करें", stock: "स्टॉक अपडेट करें", expense: "खर्च की जाँच करें", sale: "बिक्री की जाँच करें" }
      : { service: "Review service request", job_update: "Update completed service", credit: "Add customer credit", payment: "Record payment received", stock: "Update inventory", expense: "Review expense", sale: "Review sale" };
  const titleKey = intent === "stock_in" || intent === "stock_out" ? "stock" : intent;
  elements["record-dialog-title"].textContent = titles[titleKey] || titles.sale;
  elements["record-dialog-copy"].textContent = languageIsTamil
    ? "தொகை, எண்ணிக்கை, வாடிக்கையாளர் பெயர் உள்ளிட்ட எல்லா விவரங்களையும் சரிபார்த்துத் திருத்தவும். உறுதிப்படுத்தும் வரை எதுவும் சேமிக்கப்படாது."
    : languageIsHindi ? "निकाली गई जानकारी जाँचें। पुष्टि करने तक कुछ भी सेव नहीं होगा."
      : "Check and correct every extracted detail, especially the amount, quantity, and customer name. Nothing is saved until you confirm.";
  elements["record-original"].hidden = !record.raw;
  elements["record-original-label"].textContent = languageIsTamil ? "உங்கள் கட்டளை" : languageIsHindi ? "आपका कमांड" : "Original command";
  elements["record-original-text"].textContent = record.raw || "";

  if (intent === "service") {
    const values = record.fields || {};
    formFields.append(
      field("customerName", labels.name, values.customerName, { required: true }),
      field("phone", labels.phone, values.phone, { type: "tel", required: true, placeholder: "10-digit mobile number" }),
      field("address", labels.address, values.address, { required: true, full: true }),
      field("appliance", labels.appliance, values.appliance, { required: true }),
      field("preferredTime", labels.time, values.preferredTime, { required: true }),
      field("problem", labels.problem, values.problem, { required: true, full: true, type: "textarea" })
    );
    elements["followup-section"].hidden = false;
  } else if (intent === "sale" || intent === "expense") {
    formFields.append(
      field("description", labels.description, record.description, { required: true }),
      field("amount", labels.amount, record.amount, { type: "number", min: "0.01", required: true }),
      field("customerName", labels.customer, record.customerName || "", { placeholder: "Optional" })
    );
    if (intent === "sale" && record.quantity !== undefined) {
      formFields.append(field("quantity", labels.quantity, record.quantity, { type: "number", min: "1", required: true }));
    }
    elements["followup-section"].hidden = true;
  } else if (intent === "credit" || intent === "payment") {
    formFields.append(
      field("customerName", labels.customer, record.customerName || "", { required: true }),
      field("amount", labels.amount, record.amount, { type: "number", min: "0.01", required: true }),
      field("phone", labels.phone, record.phone || "", { type: "tel", placeholder: "Optional" })
    );
    elements["followup-section"].hidden = true;
  } else if (intent === "stock_in" || intent === "stock_out") {
    formFields.append(
      field("item", labels.item, record.item || "", { required: true }),
      field("quantity", labels.quantity, record.quantity || "", { type: "number", min: "1", required: true })
    );
    elements["followup-section"].hidden = true;
  } else if (intent === "job_update") {
    const job = getState().jobs.find(item => item.id === jobId) || {};
    formFields.append(
      field("parts", labels.parts, record.parts || job.parts || "", { full: true, type: "textarea" }),
      field("amount", labels.amount, record.amount ?? job.chargeAmount ?? "", { type: "number", min: "0", required: true }),
      field("paymentStatus", labels.status, record.paymentStatus || job.paymentStatus || "pending", { type: "select", choices: [["pending", labels.pending], ["partial", labels.partial], ["paid", labels.paid]] }),
      field("paidAmount", "Amount paid (₹)", record.paymentStatus === "partial" ? "" : (job.paidAmount || ""), { type: "number", min: "0" })
    );
    elements["followup-section"].hidden = true;
  }
  elements["followup-input"].value = "";
  document.getElementById("followup-example").textContent = languageIsHindi
    ? "उदाहरण: “फ़ोन नंबर बदलकर 9876543210 करें।”"
    : languageIsTamil ? translations.ta.followupExample : translations.en.followupExample;
  elements["missing-fields"].textContent = "";
  elements["confirm-record"].textContent = languageIsTamil ? "உறுதிசெய்து சேமி" : languageIsHindi ? "पुष्टि करें और सेव करें" : t("confirmSave");
  elements["speak-confirmation"].textContent = languageIsTamil ? translations.ta.speakConfirm : languageIsHindi ? "विवरण पढ़ें और हाँ/नहीं सुनें" : translations.en.speakConfirm;
  elements["confirm-record"].disabled = true;
  document.getElementById("record-dialog").showModal();
  updateConfirmButton();
}

function getFormValues() {
  return Object.fromEntries(new FormData(document.getElementById("record-fields-form")).entries());
}

function validPhone(phone) {
  return String(phone || "").replace(/\D/g, "").length === 10;
}

function validWhatsAppPhone(phone) {
  const length = String(phone || "").replace(/\D/g, "").length;
  return length >= 10 && length <= 15;
}

function updateConfirmButton() {
  if (!pendingRecord) return;
  const values = getFormValues();
  const intent = pendingRecord.intent;
  let missing = [];
  if (intent === "service") {
    missing = ["customerName", "phone", "address", "appliance", "problem", "preferredTime"].filter(key => !String(values[key] || "").trim());
    if (values.phone && !validPhone(values.phone)) missing.push("valid phone number");
  } else if (["sale", "expense", "credit", "payment"].includes(intent)) {
    missing = ["amount"].filter(key => values[key] === "" || !Number.isFinite(Number(values[key])) || Number(values[key]) <= 0);
    if (values.quantity !== undefined && (!Number.isFinite(Number(values.quantity)) || Number(values.quantity) <= 0)) missing.push("quantity");
    if (values.phone && !validPhone(values.phone)) missing.push("valid phone number");
    if (["sale", "expense", "credit", "payment"].includes(intent) && !String(values.description || values.customerName || "").trim()) {
      missing.push(intent === "sale" || intent === "expense" ? "description" : "customer name");
    }
  } else if (intent === "stock_in" || intent === "stock_out") {
    missing = ["item", "quantity"].filter(key => !String(values[key] || "").trim()
      || !Number.isFinite(Number(values[key])) || Number(values[key]) <= 0 || !Number.isInteger(Number(values[key])));
  } else if (intent === "job_update") {
    if (values.amount === "" || !Number.isFinite(Number(values.amount)) || Number(values.amount) < 0) missing.push("service charge");
    if (values.paidAmount !== "" && (!Number.isFinite(Number(values.paidAmount)) || Number(values.paidAmount) < 0)) missing.push("valid payment amount");
    if (values.paymentStatus === "partial" && (!values.paidAmount || Number(values.paidAmount) <= 0)) missing.push("partial payment amount");
    if (values.paymentStatus === "partial" && Number(values.paidAmount) > Number(values.amount)) missing.push("partial payment cannot exceed service charge");
  }
  elements["confirm-record"].disabled = missing.length > 0;
  elements["missing-fields"].textContent = missing.length
    ? (pendingRecord.language === "ta-IN" || getState().settings.interfaceLanguage === "ta"
      ? `தேவை: ${missing.join(", ")}`
      : pendingRecord.language === "hi-IN" ? `कृपया जानकारी जोड़ें या ठीक करें: ${missing.join(", ")}।`
        : `Please add or correct: ${missing.join(", ")}.`)
    : "";
  const tamilUi = getState().settings.interfaceLanguage === "ta";
  const tamil = pendingRecord.language === "ta-IN" || tamilUi;
  const hindi = pendingRecord.language === "hi-IN" && !tamil;
  const first = missing[0] || "";
  pendingFollowupField = first.includes("phone") ? "phone"
    : first.includes("name") ? "customerName"
      : first.includes("description") ? "description"
        : first.includes("item") ? "item"
          : first.includes("quantity") ? "quantity"
            : first.includes("partial payment") || first.includes("payment amount") ? "paidAmount"
              : first.includes("amount") || first.includes("service charge") ? "amount"
                : ["address", "appliance", "problem", "preferredTime"].includes(first) ? first : "";
  const labels = tamil ? {
    customerName: "வாடிக்கையாளர் பெயர்", phone: "10 இலக்க தொலைபேசி எண்", address: "முகவரி",
    appliance: "சாதனம்", problem: "பிரச்சனை", preferredTime: "வர விரும்பும் நேரம்",
    description: "விவரம்", amount: "தொகை", paidAmount: "செலுத்திய தொகை", item: "பொருள்", quantity: "எண்ணிக்கை"
  } : hindi ? {
    customerName: "ग्राहक का नाम", phone: "10 अंकों का फ़ोन नंबर", address: "पता",
    appliance: "उपकरण", problem: "समस्या", preferredTime: "आने का पसंदीदा समय",
    description: "विवरण", amount: "राशि", paidAmount: "भुगतान की गई राशि", item: "वस्तु", quantity: "मात्रा"
  } : {
    customerName: "customer name", phone: "10-digit phone number", address: "address",
    appliance: "appliance", problem: "problem description", preferredTime: "preferred visit time",
    description: "description", amount: "amount", paidAmount: "amount paid", item: "item", quantity: "quantity"
  };
  const prompt = missing.length && pendingFollowupField
    ? tamil ? `தயவுசெய்து ${labels[pendingFollowupField]} கூறுங்கள்.`
      : hindi ? `कृपया ${labels[pendingFollowupField]} बताएं।`
        : `Please provide the ${labels[pendingFollowupField]}.`
    : "";
  elements["followup-section"].hidden = !prompt;
  elements["followup-question"].textContent = prompt;
  const question = elements["followup-question"].textContent;
  if (question && question !== lastFollowupQuestion) {
    lastFollowupQuestion = question;
    speak(question, pendingRecord.language || language());
  } else if (!question) {
    lastFollowupQuestion = "";
  }
}

function getRecordSummary(record, values) {
  if (record.language === "ta-IN") {
    if (record.intent === "service") return `${values.customerName}. ${values.appliance}. பிரச்சனை: ${values.problem}. தொலைபேசி ${values.phone}. முகவரி: ${values.address}. வர விரும்பும் நேரம்: ${values.preferredTime}.`;
    if (record.intent === "sale") return `விற்பனை: ${values.description}. ${values.quantity ? `எண்ணிக்கை ${values.quantity}. ` : ""}${values.customerName ? `வாடிக்கையாளர் ${values.customerName}. ` : ""}தொகை ${values.amount} ரூபாய்.`;
    if (record.intent === "expense") return `செலவு: ${values.description}. தொகை ${values.amount} ரூபாய்.`;
    return `விவரம் ${record.intent}. தொகை ${values.amount || values.quantity || ""}.`;
  }
  if (record.language === "hi-IN") {
    if (record.intent === "service") return `${values.customerName}. ${values.appliance}. समस्या: ${values.problem}. फ़ोन ${values.phone}. पता: ${values.address}. आने का पसंदीदा समय: ${values.preferredTime}.`;
    if (record.intent === "sale") return `बिक्री: ${values.description}. ${values.quantity ? `मात्रा ${values.quantity}. ` : ""}${values.customerName ? `ग्राहक ${values.customerName}. ` : ""}राशि ${values.amount} रुपये।`;
    if (record.intent === "expense") return `खर्च: ${values.description}. राशि ${values.amount} रुपये।`;
    return `विवरण ${record.intent}. राशि ${values.amount || values.quantity || ""}.`;
  }
  if (record.intent === "service") {
    return `New service request for ${values.customerName}. ${values.appliance}. Problem: ${values.problem}. Phone ${values.phone}. Address: ${values.address}. Preferred time: ${values.preferredTime}.`;
  }
  if (record.intent === "sale") return `Sale: ${values.description}${values.quantity ? `, quantity ${values.quantity}` : ""}${values.customerName ? `, customer ${values.customerName}` : ""}, amount ${values.amount} rupees.`;
  if (record.intent === "expense") return `Expense: ${values.description}, amount ${values.amount} rupees.`;
  if (record.intent === "credit") return `${values.customerName} owes ${values.amount} rupees.`;
  if (record.intent === "payment") return `Payment received from ${values.customerName}, ${values.amount} rupees.`;
  if (record.intent === "job_update") return `Service charge ${values.amount} rupees, payment status ${values.paymentStatus}. Parts used: ${values.parts || "none listed"}.`;
  return `${record.intent.replace("_", " ")}: ${values.item || ""}, quantity ${values.quantity || ""}.`;
}

function saveTransaction(kind, description, amount, customerName = "", quantity) {
  const entry = {
    id: makeId("tx"), kind, description, amount: Number(amount), customerName: customerName || "",
    createdAt: new Date().toISOString()
  };
  if (quantity !== undefined) entry.quantity = Number(quantity);
  updateState(state => {
    state.transactions.unshift(entry);
    state.lastRecord = { type: kind, description, customerName: entry.customerName, amount: entry.amount, createdAt: entry.createdAt };
  });
  return entry;
}

function commitPendingRecord() {
  if (!pendingRecord || elements["confirm-record"].disabled) return;
  const record = pendingRecord;
  const values = getFormValues();
  const now = new Date().toISOString();
  try {
    if (record.intent === "service") {
      const job = {
        id: makeId("job"), customerName: values.customerName.trim(), phone: values.phone.trim(),
        address: values.address.trim(), appliance: values.appliance.trim(), problem: values.problem.trim(),
        preferredTime: values.preferredTime.trim(), technicianId: "", status: "new", parts: "",
        chargeAmount: null, paidAmount: 0, paymentStatus: "pending", reportedAt: null, paymentReportedAt: null,
        createdAt: now, updatedAt: now
      };
      updateState(state => {
        state.jobs.unshift(job);
        state.transactions.unshift({ id: makeId("tx"), kind: "service_request", description: `${job.appliance}: ${job.problem}`, amount: null, customerName: job.customerName, createdAt: now, jobId: job.id });
        state.lastRecord = { type: "service request", description: `${job.appliance}: ${job.problem}`, customerName: job.customerName, createdAt: now, jobId: job.id };
      });
      showToast("Service request saved. Assign a technician to prepare a WhatsApp hand-off.");
    } else if (record.intent === "sale" || record.intent === "expense") {
      saveTransaction(
        record.intent, values.description.trim(), values.amount, values.customerName.trim(),
        record.intent === "sale" ? values.quantity : undefined
      );
      showToast(`${record.intent === "sale" ? "Sale" : "Expense"} saved on this device.`);
    } else if (record.intent === "credit") {
      const customerName = values.customerName.trim();
      const amount = Number(values.amount);
      updateState(state => {
        const existing = state.credits.find(item => item.customerName.toLocaleLowerCase() === customerName.toLocaleLowerCase());
        if (existing) {
          existing.balance += amount;
          if (values.phone) existing.phone = values.phone.trim();
          existing.updatedAt = now;
        } else {
          state.credits.unshift({ id: makeId("credit"), customerName, phone: values.phone.trim(), balance: amount, createdAt: now, updatedAt: now });
        }
        state.transactions.unshift({ id: makeId("tx"), kind: "credit", description: "Credit added", amount, customerName, createdAt: now });
        state.lastRecord = { type: "credit", description: "Credit added", amount, customerName, createdAt: now };
      });
      showToast("Customer credit saved.");
    } else if (record.intent === "payment") {
      const customerName = values.customerName.trim();
      const amount = Number(values.amount);
      const credit = getState().credits.find(item => item.customerName.toLocaleLowerCase() === customerName.toLocaleLowerCase());
      if (!credit) throw new Error(`No outstanding credit was found for ${customerName}. Add a credit entry first.`);
      if (amount > credit.balance) throw new Error(`Payment exceeds ${customerName}’s outstanding balance of ${currency(credit.balance)}.`);
      updateState(state => {
        const balance = state.credits.find(item => item.id === credit.id);
        balance.balance -= amount;
        balance.updatedAt = now;
        state.transactions.unshift({ id: makeId("tx"), kind: "payment", description: "Payment received", amount, customerName, createdAt: now });
        state.lastRecord = { type: "payment", description: "Payment received", amount, customerName, createdAt: now };
      });
      showToast("Payment recorded and balance updated.");
    } else if (record.intent === "stock_in" || record.intent === "stock_out") {
      const itemName = values.item.trim();
      const quantity = Number(values.quantity);
      updateState(state => {
        const existing = state.inventory.find(item => item.name.toLocaleLowerCase() === itemName.toLocaleLowerCase());
        if (record.intent === "stock_in") {
          if (existing) existing.quantity += quantity;
          else state.inventory.push({ id: makeId("stock"), name: itemName, quantity, threshold: 2 });
        } else {
          if (!existing || existing.quantity < quantity) throw new Error(`There isn’t enough ${itemName} in stock.`);
          existing.quantity -= quantity;
        }
        state.transactions.unshift({ id: makeId("tx"), kind: record.intent, description: `${record.intent === "stock_in" ? "Stock in" : "Stock out"}: ${itemName}`, amount: null, customerName: "", createdAt: now });
        state.lastRecord = { type: record.intent === "stock_in" ? "stock added" : "stock used", description: `${quantity} × ${itemName}`, createdAt: now };
      });
      showToast("Inventory updated.");
    } else if (record.intent === "job_update") {
      updateState(state => {
        const job = state.jobs.find(item => item.id === record.jobId);
        if (!job) throw new Error("That service job is no longer available.");
        job.parts = values.parts.trim();
        job.chargeAmount = Number(values.amount);
        job.paymentStatus = values.paymentStatus;
        job.reportedAt = now;
        job.paymentReportedAt = now;
        job.paidAmount = values.paymentStatus === "paid" ? job.chargeAmount
          : values.paymentStatus === "partial" ? Number(values.paidAmount) : 0;
        job.status = values.paymentStatus === "paid" ? "paid" : "completed";
        job.updatedAt = now;
        state.transactions.unshift({ id: makeId("tx"), kind: "service_charge", description: `${job.appliance} service charge`, amount: job.chargeAmount, customerName: job.customerName, createdAt: now, jobId: job.id });
        state.lastRecord = { type: "service completed", description: `${job.appliance} · ${job.paymentStatus}`, amount: job.chargeAmount, customerName: job.customerName, createdAt: now, jobId: job.id };
      });
      showToast("Job updated and service charge recorded.");
    }
    document.getElementById("record-dialog").close();
    pendingRecord = null;
    render();
  } catch (error) {
    showToast(error.message || "The record could not be saved.", true);
  }
}

function updateLastJobField(correction) {
  if (!correction?.field || !correction.value) {
    showToast("Say which field to change and its new value.", true);
    return;
  }
  const state = getState();
  const job = state.jobs[0];
  if (!job) {
    showToast("There is no service request to correct yet.", true);
    return;
  }
  if (!["phone", "address", "customerName", "preferredTime"].includes(correction.field)) {
    showToast("That field cannot be corrected by voice yet.", true);
    return;
  }
  if (correction.field === "phone" && !validPhone(correction.value)) {
    showToast("The new phone number must have exactly 10 digits.", true);
    return;
  }
  const saved = withStorage(() => updateState(current => {
    const target = current.jobs.find(item => item.id === job.id);
    target[correction.field] = correction.field === "phone" ? correction.value.replace(/[^\d+]/g, "") : correction.value;
    target.updatedAt = new Date().toISOString();
  }));
  if (saved) showToast(`${correction.field} updated for ${job.customerName}.`);
}

function queryAnswer(record) {
  const state = getState();
  const todaySales = state.transactions.filter(item => ["sale", "service_charge"].includes(item.kind) && todayKey(new Date(item.createdAt)) === todayKey()).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  let answer;
  if (/owe|credit|கடன்|பாக்கி|उधार|बाकी/i.test(record.raw)) {
    const debtors = state.credits.filter(item => item.balance > 0);
    answer = debtors.length ? `Customers who owe money: ${debtors.map(item => `${item.customerName}, ${currency(item.balance)}`).join("; ")}.` : "No customer credit is pending.";
  } else if (/job|service|வேலை|சேவை|काम|मरम्मत/i.test(record.raw)) {
    const jobs = state.jobs.filter(item => !["completed", "paid"].includes(item.status));
    answer = jobs.length ? `${jobs.length} service jobs are pending. ` + jobs.slice(0, 3).map(item => `${item.customerName}: ${item.status}`).join("; ") : "There are no pending service jobs.";
  } else {
    answer = `Today's recorded sales are ${currency(todaySales)}.`;
  }
  if (record.language === "ta-IN") {
    if (/owe|credit|கடன்|பாக்கி|उधार|बाकी/i.test(record.raw)) {
      const total = state.credits.reduce((sum, item) => sum + item.balance, 0);
      answer = total ? `நிலுவை வாடிக்கையாளர் கடன் ${currency(total)}.` : "வாடிக்கையாளர் கடன் நிலுவை இல்லை.";
    } else if (/job|service|வேலை|சேவை|काम|मरम्मत/i.test(record.raw)) {
      answer = `நிலுவையில் ${state.jobs.filter(item => !["completed", "paid"].includes(item.status)).length} சேவைப் பணிகள் உள்ளன.`;
    } else answer = `இன்றைய விற்பனை ${currency(todaySales)}.`;
  } else if (record.language === "hi-IN") {
    if (/owe|credit|கடன்|பாக்கி|उधार|बाकी/i.test(record.raw)) {
      const total = state.credits.reduce((sum, item) => sum + item.balance, 0);
      answer = total ? `बकाया ग्राहक क्रेडिट ${currency(total)} है।` : "कोई ग्राहक भुगतान बकाया नहीं है।";
    } else if (/job|service|வேலை|சேவை|काम|मरम्मत/i.test(record.raw)) {
      answer = `${state.jobs.filter(item => !["completed", "paid"].includes(item.status)).length} सेवा कार्य लंबित हैं।`;
    } else answer = `आज की बिक्री ${currency(todaySales)} है।`;
  }
  showToast(answer);
  speak(answer, detectLanguage(record.raw, language()));
}

function findTechnician(name) {
  const normalized = name.toLocaleLowerCase().trim();
  if (!normalized) return undefined;
  return getState().technicians.find(item => item.name.toLocaleLowerCase() === normalized)
    || getState().technicians.find(item => item.name.toLocaleLowerCase().includes(normalized));
}

function assignJob(jobId, technician, dispatch = false) {
  if (!technician) {
    showToast("Add or choose a technician first.", true);
    openTechnicians();
    return;
  }
  if (!technician.phone) {
    showToast(`Add a WhatsApp number for ${technician.name} before dispatching.`, true);
    openTechnicians(technician.id);
    return;
  }
  const state = getState();
  const job = state.jobs.find(item => item.id === jobId);
  if (!job) throw new Error("Service job not found.");
  updateState(current => {
    const target = current.jobs.find(item => item.id === jobId);
    target.technicianId = technician.id;
    if (target.status === "new") target.status = "assigned";
    target.updatedAt = new Date().toISOString();
  });
  if (dispatch) openWhatsApp(technician.phone, technicianAssignmentMessage(job));
  showToast(dispatch ? `Job assigned to ${technician.name}. Review and send the WhatsApp message.` : `Job assigned to ${technician.name}.`);
}

async function handleCommand(text) {
  const command = text.trim();
  if (!command) {
    showToast("Type or speak a command first.");
    return;
  }
  elements["voice-status"].textContent = "Understanding your command…";
  const parsed = parseWithRules(command, language());
  if (parsed.intent === "undo") {
    if (!canUndo()) showToast("There is no recent record to undo.");
    else {
      if (withStorage(() => undoState())) showToast("Last saved change undone.");
    }
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "query") {
    queryAnswer(parsed);
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "correction") {
    updateLastJobField(parsed.correction);
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "assign") {
    const technician = findTechnician(parsed.technician || command.replace(/.*(?:to|சுரேஷிடம்|को दे दो|सौंप दो)\s+/i, ""));
    const job = getState().jobs[0];
    if (!job) showToast("Create a service request before assigning a technician.", true);
    else {
      try { assignJob(job.id, technician, true); render(); } catch (dispatchError) { render(); showToast(dispatchError.message, true); }
    }
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "job_update") {
    const jobs = getState().jobs;
    const job = jobs.find(item => item.status === "in_progress") || jobs.find(item => item.status === "assigned");
    if (!job) showToast("There are no assigned or in-progress service jobs to update.", true);
    else showRecordDialog(parsed, job.id);
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "unknown") {
    showToast("I couldn’t identify that action. Try a sale, expense, service request, credit, payment, stock update, or question.", true);
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  if (parsed.intent === "stock_in" || parsed.intent === "stock_out") {
    const matching = getState().inventory.find(item => item.name.toLocaleLowerCase() === String(parsed.item || "").toLocaleLowerCase());
    if (matching && parsed.intent === "stock_out") parsed.item = matching.name;
  }
  if (parsed.intent === "service" && !parsed.fields) parsed.fields = parseWithRules(command, parsed.language).fields;
  elements["command-input"].value = "";
  elements["voice-status"].textContent = "Local extraction ready. Verify every field.";
  showRecordDialog(parsed);
}

function startListening(target = "command") {
  if (target === "command" && activeRecognition) {
    voiceSession += 1;
    try { activeRecognition.abort?.(); } catch (_) {}
    activeRecognition = null;
    elements["mic-button"].classList.remove("listening");
    elements["voice-wave"].classList.remove("active");
    elements["mic-label"].textContent = t("tapSpeak");
    elements["voice-language"].disabled = false;
    elements["voice-status"].textContent = t("voiceHint");
    return;
  }
  voiceMode = target;
  voiceSession += 1;
  const thisSession = voiceSession;
  activeRecognition?.abort?.();
  const lang = language();
  if (!supportsRecognition()) {
    const input = target === "command" ? elements["command-input"] : document.getElementById("followup-input");
    input.focus();
    const message = lang === "ta-IN" ? "இந்த உலாவியில் குரல் வசதி இல்லை. உரைப் பெட்டியில் கட்டளையைத் தட்டச்சு செய்யவும்."
      : lang === "hi-IN" ? "इस ब्राउज़र में वॉइस सुविधा उपलब्ध नहीं है। टेक्स्ट बॉक्स में कमांड टाइप करें."
        : "This browser cannot capture speech. The text field is ready—type the command instead.";
    showToast(message);
    return;
  }
  elements["mic-button"].classList.add("listening");
  elements["voice-wave"].classList.add("active");
  elements["mic-label"].textContent = lang === "ta-IN"
    ? translations.ta.listening : translations.en.listening;
  elements["voice-status"].classList.remove("error");
  elements["voice-status"].textContent = lang === "ta-IN"
    ? "மைக்ரோஃபோன் தொடங்குகிறது…" : "Starting microphone…";
  elements["voice-language"].disabled = true;
  let receivedResult = false;
  let receivedError = false;
  let finalTranscript = "";
  const stopListeningUi = () => {
    elements["mic-button"].classList.remove("listening");
    elements["voice-wave"].classList.remove("active");
    elements["mic-label"].textContent = t("tapSpeak");
    elements["voice-language"].disabled = false;
  };
  activeRecognition = listenOnce(lang, {
    onStart: () => {
      if (voiceSession !== thisSession) return;
      elements["voice-status"].textContent = lang === "ta-IN"
        ? translations.ta.listening : translations.en.listening;
    },
    onInterim: text => {
      if (voiceSession !== thisSession) return;
      const draft = finalTranscript ? `${finalTranscript} ${text}` : text;
      if (voiceMode === "command") elements["command-input"].value = draft;
      else if (voiceMode === "followup") document.getElementById("followup-input").value = draft;
    },
    onResult: text => {
      if (voiceSession !== thisSession) return;
      receivedResult = true;
      finalTranscript = finalTranscript ? `${finalTranscript} ${text}` : text;
      const transcript = finalTranscript;
      if (voiceMode === "command") {
        elements["command-input"].value = transcript;
        handleCommand(transcript);
      } else if (voiceMode === "followup") {
        document.getElementById("followup-input").value = transcript;
        applyFollowup(transcript);
      } else if (voiceMode === "confirmation") {
        const normalized = transcript.trim().toLocaleLowerCase();
        if (/^(yes|yeah|yep|ஆமா|ஆமாம்|ஆம்|சரி|சேமி|हां|हाँ|जी|ठीक है)$/u.test(normalized)) commitPendingRecord();
        else if (/^(no|nope|வேண்டாம்|இல்லை|நிறுத்து|नहीं|ना)$/u.test(normalized)) {
          document.getElementById("record-dialog").close();
          pendingRecord = null;
          showToast("Not saved. You can edit the command and try again.");
        } else showToast("I didn’t hear a clear yes or no. Use the buttons or try again.", true);
      }
    },
    onError: error => {
      if (voiceSession !== thisSession) return;
      receivedError = true;
      const message = voiceError(error);
      stopListeningUi();
      elements["voice-status"].textContent = message;
      elements["voice-status"].classList.add("error");
      showToast(message, true);
    },
    onEnd: () => {
      if (voiceSession !== thisSession) return;
      stopListeningUi();
      activeRecognition = null;
      if (!receivedResult && !receivedError) {
        const message = voiceError("no-speech");
        elements["voice-status"].textContent = message;
        elements["voice-status"].classList.add("error");
        showToast(message, true);
      }
    }
  });
}

function applyFollowup(text = document.getElementById("followup-input").value) {
  if (!pendingRecord) return;
  if (pendingRecord.intent !== "service") {
    const target = pendingFollowupField;
    const control = document.getElementById("record-fields-form").elements.namedItem(target);
    if (!target || !control) return;
    const raw = text.trim();
    let value = raw;
    if (target === "phone") {
      value = parseWithRules(`Service request, phone number ${raw}`, language()).fields?.phone || raw;
    } else if (["amount", "paidAmount", "quantity"].includes(target)) {
      const parsed = parseWithRules(raw, pendingRecord.language || language());
      value = parsed.amount == null ? raw : String(parsed.amount);
    }
    control.value = value;
    document.getElementById("followup-input").value = "";
    updateConfirmButton();
    return;
  }
  const values = Object.fromEntries(new FormData(document.getElementById("record-fields-form")).entries());
  const lower = text.toLocaleLowerCase();
  const correction = parseWithRules(text, language()).correction;
  const spokenPhone = parseWithRules(`Service request, phone number ${text}`, language()).fields?.phone;
  if (correction && ["customerName", "phone", "address", "preferredTime"].includes(correction.field)) {
    values[correction.field] = correction.value;
    if (correction.field === "phone") values.phone = correction.value.replace(/[^\d+]/g, "");
  } else {
    const phone = text.match(/(?:phone|mobile|number|தொலைபேசி|கைபேசி|எண்|फोन|मोबाइल|नंबर)?\s*(?:is|to|எண்)?\s*([+]?\d[\d\s()-]{8,}\d)/i);
    if (spokenPhone) values.phone = spokenPhone;
    else if (phone) values.phone = phone[1].replace(/[^\d+]/g, "");
    const parsed = parseWithRules(text, language()).fields || {};
    if (parsed.customerName) values.customerName = parsed.customerName;
    if (parsed.address) values.address = parsed.address;
    if (parsed.appliance) values.appliance = parsed.appliance;
    if (parsed.preferredTime) values.preferredTime = parsed.preferredTime;
    if (parsed.problem && !/^(?:the problem is|problem|issue)$/i.test(parsed.problem)) values.problem = parsed.problem;
    if (/\b(name|customer)\b|பெயர்|नाम/u.test(lower) && parsed.customerName) values.customerName = parsed.customerName;
  }
  Object.entries(values).forEach(([name, value]) => {
    const control = document.getElementById("record-fields-form").elements.namedItem(name);
    if (control) control.value = value;
  });
  document.getElementById("followup-input").value = "";
  updateConfirmButton();
}

function speakConfirmation() {
  if (!pendingRecord || elements["confirm-record"].disabled) return;
  const summary = getRecordSummary(pendingRecord, getFormValues());
  const prompt = pendingRecord.language === "ta-IN"
    ? "உறுதிப்படுத்த ஆம் அல்லது இல்லை என்று சொல்லுங்கள்."
    : pendingRecord.language === "hi-IN"
      ? "पुष्टि के लिए हाँ या नहीं कहें।"
      : "Say yes to confirm or no to cancel.";
  speakThenListen(`${summary} ${prompt}`, pendingRecord.language || language(), {
    onStart: () => { elements["voice-status"].textContent = "Listening for yes or no…"; },
    onResult: text => {
      const answer = text.trim().toLocaleLowerCase();
      if (/^(yes|yeah|yep|ஆமா|ஆமாம்|ஆம்|சரி|சேமி|हां|हाँ|जी|ठीक है)$/u.test(answer)) commitPendingRecord();
      else if (/^(no|nope|வேண்டாம்|இல்லை|நிறுத்து|नहीं|ना)$/u.test(answer)) {
        document.getElementById("record-dialog").close();
        pendingRecord = null;
        showToast("Not saved. You can edit the command and try again.");
      } else showToast("I didn’t hear a clear yes or no. Use the buttons or try again.", true);
    },
    onError: error => showToast(error === "not-supported" ? "Spoken confirmation is unavailable in this browser. Use Confirm & save / Cancel." : `Could not capture confirmation (${error}). Use the buttons instead.`, true)
  });
}

function renderMetrics(state) {
  const date = todayKey();
  const sales = state.transactions.filter(item => ["sale", "service_charge"].includes(item.kind) && item.createdAt && todayKey(new Date(item.createdAt)) === date).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expenses = state.transactions.filter(item => item.kind === "expense" && item.createdAt && todayKey(new Date(item.createdAt)) === date).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const creditBalance = state.credits.reduce((sum, item) => sum + Number(item.balance || 0), 0);
  const jobBalance = state.jobs.reduce((sum, item) => sum + Math.max(0, Number(item.chargeAmount || 0) - Number(item.paidAmount || 0)), 0);
  const lowStock = state.inventory.filter(item => Number(item.quantity) <= Number(item.threshold ?? 2)).length;
  document.getElementById("sales-total").textContent = currency(sales);
  document.getElementById("expense-total").textContent = currency(expenses);
  document.getElementById("pending-total").textContent = currency(creditBalance + jobBalance);
  document.getElementById("low-stock-total").textContent = String(lowStock);
}

function renderAttention(state) {
  const list = document.getElementById("attention-list");
  list.replaceChildren();
  const items = getAttentionItems(state);
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "attention-empty";
    empty.textContent = t("attentionEmpty");
    list.append(empty);
    return;
  }
  items.slice(0, 8).forEach(item => {
    const row = document.createElement("div");
    row.className = "list-row";
    const icon = document.createElement("div");
    icon.className = "row-icon";
    icon.textContent = item.severity === "high" ? "⚠" : item.severity === "medium" ? "◷" : "▦";
    const body = document.createElement("div");
    body.className = "row-body";
    const title = document.createElement("strong");
    title.className = "row-title";
    title.textContent = item.title;
    const meta = document.createElement("span");
    meta.className = "row-meta";
    meta.textContent = item.detail;
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const job = state.jobs.find(candidate => candidate.id === item.jobId);
    const credit = state.credits.find(candidate => candidate.id === item.creditId);
    if (item.kind === "unassigned") {
      actions.append(createButton(t("attentionAssign"), () => document.getElementById("jobs-section").scrollIntoView({ behavior: "smooth" }), "button primary"));
    } else if (item.kind === "no_report" && job) {
      actions.append(createButton(t("attentionUpdate"), () => showRecordDialog({ intent: "job_update", language: language(), parts: job.parts, amount: job.chargeAmount, paymentStatus: job.paymentStatus }, job.id), "button primary"));
    } else if (item.kind === "payment_not_reported" && job) {
      actions.append(createButton(t("attentionPayment"), () => showRecordDialog({ intent: "job_update", language: language(), parts: job.parts, amount: job.chargeAmount, paymentStatus: "paid" }, job.id), "button primary"));
    } else if (item.kind === "credit_overdue" && credit) {
      actions.append(createButton(t("attentionReminder"), () => {
        try { openWhatsApp(credit.phone, paymentReminderMessage(credit.customerName, credit.balance)); }
        catch (error) { showToast(error.message, true); }
      }, "button primary"));
    }
    body.append(title, meta, actions);
    row.append(icon, body);
    list.append(row);
  });
}

function createButton(label, action, className = "button") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function renderLastRecord(state) {
  const area = document.getElementById("last-record");
  area.replaceChildren();
  const record = state.lastRecord;
  if (!record) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = t("noRecords");
    area.append(empty);
    return;
  }
  const title = document.createElement("strong");
  title.className = "row-title";
  title.textContent = record.type;
  const details = document.createElement("span");
  details.className = "row-meta";
  details.textContent = [record.customerName, record.description, record.amount != null ? currency(record.amount) : "", new Date(record.createdAt).toLocaleString()].filter(Boolean).join(" · ");
  area.append(title, details);
}

function renderTransactions(state) {
  const list = document.getElementById("transactions-list");
  list.replaceChildren();
  if (!state.transactions.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No activity recorded yet.";
    list.append(empty);
    return;
  }
  state.transactions.slice(0, 8).forEach(item => {
    const row = document.createElement("div");
    row.className = "list-row";
    const icon = document.createElement("div");
    icon.className = "row-icon";
    icon.textContent = item.kind === "expense" ? "🧾" : item.kind === "service_request" ? "🧰" : item.kind === "service_charge" ? "🔧" : item.kind === "credit" ? "◷" : item.kind === "payment" ? "✓" : item.kind.startsWith("stock") ? "▦" : "₹";
    const body = document.createElement("div");
    body.className = "row-body";
    const title = document.createElement("strong");
    title.className = "row-title";
    title.textContent = item.description;
    const meta = document.createElement("span");
    meta.className = "row-meta";
    const typeLabel = item.kind.replaceAll("_", " ");
    meta.textContent = `${item.customerName ? `${item.customerName} · ` : ""}${typeLabel} · ${new Date(item.createdAt).toLocaleString()}${item.amount != null ? ` · ${currency(item.amount)}` : ""}`;
    body.append(title, meta);
    row.append(icon, body);
    list.append(row);
  });
}

function jobStatusText(status) {
  return ({ new: "New", assigned: "Assigned", in_progress: "In progress", completed: "Completed", paid: "Paid" })[status] || status;
}

function renderJobs(state) {
  const list = document.getElementById("jobs-list");
  list.replaceChildren();
  if (!state.jobs.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No service jobs yet. Tap “New job” or describe a customer’s issue by voice.";
    list.append(empty);
    return;
  }
  state.jobs.slice(0, 30).forEach(job => {
    const technician = state.technicians.find(item => item.id === job.technicianId);
    const row = document.createElement("article");
    row.className = "list-row";
    const icon = document.createElement("div");
    icon.className = "row-icon";
    icon.textContent = "🧰";
    const body = document.createElement("div");
    body.className = "row-body";
    const title = document.createElement("strong");
    title.className = "row-title";
    title.textContent = job.customerName;
    title.tabIndex = 0;
    title.setAttribute("role", "button");
    title.setAttribute("aria-label", `View ${job.customerName} history`);
    title.addEventListener("click", () => showCustomerHistory(job.customerName));
    const meta = document.createElement("span");
    meta.className = "row-meta";
    meta.textContent = `${job.appliance} · ${job.problem} · ${job.preferredTime} · ${job.address}`;
    const badge = document.createElement("span");
    badge.className = `status${job.status === "completed" || job.status === "paid" ? " done" : job.status === "in_progress" ? " in-progress" : ""}`;
    badge.textContent = jobStatusText(job.status);
    const actions = document.createElement("div");
    actions.className = "row-actions";
    if (job.status === "new" || job.status === "assigned") {
      const select = document.createElement("select");
      select.className = "button";
      select.setAttribute("aria-label", `Select technician for ${job.customerName}`);
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = technician ? `Assigned: ${technician.name}` : "Choose technician";
      select.append(placeholder);
      state.technicians.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name;
        select.append(option);
      });
      actions.append(select);
      actions.append(createButton("Assign technician", () => {
        const selected = state.technicians.find(item => item.id === select.value) || technician;
        try { assignJob(job.id, selected); render(); } catch (error) { render(); showToast(error.message, true); }
      }, "button primary"));
    } else if (job.status === "in_progress") {
      actions.append(createButton("Update / complete", () => showRecordDialog({ intent: "job_update", language: language(), parts: job.parts, amount: job.chargeAmount, paymentStatus: job.paymentStatus }, job.id), "button primary"));
    } else if (job.status === "completed") {
      actions.append(createButton("Record payment", () => showRecordDialog({ intent: "job_update", language: language(), parts: job.parts, amount: job.chargeAmount, paymentStatus: "paid" }, job.id), "button primary"));
    }
      if (job.status === "assigned") actions.append(createButton("Start job", () => withStorage(() => updateState(current => {
        const target = current.jobs.find(item => item.id === job.id);
        target.status = "in_progress";
        target.updatedAt = new Date().toISOString();
      }))));
    if (technician && job.phone) actions.append(createButton("Notify customer", () => {
      try { openWhatsApp(job.phone, customerAssignmentMessage(job, technician)); } catch (error) { showToast(error.message, true); }
    }));
    if (technician && job.chargeAmount != null) actions.append(createButton("Share receipt", () => {
      try { openWhatsApp(job.phone, receiptMessage(job)); } catch (error) { showToast(error.message, true); }
    }));
    body.append(title, meta, badge, actions);
    row.append(icon, body);
    list.append(row);
  });
}

function renderCredits(state) {
  const list = document.getElementById("credits-list");
  list.replaceChildren();
  const credits = state.credits.filter(item => item.balance > 0);
  if (!credits.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No customer balances are pending.";
    list.append(empty);
    return;
  }
  credits.forEach(credit => {
    const row = document.createElement("div");
    row.className = "simple-row";
    const name = document.createElement("button");
    name.type = "button";
    name.className = "button";
    name.textContent = credit.customerName;
    name.addEventListener("click", () => showCustomerHistory(credit.customerName));
    const side = document.createElement("div");
    side.style.textAlign = "right";
    const balance = document.createElement("strong");
    balance.textContent = currency(credit.balance);
    const actions = document.createElement("div");
    actions.className = "row-actions";
    actions.append(createButton("WhatsApp reminder", () => {
      if (!credit.phone) { showToast(`Add a phone number for ${credit.customerName} to send a reminder.`, true); return; }
      try { openWhatsApp(credit.phone, paymentReminderMessage(credit.customerName, credit.balance)); } catch (error) { showToast(error.message, true); }
    }));
    side.append(balance, actions);
    row.append(name, side);
    list.append(row);
  });
}

function renderInventory(state) {
  const list = document.getElementById("inventory-list");
  list.replaceChildren();
  if (!state.inventory.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No stock recorded yet. Add an item or say “add stock”.";
    list.append(empty);
    return;
  }
  state.inventory.forEach(item => {
    const row = document.createElement("div");
    row.className = "simple-row";
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = item.name;
    const qty = document.createElement("small");
    qty.textContent = `Stock: ${item.quantity} · Reorder at ${item.threshold ?? 2}`;
    info.append(name, qty);
    const status = document.createElement("span");
    status.className = `status${item.quantity <= (item.threshold ?? 2) ? "" : " done"}`;
    status.textContent = item.quantity <= (item.threshold ?? 2) ? "Low" : "In stock";
    row.append(info, status);
    list.append(row);
  });
}

function customerNames(state) {
  const names = new Set([
    ...state.jobs.map(job => job.customerName),
    ...state.credits.map(item => item.customerName),
    ...state.transactions.map(item => item.customerName).filter(Boolean)
  ]);
  return [...names].sort((a, b) => a.localeCompare(b));
}

function renderCustomers(state) {
  const list = document.getElementById("customers-list");
  list.replaceChildren();
  const names = customerNames(state);
  if (!names.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Customers will appear here after you add a sale, service request, or credit.";
    list.append(empty);
    return;
  }
  names.forEach(name => {
    const balance = state.credits.find(item => item.customerName === name)?.balance || 0;
    const row = document.createElement("div");
    row.className = "simple-row";
    const button = createButton(name, () => showCustomerHistory(name));
    const meta = document.createElement("small");
    meta.textContent = balance > 0 ? `Pending ${currency(balance)}` : "No credit pending";
    row.append(button, meta);
    list.append(row);
  });
}

function render() {
  const state = getState();
  applyLanguage();
  renderMetrics(state);
  renderAttention(state);
  renderLastRecord(state);
  renderJobs(state);
  renderTransactions(state);
  renderCredits(state);
  renderInventory(state);
  renderCustomers(state);
  document.getElementById("undo-button").disabled = !canUndo();
}

function openUtility(title, content) {
  elements["utility-title"].textContent = title;
  elements["utility-content"].replaceChildren(content);
  document.getElementById("utility-dialog").showModal();
}

function openTechnicians(editId = "") {
  const state = getState();
  const content = document.createElement("div");
  const explanation = document.createElement("p");
  explanation.className = "dialog-copy";
  explanation.textContent = "Add technician names and WhatsApp numbers. Numbers stay on this device; a WhatsApp message opens only when you choose to send it.";
  const list = document.createElement("div");
  list.className = "simple-list";
  state.technicians.forEach(tech => {
    const row = document.createElement("div");
    row.className = "simple-row";
    const text = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = tech.name;
    const phone = document.createElement("small");
    phone.textContent = tech.phone || "Phone number needed for WhatsApp";
    text.append(name, phone);
    row.append(text, createButton("Edit", () => openTechnicians(tech.id)));
    list.append(row);
  });
  const form = document.createElement("form");
  form.className = "inline-form";
  const current = state.technicians.find(item => item.id === editId);
  const nameInput = document.createElement("input");
  nameInput.required = true;
  nameInput.placeholder = "Technician name";
  nameInput.value = current?.name || "";
  nameInput.setAttribute("aria-label", "Technician name");
  const phoneInput = document.createElement("input");
  phoneInput.required = true;
  phoneInput.type = "tel";
  phoneInput.placeholder = "WhatsApp number (e.g. 919876543210)";
  phoneInput.value = current?.phone || "";
  phoneInput.setAttribute("aria-label", "Technician WhatsApp number");
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "button primary";
  save.textContent = current ? "Save technician" : "Add technician";
  form.append(nameInput, phoneInput, save);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!validWhatsAppPhone(phoneInput.value)) { showToast("Enter a 10–15 digit phone number.", true); return; }
    const saved = withStorage(() => updateState(data => {
      const existing = data.technicians.find(item => item.id === editId);
      if (existing) {
        existing.name = nameInput.value.trim();
        existing.phone = phoneInput.value.trim();
      } else data.technicians.push({ id: makeId("tech"), name: nameInput.value.trim(), phone: phoneInput.value.trim() });
    }, { undo: false }));
    if (saved) {
      document.getElementById("utility-dialog").close();
      showToast("Technician saved.");
    }
  });
  content.append(explanation, list, form);
  openUtility("Technician directory", content);
}

function openSettings() {
  const content = document.createElement("div");
  const notice = document.createElement("p");
  notice.className = "dialog-copy";
  notice.textContent = "VaaniBiz extracts commands with a local rule-based parser. It does not call an AI API or require, store, or expose API keys. Records stay in this browser.";
  content.append(notice);
  openUtility("About & privacy", content);
}

function loadDemoJobs() {
  let seeded = false;
  const saved = withStorage(() => updateState(data => {
    seeded = seedDemoServiceJobs(data);
  }, { undo: false }));
  if (saved) {
    showToast(seeded ? t("demoLoaded") : t("demoAlreadyLoaded"));
    document.getElementById("jobs-section").scrollIntoView({ behavior: "smooth" });
  }
}

function showCustomerHistory(name) {
  const state = getState();
  const content = document.createElement("div");
  const jobs = state.jobs.filter(item => item.customerName.toLocaleLowerCase() === name.toLocaleLowerCase());
  const transactions = state.transactions.filter(item => item.customerName.toLocaleLowerCase() === name.toLocaleLowerCase());
  const credit = state.credits.find(item => item.customerName.toLocaleLowerCase() === name.toLocaleLowerCase());
  const summary = document.createElement("p");
  summary.className = "dialog-copy";
  summary.textContent = `${name}${credit ? ` · Outstanding balance ${currency(credit.balance)}` : " · No outstanding credit"}`;
  content.append(summary);
  [...jobs.map(item => ({ title: `${item.appliance} · ${jobStatusText(item.status)}`, meta: `${item.problem} · ${item.preferredTime}` })), ...transactions.map(item => ({ title: item.description, meta: `${item.kind} · ${item.amount != null ? currency(item.amount) : ""} · ${new Date(item.createdAt).toLocaleDateString()}` }))].forEach(record => {
    const row = document.createElement("div");
    row.className = "simple-row";
    const title = document.createElement("strong");
    title.textContent = record.title;
    const meta = document.createElement("small");
    meta.textContent = record.meta;
    row.append(title, meta);
    content.append(row);
  });
  openUtility(`${name} · history`, content);
}

function addNewJob() {
  showRecordDialog({ intent: "service", language: getState().settings.interfaceLanguage === "ta" ? "ta-IN" : language(), fields: {} });
}

function exportCsv() {
  const state = getState();
  const rows = [["Date", "Type", "Description", "Customer", "Amount"]];
  state.transactions.forEach(item => rows.push([
    new Date(item.createdAt).toISOString(),
    item.kind,
    item.description,
    item.customerName || "",
    item.amount ?? ""
  ]));
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `vaanibiz-${todayKey()}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("CSV exported to your downloads.");
}

function printDailySummary() {
  const state = getState();
  const area = document.getElementById("print-area");
  area.className = "";
  area.replaceChildren();
  const heading = document.createElement("h1");
  heading.textContent = `VaaniBiz daily summary · ${new Date().toLocaleDateString()}`;
  area.append(heading);
  const summary = document.createElement("p");
  summary.textContent = `Sales ${document.getElementById("sales-total").textContent} · Expenses ${document.getElementById("expense-total").textContent} · Pending ${document.getElementById("pending-total").textContent}`;
  area.append(summary);
  state.transactions.filter(item => todayKey(new Date(item.createdAt)) === todayKey()).forEach(item => {
    const line = document.createElement("p");
    line.textContent = `${item.kind} · ${item.description} · ${item.customerName || ""} · ${item.amount == null ? "" : currency(item.amount)}`;
    area.append(line);
  });
  window.print();
  area.className = "sr-only";
}

function showReminders() {
  const credit = getState().credits.find(item => item.balance > 0);
  if (!credit) { showToast("There are no pending customer payments."); return; }
  if (!credit.phone) { showToast(`Add ${credit.customerName}’s phone number before sending a reminder.`, true); showCustomerHistory(credit.customerName); return; }
  try { openWhatsApp(credit.phone, paymentReminderMessage(credit.customerName, credit.balance)); }
  catch (error) { showToast(error.message, true); }
}

function confirmClearLocalData() {
  const content = document.createElement("div");
  const warning = document.createElement("p");
  warning.className = "dialog-copy";
  warning.textContent = "This permanently removes all VaaniBiz records, technicians, and settings stored in this browser. Export a transaction CSV first if needed; it does not include jobs, balances, or settings. Type CLEAR to confirm.";
  const exportButton = createButton("Export transaction CSV first", exportCsv);
  const form = document.createElement("form");
  form.className = "inline-form";
  const input = document.createElement("input");
  input.required = true;
  input.autocomplete = "off";
  input.placeholder = "Type CLEAR to confirm";
  input.setAttribute("aria-label", "Type CLEAR to confirm deleting local data");
  const button = document.createElement("button");
  button.type = "submit";
  button.className = "button danger";
  button.textContent = "Clear local data";
  button.disabled = true;
  input.addEventListener("input", () => { button.disabled = input.value.trim() !== "CLEAR"; });
  form.append(input, button);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (input.value.trim() !== "CLEAR") return;
    if (withStorage(() => resetState())) {
      document.getElementById("utility-dialog").close();
      showToast("Local VaaniBiz data cleared.");
    }
  });
  content.append(warning, exportButton, form);
  openUtility("Clear local data", content);
  input.focus();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register("./sw.js").catch(error => showToast(`Offline app shell could not be installed: ${error.message}`, true));
}

elements["command-form"].addEventListener("submit", event => {
  event.preventDefault();
  handleCommand(elements["command-input"].value).catch(error => showToast(error.message || "Command processing failed.", true));
});
elements["mic-button"].addEventListener("click", () => startListening("command"));
document.getElementById("followup-mic").addEventListener("click", () => startListening("followup"));
document.getElementById("apply-followup").addEventListener("click", () => applyFollowup());
document.getElementById("speak-confirmation").addEventListener("click", speakConfirmation);
elements["confirm-record"].addEventListener("click", commitPendingRecord);
document.getElementById("record-fields-form").addEventListener("input", updateConfirmButton);
document.getElementById("record-fields-form").addEventListener("change", updateConfirmButton);
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => document.getElementById(button.dataset.close).close()));
document.getElementById("language-toggle").addEventListener("click", () => withStorage(() => updateState(state => {
  state.settings.interfaceLanguage = state.settings.interfaceLanguage === "ta" ? "en" : "ta";
}, { undo: false })));
document.getElementById("voice-language").addEventListener("change", () => {
  const lang = language();
  elements["voice-status"].textContent = lang === "ta-IN" ? "தமிழில் பேசுங்கள். தமிழும் ஆங்கிலமும் கலந்த கட்டளைகளும் ஆதரிக்கப்படும்."
    : lang === "hi-IN" ? "हिन्दी में बोलें। हिन्दी और अंग्रेज़ी मिली-जुली कमांड भी समर्थित हैं."
      : t("voiceHint");
});
document.getElementById("settings-button").addEventListener("click", openSettings);
document.getElementById("technicians-button").addEventListener("click", () => openTechnicians());
document.getElementById("load-demo").addEventListener("click", loadDemoJobs);
document.getElementById("new-job").addEventListener("click", addNewJob);
document.getElementById("add-credit").addEventListener("click", () => showRecordDialog({ intent: "credit", language: language() }));
document.getElementById("export-button").addEventListener("click", exportCsv);
document.getElementById("print-button").addEventListener("click", printDailySummary);
document.getElementById("reminders-button").addEventListener("click", showReminders);
document.getElementById("undo-button").addEventListener("click", () => {
  if (!canUndo()) { showToast("There is no recent record to undo."); return; }
  if (confirm("Undo the last saved change?")) {
    if (withStorage(() => undoState())) showToast("Last saved change undone.");
  }
});
document.getElementById("clear-button").addEventListener("click", () => {
  confirmClearLocalData();
});
document.getElementById("inventory-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("stock-item").value.trim();
  const quantity = Number(document.getElementById("stock-quantity").value);
  if (!name || quantity <= 0) { showToast("Enter an item and a quantity greater than zero.", true); return; }
  const now = new Date().toISOString();
  const saved = withStorage(() => updateState(state => {
    const item = state.inventory.find(row => row.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (item) item.quantity += quantity;
    else state.inventory.push({ id: makeId("stock"), name, quantity, threshold: 2 });
    state.transactions.unshift({ id: makeId("tx"), kind: "stock_in", description: `Stock in: ${name} × ${quantity}`, amount: null, customerName: "", createdAt: now });
    state.lastRecord = { type: "stock added", description: `${quantity} × ${name}`, createdAt: now };
  }));
  if (saved) {
    event.target.reset();
    showToast("Inventory updated.");
  }
});
document.getElementById("undo-button").disabled = !canUndo();

if (getStorageError()) showToast(getStorageError(), true);
if (!supportsRecognition()) {
  elements["voice-status"].textContent = "Voice recognition is not available here. Type a command below; all core records still work.";
}
render();
registerServiceWorker();
