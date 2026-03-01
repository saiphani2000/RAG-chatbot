"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { orgId, plan } = useOrg();
  const [orgName, setOrgName] = useState("");
  const [slackWebhook, setSlackWebhook] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [answerMode, setAnswerMode] = useState<"strict" | "flexible">("flexible");
  const [allowedOrigins, setAllowedOrigins] = useState("");
  const [retentionDays, setRetentionDays] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const onSaveError = (e: unknown) => {
    const msg = e instanceof Error ? e.message : "Failed to save";
    try {
      const j = JSON.parse(msg);
      setSaveError(typeof j?.detail === "string" ? j.detail : msg);
    } catch {
      setSaveError(msg);
    }
  };

  useEffect(() => {
    if (!orgId) return;
    api<{ name: string }>(`/organizations/${orgId}`).then((r) => setOrgName(r.name)).catch(console.error);
  }, [orgId]);

  useEffect(() => {
    if (!orgId) return;
    api<{ id: string; type: string; config: Record<string, unknown> }[]>(`/organizations/${orgId}/integrations`)
      .then((list) => {
        const owner = list.find((i) => i.type === "owner_notification");
        const smtp = list.find((i) => i.type === "smtp");
        const slack = list.find((i) => i.type === "slack");
        const webhook = list.find((i) => i.type === "webhook");
        const orgSettings = list.find((i) => i.type === "org_settings");
        const email = (owner?.config?.email as string) || (smtp?.config?.to_email as string) || "";
        const webh = (slack?.config?.webhook_url as string) || "";
        const whUrl = (webhook?.config?.url as string) || "";
        const origins = (orgSettings?.config?.allowed_origins as string[]) || [];
        setOwnerEmail(email || "");
        setSlackWebhook(webh || "");
        setWebhookUrl(whUrl || "");
        setAnswerMode(((orgSettings?.config?.answer_mode as string) || "flexible") as "strict" | "flexible");
        setAllowedOrigins(Array.isArray(origins) ? origins.join(", ") : "");
        setRetentionDays(String(orgSettings?.config?.conversation_retention_days ?? ""));
      })
      .catch(console.error);
  }, [orgId]);

  const saveOrg = () => {
    if (!orgId) return;
    setSaveError(null);
    setSaveSuccess(null);
    setSavingSection("org");
    api(`/organizations/${orgId}`, {
      method: "PATCH",
      body: JSON.stringify({ name: orgName }),
    })
      .then(() => { setSaveError(null); setSaveSuccess("Organization name saved"); setSavingSection(null); setTimeout(() => setSaveSuccess(null), 3000); })
      .catch((e) => { onSaveError(e); setSavingSection(null); });
  };

  const saveSlack = () => {
    if (!orgId || !slackWebhook.trim()) return;
    setSaveError(null);
    setSaveSuccess(null);
    setSavingSection("slack");
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "slack", config: { webhook_url: slackWebhook } }),
    })
      .then(() => { setSaveError(null); setSaveSuccess("Slack webhook saved"); setSavingSection(null); setTimeout(() => setSaveSuccess(null), 3000); })
      .catch((e) => { onSaveError(e); setSavingSection(null); });
  };

  const saveOwnerEmail = () => {
    if (!orgId) return;
    setSaveError(null);
    setSaveSuccess(null);
    setSavingSection("owner");
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "owner_notification", config: { email: ownerEmail.trim() } }),
    })
      .then(() => { setSaveError(null); setSaveSuccess("Owner email saved"); setSavingSection(null); setTimeout(() => setSaveSuccess(null), 3000); })
      .catch((e) => { onSaveError(e); setSavingSection(null); });
  };

  const saveWebhook = () => {
    if (!orgId) return;
    setSaveError(null);
    setSaveSuccess(null);
    setSavingSection("webhook");
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "webhook", config: { url: webhookUrl.trim() } }),
    })
      .then(() => { setSaveError(null); setSaveSuccess("Webhook URL saved"); setSavingSection(null); setTimeout(() => setSaveSuccess(null), 3000); })
      .catch((e) => { onSaveError(e); setSavingSection(null); });
  };

  const saveOrgSettings = () => {
    if (!orgId) return;
    setSaveError(null);
    setSaveSuccess(null);
    setSavingSection("org_settings");
    const origins = allowedOrigins.split(",").map((o) => o.trim()).filter(Boolean);
    const retention = retentionDays.trim() ? parseInt(retentionDays, 10) : 0;
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({
        org_id: orgId,
        type: "org_settings",
        config: { answer_mode: answerMode, allowed_origins: origins, conversation_retention_days: isNaN(retention) ? 0 : retention },
      }),
    })
      .then(() => { setSaveError(null); setSaveSuccess("Settings saved"); setSavingSection(null); setTimeout(() => setSaveSuccess(null), 3000); })
      .catch((e) => { onSaveError(e); setSavingSection(null); });
  };

  if (!orgId) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      {saveError && (
        <div className="mb-6 p-4 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-sm">
          {saveError}
        </div>
      )}
      {saveSuccess && (
        <div className="mb-6 p-4 rounded-lg bg-emerald-950/50 border border-emerald-800 text-emerald-200 text-sm">
          {saveSuccess}
        </div>
      )}
      <div className="space-y-6 max-w-xl">
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Organization name</label>
          <div className="flex gap-2">
            <input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
            <button onClick={saveOrg} disabled={savingSection === "org"} className="px-4 py-2 rounded bg-violet-600 disabled:opacity-60 disabled:cursor-not-allowed">
              {savingSection === "org" ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Slack webhook URL (for escalation notifications)</label>
          <div className="flex gap-2">
            <input
              value={slackWebhook}
              onChange={(e) => setSlackWebhook(e.target.value)}
              placeholder="https://hooks.slack.com/..."
              className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
            <button onClick={saveSlack} disabled={savingSection === "slack"} className="px-4 py-2 rounded bg-violet-600 disabled:opacity-60 disabled:cursor-not-allowed">
              {savingSection === "slack" ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Webhook URL (for Zapier, Zendesk, etc.)</label>
          <p className="text-zinc-500 text-xs mb-2">We POST a JSON payload to this URL when an escalation is created. Event: <code className="text-zinc-400">escalation.created</code></p>
          <div className="flex gap-2">
            <input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hooks.zapier.com/..."
              className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
            <button onClick={saveWebhook} disabled={savingSection === "webhook"} className="px-4 py-2 rounded bg-violet-600 disabled:opacity-60 disabled:cursor-not-allowed">
              {savingSection === "webhook" ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Answer mode</label>
          <p className="text-zinc-500 text-xs mb-2">Strict: only answer when a source is cited; otherwise escalate. Flexible: allow general help but label answers without citations.</p>
          <div className="flex gap-4 mb-2">
            <label className="flex items-center gap-2">
              <input type="radio" checked={answerMode === "flexible"} onChange={() => setAnswerMode("flexible")} className="rounded" />
              Flexible
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={answerMode === "strict"} onChange={() => setAnswerMode("strict")} className="rounded" />
              Strict
            </label>
          </div>
          <label className="block text-sm text-zinc-400 mt-3 mb-1">Allowed domains (widget)</label>
          <p className="text-zinc-500 text-xs mb-2">Comma-separated origins (e.g. https://yourdomain.com). Leave empty to allow all.</p>
          <input
            value={allowedOrigins}
            onChange={(e) => setAllowedOrigins(e.target.value)}
            placeholder="https://yourdomain.com"
            className="w-full px-4 py-2 rounded bg-zinc-800 border border-zinc-700 mb-2"
          />
          <label className="block text-sm text-zinc-400 mb-1">Conversation retention (days)</label>
          <p className="text-zinc-500 text-xs mb-2">Delete conversations older than N days. 0 = keep forever.</p>
          <input
            type="number"
            min={0}
            value={retentionDays}
            onChange={(e) => setRetentionDays(e.target.value)}
            placeholder="0"
            className="w-full px-4 py-2 rounded bg-zinc-800 border border-zinc-700 mb-2"
          />
          <button onClick={saveOrgSettings} disabled={savingSection === "org_settings"} className="px-4 py-2 rounded bg-violet-600 disabled:opacity-60 disabled:cursor-not-allowed">
            {savingSection === "org_settings" ? "Saving…" : "Save"}
          </button>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Owner email (for escalation notifications)</label>
          <p className="text-zinc-500 text-xs mb-2">You will receive an email when a visitor clicks &quot;Talk to a human&quot;. Set SMTP env vars on the API for email to work.</p>
          <div className="flex gap-2">
            <input
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@yourcompany.com"
              className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
            <button onClick={saveOwnerEmail} disabled={savingSection === "owner"} className="px-4 py-2 rounded bg-violet-600 disabled:opacity-60 disabled:cursor-not-allowed">
              {savingSection === "owner" ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Customer analytics (share with stakeholders)</label>
          <p className="text-zinc-500 text-xs mb-2">A lightweight stats page your customers or internal teams can view. Share this link or embed in an iframe.</p>
          {plan === "none" ? (
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 text-sm">
              <Link href="/dashboard/billing" className="text-violet-400 hover:text-violet-300 underline">Subscribe to Starter</Link> or start a Pro trial to view your analytics link and embed code.
            </div>
          ) : (
            <pre className="p-4 rounded bg-zinc-900 border border-zinc-800 text-sm overflow-x-auto mb-4">
{`${typeof window !== "undefined" ? window.location.origin : ""}/analytics/${orgId}?days=7`}
            </pre>
          )}
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Embed on your website</label>
          <p className="text-zinc-500 text-sm mb-2">
            Paste this before <code className="text-zinc-400">&lt;/body&gt;</code> on any page. The iframe starts at button height and expands automatically as the chat opens — no blank space.
          </p>
          {plan === "none" ? (
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 text-sm">
              <Link href="/dashboard/billing" className="text-violet-400 hover:text-violet-300 underline">Subscribe to Starter</Link> or start a Pro trial to view the embed code.
            </div>
          ) : (
            <>
              <pre className="p-4 rounded bg-zinc-900 border border-zinc-800 text-sm overflow-x-auto whitespace-pre-wrap break-all">
{`<iframe
  id="supportcopilot-widget"
  src="${typeof window !== "undefined" ? window.location.origin : ""}/widget/${orgId}"
  title="Virtual Assistant"
  style="position:fixed;bottom:24px;right:24px;width:420px;height:72px;border:none;border-radius:16px;z-index:999999;overflow:hidden;transition:height 0.3s ease,box-shadow 0.3s ease;"
></iframe>
<script>
(function(){
  var iframe = document.getElementById('supportcopilot-widget');
  window.addEventListener('message', function(e) {
    if (!e.data || e.data.type !== 'supportcopilot-resize' || !iframe) return;
    var h = Math.min(e.data.height, 700);
    iframe.style.height = h + 'px';
    iframe.style.boxShadow = h > 80 ? '0 8px 32px rgba(0,0,0,0.18)' : 'none';
  });
})();
</script>`}
              </pre>
              <p className="text-zinc-500 text-xs mt-2">See <strong>IMPLEMENT_WIDGET_ON_WEBSITE.md</strong> in the project root for full instructions.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
