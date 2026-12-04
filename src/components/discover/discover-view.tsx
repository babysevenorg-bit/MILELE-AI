"use client";

import * as React from "react";
import { api } from "@/lib/api-client";
import { Markdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Search,
  Clock,
  Compass,
  Download,
  Heart,
  ExternalLink,
  Loader2,
  Cpu,
  Code,
  Brain,
  Eye,
  MessageSquare,
  Layers,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Copy, Check, Terminal } from "lucide-react";

type DiscoveredModel = {
  source: string;
  externalId: string;
  name: string;
  author: string | null;
  description: string | null;
  capabilities: string[];
  formats: string[];
  parameterSize: string | null;
  quantization: string | null;
  languages: string[];
  downloads: number | null;
  likes: number | null;
  license: string | null;
  lastModified: string | null;
  tags: string[];
  url: string;
};

type SearchResult = {
  items: DiscoveredModel[];
  total: number | null;
  page: number;
  limit: number;
  hasMore: boolean;
};

type ModelDetail = DiscoveredModel & {
  modelCard?: string | null;
  files?: { path: string; size?: number }[];
  pipelineTag?: string | null;
  libraryName?: string | null;
};

const SOURCES = [
  { value: "all", label: "All sources" },
  { value: "huggingface", label: "Hugging Face" },
  { value: "ollama", label: "Ollama" },
];

const CAPABILITIES = [
  { value: "chat", label: "Chat", icon: MessageSquare },
  { value: "coding", label: "Coding", icon: Code },
  { value: "reasoning", label: "Reasoning", icon: Brain },
  { value: "vision", label: "Vision", icon: Eye },
  { value: "embeddings", label: "Embeddings", icon: Layers },
];

const FORMATS = ["GGUF", "safetensors", "pytorch", "onnx"];
const PARAM_SIZES = ["1B", "3B", "7B", "8B", "13B", "14B", "32B", "70B"];
const SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "downloads", label: "Most downloads" },
  { value: "popularity", label: "Most liked" },
  { value: "recent", label: "Recently updated" },
];

export function DiscoverView() {
  const [q, setQ] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [source, setSource] = React.useState("all");
  const [capability, setCapability] = React.useState<string | null>(null);
  const [format, setFormat] = React.useState<string>("all");
  const [paramSize, setParamSize] = React.useState<string>("all");
  const [sort, setSort] = React.useState("relevance");
  const [results, setResults] = React.useState<DiscoveredModel[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [total, setTotal] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [featured, setFeatured] = React.useState<DiscoveredModel[]>([]);
  const [recent, setRecent] = React.useState<DiscoveredModel[]>([]);
  const [detail, setDetail] = React.useState<ModelDetail | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [downloads, setDownloads] = React.useState<any[]>([]);
  const [downloadingFile, setDownloadingFile] = React.useState<string | null>(null);

  const loadDownloads = React.useCallback(() => {
    api.get<any[]>("/api/v1/discover/downloads?limit=12").then(setDownloads).catch(() => {});
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 400);
    return () => clearTimeout(t);
  }, [q]);

  React.useEffect(() => {
    api.get<DiscoveredModel[]>("/api/v1/discover/featured").then(setFeatured).catch(() => {});
    api.get<DiscoveredModel[]>("/api/v1/discover/recent?limit=8").then(setRecent).catch(() => {});
    loadDownloads();
  }, [loadDownloads]);

  // One-click download for a specific file (HF) — records + triggers browser download.
  async function handleDownload(m: DiscoveredModel, fileName: string, fileSize?: number) {
    setDownloadingFile(fileName);
    try {
      const res = await api.post<{ downloadId: string; downloadUrl: string | null }>(
        "/api/v1/discover/download",
        { source: m.source, externalId: m.externalId, fileName, fileSize }
      );
      if (res.downloadUrl) {
        // Trigger the browser download from HF's CDN directly.
        const a = document.createElement("a");
        a.href = res.downloadUrl;
        a.download = fileName;
        a.target = "_blank";
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success(`Downloading ${fileName}…`);
      }
      loadDownloads();
    } catch (e) {
      toast.error("Could not start download.");
    } finally {
      setDownloadingFile(null);
    }
  }

  // Pick the best single-file download for an HF model (prefer GGUF, largest).
  function bestDownloadFile(d: ModelDetail): { path: string; size?: number } | null {
    const files = d.files || [];
    const gguf = files.filter((f) => f.path.toLowerCase().endsWith(".gguf"));
    if (gguf.length) {
      return gguf.reduce((a, b) => ((b.size || 0) > (a.size || 0) ? b : a));
    }
    return null;
  }

  // Copy an Ollama pull command for a tag.
  async function copyPull(tag: string) {
    const cmd = tag.includes(":") ? `ollama pull ${tag}` : `ollama pull ${tag}`;
    try {
      await navigator.clipboard.writeText(cmd);
      toast.success(`Copied: ${cmd}`);
    } catch {
      toast.error("Could not copy.");
    }
  }

  React.useEffect(() => {
    setPage(1);
    setLoading(true);
    api
      .get<SearchResult>(
        `/api/v1/discover/models?${buildQuery({
          q: debouncedQ,
          source,
          capability,
          format,
          paramSize,
          sort,
          page: 1,
        })}`
      )
      .then((r) => {
        setResults(r.items);
        setHasMore(r.hasMore);
        setTotal(r.total);
      })
      .catch(() => {
        setResults([]);
        setHasMore(false);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [debouncedQ, source, capability, format, paramSize, sort]);

  async function loadMore() {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    const next = page + 1;
    try {
      const r = await api.get<SearchResult>(
        `/api/v1/discover/models?${buildQuery({
          q: debouncedQ,
          source,
          capability,
          format,
          paramSize,
          sort,
          page: next,
        })}`
      );
      setResults((prev) => [...prev, ...r.items]);
      setPage(next);
      setHasMore(r.hasMore);
    } catch {
      /* ignore */
    } finally {
      setLoadingMore(false);
    }
  }

  async function openDetail(m: DiscoveredModel) {
    setDetailLoading(true);
    setDetail(null);
    try {
      const d = await api.get<ModelDetail | null>(
        `/api/v1/discover/models/${m.source}/${m.externalId}`
      );
      setDetail(d || ({ ...m } as ModelDetail));
    } catch {
      setDetail({ ...m } as ModelDetail);
    } finally {
      setDetailLoading(false);
    }
  }

  const isSearching = Boolean(debouncedQ) || Boolean(capability) || format !== "all" || paramSize !== "all";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Compass className="h-6 w-6 text-brand-violet" /> Discover Models
        </h1>
        <p className="text-muted-foreground">
          Search Hugging Face and Ollama from one place. Live results — never hardcoded.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search models across Hugging Face and Ollama…"
          className="pl-10 h-12 text-base"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SOURCES.map((s) => (
            <FilterChip key={s.value} active={source === s.value} onClick={() => setSource(s.value)}>
              {s.label}
            </FilterChip>
          ))}
          <div className="mx-1 h-4 w-px bg-border hidden sm:block" />
          {CAPABILITIES.map((c) => {
            const Icon = c.icon;
            return (
              <FilterChip
                key={c.value}
                active={capability === c.value}
                onClick={() => setCapability(capability === c.value ? null : c.value)}
              >
                <Icon className="h-3 w-3" /> {c.label}
              </FilterChip>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={format} onValueChange={setFormat}>
            <SelectTrigger className="h-8 w-auto text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All formats</SelectItem>
              {FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={paramSize} onValueChange={setParamSize}>
            <SelectTrigger className="h-8 w-auto text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sizes</SelectItem>
              {PARAM_SIZES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="h-8 w-auto text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {(capability || format !== "all" || paramSize !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setCapability(null);
                setFormat("all");
                setParamSize("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {!isSearching && featured.length > 0 && (
        <section>
          <SectionLabel icon={<Star className="h-3.5 w-3.5" />}>Featured & recommended</SectionLabel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((m) => (
              <ModelCard key={`${m.source}-${m.externalId}`} model={m} onOpen={openDetail} featured />
            ))}
          </div>
        </section>
      )}

      {!isSearching && recent.length > 0 && (
        <section>
          <SectionLabel icon={<Clock className="h-3.5 w-3.5" />}>Recently discovered</SectionLabel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.slice(0, 8).map((m) => (
              <ModelCard key={`r-${m.source}-${m.externalId}`} model={m} onOpen={openDetail} compact />
            ))}
          </div>
        </section>
      )}

      {/* My downloads */}
      {downloads.length > 0 && (
        <section>
          <SectionLabel icon={<Download className="h-3.5 w-3.5" />}>Your downloads</SectionLabel>
          <div className="rounded-xl border bg-card divide-y">
            {downloads.slice(0, 6).map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <SourceBadge source={d.source} />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{d.fileName}</span>
                <span className="text-xs text-muted-foreground">{d.source === "huggingface" ? d.externalId : d.externalId}</span>
                <span className={cn("text-[10px] capitalize", d.status === "completed" ? "text-brand-teal" : "text-muted-foreground")}>{d.status}</span>
                <span className="text-[10px] text-muted-foreground">{new Date(d.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        {isSearching && (
          <SectionLabel icon={<Search className="h-3.5 w-3.5" />}>
            {loading ? "Searching…" : `${total ?? results.length} result${(total ?? results.length) !== 1 ? "s" : ""}`}
          </SectionLabel>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-44 rounded-xl border bg-card animate-pulse" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="py-16 text-center">
            <Compass className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 font-medium">No models found</p>
            <p className="text-sm text-muted-foreground">Try a different search or adjust filters.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((m) => (
                <ModelCard key={`${m.source}-${m.externalId}`} model={m} onOpen={openDetail} />
              ))}
            </div>
            {hasMore && (
              <div className="mt-6 flex justify-center">
                <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      <Dialog open={!!detail || detailLoading} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          {detailLoading ? (
            <div className="py-12 flex flex-col items-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-brand-violet" />
              <p className="text-sm text-muted-foreground">Loading model detail…</p>
            </div>
          ) : detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  <SourceBadge source={detail.source} />
                  <span className="truncate">{detail.name}</span>
                </DialogTitle>
                <DialogDescription>
                  {detail.author && <span>by {detail.author} · </span>}
                  <a href={detail.url} target="_blank" rel="noreferrer" className="text-brand-violet hover:underline inline-flex items-center gap-1">
                    View source <ExternalLink className="h-3 w-3" />
                  </a>
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="flex-1 pr-2">
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {detail.capabilities.map((c) => (
                      <Badge key={c} className="bg-brand-violet/10 text-brand-violet text-[10px] capitalize">{c}</Badge>
                    ))}
                    {detail.formats.map((f) => (
                      <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>
                    ))}
                    {detail.parameterSize && (
                      <Badge variant="outline" className="text-[10px]">{detail.parameterSize}</Badge>
                    )}
                    {detail.quantization && (
                      <Badge variant="outline" className="text-[10px]">{detail.quantization}</Badge>
                    )}
                    {detail.license && (
                      <Badge variant="outline" className="text-[10px]">{detail.license}</Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {detail.downloads != null && (
                      <Stat icon={<Download className="h-4 w-4" />} label="Downloads" value={detail.downloads.toLocaleString()} />
                    )}
                    {detail.likes != null && (
                      <Stat icon={<Heart className="h-4 w-4" />} label="Likes" value={detail.likes.toLocaleString()} />
                    )}
                    {detail.pipelineTag && (
                      <Stat icon={<Cpu className="h-4 w-4" />} label="Pipeline" value={detail.pipelineTag} />
                    )}
                    {detail.libraryName && (
                      <Stat icon={<Layers className="h-4 w-4" />} label="Library" value={detail.libraryName} />
                    )}
                  </div>

                  {detail.description && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Description</p>
                      <p className="text-sm text-muted-foreground">{detail.description}</p>
                    </div>
                  )}

                  {detail.modelCard && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Model card</p>
                      <Markdown content={detail.modelCard} />
                    </div>
                  )}

                  {/* Download / pull actions */}
                  <DownloadActions
                    detail={detail}
                    downloadingFile={downloadingFile}
                    onDownload={(fileName, size) => handleDownload(detail, fileName, size)}
                  />

                  {detail.files && detail.files.length > 0 && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                        {detail.source === "ollama" ? "Available tags" : `Files (${detail.files.length})`}
                      </p>
                      <div className="max-h-48 overflow-y-auto rounded-lg border milele-scroll">
                        {detail.files.slice(0, 40).map((f) => (
                          <div
                            key={f.path}
                            className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono border-b last:border-0"
                          >
                            <span className="min-w-0 flex-1 truncate">{f.path}</span>
                            {f.size ? (
                              <span className="text-muted-foreground shrink-0">
                                {f.size > 1e9 ? `${(f.size / 1e9).toFixed(2)}GB` : `${(f.size / 1e6).toFixed(1)}MB`}
                              </span>
                            ) : null}
                            {detail.source === "huggingface" && (
                              <button
                                onClick={() => handleDownload(detail, f.path, f.size)}
                                disabled={downloadingFile === f.path}
                                className="shrink-0 rounded-md bg-brand-violet/10 px-2 py-0.5 text-[10px] font-medium text-brand-violet transition hover:bg-brand-violet/20 disabled:opacity-50"
                              >
                                {downloadingFile === f.path ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  "Download"
                                )}
                              </button>
                            )}
                            {detail.source === "ollama" && (
                              <button
                                onClick={() => copyPull(f.path)}
                                className="shrink-0 rounded-md bg-brand-violet/10 px-2 py-0.5 text-[10px] font-medium text-brand-violet transition hover:bg-brand-violet/20"
                              >
                                Copy pull
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ModelCard({
  model: m,
  onOpen,
  featured,
  compact,
}: {
  model: DiscoveredModel;
  onOpen: (m: DiscoveredModel) => void;
  featured?: boolean;
  compact?: boolean;
}) {
  return (
    <button
      onClick={() => onOpen(m)}
      className={cn(
        "group text-left rounded-xl border bg-card p-4 transition hover:border-brand-violet/40 hover:shadow-lg",
        featured && "border-brand-violet/20"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <SourceBadge source={m.source} />
            {featured && <Star className="h-3 w-3 text-brand-violet fill-brand-violet" />}
          </div>
          <p className={cn("mt-1.5 font-medium truncate", compact ? "text-sm" : "text-base")}>{m.name}</p>
          {m.author && <p className="text-xs text-muted-foreground truncate">by {m.author}</p>}
        </div>
      </div>
      {!compact && m.description && (
        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{m.description}</p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {m.capabilities.slice(0, 3).map((c) => (
          <span key={c} className="rounded bg-brand-violet/10 px-1.5 py-0.5 text-[10px] text-brand-violet capitalize">{c}</span>
        ))}
        {m.parameterSize && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{m.parameterSize}</span>
        )}
        {m.formats.slice(0, 2).map((f) => (
          <span key={f} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{f}</span>
        ))}
      </div>
      <div className="mt-2.5 flex items-center gap-3 text-[10px] text-muted-foreground">
        {m.downloads != null && (
          <span className="flex items-center gap-1"><Download className="h-3 w-3" /> {formatCount(m.downloads)}</span>
        )}
        {m.likes != null && m.likes > 0 && (
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {formatCount(m.likes)}</span>
        )}
        {m.license && <span className="truncate">{m.license}</span>}
      </div>
    </button>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
        active
          ? "border-brand-violet bg-brand-violet/10 text-brand-violet"
          : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2 text-sm font-medium">
      <span className="text-brand-violet">{icon}</span>
      {children}
    </div>
  );
}

function SourceBadge({ source }: { source: string }) {
  const isHf = source === "huggingface";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium",
        isHf ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
      )}
    >
      {isHf ? "HF" : "Ollama"}
    </span>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground">{icon}</span>
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function buildQuery(opts: {
  q: string;
  source: string;
  capability: string | null;
  format: string;
  paramSize: string;
  sort: string;
  page: number;
}): string {
  const p = new URLSearchParams();
  if (opts.q) p.set("q", opts.q);
  if (opts.source !== "all") p.set("source", opts.source);
  if (opts.capability) p.set("capability", opts.capability);
  if (opts.format !== "all") p.set("format", opts.format);
  if (opts.paramSize !== "all") p.set("parameterSize", opts.paramSize);
  p.set("sort", opts.sort);
  p.set("page", String(opts.page));
  p.set("limit", "24");
  return p.toString();
}

/** Primary download / pull actions shown in the detail dialog. */
function DownloadActions({
  detail,
  downloadingFile,
  onDownload,
}: {
  detail: ModelDetail;
  downloadingFile: string | null;
  onDownload: (fileName: string, size?: number) => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const [pulling, setPulling] = React.useState(false);
  const [pullStatus, setPullStatus] = React.useState<string | null>(null);

  if (detail.source === "huggingface") {
    // Find the best single-file download (largest GGUF).
    const files = detail.files || [];
    const gguf = files.filter((f) => f.path.toLowerCase().endsWith(".gguf"));
    const best = gguf.length
      ? gguf.reduce((a, b) => ((b.size || 0) > (a.size || 0) ? b : a))
      : null;

    if (!best) {
      return (
        <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
          No single downloadable file (GGUF) listed. Use the file list below to download
          individual artifacts (safetensors shards may require multiple files).
        </div>
      );
    }
    return (
      <div className="rounded-lg border border-brand-violet/20 bg-brand-violet/5 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-brand-violet">One-click download</p>
            <p className="mt-0.5 text-sm font-mono truncate">{best.path}</p>
            {best.size ? (
              <p className="text-xs text-muted-foreground">{(best.size / 1e9).toFixed(2)}GB · GGUF</p>
            ) : null}
          </div>
          <Button
            size="sm"
            className="bg-gradient-to-br from-brand-violet to-brand-indigo text-white shrink-0"
            disabled={downloadingFile === best.path}
            onClick={() => onDownload(best.path, best.size)}
          >
            {downloadingFile === best.path ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download
          </Button>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Downloads directly from Hugging Face. The file is ready for local inference
          (llama.cpp, Ollama, LM Studio, etc.).
        </p>
      </div>
    );
  }

  // Ollama: show the pull command + optional local pull.
  const modelName = detail.externalId;
  const defaultTag = detail.files?.[0]?.path || modelName;
  const cmd = defaultTag.includes(":")
    ? `ollama pull ${defaultTag}`
    : `ollama pull ${modelName}`;

  async function copyCmd() {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("Copied: " + cmd);
    } catch {
      toast.error("Could not copy.");
    }
  }

  async function pullLocal() {
    setPulling(true);
    setPullStatus("Connecting to local Ollama…");
    try {
      const res = await fetch("http://localhost:11434/api/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: defaultTag.includes(":") ? defaultTag : modelName }),
      });
      if (!res.ok || !res.body) {
        setPullStatus(`Ollama responded ${res.status}. Make sure it's running.`);
        return;
      }
      // Ollama streams newline-delimited JSON status objects.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (!line) continue;
          try {
            const j = JSON.parse(line);
            if (j.status) setPullStatus(j.status);
            if (j.completed && j.total) {
              setPullStatus(`${j.status} — ${Math.round((j.completed / j.total) * 100)}%`);
            }
          } catch {
            /* ignore */
          }
        }
      }
      setPullStatus("Pull complete.");
      toast.success("Model pulled to local Ollama.");
    } catch (e) {
      setPullStatus(
        "Could not reach local Ollama (localhost:11434). Make sure Ollama is running and OLLAMA_ORIGINS includes this site, or copy the command below."
      );
    } finally {
      setPulling(false);
    }
  }

  return (
    <div className="rounded-lg border border-brand-violet/20 bg-brand-violet/5 p-3 space-y-3">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-brand-violet">Pull with Ollama</p>
        <div className="mt-1.5 flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
          <Terminal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <code className="text-xs flex-1 truncate">{cmd}</code>
          <button
            onClick={copyCmd}
            className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label="Copy command"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-brand-teal" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="w-full"
        disabled={pulling}
        onClick={pullLocal}
      >
        {pulling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        Pull to local Ollama
      </Button>
      {pullStatus && (
        <p className="text-[11px] text-muted-foreground">{pullStatus}</p>
      )}
    </div>
  );
}
