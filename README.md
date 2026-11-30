# VaaniBiz

VaaniBiz is a mobile-first, local-first service assistant for small shops. Speak or type a service complaint, review the extracted details, confirm the request, then assign and track the job through completion. Records stay in this browser.

## Run locally

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Microphone access requires localhost or HTTPS and browser permission.

### Run with Docker Compose

From this directory, start the web server with:

```powershell
docker compose up
```

Open [http://localhost:8080](http://localhost:8080). Stop the server with `Ctrl+C`, or run `docker compose down`.

## Supported browsers

- Chrome and Microsoft Edge: recommended for speech recognition.
- Firefox and Safari: typed commands are supported; speech recognition may be unavailable or inconsistent.
- Choose **English (India)** (`en-IN`) or **தமிழ்** (`ta-IN`) before speaking. Tamil-English mixed commands should be spoken with Tamil selected; recognition quality varies by browser and speech service.
- Speak close to the microphone in a quiet place. If a command is unclear, repeat it or correct the transcript before reviewing. Browser phrase bias for common business vocabulary is used only when supported.
- Keep the typed fallback ready; this demo works without a microphone. Microphone permission or device errors are shown in the voice status.

## Demo the service flow

1. Select **Load demo jobs** to add three fictional service requests, including an assigned and an in-progress job.
2. Type or speak this sample complaint, then select **Review command**:

   `Ravi's washing machine not draining, 9876543210, Anna Nagar, tomorrow at 11 AM`

3. Review the original utterance and every extracted field, including amounts and quantities. Correct anything unclear before choosing **Confirm & save**; nothing is saved before confirmation.
4. Assign a technician, start the job, then use **Update / complete** to record its completion. This is an owner-operated technician workflow, not a separate technician app.

No account or API key is required. Parsing uses local rules and does not send command text to an AI API. Any details extracted from speech or text should be checked before confirming.

Other prototype features remain available under **Other business tools**.

## Limitations

- WhatsApp links open a prefilled message in WhatsApp; the user must review and send it. This prototype does not send messages automatically.
- Records stay in this browser only. There is no server, user authentication, cross-device backup, or cloud sync.
- There is no separate technician app; the owner records technician updates in this prototype.
- Offline mode stores data locally; it does not synchronize changes when connectivity returns.
- Browser speech recognition may use the browser vendor's remote speech service and is not dependable in Firefox or Safari. Tamil support varies; typed commands work without it.
- The current app uses browser speech recognition only. A dedicated transcription fallback needs a configured backend/provider and is not available in this local-first prototype.
- The rule parser is a demo, not a production language model. Verify all extracted information before confirming.
- Phone-call or missed-call integration remains a roadmap item.

## Tests

Run the test suite with Node.js:

```powershell
npm test
```
