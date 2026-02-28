"use client";

import { useEffect, useRef, useState } from "react";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const ACCEPTED = ".pdf,.docx,.txt,.md,.rst,.csv,.html,.htm";

type DocEntry = { id: string; title: string; url?: string; chunk_count: number; created_at: string };
type Source = {
  id: string;
  name: string;
  type: "website" | "faq" | "file";
  status: "pending" | "processing" | "ready" | "failed";
  status_message?: string;
  url?: string;
  faq_count?: number;
  filename?: string;
  file_ext?: string;
  doc_count: number;
  chunk_count: number;
  documents: DocEntry[];
  created_at: string;
  updated_at: string;
};

const FILE_ICON: Record<string, string> = {
  ".pdf": "📄", ".docx": "📝", ".txt": "📃", ".md": "📋",
  ".rst": "📋", ".csv": "📊", ".html": "🌐", ".htm": "🌐",
};

const STATUS_STYLES: Record<string, string> = {
  ready: "bg-emerald-900/40 text-emerald-400 border border-emerald-800",
  processing: "bg-yellow-900/40 text-yellow-400 border border-yellow-800",
  pending: "bg-zinc-800 text-zinc-400 border border-zinc-700",
  failed: "bg-red-900/40 text-red-400 border border-red-800",
};

const STATUS_DOT: Record<string, string> = {
  ready: "bg-emerald-400",
  processing: "bg-yellow-400 animate-pulse",
  pending: "bg-zinc-400 animate-pulse",
  failed: "bg-red-400",
};

function SourceTypeIcon({ type, fileExt }: { type: string; fileExt?: string }) {
  if (type === "website") {
    return (
      <svg className="w-5 h-5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
      </svg>
    );
  }
  if (type === "file") {
    return <span className="text-xl leading-none">{FILE_ICON[fileExt || ""] || "📄"}</span>;
  }
  return (
    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function SourceCard({ source, onDelete }: { source: Source; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Delete source "${source.name}"? This will remove all indexed content.`)) return;
    setDeleting(true);
    onDelete(source.id);
  };

  return (
    <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden transition-all">
      {/* Header row */}
      <div className="flex items-center gap-4 p-4">
        {/* Icon */}
        <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0">
          <SourceTypeIcon type={source.type} fileExt={source.file_ext} />
        </div>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-white truncate">{source.name}</span>
            <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
              source.type === "website" ? "bg-violet-900/40 text-violet-400 border border-violet-800"
              : source.type === "file" ? "bg-orange-900/40 text-orange-400 border border-orange-800"
              : "bg-blue-900/40 text-blue-400 border border-blue-800"
            }`}>
              {source.type === "file" ? (source.file_ext?.replace(".", "") || "file") : source.type}
            </span>
          </div>

          {/* URL, FAQ count, or filename */}
          {source.url && (
            <a href={source.url} target="_blank" rel="noreferrer"
              className="text-xs text-zinc-400 hover:text-violet-400 truncate block mt-0.5 max-w-xs">
              {source.url}
            </a>
          )}
          {source.type === "faq" && source.faq_count != null && (
            <span className="text-xs text-zinc-400 mt-0.5 block">{source.faq_count} FAQ {source.faq_count === 1 ? "item" : "items"}</span>
          )}
          {source.type === "file" && source.filename && (
            <span className="text-xs text-zinc-400 mt-0.5 block truncate max-w-xs">{source.filename}</span>
          )}
        </div>

        {/* Stats */}
        <div className="hidden sm:flex items-center gap-6 text-center flex-shrink-0">
          <div>
            <p className="text-lg font-bold text-white">{source.doc_count}</p>
            <p className="text-xs text-zinc-500">docs</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">{source.chunk_count}</p>
            <p className="text-xs text-zinc-500">chunks</p>
          </div>
        </div>

        {/* Status badge */}
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium flex-shrink-0 ${STATUS_STYLES[source.status] || STATUS_STYLES.pending}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[source.status] || STATUS_DOT.pending}`} />
          {source.status}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {source.doc_count > 0 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
              title={expanded ? "Collapse" : "View documents"}
            >
              <svg className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-900/20 transition disabled:opacity-50"
            title="Delete source"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Error message */}
      {source.status === "failed" && source.status_message && (
        <div className="px-4 pb-3 text-sm text-red-400 bg-red-900/10 border-t border-red-900/30 py-2">
          {source.status_message}
        </div>
      )}

      {/* Mobile stats */}
      <div className="sm:hidden flex gap-6 px-4 pb-3 text-center">
        <div><p className="font-bold text-white">{source.doc_count}</p><p className="text-xs text-zinc-500">docs</p></div>
        <div><p className="font-bold text-white">{source.chunk_count}</p><p className="text-xs text-zinc-500">chunks</p></div>
      </div>

      {/* Expanded document list */}
      {expanded && source.documents.length > 0 && (
        <div className="border-t border-zinc-800">
          <div className="px-4 py-2 text-xs text-zinc-500 font-medium uppercase tracking-wider bg-zinc-950/50">
            Indexed Documents ({source.documents.length})
          </div>
          <div className="divide-y divide-zinc-800/60">
            {source.documents.map((doc) => (
              <div key={doc.id} className="flex items-center gap-3 px-4 py-3">
                <svg className="w-4 h-4 text-zinc-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-300 truncate">{doc.title || "Untitled"}</p>
                  {doc.url && (
                    <a href={doc.url} target="_blank" rel="noreferrer"
                      className="text-xs text-zinc-500 hover:text-violet-400 truncate block">
                      {doc.url}
                    </a>
                  )}
                </div>
                <span className="text-xs text-zinc-500 flex-shrink-0">{doc.chunk_count} chunks</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer: date */}
      <div className="px-4 py-2 border-t border-zinc-800/60 text-xs text-zinc-600">
        Added {new Date(source.created_at).toLocaleString()}
      </div>
    </div>
  );
}

export default function SourcesPage() {
  const { orgId } = useOrg();
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWebsite, setShowWebsite] = useState(false);
  const [showFAQ, setShowFAQ] = useState(false);
  const [showFile, setShowFile] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [depth, setDepth] = useState(2);
  const [adding, setAdding] = useState(false);
  const [faqItems, setFaqItems] = useState<{ question: string; answer: string }[]>([{ question: "", answer: "" }]);
  // File upload state
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, "pending" | "uploading" | "done" | "error">>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = (showLoader = false) => {
    if (!orgId) return;
    if (showLoader) setLoading(true);
    api<Source[]>(`/sources?org_id=${orgId}`)
      .then(setSources)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(true);
    const t = setInterval(() => load(false), 5000);
    return () => clearInterval(t);
  }, [orgId]);

  const addWebsite = async () => {
    if (!orgId || !url.trim()) return;
    setAdding(true);
    api<{ id: string }>("/sources/website", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, name: name || url, url: url.trim(), depth }),
    }).then(() => {
      setShowWebsite(false);
      setUrl(""); setName(""); setDepth(2);
      load(false);
    }).catch(console.error).finally(() => setAdding(false));
  };

  const addFAQ = async () => {
    if (!orgId) return;
    const items = faqItems.filter((i) => i.question.trim() || i.answer.trim());
    if (!items.length) return;
    setAdding(true);
    api<{ id: string }>("/sources/faq", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, name: name || "FAQ", items }),
    }).then(() => {
      setShowFAQ(false);
      setFaqItems([{ question: "", answer: "" }]);
      setName("");
      load(false);
    }).catch(console.error).finally(() => setAdding(false));
  };

  const deleteSource = (sourceId: string) => {
    if (!orgId) return;
    api(`/sources/${sourceId}?org_id=${orgId}`, { method: "DELETE" })
      .then(() => setSources((s) => s.filter((x) => x.id !== sourceId)))
      .catch(console.error);
  };

  const cancelAll = () => {
    setShowWebsite(false); setShowFAQ(false); setShowFile(false);
    setUrl(""); setName(""); setDepth(2);
    setFaqItems([{ question: "", answer: "" }]);
    setSelectedFiles([]); setUploadProgress({}); setUploadError(null);
  };

  const onFileDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => {
      const ext = "." + f.name.split(".").pop()?.toLowerCase();
      return ACCEPTED.split(",").includes(ext);
    });
    setSelectedFiles((prev) => [...prev, ...files]);
  };

  const uploadFiles = async () => {
    if (!orgId || selectedFiles.length === 0) return;
    setAdding(true);
    setUploadError(null);
    const statuses: Record<string, "pending" | "uploading" | "done" | "error"> = {};
    selectedFiles.forEach((f) => { statuses[f.name] = "pending"; });
    setUploadProgress({ ...statuses });

    let lastError: string | null = null;
    for (const file of selectedFiles) {
      setUploadProgress((p) => ({ ...p, [file.name]: "uploading" }));
      try {
        const form = new FormData();
        form.append("org_id", orgId);
        form.append("name", file.name);
        form.append("file", file);
        const res = await fetch(`${API_URL}/sources/upload`, { method: "POST", body: form });
        const text = await res.text();
        if (!res.ok) {
          let msg = text;
          try {
            const json = JSON.parse(text);
            if (typeof json?.detail === "string") msg = json.detail;
          } catch { /* ignore */ }
          throw new Error(msg);
        }
        setUploadProgress((p) => ({ ...p, [file.name]: "done" }));
      } catch (e) {
        lastError = e instanceof Error ? e.message : "Upload failed";
        setUploadProgress((p) => ({ ...p, [file.name]: "error" }));
      }
    }
    if (lastError) setUploadError(lastError);
    setAdding(false);
    load(false);
    setTimeout(() => {
      setShowFile(false);
      setSelectedFiles([]);
      setUploadProgress({});
      setUploadError(null);
    }, lastError ? 5000 : 1500);
  };

  if (!orgId) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-zinc-400 flex items-center gap-2">
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Loading...
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Sources</h1>
          <p className="text-zinc-400 text-sm mt-1">
            {sources.length > 0
              ? `${sources.length} source${sources.length !== 1 ? "s" : ""} · ${sources.reduce((a, s) => a + s.chunk_count, 0)} total chunks indexed`
              : "Add a source to start building your knowledge base"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { setShowWebsite(!showWebsite); setShowFAQ(false); setShowFile(false); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${showWebsite ? "bg-violet-700" : "bg-violet-600 hover:bg-violet-500"}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
            </svg>
            Website
          </button>
          <button
            onClick={() => { setShowFAQ(!showFAQ); setShowWebsite(false); setShowFile(false); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${showFAQ ? "bg-blue-700" : "bg-blue-600 hover:bg-blue-500"}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            FAQ
          </button>
          <button
            onClick={() => { setShowFile(!showFile); setShowWebsite(false); setShowFAQ(false); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${showFile ? "bg-orange-700" : "bg-orange-600 hover:bg-orange-500"}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload File
          </button>
        </div>
      </div>

      {/* Add Website form */}
      {showWebsite && (
        <div className="rounded-xl bg-zinc-900 border border-violet-800/50 p-6 mb-6">
          <h3 className="font-semibold text-violet-400 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
            </svg>
            Add Website Source
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Source name (optional)</label>
              <input
                placeholder="e.g. Company Docs"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Website URL *</label>
              <input
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addWebsite()}
                className="w-full px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Crawl depth (1 = homepage only, 2 = follow links)</label>
              <select
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
              >
                <option value={1}>1 – Homepage only</option>
                <option value={2}>2 – One level deep</option>
                <option value={3}>3 – Two levels deep</option>
              </select>
            </div>
            <p className="text-xs text-zinc-500">Note: JavaScript-rendered sites (React/Vue SPAs) can't be crawled. Use FAQ for those.</p>
            <div className="flex gap-2 pt-1">
              <button onClick={addWebsite} disabled={adding || !url.trim()} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50 transition">
                {adding ? "Adding..." : "Add & Index"}
              </button>
              <button onClick={cancelAll} className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Add FAQ form */}
      {showFAQ && (
        <div className="rounded-xl bg-zinc-900 border border-blue-800/50 p-6 mb-6">
          <h3 className="font-semibold text-blue-400 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Add FAQ Source
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Source name</label>
              <input
                placeholder="e.g. Product FAQ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-2">Question & Answer pairs</label>
              <div className="space-y-2">
                {faqItems.map((item, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="flex-1 space-y-1">
                      <input
                        placeholder={`Q${i + 1}: Question`}
                        value={item.question}
                        onChange={(e) => { const n = [...faqItems]; n[i].question = e.target.value; setFaqItems(n); }}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <textarea
                        placeholder={`A${i + 1}: Answer`}
                        value={item.answer}
                        rows={2}
                        onChange={(e) => { const n = [...faqItems]; n[i].answer = e.target.value; setFaqItems(n); }}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                      />
                    </div>
                    {faqItems.length > 1 && (
                      <button
                        onClick={() => setFaqItems(faqItems.filter((_, j) => j !== i))}
                        className="mt-1 p-1.5 text-zinc-500 hover:text-red-400 rounded transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setFaqItems([...faqItems, { question: "", answer: "" }])}
                className="mt-2 text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add another Q&A pair
              </button>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={addFAQ} disabled={adding} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium disabled:opacity-50 transition">
                {adding ? "Adding..." : "Add & Index"}
              </button>
              <button onClick={cancelAll} className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload File panel */}
      {showFile && (
        <div className="rounded-xl bg-zinc-900 border border-orange-800/50 p-6 mb-6">
          {uploadError && (
            <div className="mb-4 p-4 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-sm">
              {uploadError}
            </div>
          )}
          <h3 className="font-semibold text-orange-400 mb-1 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload Documents
          </h3>
          <p className="text-xs text-zinc-500 mb-4">Supported: PDF, DOCX, TXT, MD, CSV, HTML</p>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onFileDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              dragOver ? "border-orange-500 bg-orange-900/20" : "border-zinc-700 hover:border-orange-600 hover:bg-orange-900/10"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED}
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                setSelectedFiles((prev) => {
                  const names = new Set(prev.map((f) => f.name));
                  return [...prev, ...files.filter((f) => !names.has(f.name))];
                });
                e.target.value = "";
              }}
            />
            <svg className="w-10 h-10 text-zinc-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-zinc-400 text-sm font-medium">Drop files here or click to browse</p>
            <p className="text-zinc-600 text-xs mt-1">PDF, DOCX, TXT, MD, RST, CSV, HTML</p>
          </div>

          {/* File list */}
          {selectedFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              {selectedFiles.map((file) => {
                const ext = "." + file.name.split(".").pop()?.toLowerCase();
                const status = uploadProgress[file.name];
                return (
                  <div key={file.name} className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800 border border-zinc-700">
                    <span className="text-lg">{FILE_ICON[ext] || "📄"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-200 truncate">{file.name}</p>
                      <p className="text-xs text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    {!status && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelectedFiles((f) => f.filter((x) => x.name !== file.name)); }}
                        className="p-1 text-zinc-500 hover:text-red-400 rounded transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                    {status === "uploading" && <span className="text-xs text-orange-400 animate-pulse">Uploading…</span>}
                    {status === "done" && <span className="text-xs text-emerald-400">✓ Done</span>}
                    {status === "error" && <span className="text-xs text-red-400">✗ Failed</span>}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex gap-2 mt-4">
            <button
              onClick={uploadFiles}
              disabled={adding || selectedFiles.length === 0}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-sm font-medium disabled:opacity-50 transition"
            >
              {adding ? "Uploading..." : `Index ${selectedFiles.length > 0 ? selectedFiles.length + " " : ""}File${selectedFiles.length !== 1 ? "s" : ""}`}
            </button>
            <button onClick={cancelAll} className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm transition">Cancel</button>
          </div>
        </div>
      )}

      {/* Source list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-zinc-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-zinc-800 rounded w-48" />
                  <div className="h-3 bg-zinc-800 rounded w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-700 p-12 text-center">
          <svg className="w-12 h-12 text-zinc-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p className="text-zinc-400 font-medium mb-1">No sources yet</p>
          <p className="text-zinc-500 text-sm">Add a website or FAQ to start building your knowledge base</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sources.map((s) => (
            <SourceCard key={s.id} source={s} onDelete={deleteSource} />
          ))}
        </div>
      )}
    </div>
  );
}
