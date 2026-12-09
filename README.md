# ScholarFit

ScholarFit is a small web app for organizing scholarship searches, profile details, document checklists, comparisons, and applications.

## Run locally

Install Node.js 20 or newer, then run:

```powershell
npm start
```

Open <http://127.0.0.1:3000>.

## Enable the AI assistant

The assistant uses an OpenAI-compatible chat-completions API. Copy `.env.example` to `.env`, then add your provider key to `AI_API_KEY`. Keep `.env` private; it is ignored by Git and the key is never sent to the browser.

```powershell
Copy-Item .env.example .env
# Edit .env and set AI_API_KEY to your provider key.
npm start
```

The default API base is `https://api.openai.com/v1`. To use another compatible provider, set `AI_BASE_URL` to its `/v1` base URL as well. The configured model must support image input to analyze screenshots. Requests include the recent conversation, the student's question, an optional screenshot, and relevant entries from the app's scholarship catalog. Profile data is not included.

Environment variables already set in the shell take precedence over `.env`. Without `AI_API_KEY`, the app still runs, but the assistant reports that it is not configured. AI messages and screenshots are sent to the configured provider for a response and are not saved to the student's profile.

If the assistant reports HTTP 429, check the provider's usage, billing, and rate limits. HTTP 401 means the key was rejected; HTTP 403 usually means the key or project cannot use the selected model.

## Data and integrations

Profile details, checklist selections, comparisons, and tracker entries are saved in the current browser's local storage. This app does not connect to a student database, sign-in service, or official portal status API. Application statuses are student-reported.

### Scholarship application status

The [NSP student page](https://scholarships.gov.in/Students) directs students to sign in with their OTR ID and password to apply and check current application status. It also links payment tracking to [PFMS](https://pfms.nic.in/SitePages/KnowYourPayment_Dw_NewNew.aspx). The [Karnataka SSP page](https://ssp.karnataka.gov.in/) lists separate student login routes for pre-matric and post-matric applications.

The official pages reviewed do not publish an API for ScholarFit to retrieve individual application statuses. The tracker therefore links students to the relevant official portal and labels statuses they enter as student-reported; it does not scrape portals or handle student passwords.
