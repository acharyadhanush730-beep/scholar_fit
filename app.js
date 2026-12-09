const STORAGE_KEY = "scholarfit-app-v1";
const scholarships = [
  { id: "s1", name: "National Means-cum-Merit Scholarship", level: "Pre-Matric", education: "SSLC", amount: "Up to ₹12,000 / year", deadline: "Check official portal", description: "Support for eligible students continuing their education after Class 8.", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { id: "s2", name: "Post-Matric Scholarship for SC Students", level: "Post-Matric", education: "Undergraduate", amount: "Varies by course", deadline: "Check official portal", description: "Financial support for eligible students studying beyond Class 10.", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { id: "s3", name: "Post-Matric Scholarship for ST Students", level: "Post-Matric", education: "Diploma", amount: "Varies by course", deadline: "Check official portal", description: "Support for eligible students in post-matric education.", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { id: "s4", name: "Central Sector Scheme of Scholarships", level: "Post-Matric", education: "Undergraduate", amount: "Up to ₹20,000 / year", deadline: "Check official portal", description: "Merit-based support for eligible college and university students.", portal: "https://scholarships.gov.in/ApplicationForm/" },
  { id: "s5", name: "AICTE Pragati Scholarship", level: "Post-Matric", education: "Diploma", amount: "Up to ₹50,000 / year", deadline: "Check official portal", description: "Support for eligible girl students in technical diploma or degree courses.", portal: "" },
  { id: "s6", name: "AICTE Saksham Scholarship", level: "Post-Matric", education: "Undergraduate", amount: "Up to ₹50,000 / year", deadline: "Check official portal", description: "Support for eligible students with disabilities in technical education.", portal: "" },
  { id: "s7", name: "Karnataka SSP Post-Matric Scholarship", level: "Post-Matric", education: "Postgraduate", amount: "Varies by eligibility", deadline: "Check official portal", description: "State scholarship support for eligible students in Karnataka.", portal: "https://ssp.postmatric.karnataka.gov.in/post_sa_2627/login" },
  { id: "s8", name: "Karnataka SSP Pre-Matric Scholarship", level: "Pre-Matric", education: "SSLC", amount: "Varies by eligibility", deadline: "Check official portal", description: "State support for eligible school students in Karnataka.", portal: "https://ssp.postmatric.karnataka.gov.in/ssppre/" },
  { id: "s9", name: "Post-Matric Scholarship for OBC Students", level: "Post-Matric", education: "PUC", amount: "Varies by course", deadline: "Check official portal", description: "Support for eligible students continuing studies after Class 10.", portal: "https://scholarships.gov.in/ApplicationForm/" }
];
const paymentTrackingPortal = "https://pfms.nic.in/SitePages/KnowYourPayment_Dw_NewNew.aspx";
const documentNames = [
  ["Aadhaar card", "Identity proof"],
  ["Income certificate", "Proof of family income"],
  ["Caste certificate", "If required for your scholarship"],
  ["Previous year marks card", "Academic record"],
  ["Bank passbook", "Account details for payment"],
  ["Fee receipt", "Current course fee details"]
];
const defaultState = { profile: null, documents: {}, applications: [], page: "home", comparison: [] };
let state = loadState();
let chatHistory = [];
let chatPending = false;

function loadState() {
  try { return { ...defaultState, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
  catch (error) { console.error("Could not read saved ScholarFit data.", error); return { ...defaultState }; }
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.error("Could not save ScholarFit data.", error); toast("Could not save your changes on this device."); }
}
function esc(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function toast(message) {
  const region = document.getElementById("toast-region");
  region.innerHTML = `<div class="toast">${esc(message)}</div>`;
  setTimeout(() => { region.innerHTML = ""; }, 2800);
}
function go(page) {
  state.page = page;
  saveState();
  document.getElementById("more-menu").classList.remove("open");
  document.getElementById("more-button").setAttribute("aria-expanded", "false");
  document.querySelector(".main-nav").classList.remove("mobile-open");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function heading(kicker, title, description) {
  return `<div class="page-heading"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${description}</p></div>`;
}
function homePage() {
  const profileName = state.profile && state.profile.name ? `, ${esc(state.profile.name.split(" ")[0])}` : "";
  const profileProgress = completeness();
  return `${`<section class="hero"><div class="hero-copy"><span class="eyebrow">YOUR NEXT STEP STARTS HERE</span><h1>Find support for the future you're building${profileName}.</h1><p>Explore scholarships, get organized, and keep your applications moving—all in one place.</p><button class="btn btn-primary" data-page="scholarships">Explore scholarships <span>→</span></button></div><div class="hero-visual" aria-hidden="true">✳</div></section>`}
    <div class="home-grid">
      <button class="quick-card" data-page="profile"><span class="quick-icon">◉</span><span><strong>Complete your profile</strong><span>Get a clearer view of scholarships that may fit you.</span></span></button>
      <button class="quick-card" data-page="readiness"><span class="quick-icon">✓</span><span><strong>Check your readiness</strong><span>See what you have ready for an application.</span></span></button>
      <button class="quick-card" data-page="tracker"><span class="quick-icon">▤</span><span><strong>Track an application</strong><span>Keep your scholarship updates in one place.</span></span></button>
    </div>
    <div class="stat-row">
      <div class="stat-card"><span class="stat-label">Profile completeness</span><strong class="stat-value">${profileProgress}%</strong><div class="progress-track"><div class="progress-fill" style="width:${profileProgress}%"></div></div><span class="stat-foot">A complete profile helps you stay organized</span></div>
      <div class="stat-card"><span class="stat-label">Saved applications</span><strong class="stat-value">${state.applications.length}</strong><span class="stat-foot">Applications in your tracker</span></div>
      <div class="stat-card"><span class="stat-label">Scholarships to explore</span><strong class="stat-value">${scholarships.length}</strong><span class="stat-foot">Browse options and check each official portal</span></div>
    </div>
    <div class="section-title"><div><h2>A good place to start</h2><p>Pick up where you need help.</p></div></div>
    <div class="home-grid">
      <button class="quick-card" data-page="documents"><span class="quick-icon">▧</span><span><strong>Document checklist</strong><span>Mark the documents you already have.</span></span></button>
      <button class="quick-card" data-page="comparison"><span class="quick-icon">⇄</span><span><strong>Compare scholarships</strong><span>Look at deadlines and benefits side by side.</span></span></button>
      <button class="quick-card" data-page="assistant"><span class="quick-icon">✳</span><span><strong>Ask a question</strong><span>Get help understanding ScholarFit.</span></span></button>
    </div>`;
}
function completeness() {
  if (!state.profile) return 0;
  const required = ["name", "level", "academicYear", "state"];
  return Math.round(required.filter(key => state.profile[key]).length / required.length * 100);
}
function profilePage() {
  const p = state.profile;
  if (!p || p.editing) return profileForm(p);
  const fields = [
    ["Name", p.name], ["ScholarFit Student ID", p.studentId], ["Education level", p.level],
    ["School / college", p.institution], ["Course", p.course || "Optional"], ["Branch", p.branch || "Optional"],
    ["Academic year", p.academicYear], ["State", p.state], ["Category", p.category || "Optional"],
    ["Family income range", p.income || "Optional"], ["Email", p.email || "Optional"]
  ];
  return `${heading("STUDENT PROFILE", "Your profile", "Your details help you keep track of scholarships that may suit you.")}
    <section class="panel">
      <div class="profile-top">
        <div class="profile-identity"><div class="profile-avatar">${esc((p.name || "S").charAt(0).toUpperCase())}</div><div><h2>${esc(p.name)}</h2><p>ScholarFit Student ID: ${esc(p.studentId)}</p></div></div>
        <div class="completion"><div class="completion-row"><span>Profile completeness</span><strong>${completeness()}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${completeness()}%"></div></div></div>
        <button class="btn btn-secondary" id="edit-profile">Update profile</button>
      </div>
    </section>
    <div class="section-title"><div><h2>Your saved details</h2><p>Update these details whenever they change.</p></div></div>
    <section class="panel"><div class="profile-details">${fields.map(([label, value]) => `<div class="detail-item"><small>${label}</small><strong>${esc(value || "Optional")}</strong></div>`).join("")}</div></section>`;
}
function profileForm(p) {
  p = p || {};
  const isSchool = ["SSLC", "PUC"].includes(p.level);
  return `${heading("STUDENT PROFILE", p.name ? "Update your profile" : "Create your profile", "Tell us a little about your education and goals.")}
    <section class="panel">
      <div class="note"><span class="note-mark">i</span><span>Your profile is saved on this device. Course and branch are optional for SSLC and PUC students.</span></div>
      <form id="profile-form"><div class="field-grid">
        ${inputField("Full name", "name", p.name, "Your name", "text", true)}
        <div class="field"><label for="profile-level">Current education level</label><select id="profile-level" name="level" required><option value="">Select education level</option>${["SSLC","PUC","Diploma","Undergraduate","Postgraduate"].map(x=>`<option ${p.level===x?"selected":""}>${x}</option>`).join("")}</select></div>
        ${inputField("School or college", "institution", p.institution, "Name of your school or college", "text", true)}
        <div class="field"><label for="profile-course">Course ${isSchool ? "(optional)" : "*"}</label><input id="profile-course" name="course" value="${esc(p.course)}" placeholder="${isSchool?"Optional for SSLC and PUC":"Your course"}" ${isSchool ? "" : "required"}></div>
        <div class="field"><label for="profile-branch">Branch ${isSchool ? "(optional)" : "*"}</label><input id="profile-branch" name="branch" value="${esc(p.branch)}" placeholder="${isSchool?"Optional for SSLC and PUC":"Your branch or stream"}" ${isSchool ? "" : "required"}></div>
        <div class="field"><label for="profile-year">Academic year</label><select id="profile-year" name="academicYear" required><option value="">Select academic year</option>${["2025–26","2026–27","2027–28","2028–29","2029–30"].map(x=>`<option ${p.academicYear===x?"selected":""}>${x}</option>`).join("")}</select></div>
        <div class="field"><label for="profile-state">State</label><select id="profile-state" name="state" required><option value="">Select state</option>${["Karnataka","Andhra Pradesh","Telangana","Tamil Nadu","Kerala","Maharashtra","Other"].map(x=>`<option ${p.state===x?"selected":""}>${x}</option>`).join("")}</select></div>
        <div class="field"><label for="profile-category">Category <span class="muted">(optional)</span></label><select id="profile-category" name="category"><option value="">Optional</option>${["General","SC","ST","OBC","EWS","Other"].map(x=>`<option ${p.category===x?"selected":""}>${x}</option>`).join("")}</select></div>
        <div class="field"><label for="profile-income">Annual family income <span class="muted">(optional)</span></label><select id="profile-income" name="income"><option value="">Optional</option>${["Below ₹1 lakh","₹1–2.5 lakh","₹2.5–5 lakh","Above ₹5 lakh","Prefer not to say"].map(x=>`<option ${p.income===x?"selected":""}>${x}</option>`).join("")}</select></div>
        ${inputField("Email address", "email", p.email, "Optional", "email", false)}
      </div><div class="form-actions"><button type="button" class="btn btn-secondary" id="cancel-profile-edit">${p.name ? "Cancel" : "Back home"}</button><button type="submit" class="btn btn-primary">Save profile</button></div></form>
    </section>`;
}
function inputField(label, name, value, placeholder, type = "text", required = false) {
  return `<div class="field"><label for="profile-${name}">${label}${required ? " *" : ""}</label><input id="profile-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? "required" : ""}></div>`;
}
function filteredScholarships(query = "", level = "", education = "") {
  return scholarships.filter(s => (!query || `${s.name} ${s.description}`.toLowerCase().includes(query.toLowerCase())) && (!level || s.level === level) && (!education || s.education === education));
}
function scholarshipCard(s) {
  return `<article class="scholar-card"><div><div class="scholar-title"><h3>${esc(s.name)}</h3><span class="badge">${esc(s.level)}</span></div><p>${esc(s.description)}</p><div class="scholar-meta"><span>${esc(s.education)}</span><span>•</span><span>${esc(s.deadline)}</span></div></div><div class="scholar-actions"><div class="scholar-value">${esc(s.amount)}<small>Benefit</small></div>${s.portal ? `<a class="text-link" href="${esc(s.portal)}" target="_blank" rel="noopener noreferrer">Official Portal ↗</a>` : `<span class="source-note">Direct application portal not listed</span>`}</div></article>`;
}
function scholarshipsPage() {
  return `${heading("SCHOLARSHIPS", "Find scholarships", "Browse opportunities and check the official portal for current details.")}
    <div class="filter-row">
      <div class="search-wrap"><span class="search-glyph">⌕</span><input id="scholar-search" class="search-input" placeholder="Search scholarships by name" aria-label="Search scholarships"></div>
      <select id="filter-level" class="search-input" aria-label="Filter by scholarship type"><option value="">All scholarship types</option>${["Pre-Matric","Post-Matric"].map(x=>`<option>${x}</option>`).join("")}</select>
      <select id="filter-education" class="search-input" aria-label="Filter by education level"><option value="">All education levels</option>${["SSLC","PUC","Diploma","Undergraduate","Postgraduate"].map(x=>`<option>${x}</option>`).join("")}</select>
    </div>
    <div class="note"><span class="note-mark">i</span><span>Scholarship rules and closing dates can change. Confirm your eligibility and dates on the official portal.</span></div>
    <div class="scholarship-list" id="scholarship-results">${filteredScholarships().map(scholarshipCard).join("")}</div>`;
}
function comparisonPage() {
  const selected = state.comparison.map(id => scholarships.find(s => s.id === id)).filter(Boolean);
  const cells = selected.length ? `<div class="comparison-table-wrap"><table class="comparison-table"><thead><tr><th></th>${selected.map(s=>`<th>${esc(s.name)}</th>`).join("")}</tr></thead><tbody>
      <tr><td>Education level</td>${selected.map(s=>`<td>${esc(s.education)}</td>`).join("")}</tr>
      <tr><td>Scholarship type</td>${selected.map(s=>`<td>${esc(s.level)}</td>`).join("")}</tr>
      <tr><td>Benefit</td>${selected.map(s=>`<td>${esc(s.amount)}</td>`).join("")}</tr>
      <tr><td>Deadline</td>${selected.map(s=>`<td>${esc(s.deadline)}</td>`).join("")}</tr>
      <tr><td>Official Portal</td>${selected.map(s=>`<td>${s.portal ? `<a class="text-link" href="${esc(s.portal)}" target="_blank" rel="noopener noreferrer">Open portal ↗</a>` : "Not listed"}</td>`).join("")}</tr>
    </tbody></table></div>` : `<div class="empty-state"><strong>No scholarships selected yet</strong>Search by name or browse the full list to add scholarships here.</div>`;
  return `${heading("COMPARISON", "Compare scholarships", "Compare benefits and study levels side by side.")}
    <div class="compare-layout">
      <section class="panel"><div class="field"><label for="comparison-search">Search scholarships by name</label><input id="comparison-search" class="search-input" placeholder="Try “AICTE” or “Post-Matric”" autocomplete="off"></div><div id="comparison-suggestions"></div><div class="section-title"><div><h2>Selected scholarships</h2><p>Choose up to 3 to compare.</p></div></div><div class="selected-list">${selected.map(s=>`<span class="selected-chip">${esc(s.name)}<button aria-label="Remove ${esc(s.name)}" data-remove-compare="${s.id}">×</button></span>`).join("") || `<span class="stat-foot">Nothing selected yet</span>`}</div></section>
      <section class="panel"><div class="section-title" style="margin-top:0"><div><h2>Side-by-side view</h2><p>Review details before visiting each portal.</p></div><button class="btn btn-secondary btn-small" id="see-all-scholarships">See all scholarships</button></div>${cells}</section>
    </div>`;
}
function trackerPage() {
  return `${heading("APPLICATION TRACKER", "Keep track of applications", "Check the official portal for updates, then record what you hear back.")}
    <div class="note"><span class="note-mark">i</span><span>The official pages checked do not document a public status API, so ScholarFit cannot retrieve updates automatically. Statuses here are student-reported. Check application progress on the official portal and payment on PFMS.</span></div>
    <section class="panel">
      <form id="tracker-form"><div class="field-grid">
        <div class="field full"><label for="tracker-scholarship">Scholarship name</label><select id="tracker-scholarship" name="scholarship" required><option value="">Choose a scholarship</option>${scholarships.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join("")}<option value="other">Other (enter name)</option></select></div>
        <div class="field full" id="other-scholarship-field" hidden><label for="other-scholarship">Scholarship name</label><input id="other-scholarship" name="otherScholarship" placeholder="Enter scholarship name"></div>
        <div class="field"><label for="tracker-status">Application status</label><select id="tracker-status" name="status"><option>Planning to apply</option><option>Applied</option><option>Under Review</option><option>Approved</option><option>Rejected</option><option>Payment Disbursed</option></select></div>
        <div class="field"><label for="tracker-date">Date applied <span class="muted">(optional)</span></label><input id="tracker-date" name="date" type="date"></div>
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">Add to tracker</button></div></form>
    </section>
    <div class="section-title"><div><h2>Your applications</h2><p>${state.applications.length} saved in this device</p></div></div>
    ${state.applications.length ? state.applications.map((a,i)=>{
      const scholarship = scholarships.find(item => item.name === a.name);
      const portal = a.portal || (scholarship && scholarship.portal) || "";
      return `<article class="tracker-card"><div><h3>${esc(a.name)}</h3><p>${a.date ? `Applied ${esc(a.date)}` : "Date not added"} · Student-reported status</p><div class="tracker-links">${portal ? `<a class="text-link" href="${esc(portal)}" target="_blank" rel="noopener noreferrer">Check application status ↗</a>` : `<span class="stat-foot">Official application portal not listed</span>`}<a class="text-link" href="${paymentTrackingPortal}" target="_blank" rel="noopener noreferrer">Track payment on PFMS ↗</a></div></div><select class="tracker-status" data-status-index="${i}" aria-label="Update status for ${esc(a.name)}">${["Planning to apply","Applied","Under Review","Approved","Rejected","Payment Disbursed"].map(x=>`<option ${a.status===x?"selected":""}>${x}</option>`).join("")}</select><button class="icon-button" data-delete-application="${i}" aria-label="Remove ${esc(a.name)}">×</button></article>`;
    }).join("") : `<div class="panel empty-state"><strong>Your tracker is ready</strong>Add an application above to keep its progress in one place.</div>`}`;
}
function documentsPage() {
  return `${heading("DOCUMENT CHECKLIST", "Your document checklist", "Mark what you have. You do not need to upload document photos to update this list.")}
    <div class="panel" style="margin-bottom:14px"><h2 style="font-size:15px;margin-bottom:8px">No document uploads needed</h2><p style="font-size:11px;color:var(--muted);line-height:1.6;margin:0">This checklist is just for keeping track. You can mark the documents you have without uploading or sharing photos.</p></div>
    <div class="document-list">${documentNames.map(([name,desc],i)=>{
      const status = state.documents[i] || "Not Answered";
      const statusClass = status === "Have It" ? "have" : status === "Verified" ? "verified" : "";
      return `<article class="doc-card"><div><h3>${name}</h3><p>${desc}</p></div><div class="doc-controls"><span class="doc-status ${statusClass}">${status}</span><button class="icon-button" data-doc-index="${i}" aria-label="Change ${name} status">⌄</button></div></article>`;
    }).join("")}</div>
    <div class="note"><span class="note-mark">i</span><span>“Verified” appears only when a document has been checked by an authorized person. This checklist cannot verify documents.</span></div>`;
}
function readinessPage() {
  const have = documentNames.map(([name],i)=>state.documents[i]==="Have It" ? name : null).filter(Boolean);
  const score = Math.round(((state.profile ? 1 : 0) + have.length / documentNames.length) / 2 * 100);
  return `${heading("READINESS", "Your scholarship readiness", "A simple view of the details and documents you have ready.")}
    <div class="readiness-layout">
      <section class="panel readiness-score"><span class="eyebrow">YOUR PROGRESS</span><div class="score-ring" style="--score:${score}%"><span>${score}%</span></div><p>This is a helpful checklist, not an eligibility decision.</p><button class="btn btn-secondary btn-small" data-page="profile">Review profile</button></section>
      <section class="panel"><div class="section-title" style="margin-top:0"><div><h2>What is holding you back?</h2><p>Documents you marked as ready.</p></div></div>${have.length ? `<div class="holding-list">${have.map(x=>`<span class="holding-item">✓ ${esc(x)}</span>`).join("")}</div>` : `<div class="empty-state" style="padding:20px"><strong>No documents marked yet</strong>Update your document checklist to see what you have ready.</div>`}<div style="margin-top:16px"><button class="btn btn-secondary btn-small" data-page="documents">Open document checklist</button></div></section>
    </div>
    <div class="section-title"><div><h2>Next steps</h2><p>Small steps can make applications easier.</p></div></div>
    <div class="home-grid"><button class="quick-card" data-page="profile"><span class="quick-icon">◉</span><span><strong>${state.profile ? "Review your profile" : "Add your profile"}</strong><span>${state.profile ? "Keep your study details up to date." : "Add your education details to get started."}</span></span></button><button class="quick-card" data-page="scholarships"><span class="quick-icon">⌕</span><span><strong>Explore scholarships</strong><span>Check requirements on each official portal.</span></span></button><button class="quick-card" data-page="tracker"><span class="quick-icon">▤</span><span><strong>Track your progress</strong><span>Record applications and updates.</span></span></button></div>`;
}
function assistantPage() {
  const messages = chatHistory.length ? chatHistory.map(m=>`<div class="message ${m.role==="user"?"user":""}">${esc(m.text)}${m.image ? `<img class="attached-image" src="${m.image}" alt="Screenshot shared with the assistant">` : ""}</div>`).join("") : `<div class="message">Hi! I’m the ScholarFit assistant. Ask me about ScholarFit, scholarships, or a website issue.</div>`;
  return `${heading("AI ASSISTANT", "How can I help?", "Ask a question about ScholarFit or share a screenshot of a website issue.")}
    <div class="assistant-layout"><section class="panel chat-panel"><div class="chat-header"><span class="quick-icon">✳</span><div><h2>ScholarFit assistant</h2><p><span class="online-dot"></span> General and scholarship questions</p></div></div><div class="chat-messages" id="chat-messages" aria-live="polite">${messages}${chatPending ? `<div class="message">Thinking…</div>` : ""}</div>
      <form class="chat-compose" id="chat-form"><label class="upload-label" title="Share a screenshot">＋<input id="chat-image" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Attach screenshot"></label><input id="chat-input" placeholder="Ask a question…" autocomplete="off" aria-label="Ask a question"><button class="btn btn-primary btn-small" type="submit" ${chatPending ? "disabled" : ""}>${chatPending ? "Sending…" : "Send"}</button></form>
      <div class="source-note" style="margin-top:10px">The live assistant needs a server API key. Questions and screenshots are sent to the configured AI provider; they are not saved to your profile.</div>
    </section><aside class="panel chat-side"><h3>Quick questions</h3><button class="prompt-chip" data-prompt="How do I update my profile?">How do I update my profile?</button><button class="prompt-chip" data-prompt="Where can I compare scholarships?">Where can I compare scholarships?</button><button class="prompt-chip" data-prompt="How do I track an application?">How do I track an application?</button><button class="prompt-chip" data-prompt="Do I need to upload documents?">Do I need to upload documents?</button></aside></div>`;
}
function renewalPage() {
  return `${heading("RENEWAL ASSISTANT", "Plan your scholarship renewal", "Use this checklist to prepare for a renewal. Always confirm the rules on the official portal.")}
    <section class="panel"><div class="note"><span class="note-mark">i</span><span>Renewal requirements differ by scholarship. The official portal is the final source for deadlines and documents.</span></div><div class="renewal-steps">
      <article class="step-card"><span class="step-number">STEP 01</span><h3>Check renewal rules</h3><p>Open your scholarship's Official Portal and confirm the renewal period and eligibility rules.</p></article>
      <article class="step-card"><span class="step-number">STEP 02</span><h3>Gather your details</h3><p>Review your profile and checklist. Keep academic and bank details up to date.</p><button class="btn btn-secondary btn-small" style="margin-top:11px" data-page="documents">Open checklist</button></article>
      <article class="step-card"><span class="step-number">STEP 03</span><h3>Record your update</h3><p>After you submit a renewal, add it to your Application Tracker and record any updates.</p><button class="btn btn-secondary btn-small" style="margin-top:11px" data-page="tracker">Open tracker</button></article>
    </div></section>`;
}
const pages = { home: homePage, profile: profilePage, readiness: readinessPage, scholarships: scholarshipsPage, comparison: comparisonPage, tracker: trackerPage, documents: documentsPage, assistant: assistantPage, renewal: renewalPage };
function addComparison(id) {
  if (state.comparison.includes(id)) return;
  if (state.comparison.length >= 3) {
    toast("You can compare up to 3 scholarships at a time.");
    return;
  }
  state.comparison.push(id);
  saveState();
  render();
}
function addChatMessage(text, role, image) {
  chatHistory.push({ text, role, image: image || "" });
  if (chatHistory.length > 30) chatHistory = chatHistory.slice(-30);
  render();
  const list = document.getElementById("chat-messages");
  if (list) list.scrollTop = list.scrollHeight;
}
async function sendChatMessage(text, image) {
  if (chatPending) return;
  chatHistory.push({ text, role: "user", image: image || "" });
  if (chatHistory.length > 30) chatHistory = chatHistory.slice(-30);
  chatPending = true;
  render();
  const messages = chatHistory.slice(-12).map(message => ({ role: message.role, content: message.text }));
  try {
    if (location.protocol === "file:") {
      throw new Error("Start ScholarFit with `npm start` and open http://127.0.0.1:3000 to use the live assistant.");
    }
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages, image: image || undefined })
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("The assistant server returned an invalid response. Restart ScholarFit and try again.");
    }
    if (!response.ok) throw new Error(result.error || "The assistant could not answer. Please try again.");
    if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error("The assistant returned an empty answer. Please try again.");
    chatHistory.push({ text: result.reply.trim(), role: "assistant" });
  } catch (error) {
    const message = error instanceof TypeError
      ? "Could not connect to ScholarFit's assistant server. Make sure the app server is running."
      : error.message;
    chatHistory.push({ text: message, role: "assistant" });
  } finally {
    chatPending = false;
    render();
    const list = document.getElementById("chat-messages");
    if (list) list.scrollTop = list.scrollHeight;
  }
}
function bindPageEvents() {
  document.querySelectorAll("#main-content [data-page]").forEach(button => button.addEventListener("click", event => {
    const target = event.currentTarget.dataset.page;
    if (target) go(target);
  }));
  const profileFormEl = document.getElementById("profile-form");
  if (profileFormEl) {
    const level = document.getElementById("profile-level");
    const courseLabel = document.querySelector('label[for="profile-course"]');
    const branchLabel = document.querySelector('label[for="profile-branch"]');
    level.addEventListener("change", () => {
      const optional = ["SSLC", "PUC"].includes(level.value);
      courseLabel.textContent = `Course ${optional ? "(optional)" : "*"}`;
      branchLabel.textContent = `Branch ${optional ? "(optional)" : "*"}`;
      document.getElementById("profile-course").required = !optional;
      document.getElementById("profile-branch").required = !optional;
      document.getElementById("profile-course").placeholder = optional ? "Optional for SSLC and PUC" : "Your course";
      document.getElementById("profile-branch").placeholder = optional ? "Optional for SSLC and PUC" : "Your branch or stream";
    });
    profileFormEl.addEventListener("submit", event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(profileFormEl).entries());
      const old = state.profile || {};
      data.studentId = old.studentId || `SF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      state.profile = data;
      saveState();
      render();
      toast("Profile saved on this device.");
    });
  }
  const edit = document.getElementById("edit-profile");
  if (edit) edit.addEventListener("click", () => { state.profile.editing = true; render(); });
  const cancelProfileEdit = document.getElementById("cancel-profile-edit");
  if (cancelProfileEdit) cancelProfileEdit.addEventListener("click", () => {
    if (state.profile && state.profile.name) {
      delete state.profile.editing;
      render();
    } else {
      go("home");
    }
  });
  const search = document.getElementById("scholar-search");
  if (search) {
    const update = () => {
      const items = filteredScholarships(search.value, document.getElementById("filter-level").value, document.getElementById("filter-education").value);
      document.getElementById("scholarship-results").innerHTML = items.length ? items.map(scholarshipCard).join("") : `<div class="panel empty-state"><strong>No matches found</strong>Try another search or filter.</div>`;
    };
    search.addEventListener("input", update);
    document.getElementById("filter-level").addEventListener("change", update);
    document.getElementById("filter-education").addEventListener("change", update);
  }
  const compareSearch = document.getElementById("comparison-search");
  if (compareSearch) {
    const suggestions = document.getElementById("comparison-suggestions");
    compareSearch.addEventListener("input", () => {
      const matches = filteredScholarships(compareSearch.value).filter(s=>!state.comparison.includes(s.id)).slice(0,5);
      suggestions.innerHTML = compareSearch.value.trim() ? `<div class="suggestions">${matches.length ? matches.map(s=>`<button class="suggestion" data-add-compare="${s.id}">${esc(s.name)} <span class="stat-foot">· ${esc(s.education)}</span></button>`).join("") : `<div class="suggestion">No matching scholarships</div>`}</div>` : "";
      suggestions.querySelectorAll("[data-add-compare]").forEach(btn=>btn.addEventListener("click",()=>addComparison(btn.dataset.addCompare)));
    });
  }
  document.querySelectorAll("[data-remove-compare]").forEach(btn=>btn.addEventListener("click",()=>{state.comparison=state.comparison.filter(id=>id!==btn.dataset.removeCompare);saveState();render();}));
  const seeAll = document.getElementById("see-all-scholarships");
  if (seeAll) seeAll.addEventListener("click",()=>go("scholarships"));
  const trackerForm = document.getElementById("tracker-form");
  if (trackerForm) {
    const choose = document.getElementById("tracker-scholarship");
    choose.addEventListener("change",()=>{document.getElementById("other-scholarship-field").hidden = choose.value !== "other";});
    trackerForm.addEventListener("submit",event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(trackerForm).entries());
      const scholarship=scholarships.find(s=>s.id===data.scholarship);
      const name=data.scholarship==="other" ? data.otherScholarship.trim() : scholarship && scholarship.name;
      if(!name){toast("Please enter a scholarship name.");return;}
      state.applications.unshift({name,status:data.status,date:data.date,portal:scholarship ? scholarship.portal : ""});
      saveState();render();toast("Application added to your tracker.");
    });
  }
  document.querySelectorAll("[data-status-index]").forEach(select=>select.addEventListener("change",()=>{state.applications[Number(select.dataset.statusIndex)].status=select.value;saveState();toast("Application status updated.");}));
  document.querySelectorAll("[data-delete-application]").forEach(button=>button.addEventListener("click",()=>{state.applications.splice(Number(button.dataset.deleteApplication),1);saveState();render();toast("Application removed.");}));
  document.querySelectorAll("[data-doc-index]").forEach(button=>button.addEventListener("click",()=>{
    const index=button.dataset.docIndex;
    const current=state.documents[index] || "Not Answered";
    const next=current==="Not Answered" ? "Have It" : current==="Have It" ? "Do Not Have It" : "Not Answered";
    state.documents[index]=next;saveState();render();
  }));
  const chatForm=document.getElementById("chat-form");
  if(chatForm) {
    chatForm.addEventListener("submit",event=>{
      event.preventDefault();
      if(chatPending) return;
      const text=document.getElementById("chat-input").value.trim();
      const file=document.getElementById("chat-image").files[0];
      if(!text && !file)return;
      if(file) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          toast("Please attach a PNG, JPEG, or WebP screenshot.");
          return;
        }
        if (file.size > 4 * 1024 * 1024) {
          toast("Screenshots must be 4 MB or smaller.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => sendChatMessage(text || "Please explain this screenshot and suggest steps to resolve the issue.", String(reader.result));
        reader.onerror = () => toast("Could not read that image. Please try another file.");
        reader.readAsDataURL(file);
      } else {
        sendChatMessage(text);
      }
    });
    document.querySelectorAll("[data-prompt]").forEach(button=>button.addEventListener("click",()=>{
      sendChatMessage(button.dataset.prompt);
    }));
  }
}
document.addEventListener("click",event=>{
  const pageButton=event.target.closest("[data-page]");
  if(pageButton && !pageButton.closest("#main-content")) go(pageButton.dataset.page);
});
document.querySelector(".brand").addEventListener("click",event=>{event.preventDefault();go("home");});
document.getElementById("header-profile").addEventListener("click",()=>go("profile"));
document.getElementById("more-button").addEventListener("click",event=>{
  const menu=document.getElementById("more-menu");
  const open=menu.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded",String(open));
});
document.getElementById("mobile-menu-button").addEventListener("click",()=>document.querySelector(".main-nav").classList.toggle("mobile-open"));
document.getElementById("floating-ai").addEventListener("click",()=>go("assistant"));
document.addEventListener("click",event=>{
  if(!event.target.closest(".more-wrap")) {
    document.getElementById("more-menu").classList.remove("open");
    document.getElementById("more-button").setAttribute("aria-expanded","false");
  }
});
function render() {
  const page=pages[state.page] || homePage;
  document.getElementById("main-content").innerHTML=page();
  document.querySelectorAll(".nav-link[data-page]").forEach(button=>button.classList.toggle("active",button.dataset.page===state.page));
  document.getElementById("header-profile").textContent=state.profile && state.profile.name ? state.profile.name.charAt(0).toUpperCase() : "S";
  bindPageEvents();
}
render();
