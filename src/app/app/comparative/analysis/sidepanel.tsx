"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSubject } from "../../subject/components/use-subject";
import { TbReplace } from "react-icons/tb";
import { BsLayoutSidebar } from "react-icons/bs";
import { FileText, Plus, Check, Building2, LayoutGrid, FileSearch } from "lucide-react";
import { ComparativeFileUploadDropzone } from "../../subject/components-comparative/analysis-file-upload-dropzone";
import { RxCross2 } from "react-icons/rx";
import type { AnalysisData, Proposal } from "./types";
import { formatTimeline } from "@/lib/analyze";
import { useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";


interface SidepanelProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  analysisData: AnalysisData | null;
  loading: boolean;
}

function Badge({ text }: { text: string }) {
  return <span className="text-xs bg-slate-800/30 px-2 py-1 rounded text-slate-100">{text}</span>;
}

function SkeletonLine({ width = "w-24" }: { width?: string }) {
  return <div className={`bg-slate-200 animate-pulse h-3 rounded ${width}`} />;
}

function AnalysisPathwayButton({ 
  icon: Icon, 
  label, 
  tab, 
  isActive,
  pathname 
}: { 
  icon: React.ElementType; 
  label: string; 
  tab: string;
  isActive: boolean;
  pathname: string;
}) {
  return (
    <Link
      href={`${pathname}?tab=${tab}`}
      className={`
        flex flex-col items-center justify-center gap-2 p-4 rounded-xl 
        transition-all duration-200 border-2
        ${isActive 
          ? 'bg-ocean border-ocean text-white shadow-lg' 
          : 'bg-white border-gray-200 text-gray-700 hover:border-ocean/50 hover:shadow-md'
        }
      `}
    >
      <Icon className={`h-6 w-6 ${isActive ? 'text-white' : 'text-ocean'}`} />
      <span className="text-xs font-medium text-center leading-tight">{label}</span>
    </Link>
  );
}

function ProposalCard({ proposal, onRemove }: { proposal: Partial<Proposal>, onRemove: (filename?: string) => void }) {
  const rawOrgFromVerification = (proposal as any)?.verification?.org_name;
  const rawOrg = rawOrgFromVerification || proposal.organization_name || "";

  const cleanedOrg = rawOrg ? rawOrg.replace(/\.pdf$/i, "").trim() : "";

  const displayName = cleanedOrg || (proposal.filename || "Uploaded file");

  const initials = displayName
    ? displayName.split(" ").slice(0, 2).map((s: string) => s[0]?.toUpperCase()).join("")
    : "";

  return (
    <div className="relative rounded-lg bg-white px-4 py-3 ring-1 ring-border hover:shadow-sm flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <FileText className="h-5 w-5 flex-shrink-0 text-slate-600" />
        <div className="min-w-0">
          <div className="font-medium text-sm truncate">{proposal.filename || "Uploaded file"}</div>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground min-w-0">
            <div className="flex items-center justify-center h-4 w-4 flex-shrink-0">
              {cleanedOrg ? (
                <Building2 className="h-4 w-4 text-gray-400" />
              ) : (
                <div className="h-4 w-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500">
                  {initials || ""}
                </div>
              )}
            </div>
            <div className="truncate">
              {cleanedOrg ? <span>{cleanedOrg}</span> : <span className="inline-block align-middle"><div className="bg-slate-200 animate-pulse h-3 rounded w-28 inline-block" /></span>}
            </div>
          </div>
        </div>
      </div>

      <div className="ml-3 flex items-center gap-2">
        <button
          onClick={() => onRemove(proposal.filename)}
          aria-label={`Remove ${proposal.filename ?? "proposal"}`}
          title="Remove proposal"
          className="p-1 rounded hover:bg-slate-100 text-slate-600"
        >
          <RxCross2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function Sidepanel({ collapsed, setCollapsed, analysisData, loading }: SidepanelProps) {
  const { files } = useSubject();
  const [showRfpDropzone, setShowRfpDropzone] = useState(false);
  const [showDropzone, setShowDropzone] = useState(false);
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeTab = searchParams.get("tab") || "summary";

  const uploadedRfp = useMemo(
    () => files.find((f) => f.group === "rfp" && f.status === "success") ?? null,
    [files]
  );
  const uploadedProposalFiles = useMemo(
    () => files.filter((f) => f.group === "proposal" && f.status === "success"),
    [files]
  );

  const prevProposalCountRef = useRef<number>(uploadedProposalFiles.length);
  useEffect(() => {
    if (showDropzone && uploadedProposalFiles.length > prevProposalCountRef.current) {
      setShowDropzone(false);
    }
    prevProposalCountRef.current = uploadedProposalFiles.length;
  }, [uploadedProposalFiles.length, showDropzone]);

  const usingSampleFallback = !analysisData && !loading && uploadedProposalFiles.length === 0;
  const usingUploadedFiles = !analysisData && uploadedProposalFiles.length > 0;
  const analysisTitle = analysisData?.rfp_title || uploadedRfp?.title;

  let displayProposals: Partial<Proposal>[] = [];

  if (analysisData && Array.isArray(analysisData.proposals)) {
    displayProposals = analysisData.proposals;
  } else if (usingUploadedFiles) {
    displayProposals = uploadedProposalFiles.map((f) => {
      const filename = (f as any).filename || (f as any).name || (f as any).title || (f as any).file?.name || "Uploaded file";
      return {
        filename,
        organization_name: "",
        recommendation: undefined,
      } as Partial<Proposal>;
    });
  }

  const rfpSummary = analysisData?.rfp_summary;

  const [removedFilenames, setRemovedFilenames] = useState<string[]>([]);

  const prevUploadedRfpRef = useRef<string | null>(null);

  function getSubjectFileId(f: any): string | null {
    if (!f) return null;
    return (f.filename ?? f.name ?? f.title ?? f.id ?? f.file?.name ?? null) as string | null;
  }

  useEffect(() => {
    prevUploadedRfpRef.current = getSubjectFileId(uploadedRfp);
  }, []);

  useEffect(() => {
    const currentId = getSubjectFileId(uploadedRfp);
    const prevId = prevUploadedRfpRef.current;
    if (prevId !== null && currentId !== prevId) {
      console.warn("RFP replaced — re-analysis is currently disabled.");
    }
    prevUploadedRfpRef.current = currentId;
  }, [uploadedRfp]);

  const handleRemoveProposal = async (filename?: string) => {
    if (!filename) {
      if (!confirm("Remove this proposal?")) return;
    } else {
      if (!confirm(`Remove proposal "${filename}"? This will re-run analysis after removal.`)) return;
    }

    if (filename) setRemovedFilenames((prev) => [...prev, filename]);

    const serverFilenames = uploadedProposalFiles
      .map((f) => getSubjectFileId(f))
      .filter(Boolean) as string[];
    const fallbackFilenames = displayProposals.map((p) => p.filename).filter(Boolean) as string[];

    const baselineFilenames = serverFilenames.length > 0 ? serverFilenames : fallbackFilenames;
    const kept = baselineFilenames.filter((f) => f && f !== filename);

    console.warn("Re-analysis disabled. Intended kept filenames:", kept);
  };

  const filteredDisplayProposals = displayProposals.filter((p) => {
    if (!p.filename) return true;
    return !removedFilenames.includes(p.filename);
  });
  
  const rfpTimelineObj = formatTimeline(rfpSummary?.timeline_expectations);

  return (
    <aside
      aria-label="RFP sidepanel"
      className={`transition-all duration-200 border-r bg-gradient-to-b from-slate-50 to-white ${collapsed ? "w-16" : "w-96"} sticky top-0 self-start h-screen`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <button
            aria-label={collapsed ? "Expand panel" : "Collapse panel"}
            onClick={() => setCollapsed(!collapsed)}
            className="rounded p-1 hover:bg-slate-180"
            title={collapsed ? "Expand" : "Collapse"}
          >
            <BsLayoutSidebar className="h-3.5 w-3.5 text-gray-600" />
          </button>
        </div>

        <div className="p-4 overflow-auto flex-1">
          {!collapsed ? (
            <>
              {/* Analysis Pathway Menu */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Analysis Pathways</h3>
                <div className="grid grid-cols-2 gap-3">
                  <AnalysisPathwayButton 
                    icon={FileText} 
                    label="Summary" 
                    tab="summary"
                    isActive={activeTab === "summary"}
                    pathname={pathname}
                  />
                  <AnalysisPathwayButton 
                    icon={LayoutGrid} 
                    label="Evaluation Matrix" 
                    tab="matrix"
                    isActive={activeTab === "matrix"}
                    pathname={pathname}
                  />
                  <div className="col-span-2">
                    <AnalysisPathwayButton 
                      icon={FileSearch} 
                      label="Detailed Analysis" 
                      tab="details"
                      isActive={activeTab === "details"}
                      pathname={pathname}
                    />
                  </div>
                </div>
              </div>

              {/* Files Card - Soft Blue Rounded */}
              <div className="mb-6">
                <div className="rounded-xl bg-ocean/10 border-2 border-ocean/20 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-ocean" />
                      Files
                    </h3>
                    {(rfpSummary || uploadedRfp) && filteredDisplayProposals.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-ocean/20 px-2.5 py-1 text-xs font-medium text-ocean">
                        <Check className="h-3 w-3" />
                        {1 + filteredDisplayProposals.length}
                      </div>
                    )}
                  </div>

                  {/* RFP File */}
                  {rfpSummary || uploadedRfp ? (
                    <div className="mb-3">
                      <div className="text-xs text-gray-600 mb-1.5 font-medium">RFP Document</div>
                      <div className="rounded-lg bg-white px-3 py-2.5 border border-ocean/30 flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 flex-shrink-0 text-ocean" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate text-gray-800">
                              {analysisTitle || "RFP Document"}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => setShowRfpDropzone((prev) => !prev)}
                          title="Replace RFP"
                          className="text-gray-400 hover:text-ocean transition-colors ml-2"
                          aria-label="Replace RFP document"
                        >
                          <TbReplace className="h-4 w-4" />
                        </button>
                      </div>
                      {showRfpDropzone && (
                        <div className="mt-3">
                          <ComparativeFileUploadDropzone group="rfp" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mb-3">
                      <div className="text-xs text-gray-500 mb-2">No RFP uploaded</div>
                      <div className="rounded-lg border-2 border-dashed border-ocean/30 bg-white/50 p-3 text-center">
                        <ComparativeFileUploadDropzone group="rfp" />
                      </div>
                    </div>
                  )}

                  {/* Proposal Files */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="text-xs text-gray-600 font-medium">
                        Proposals ({filteredDisplayProposals.length}/15)
                      </div>
                      <button
                        onClick={() => setShowDropzone((s) => !s)}
                        title="Add proposals"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ocean hover:bg-ocean/10 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                    </div>

                    {showDropzone && (
                      <div className="mb-3">
                        <ComparativeFileUploadDropzone group="proposal" multiple />
                      </div>
                    )}

                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {loading ? (
                        <div className="text-xs text-gray-500 p-2">Loading proposals...</div>
                      ) : filteredDisplayProposals.length === 0 ? (
                        <div className="text-xs text-gray-500 text-center p-3 bg-white/50 rounded-lg border border-dashed border-ocean/30">
                          No proposals added yet
                        </div>
                      ) : (
                        filteredDisplayProposals.map((p, idx) => (
                          <div
                            key={(p.filename ?? `proposal-${idx}`).toString()}
                            className="rounded-lg bg-white px-3 py-2 border border-gray-200 hover:border-ocean/30 transition-colors flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-4 w-4 flex-shrink-0 text-gray-500" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate text-gray-800">
                                  {p.filename || "Uploaded file"}
                                </div>
                                {p.organization_name && (
                                  <div className="text-[10px] text-gray-500 truncate flex items-center gap-1">
                                    <Building2 className="h-3 w-3" />
                                    {p.organization_name}
                                  </div>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleRemoveProposal(p.filename)}
                              aria-label={`Remove ${p.filename ?? "proposal"}`}
                              className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors ml-2"
                            >
                              <RxCross2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RFP Details Card - Shows budget, timeline and key requirements when RFP summary is available */}
              {rfpSummary && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">RFP Details</h3>
                  <div className="rounded-xl bg-slate-900 text-white p-4 shadow-lg">
                    <div className="grid grid-cols-2 gap-4 text-xs text-slate-300">
                      <div>
                        <div className="text-xs">Budget</div>
                        <div className="mt-1 font-medium">{rfpSummary.budget_range}</div>
                      </div>
                      <div>
                        <div className="text-xs">Timeline</div>
                        <div className="mt-1 font-medium" title={rfpTimelineObj.full}>{rfpTimelineObj.short}</div>
                      </div>
                    </div>

                    {rfpSummary.key_requirements && rfpSummary.key_requirements.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {rfpSummary.key_requirements.slice(0, 4).map((req, i) => <Badge key={i} text={req} />)}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center space-y-3 py-4">
              <div className="text-xs text-gray-600">RFP</div>
              <div className="w-8 h-20 rounded bg-slate-900 flex">
                <FileText className="h-5 w-5 m-1.5 text-white" />
              </div>
              <div className="mt-4 text-xs text-gray-600">Proposals</div>
              <div className="flex flex-col items-center space-y-2 mt-2">
                {filteredDisplayProposals.map((p, i) => (
                  <div key={(p.filename ?? i).toString()} className="w-8 h-8 rounded border bg-white flex items-center justify-center text-xs">
                    {(p.filename && p.filename.charAt(0).toUpperCase()) || "P"}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}