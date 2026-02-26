# SupportCopilot — Features & Capabilities for Business Owners

**SupportCopilot** is an AI-powered support chatbot that helps your business answer customer questions 24/7 using your own content, and hands off to a human when needed.

---

## What SupportCopilot Does

SupportCopilot gives your website a **Virtual Assistant** that:

1. **Answers questions** from your knowledge base (documents, website content, FAQs) using AI  
2. **Cites sources** so visitors see where answers come from  
3. **Escalates to a human** when the visitor asks to talk to someone or when the AI cannot answer  
4. **Lets you reply directly** to visitors from your dashboard so you can handle complex issues yourself  

---

## Key Features

### 1. **Knowledge Base — Train the AI on Your Content**

You control what the chatbot knows. Add content in several ways:

| Source Type | What You Add | Best For |
|-------------|--------------|----------|
| **Documents** | PDF, DOCX, TXT, MD, HTML, CSV | Product guides, manuals, policies |
| **Website** | Any URL | Existing site, blog, docs |
| **FAQ** | Q&A pairs | Common questions, pricing, shipping |

- Supports multiple sources per organization  
- Content is chunked and indexed for fast retrieval  
- Knowledge base is stored in the cloud (ChromaDB Cloud) and survives redeploys  
- You can update or remove sources anytime  

### 2. **AI Chat with RAG (Retrieval-Augmented Generation)**

- Answers are based on **your content**, not generic knowledge  
- Citations: the assistant shows which document or page it used  
- Follow-up questions: the assistant uses recent context  
- Prompt-injection protection to reduce misuse  

### 3. **Embeddable Chat Widget**

Add the Virtual Assistant to your website in minutes:

- **Floating button** — Compact button in the corner that opens a chat panel  
- **Inline embed** — Chat embedded in a specific section (e.g. Support page)  
- **Custom trigger** — Use your own button to open the chat  

- Works on any website (HTML, WordPress, React, etc.)  
- Responsive and mobile-friendly  
- Scrollable chat history  

### 4. **Talk to Human / Escalation**

When visitors need a person:

- **One click** — “Talk to a human” opens an optional contact form (email, phone)  
- **You’re notified immediately** — Slack and/or email with:  
  - Reason for escalation  
  - Conversation summary  
  - Visitor contact (if provided)  
  - Link to the full conversation  

- **Human-only mode** — Once escalated, the AI stops replying; only you and the visitor chat  

### 5. **Reply to Visitors from the Dashboard**

- **View full conversations** — See the whole thread in your dashboard  
- **Reply in-chat** — Write a message; it appears in the visitor’s chat  
- Visitors see your reply within seconds (via automatic polling)  
- Full context (question, prior messages) in one place  

### 6. **Owner Notifications**

- **Slack** — Rich alerts with reason, contact info, and conversation preview  
- **Email** — Escalation emails to you when someone asks to talk to a human  
- **Dashboard** — “New” badge on recent escalations  
- **Per-org settings** — Each organization can set its own owner email and Slack webhook  

### 7. **Multi-Tenant / Multi-Organization**

- Each business (organization) has its own:  
  - Knowledge base  
  - Conversations  
  - Escalations  
  - Settings  
- Ideal for agencies or SaaS platforms serving multiple clients  

### 8. **Dashboard & Analytics**

| Section | Purpose |
|---------|---------|
| **Overview** | Conversation counts, escalations, trends |
| **Sources** | Add, manage, and remove knowledge sources |
| **Conversations** | Browse all chats and reply to visitors |
| **Escalations** | Open and closed escalations, contact info, “New” badge |
| **Settings** | Organization name, Slack webhook, owner email, embed widget code |
| **Evals** | Test and score the chatbot’s answers (optional) |

### 9. **Security & Reliability**

- Org-scoped data — each business sees only its own data  
- Rate limiting to reduce abuse  
- CORS configured for production domains  
- Cloud knowledge base (ChromaDB Cloud) keeps your index across deployments  

---

## How SupportCopilot Helps Your Business

### For Small Businesses

- **24/7 availability** — Answer common questions outside business hours  
- **Lower support load** — Simple questions handled by the AI  
- **Faster replies** — Instant answers for FAQs, pricing, and basic requests  
- **Scalability** — Handle more visitors without hiring more support staff  

### For Medium & Larger Businesses

- **Consistent answers** — Everyone gets the same information from your docs  
- **Reduced response time** — AI answers in seconds  
- **Clear handoff** — Escalations include context and contact info  
- **One place to manage** — Dashboard for conversations, escalations, and settings  

### For Agencies & SaaS

- **Multi-tenant** — One product, many client organizations  
- **White-label ready** — Embed the widget on any client site  
- **Per-org configuration** — Each client has its own knowledge base and notifications  

### For E‑commerce & Portfolios

- **Product and shipping FAQs** — “Where is my order?”, “How do returns work?”  
- **Portfolio FAQ** — “Tell me about your projects and experience”  
- **Lead capture** — Optional email/phone when visitors escalate  

---

## Typical Use Cases

1. **Product support** — Product docs, manuals, troubleshooting  
2. **Customer service** — Policies, shipping, returns, contact options  
3. **Internal help** — HR, IT, or process FAQs  
4. **Lead qualification** — Answer pre-sales questions and capture contacts on escalation  
5. **Portfolio / professional sites** — Explain your work and expertise  
6. **Documentation sites** — Answer questions from technical docs  

---

## Getting Started (For Business Owners)

1. **Sign up** — Create an account and organization  
2. **Add sources** — Upload documents, add website URLs, or create FAQ entries  
3. **Wait for indexing** — Sources move from “processing” to “ready”  
4. **Configure notifications** — Set owner email and Slack webhook in Settings  
5. **Embed the widget** — Copy the snippet from Settings and paste it on your site  
6. **Test** — Ask questions in the widget and verify escalations  
7. **Monitor** — Use the dashboard to reply to visitors and review escalations  

---

## Support & Integration

- **Slack** — Escalation alerts and links to conversations  
- **Email** — Escalation notifications to your inbox (SMTP)  
- **Embeddable widget** — Works on most websites with a simple iframe snippet  
- **API** — REST API for custom integrations  

---

## Summary

SupportCopilot gives you an AI assistant that:

- Answers from your content  
- Cites sources  
- Escalates to you when needed  
- Lets you reply directly in the chat  
- Notifies you by Slack and email  
- Runs 24/7 and grows with your traffic  

You keep control: your content, your notifications, and your replies. The AI handles the repetitive questions; you handle the ones that need a human touch.
