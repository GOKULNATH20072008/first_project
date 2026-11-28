function normalizeWhatsAppNumber(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 10 || digits.length > 15) throw new Error("Enter a technician or customer phone number with 10–15 digits before using WhatsApp.");
  return digits;
}

export function buildWhatsAppUrl(phone, message) {
  const number = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(phone, message) {
  const url = buildWhatsAppUrl(phone, message);
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) throw new Error("The browser blocked the WhatsApp tab. Allow pop-ups for this page and try again.");
  return url;
}

export function technicianAssignmentMessage(job) {
  return [
    `VaaniBiz service request ${job.id}`,
    `Customer: ${job.customerName}`,
    `Phone: ${job.phone}`,
    `Address: ${job.address}`,
    `Appliance: ${job.appliance}`,
    `Problem: ${job.problem}`,
    `Preferred time: ${job.preferredTime}`,
    `Please reply when you accept the job.`
  ].join("\n");
}

export function customerAssignmentMessage(job, technician) {
  return `Hello ${job.customerName}, technician ${technician.name} will visit ${job.preferredTime || "at the agreed time"} for your ${job.appliance} service request. Problem: ${job.problem}. Reply to this message if you need to make a change.`;
}

export function paymentReminderMessage(customerName, amount) {
  return `Hello ${customerName}, this is a friendly reminder that ₹${Number(amount).toLocaleString("en-IN")} is pending with us. Please let us know when convenient. Thank you.`;
}

export function receiptMessage(job) {
  return [
    `VaaniBiz service receipt ${job.id}`,
    `Customer: ${job.customerName}`,
    `Appliance: ${job.appliance}`,
    `Problem: ${job.problem}`,
    `Parts/materials: ${job.parts || "None recorded"}`,
    `Service charge: ₹${Number(job.chargeAmount || 0).toLocaleString("en-IN")}`,
    `Payment status: ${job.paymentStatus || "pending"}`
  ].join("\n");
}
