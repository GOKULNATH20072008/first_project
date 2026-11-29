# VaaniBiz

hi i am elan kathir

VaaniBiz is a mobile-first, local-first voice assistant prototype for small shops and service teams. It supports English, Tamil, Hindi, and mixed-language commands; every record is reviewed before saving.

## Run locally

Use a local web server so ES modules, microphone permissions, and the offline service worker work correctly:

```powershell
py -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). If `py` is not available, use `python -m http.server 8000`. Microphone access requires localhost or HTTPS and browser permission.

### Run with Docker Compose

From this directory, start the web server with:

```powershell
docker compose up
```

Open [http://localhost:8080](http://localhost:8080). Stop the server with `Ctrl+C`, or run `docker compose down`.

## Keyless demo mode

No account or API key is required. VaaniBiz uses a local multilingual rule-based parser by default. Try the examples in [`samples.txt`](./samples.txt), such as:

- `Sold a mixer for 4500`
- `Service request for Priya, phone number 9876543210, address 12 MG Road, washing machine not spinning, tomorrow at 11 AM`
- `Ramesh owes 2000`
- `மிக்ஸர் விற்றேன் நாலாயிரத்து ஐநூறு`
- `मिक्सर बेचा चार हजार पांच सौ`

The Tamil and Hindi speech recognition quality depends on the selected browser's available speech service. Text entry is available as a fallback.
Settings includes fictional demo data for showing job and payment attention alerts. It is safe to load more than once.

## Optional LLM extraction

Open **Settings** and paste your own OpenAI API key to enable `gpt-4o-mini` extraction. With a key configured, each command transcript is sent directly from the browser to the fixed OpenAI API endpoint. The key is saved in this browser's `localStorage`; it is not protected from someone with access to the browser profile. This is not production-safe; never use a real key on a shared demo device. Leave the key empty to use only the local parser. If the request fails, VaaniBiz reports the error and falls back to local rules.

## Implemented prototype flows

- Confirmation-gated sale, expense, customer-credit, payment, stock, and service-job records
- Service request capture for customer name, phone, address, appliance, problem, and preferred visit time
- Voice follow-up for missing details and field-specific corrections
- Spoken read-back with spoken yes/no confirmation where browser speech APIs are available
- Technician directory, assignment lifecycle, WhatsApp prefilled technician/customer messages, and service receipt sharing
- Job completion details, parts, charges, and paid/partial/pending status
- Job attention alerts for aging open work, missing reports, unreported payments, and overdue customer credit
- Customer balances, payment reminders, customer history, inventory thresholds, voice queries, undo, CSV export, and print summary (use the print dialog's Save as PDF option)
- LocalStorage persistence and a cacheable PWA app shell for offline use after first load

## Limitations

- WhatsApp links open a prefilled message in WhatsApp; the user must review and send it. This prototype does not send messages automatically.
- Records and API settings stay in this browser only. There is no server, user authentication, cross-device backup, or cloud sync.
- There is no separate technician app; the owner records technician updates in this prototype.
- Offline mode stores data locally; it does not synchronize changes when connectivity returns.
- Browser speech recognition may use the browser vendor's remote speech service and may not be available in every browser. Typed commands work without it.
- The rule parser is a demo, not a production language model. Verify all extracted information before confirming.
- The optional browser-side API key is suitable only for a local prototype, not a production deployment.
- Phone-call or missed-call integration remains a roadmap item.

## Tests

Run parser tests with Node.js:

```powershell
npm test
```
