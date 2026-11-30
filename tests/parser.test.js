import test from "node:test";
import assert from "node:assert/strict";
import { classifyIntent, parseWithRules } from "../src/parser.js";

test("classifies an appliance sale as a sale, not a service call", () => {
  const parsed = parseWithRules("Sold a mixer for 4500");
  assert.equal(parsed.intent, "sale");
  assert.equal(parsed.amount, 4500);
  assert.equal(parsed.customerName, "");
  assert.match(parsed.description, /mixer/i);
});

test("extracts a complete service request without mixing customer name into problem", () => {
  const parsed = parseWithRules("Service request for Priya, phone number 9876543210, address 12 MG Road, washing machine not spinning, tomorrow at 11 AM");
  assert.equal(parsed.intent, "service");
  assert.equal(parsed.fields.customerName, "Priya");
  assert.equal(parsed.fields.phone, "9876543210");
  assert.equal(parsed.fields.address, "12 MG Road");
  assert.equal(parsed.fields.appliance, "washing machine");
  assert.match(parsed.fields.problem, /not spinning/i);
  assert.match(parsed.fields.preferredTime, /tomorrow.*11 AM/i);
});

test("extracts a natural service complaint with a possessive name and unlabelled address", () => {
  const parsed = parseWithRules("Ravi's washing machine not draining, 9876543210, Anna Nagar, tomorrow at 11 AM");
  assert.equal(parsed.intent, "service");
  assert.equal(parsed.fields.customerName, "Ravi");
  assert.equal(parsed.fields.phone, "9876543210");
  assert.equal(parsed.fields.address, "Anna Nagar");
  assert.equal(parsed.fields.appliance, "washing machine");
  assert.equal(parsed.fields.problem, "not draining");
  assert.equal(parsed.fields.preferredTime, "tomorrow at 11 AM");
});

test("does not capture the full complaint as customer name after a service-request prefix", () => {
  const parsed = parseWithRules("Service request for Ravi's washing machine not draining phone number 9876543210 address 12 MG Road tomorrow at 11 AM");
  assert.equal(parsed.fields.customerName, "Ravi");
  assert.equal(parsed.fields.phone, "9876543210");
  assert.equal(parsed.fields.address, "12 MG Road");
  assert.equal(parsed.fields.appliance, "washing machine");
  assert.equal(parsed.fields.problem, "not draining");
  assert.equal(parsed.fields.preferredTime, "tomorrow at 11 AM");
});

test("understands Tamil intent and compound amount words", () => {
  const parsed = parseWithRules("மிக்ஸர் விற்றேன் நாலாயிரத்து ஐநூறு");
  assert.equal(parsed.intent, "sale");
  assert.equal(parsed.amount, 4500);
  assert.equal(parsed.language, "ta-IN");
  assert.equal(classifyIntent("செலவு 800"), "expense");
  assert.equal(classifyIntent("வாஷிங் மெஷின் ரிப்பேர்"), "service");
});

test("understands Hindi sale and compound amount words", () => {
  const parsed = parseWithRules("मिक्सर बेचा चार हजार पांच सौ");
  assert.equal(parsed.intent, "sale");
  assert.equal(parsed.amount, 4500);
  assert.equal(parsed.language, "hi-IN");
  assert.equal(classifyIntent("800 खर्च"), "expense");
  assert.equal(classifyIntent("मरम्मत की जरूरत"), "service");
});

test("extracts a mixed Tamil service request and Hindi customer prefix", () => {
  const tamil = parseWithRules("பிரியாவுக்கு வாஷிங் மெஷின் ரிப்பேர், தொலைபேசி எண் 9876543210, முகவரி 12 MG Road, நாளை காலை 11 மணி");
  assert.equal(tamil.intent, "service");
  assert.equal(tamil.fields.customerName, "பிரியா");
  assert.equal(tamil.fields.phone, "9876543210");
  assert.equal(tamil.fields.address, "12 MG Road");
  assert.match(tamil.fields.preferredTime, /நாளை காலை 11 மணி/);
  const hindi = parseWithRules("प्रिय के लिए वॉशिंग मशीन मरम्मत, फोन नंबर 9876543210, पता 12 MG Road, कल सुबह 11 बजे");
  assert.equal(hindi.fields.customerName, "प्रिय");
  assert.equal(hindi.fields.phone, "9876543210");
  assert.equal(hindi.fields.address, "12 MG Road");
});

test("extracts English number words after the sale preposition", () => {
  const parsed = parseWithRules("Sold two mixers for four thousand five hundred");
  assert.equal(parsed.intent, "sale");
  assert.equal(parsed.amount, 4500);
});

test("extracts sale quantity and amount from English and Tamil-English mixed commands", () => {
  const english = parseWithRules("Today I sold 5 rice bags for 2500 rupees", "en-IN");
  assert.equal(english.intent, "sale");
  assert.equal(english.description, "rice bags");
  assert.equal(english.quantity, 5);
  assert.equal(english.amount, 2500);
  const mixed = parseWithRules("இன்று 5 rice bags விற்றேன் 2500 rupees", "ta-IN");
  assert.equal(mixed.intent, "sale");
  assert.equal(mixed.language, "ta-IN");
  assert.equal(mixed.description, "rice bags");
  assert.equal(mixed.quantity, 5);
  assert.equal(mixed.amount, 2500);
});

test("does not invent a stock quantity when none was recognized", () => {
  assert.equal(parseWithRules("Add stock rice bags").quantity, "");
});

test("parses Tamil, Hindi, and transliterated number words in amounts", () => {
  const phrases = [
    ["மிக்ஸர் விற்றேன் ஆயிரம்", 1000],
    ["மிக்ஸர் விற்றேன் ஐந்து ஆயிரம்", 5000],
    ["मिक्सर बेचा पाँच हज़ार", 5000],
    ["Sold a mixer for paanch sau", 500],
    ["Sold a mixer for paanch sau rupees", 500]
  ];
  for (const [phrase, expected] of phrases) {
    assert.equal(parseWithRules(phrase).amount, expected, phrase);
  }
});

test("extracts customer credit from mixed English and transliterated Tamil", () => {
  const parsed = parseWithRules("Priya ku 500 credit");
  assert.equal(parsed.intent, "credit");
  assert.equal(parsed.amount, 500);
  assert.equal(parsed.customerName, "Priya");
});

test("joins speech-recognized phone digits split into words", () => {
  const spoken = parseWithRules("Service request for Priya, phone number nine eight seven six five four three two one zero");
  const separated = parseWithRules("Service request for Priya, phone number 9 8 7 6 5 4 3 2 1 0");
  assert.equal(spoken.fields.phone, "9876543210");
  assert.equal(separated.fields.phone, "9876543210");
  assert.equal(parseWithRules("Change the phone number to nine eight seven six five four three two one zero").correction.value, "9876543210");
});

test("classifies credit, payment, stock, and correction commands", () => {
  assert.equal(parseWithRules("Ramesh owes 2000").intent, "credit");
  assert.equal(parseWithRules("Received payment 500 from Ramesh").intent, "payment");
  assert.equal(parseWithRules("Add stock 5 mixer grinders").intent, "stock_in");
  assert.equal(parseWithRules("Use 2 mixer grinders").intent, "stock_out");
  assert.equal(parseWithRules("Change the phone number to 9876543210").correction.field, "phone");
});

test("extracts technician assignment and job-completion details", () => {
  const assignment = parseWithRules("Give it to Suresh");
  assert.equal(assignment.intent, "assign");
  assert.equal(assignment.technician, "Suresh");
  const update = parseWithRules("Completed the service, parts used wire, charged 1200, paid");
  assert.equal(update.intent, "job_update");
  assert.equal(update.amount, 1200);
  assert.equal(update.parts, "wire");
  assert.equal(update.paymentStatus, "paid");
});
