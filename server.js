const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

function loadLocalEnvironment() {
  const envFile = path.join(__dirname, ".env");
  let contents;
  try {
    contents = fs.readFileSync(envFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }

  contents.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.replace(/^\uFEFF/, "").trim();
    if (!line || line.startsWith("#")) return;
    const entry = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!entry) throw new Error(`Invalid .env entry on line ${index + 1}.`);

    const key = entry[1];
    if (process.env[key] !== undefined) return;
    let value = entry[2].trim();
    const quote = value[0];
    if (quote === '"' || quote === "'") {
      if (value[value.length - 1] !== quote) throw new Error(`Unclosed quote in .env entry on line ${index + 1}.`);
      value = value.slice(1, -1);
      if (quote === '"') value = value.replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
    }
    process.env[key] = value;
  });
}

loadLocalEnvironment();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const AI_API_KEY = process.env.AI_API_KEY || "";
const AI_MODEL = process.env.AI_MODEL || "gpt-4o-mini";
const AI_BASE_URL = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ROOT = __dirname;

const scholarshipCatalog = [
  { name: "National Means-cum-Merit Scholarship", level: "Pre-Matric", education: "SSLC", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { name: "Post-Matric Scholarship for SC Students", level: "Post-Matric", education: "Undergraduate", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { name: "Post-Matric Scholarship for ST Students", level: "Post-Matric", education: "Diploma", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { name: "Central Sector Scheme of Scholarships", level: "Post-Matric", education: "Undergraduate", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { name: "AICTE Pragati Scholarship", level: "Post-Matric", education: "Diploma", portal: "" },
  { name: "AICTE Saksham Scholarship", level: "Post-Matric", education: "Undergraduate", portal: "" },
  { name: "Karnataka SSP Post-Matric Scholarship", level: "Post-Matric", education: "Postgraduate", portal: "https://ssp.postmatric.karnataka.gov.in/post_sa_2627/login" },
  { name: "Karnataka SSP Pre-Matric Scholarship", level: "Pre-Matric", education: "SSLC", portal: "https://ssp.postmatric.karnataka.gov.in/ssppre/" },
  { name: "Post-Matric Scholarship for OBC Students", level: "Post-Matric", education: "PUC", portal: "https://scholarships.gov.in/ApplicationForm/" }
];

function sendJson(response, status, value) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

async function readJsonBody(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) {
      const error = new Error("Request is too large. Use an image under 4 MB.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("The request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

function retrieveScholarshipContext(question) {
  const query = question.toLowerCase();
  const matches = scholarshipCatalog.map(item => {
    const haystack = `${item.name} ${item.level} ${item.education}`.toLowerCase();
    const terms = [...new Set(query.match(/[a-z0-9]+/g) || [])].filter(term => term.length > 2);
    return { item, score: terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0) };
  }).filter(result => result.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);

  if (!matches.length && !/(scholarship|portal|eligib|application|deadline|award)/i.test(question)) return [];
  return (matches.length ? matches.map(match => match.item) : scholarshipCatalog).map(item => ({
    name: item.name,
    level: item.level,
    education: item.education,
    officialPortal: item.portal || "No direct application link is listed in this app"
  }));
}

function normalizeHistory(value) {
  if (!Array.isArray(value)) {
    const error = new Error("Conversation history must be a list of messages.");
    error.statusCode = 400;
    throw error;
  }
  const history = value.slice(-12).map(message => {
    if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      const error = new Error("Each message must have a valid role and text.");
      error.statusCode = 400;
      throw error;
    }
    if (message.content.length > 4000) {
      const error = new Error("A message is too long. Please keep it under 4,000 characters.");
      error.statusCode = 413;
      throw error;
    }
    return { role: message.role, content: message.content };
  });
  if (!history.length || history[history.length - 1].role !== "user") {
    const error = new Error("Send a question before asking the assistant.");
    error.statusCode = 400;
    throw error;
  }
  return history;
}

function parseScreenshot(image) {
  if (image === undefined || image === null || image === "") return null;
  if (typeof image !== "string") {
    const error = new Error("The screenshot format is not supported.");
    error.statusCode = 400;
    throw error;
  }
  const match = image.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) {
    const error = new Error("Use a PNG, JPEG, or WebP screenshot.");
    error.statusCode = 400;
    throw error;
  }
  const byteLength = Buffer.from(match[2], "base64").length;
  if (byteLength > MAX_IMAGE_BYTES) {
    const error = new Error("Screenshots must be 4 MB or smaller.");
    error.statusCode = 413;
    throw error;
  }
  return { mediaType: `image/${match[1]}`, dataUrl: image };
}

async function answerWithAI(requestBody) {
  if (!requestBody || typeof requestBody !== "object" || Array.isArray(requestBody)) {
    const error = new Error("The request body must be a JSON object.");
    error.statusCode = 400;
    throw error;
  }
  const history = normalizeHistory(requestBody.messages);
  const screenshot = parseScreenshot(requestBody.image);
  if (!AI_API_KEY) {
    const error = new Error("The live AI assistant is not configured. Set AI_API_KEY on the server and restart ScholarFit.");
    error.statusCode = 503;
    throw error;
  }
  const latestQuestion = history[history.length - 1].content;
  const context = retrieveScholarshipContext(latestQuestion);
  const systemPrompt = [
    "You are ScholarFit's friendly student support assistant. Respond naturally, warmly, and directly to the student's actual question. A simple greeting deserves a short greeting.",
    "Use clear, simple English. Give relevant, practical steps for using ScholarFit and troubleshooting the website. Do not claim to have changed data or checked an external portal.",
    "You can answer general questions as well as scholarship questions. Use the supplied catalog only as limited reference context; do not invent deadlines, eligibility rules, awards, or application links. Direct students to the listed official portal for current details.",
    "ScholarFit has no automatic scholarship application-status integration. Tracker statuses are entered by students. Do not ask for passwords, full identity numbers, or private documents.",
    "If the student shares an error screenshot, read the visible error and give a concise step-by-step explanation. If it is unclear, say what detail you need."
  ].join(" ");
  const catalogContext = context.length ? `\nRelevant ScholarFit catalog entries (not a complete or current official list):\n${JSON.stringify(context)}` : "\nNo scholarship catalog entries matched this question.";
  const messages = [
    { role: "system", content: `${systemPrompt}${catalogContext}` },
    ...history
  ];

  if (screenshot) {
    const lastMessage = messages[messages.length - 1];
    lastMessage.content = [
      { type: "text", text: lastMessage.content || "Please explain this screenshot and suggest steps to resolve the issue." },
      { type: "image_url", image_url: { url: screenshot.dataUrl, detail: "high" } }
    ];
  }

  let baseUrl;
  try {
    baseUrl = new URL(AI_BASE_URL);
  } catch {
    throw new Error("AI_BASE_URL must be a valid HTTPS URL.");
  }
  if (baseUrl.protocol !== "https:" && !(baseUrl.protocol === "http:" && ["localhost", "127.0.0.1"].includes(baseUrl.hostname))) {
    throw new Error("AI_BASE_URL must use HTTPS, except for a local development provider.");
  }

  let upstream;
  try {
    upstream = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${AI_API_KEY}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ model: AI_MODEL, messages, temperature: 0.4 }),
      signal: AbortSignal.timeout(45000)
    });
  } catch (error) {
    const message = error.name === "TimeoutError"
      ? "The AI service took too long to respond. Please try again."
      : "Could not connect to the configured AI service. Check the server's provider settings.";
    const failure = new Error(message);
    failure.statusCode = 502;
    throw failure;
  }

  const result = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    console.error(`AI provider returned HTTP ${upstream.status}.`);
    const providerError = result && result.error;
    const providerCode = providerError && typeof providerError.code === "string" ? providerError.code.toLowerCase() : "";
    const providerMessage = providerError && typeof providerError.message === "string" ? providerError.message.toLowerCase() : "";
    const messages = {
      400: "The AI provider rejected this request. Check that the selected model supports chat, and image input if you shared a screenshot.",
      401: "The AI provider rejected the API key. Check AI_API_KEY in your local .env file.",
      403: "The API key does not have access to this model. Check your provider permissions and AI_MODEL.",
      404: "The configured AI model or API URL was not found. Check AI_BASE_URL and AI_MODEL.",
      402: "The AI provider requires an active billing method. Check your provider account."
    };
    let message = messages[upstream.status] || "The AI provider is temporarily unavailable. Please try again later.";
    if (upstream.status === 429) {
      const noQuota = providerCode === "insufficient_quota" || providerMessage.includes("quota") || providerMessage.includes("billing");
      message = noQuota
        ? "The AI provider reports that this account has no remaining API quota. Check billing or add API credits in the provider account."
        : "The AI provider rate limit has been reached. Wait briefly, then retry, or check the provider's rate limits.";
    }
    const error = new Error(message);
    error.statusCode = upstream.status === 429 ? 429 : 502;
    throw error;
  }
  const reply = result && result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
  if (typeof reply !== "string" || !reply.trim()) {
    const error = new Error("The AI service returned an empty answer. Please try again.");
    error.statusCode = 502;
    throw error;
  }
  return reply.trim();
}

function serveStatic(request, response, pathname) {
  const files = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/index.html": ["index.html", "text/html; charset=utf-8"],
    "/styles.css": ["styles.css", "text/css; charset=utf-8"],
    "/app.js": ["app.js", "text/javascript; charset=utf-8"]
  };
  const entry = files[pathname];
  if (!entry || request.method !== "GET") {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  fs.readFile(path.join(ROOT, entry[0]), (error, content) => {
    if (error) {
      console.error(`Could not read app file ${entry[0]}.`, error);
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end("Could not load the app.");
      return;
    }
    response.writeHead(200, {
      "content-type": entry[1],
      "cache-control": "no-cache",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    });
    response.end(content);
  });
}

const server = http.createServer(async (request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, `http://${request.headers.host || "localhost"}`).pathname;
  } catch {
    sendJson(response, 400, { error: "Invalid request URL." });
    return;
  }
  if (pathname === "/api/chat" && request.method === "POST") {
    try {
      const body = await readJsonBody(request);
      const reply = await answerWithAI(body);
      sendJson(response, 200, { reply });
    } catch (error) {
      sendJson(response, error.statusCode || 500, { error: error.message || "The assistant could not complete this request." });
    }
    return;
  }
  if (pathname === "/api/status" && request.method === "GET") {
    sendJson(response, 200, { configured: Boolean(AI_API_KEY), model: AI_MODEL });
    return;
  }
  serveStatic(request, response, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`ScholarFit is ready at http://${HOST}:${PORT}`);
});

server.on("error", error => {
  console.error("Could not start the ScholarFit server.", error);
  process.exitCode = 1;
});
