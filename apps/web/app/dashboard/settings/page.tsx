"use client";

import { useEffect, useState } from "react";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const { orgId } = useOrg();
  const [orgName, setOrgName] = useState("");
  const [slackWebhook, setSlackWebhook] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");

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
        const email = (owner?.config?.email as string) || (smtp?.config?.to_email as string) || "";
        const webh = (slack?.config?.webhook_url as string) || "";
        const whUrl = (webhook?.config?.url as string) || "";
        setOwnerEmail(email || "");
        setSlackWebhook(webh || "");
        setWebhookUrl(whUrl || "");
      })
      .catch(console.error);
  }, [orgId]);

  const saveOrg = () => {
    if (!orgId) return;
    api(`/organizations/${orgId}`, {
      method: "PATCH",
      body: JSON.stringify({ name: orgName }),
    }).then(() => {}).catch(console.error);
  };

  const saveSlack = () => {
    if (!orgId || !slackWebhook.trim()) return;
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "slack", config: { webhook_url: slackWebhook } }),
    }).then(() => {}).catch(console.error);
  };

  const saveOwnerEmail = () => {
    if (!orgId) return;
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "owner_notification", config: { email: ownerEmail.trim() } }),
    }).then(() => {}).catch(console.error);
  };

  const saveWebhook = () => {
    if (!orgId) return;
    api("/organizations/integrations", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, type: "webhook", config: { url: webhookUrl.trim() } }),
    }).then(() => {}).catch(console.error);
  };

  if (!orgId) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <div className="space-y-6 max-w-xl">
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Organization name</label>
          <div className="flex gap-2">
            <input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
            <button onClick={saveOrg} className="px-4 py-2 rounded bg-violet-600">Save</button>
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
            <button onClick={saveSlack} className="px-4 py-2 rounded bg-violet-600">Save</button>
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
            <button onClick={saveWebhook} className="px-4 py-2 rounded bg-violet-600">Save</button>
          </div>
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
            <button onClick={saveOwnerEmail} className="px-4 py-2 rounded bg-violet-600">Save</button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Customer analytics (share with stakeholders)</label>
          <p className="text-zinc-500 text-xs mb-2">A lightweight stats page your customers or internal teams can view. Share this link or embed in an iframe.</p>
          <pre className="p-4 rounded bg-zinc-900 border border-zinc-800 text-sm overflow-x-auto mb-4">
{`${typeof window !== "undefined" ? window.location.origin : ""}/analytics/${orgId}?days=7`}
          </pre>
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Embed on your website</label>
          <p className="text-zinc-500 text-sm mb-2">
            Paste this before <code className="text-zinc-400">&lt;/body&gt;</code> on any page. The iframe starts at button height and expands automatically as the chat opens — no blank space.
          </p>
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
        </div>
      </div>
    </div>
  );
}
