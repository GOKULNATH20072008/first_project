const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function ageSince(value, now) {
  const timestamp = Date.parse(value || "");
  return Number.isFinite(timestamp) ? Math.max(0, now - timestamp) : 0;
}

export function getAttentionItems(state, now = Date.now()) {
  const items = [];
  const tamil = state.settings?.interfaceLanguage === "ta";

  state.jobs.forEach(job => {
    const open = ["new", "assigned", "in_progress"].includes(job.status);
    const age = ageSince(job.createdAt, now);
    const ageHours = Math.floor(age / HOUR);
    const label = job.customerName || (tamil ? "பெயரில்லா வாடிக்கையாளர்" : "Unnamed customer");

    if (job.status === "new" && !job.technicianId) {
      items.push({
        kind: "unassigned",
        severity: age >= DAY ? "high" : "medium",
        title: tamil ? "தொழில்நுட்பர் ஒதுக்கப்படவில்லை" : "Technician not assigned",
        detail: tamil ? `${label} · ${ageHours} மணி நேரமாக ஒதுக்கப்படவில்லை` : `${label} · unassigned for ${ageHours} hours`,
        jobId: job.id
      });
    }

    if (open && age >= 2 * DAY) {
      items.push({
        kind: "open_too_long",
        severity: "high",
        title: tamil ? "நீண்ட நேரமாக திறந்துள்ள பணி" : "Job open too long",
        detail: tamil ? `${label} · ${Math.floor(age / DAY)} நாட்களாக திறந்துள்ளது` : `${label} · open for ${Math.floor(age / DAY)} days`,
        jobId: job.id
      });
    }

    const reportAgeHours = Math.floor(ageSince(job.updatedAt || job.createdAt, now) / HOUR);
    if (["assigned", "in_progress"].includes(job.status) && !job.reportedAt && reportAgeHours >= 24) {
      items.push({
        kind: "no_report",
        severity: "medium",
        title: tamil ? "தொழில்நுட்ப அறிக்கை இல்லை" : "No technician report",
        detail: tamil ? `${label} · ${reportAgeHours} மணி நேரமாக அறிக்கை இல்லை` : `${label} · no report for ${reportAgeHours} hours`,
        jobId: job.id
      });
    }

    if (job.status === "completed" && !job.paymentReportedAt) {
      items.push({
        kind: "payment_not_reported",
        severity: "medium",
        title: tamil ? "பணம் தெரிவிக்கப்படவில்லை" : "Payment not reported",
        detail: tamil ? `${label} · பண நிலையை உறுதிப்படுத்தவும்` : `${label} · confirm the payment status`,
        jobId: job.id
      });
    }
  });

  state.credits.forEach(credit => {
    const balance = Number(credit.balance || 0);
    if (balance <= 0 || ageSince(credit.updatedAt || credit.createdAt, now) < 7 * DAY) return;
    const label = credit.customerName || (tamil ? "வாடிக்கையாளர்" : "Customer");
    items.push({
      kind: "credit_overdue",
      severity: "low",
      title: tamil ? "நிலுவை கடன்" : "Credit overdue",
      detail: tamil ? `${label} · ₹${balance.toLocaleString("en-IN")} நிலுவை` : `${label} · ₹${balance.toLocaleString("en-IN")} outstanding`,
      creditId: credit.id
    });
  });

  return items;
}

export function seedDemoServiceJobs(state) {
  if (state.jobs.some(job => job.id === "demo-job-ravi")) return false;

  const now = Date.now();
  const timestamp = hoursAgo => new Date(now - hoursAgo * HOUR).toISOString();
  const technicianId = "demo-technician";
  if (!state.technicians.some(technician => technician.id === technicianId)) {
    state.technicians.push({ id: technicianId, name: "Demo Technician", phone: "919876543210" });
  }
  state.jobs.unshift(
    {
      id: "demo-job-ravi",
      customerName: "Ravi Kumar",
      phone: "9876543210",
      address: "Anna Nagar",
      appliance: "Washing machine",
      problem: "Not draining",
      preferredTime: "Tomorrow at 11 AM",
      technicianId: "",
      status: "new",
      parts: "",
      chargeAmount: null,
      paidAmount: 0,
      paymentStatus: null,
      createdAt: timestamp(2),
      updatedAt: timestamp(2)
    },
    {
      id: "demo-job-assigned",
      customerName: "Meena Demo",
      phone: "9876543211",
      address: "8 Sample Road",
      appliance: "Refrigerator",
      problem: "Not cooling",
      preferredTime: "Today",
      technicianId,
      status: "assigned",
      parts: "",
      chargeAmount: null,
      paidAmount: 0,
      paymentStatus: null,
      createdAt: timestamp(3),
      updatedAt: timestamp(2)
    },
    {
      id: "demo-job-progress",
      customerName: "Kiran Demo",
      phone: "9876543212",
      address: "4 Sample Avenue",
      appliance: "Mixer",
      problem: "Making a noise",
      preferredTime: "Today",
      technicianId,
      status: "in_progress",
      parts: "",
      chargeAmount: null,
      paidAmount: 0,
      paymentStatus: null,
      createdAt: timestamp(4),
      updatedAt: timestamp(1)
    }
  );
  return true;
}
