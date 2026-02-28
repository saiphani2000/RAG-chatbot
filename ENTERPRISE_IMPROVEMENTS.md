# Enterprise & Architect Review Improvements

Summary of improvements implemented from the AI Application Architect review.

---

## 1. Reliability & Trust

- **Confidence gating:** When retrieval score is weak (best L2 distance > 1.2), the bot responds with "I might be missing that in our knowledge base. Would you like me to connect you with our team?" and does not guess.
- **Answer modes (Settings):** Strict (answer only when cited; else escalate) and Flexible (allow general help; label answers without citations).
- **Citations UX (widget):** Each citation shows the quoted snippet and an "Open source" link.

## 2. Ingestion Quality

- **De-dup & boilerplate removal:** Website ingestion strips cookie/consent/GDPR banner elements and de-duplicates repeated text blocks.

## 3. Escalation

- **Intent-based escalation:** Refund, cancel, legal, privacy, "speak to human", complaint, dispute trigger auto-escalation with a short reason.

## 4. Analytics (ROI)

- **Deflection rate**, **Top unanswered questions**, **Leads captured**, **Cost estimate (hours saved)** in dashboard and API.

## 5. Security & Compliance

- **Domain allowlist:** Settings → Allowed domains; chat API checks Origin/Referer when set.
- **Data retention:** Settings → Conversation retention (days); old conversations deleted on API startup.
- **PII redaction:** Credit card and SSN patterns redacted before storing user messages.

## 6. Evals

- **GET /evals/trend:** Accuracy trend (runs with avg scores).
- **GET /evals/runs/{id}:** Adds failing_count, top_failing.
- **POST /evals/add-to-faq:** Add failed eval question to FAQ source (fix suggestion workflow).

---

## Org settings (Integration type `org_settings`)

- `answer_mode`: "strict" | "flexible"
- `allowed_origins`: list of origins for widget
- `conversation_retention_days`: 0 = keep forever

Saved from Dashboard → Settings (Answer mode, Allowed domains, Conversation retention).
