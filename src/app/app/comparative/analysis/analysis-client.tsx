"use client";

import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { SparklesIcon } from "lucide-react";
import { useSubject } from "../../subject/components/use-subject";
import { useChat, type Message } from "@ai-sdk/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Markdown } from "@/features/chat/components/markdown";
import { stripVerificationLog } from "@/lib/utils/strip-verification-log";
import { RxCrossCircled } from "react-icons/rx";
import { useRouter, useSearchParams } from "next/navigation";
import { MdCheck } from "react-icons/md";
import { FaRegCircleCheck } from "react-icons/fa6";
import { RxCross2 } from "react-icons/rx";
import type { AnalysisData, Proposal } from "./types";
import { formatTimeline } from "@/lib/analyze";


function normalizeResult(raw: AnalysisData): Proposal[] {
  return raw.proposals;
}

const SUGGESTIONS = [
  "Create a summary of the analysis",
  "Write an illustrative fact-based narrative for program improvement",
];

function StatCard({ label, value }: { label: string; value: string | number | React.ReactNode }) {
  return (
    <div className="rounded border px-4 py-3 text-sm text-gray-700 min-w-[160px] bg-white">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold mt-1">{value}</div>
    </div>
  );
}

function CustomMultimodalInput({
  value,
  onChange,
  onSubmit,
  disabled,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  disabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [value]);

  return (
    <form onSubmit={onSubmit} className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={onChange}
        placeholder="Ask a question about this analysis..."
        className="w-full resize-none overflow-hidden rounded-xl bg-slate-50 border border-input px-4 py-3 text-base outline-none focus:ring-2 focus:ring-primary"
        rows={1}
        disabled={disabled}
      />
      <Button
        type="submit"
        size="icon"
        variant="ghost"
        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-granite text-primary-foreground hover:bg-primary/90 hover:text-white"
        disabled={disabled}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 12 7-7 7 7" />
          <path d="M12 19V5" />
        </svg>
      </Button>
    </form>
  );
}

function MatrixRow({ proposal }: { proposal: Proposal }) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "Recommended":
        return {
          bgColor: "bg-ocean",
          textColor: "text-white",
          label: "Recommended"
        };
      case "Consider":
        return {
          bgColor: "bg-tangerine",
          textColor: "text-gray-800",
          label: "Consider"
        };
      case "Not Recommended":
        return {
          bgColor: "bg-sunset",
          textColor: "text-white",
          label: "Not Recommended"
        };
      default:
        return {
          bgColor: "bg-gray-100",
          textColor: "text-gray-600",
          label: status
        };
    }
  };

  const statusConfig = getStatusConfig(proposal.recommendation);

  const getCheckboxState = (aligned: boolean | undefined) => {
    if (aligned === undefined) return "none";
    return aligned ? "full" : "none";
  };

  const whatState = getCheckboxState(proposal.alignment.what_aligned);
  const howState = getCheckboxState(proposal.alignment.how_aligned);
  const whoState = getCheckboxState(proposal.alignment.who_aligned);

  const Checkbox = ({ state }: { state: string }) => {
    if (state === "full") {
      return (
        <div className="flex items-center justify-center ">
          <FaRegCircleCheck className="w-5 h-5 text-ocean cursor-pointer hover:txt-blue-600 transition-colors" />
        </div>
      );
    } else {
      return (
        <div className="flex items-center justify-center">
          <RxCrossCircled className="w-5 h-5 text-sunset  cursor-pointer hover:text-orange-600 transition-colors" />
        </div>
      );
    }
  };

  const formatBudget = (budget: string) => {
    if (budget === "Not described" || !budget) return "-";
    return budget.length > 20 ? `${budget.substring(0, 20)}...` : budget;
  };

  const displayTimelineObj = (proposal.timeline === "Not specified" || !proposal.timeline)
    ? { short: "-", full: "" }
    : formatTimeline(proposal.timeline);

  return (
    <div className="grid grid-cols-12 gap-3 items-center py-3 px-2 rounded-lg transition-colors text-sm group">
      <div className="col-span-3 font-medium text-gray-900 truncate" title={proposal.organization_name}>
        {proposal.organization_name}
      </div>

      <div className="col-span-1 flex justify-center">
        <Checkbox state={whatState} />
      </div>

      <div className="col-span-1 flex justify-center">
        <Checkbox state={howState} />
      </div>

      <div className="col-span-1 flex justify-center">
        <Checkbox state={whoState} />
      </div>

      <div className="col-span-2 text-center text-sm text-gray-600 font-medium">
        {formatBudget(proposal.budget)}
      </div>

      <div className="col-span-2 text-center text-sm text-gray-600 font-medium">
        <span title={displayTimelineObj.full}>
          {displayTimelineObj.short}
        </span>
      </div>

      <div className="col-span-2 text-center">
        <span
          className={`
            inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border border-gray-200
            ${statusConfig.bgColor} ${statusConfig.textColor}
            transition-all duration-200 group-hover:scale-105
          `}
        >
          {statusConfig.label}
        </span>
      </div>
    </div>
  );
}

function PreviewMessage({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div
      className={cn(
        "flex gap-3 mb-3 max-w-[85%]",
        isUser ? "ml-auto justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background ring-1 ring-border">
          <SparklesIcon size={14} />
        </div>
      )}
      <div
        className={cn(
          "rounded-xl px-4 py-3 text-sm whitespace-pre-wrap",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        )}
      >
        <Markdown>{stripVerificationLog(String(message.content))}</Markdown>
      </div>
      {isUser && <div className="size-8" />}
    </div>
  );
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

interface AnalysisClientProps {
  analysisData: AnalysisData | null;
  loading: boolean;
}

export default function AnalysisClient({ analysisData, loading }: AnalysisClientProps) {
  const { files } = useSubject();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get("tab") || "summary") as "summary" | "matrix" | "details";

  const rfp = useMemo(() => files.find((file) => file.group === "rfp" && file.status === "success") ?? null, [files]);

  const proposals = useMemo(() => {
    const result = analysisData ? normalizeResult(analysisData) : [];
    return result;
  }, [analysisData]);
  const rfpSummary = useMemo(() => analysisData?.rfp_summary, [analysisData]);

  const recommendedCount = useMemo(() =>
    proposals.filter((p) => p.recommendation === "Recommended").length,
    [proposals]
  );
  const analysedCount = useMemo(() => proposals.length, [proposals]);
  const budgetSummary = useMemo(() => {
    if (rfpSummary?.budget_range) return rfpSummary.budget_range;
    const b = proposals.find((p) => p.budget && p.budget !== "Not described");
    return b ? b.budget : "Not available";
  }, [proposals, rfpSummary]);
  const timelineSummaryRaw = useMemo(() => {
    if (rfpSummary?.timeline_expectations) return rfpSummary.timeline_expectations;
    const t = proposals.find((p) => p.timeline && p.timeline !== "Not specified");
    return t ? t.timeline : "Not available";
  }, [proposals, rfpSummary]);

  const {
    messages,
    input,
    handleInputChange,
    setMessages,
  } = useChat({
    api: "/api/analysis-chat",
    onError: (error) => {
      console.error("Chat API error:", error);
    },
  });

  const [isLoading, setIsLoading] = useState(false);
  const loadingSteps: { text: string; duration: number }[] = [
    { text: "Thinking", duration: 2000 },
    { text: "Working through the details", duration: 3000 },
    { text: "Gathering relevant information", duration: 3500 },
    { text: "One moment, preparing your results", duration: 2500 },
    { text: "Almost done", duration: 1800 },
  ];
  const [loadingMessage, setLoadingMessage] = useState<string>(() => loadingSteps[0]?.text ?? "Thinking");
  const loadingTimeoutRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    if (!isLoading) {
      setLoadingMessage(loadingSteps[0]?.text ?? "Thinking");
      if (loadingTimeoutRef.current !== null) {
        window.clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
      return;
    }

    let index = 0;
    const scheduleNext = () => {
      const step = loadingSteps[index];
      setLoadingMessage(step?.text ?? "Thinking");
      loadingTimeoutRef.current = window.setTimeout(() => {
        index = index + 1;
        if (index >= loadingSteps.length) index = 0;
        scheduleNext();
      }, step?.duration ?? 1000);
    };

    scheduleNext();

    return () => {
      if (loadingTimeoutRef.current !== null) {
        window.clearTimeout(loadingTimeoutRef.current);
        loadingTimeoutRef.current = null;
      }
    };
  }, [isLoading, loadingSteps]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      } catch (error) {
        setError((error as Error).message)
      }
    }, 40);
    return () => window.clearTimeout(id);
  }, [messages, isLoading]);



  const sendTextMessage = useCallback(
    async (text: string) => {
      if (!text || !text.trim() || isLoading) return;
      const trimmed = text.trim();

      const userMessage: Message = {
        id: generateId(),
        role: "user",
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMessage]);

      handleInputChange({ target: { value: "" } } as React.ChangeEvent<HTMLTextAreaElement>);
      setIsLoading(true);

      try {
        const body = {
          messages: [...messages, userMessage],
          context: { proposals },
          submission_id: analysisData?.rfp_id ?? null,
        };

        const res = await fetch("/api/analysis-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        let assistantText = "No response.";

        if (data.messages && Array.isArray(data.messages)) {
          const assistantMessages = data.messages.filter((msg: any) =>
            msg.role === 'assistant' || msg.role === 'ai' || msg.role === 'bot'
          );

          if (assistantMessages.length > 0) {
            const lastAssistantMsg = assistantMessages[assistantMessages.length - 1];
            assistantText = lastAssistantMsg.content?.toString() || assistantText;
          } else if (data.messages.length > 0) {
            const lastMessage = data.messages[data.messages.length - 1];
            assistantText = lastMessage.content?.toString() || assistantText;
          }
        }
        else if (data.content) {
          assistantText = data.content.toString();
        }

        const aiMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: assistantText
        };
        setMessages((prev) => [...prev, aiMessage]);
      } catch (error) {
        console.error("Chat error:", error);
        const errorMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: `Sorry, I couldn't process your request. Please try again`,
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 80);
      }
    },
    [messages, proposals, analysisData, isLoading, setMessages, handleInputChange]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendTextMessage(input);
  };


  const handleSuggestionClick = async (suggestion: string) => {
    await sendTextMessage(suggestion);
  };

  const handleSuggestionClickLegacy = (suggestion: string) => {
    handleInputChange({ target: { value: suggestion } } as React.ChangeEvent<HTMLTextAreaElement>);
  };

  const handleSuggestionClickButton = (suggestion: string) => {
    void handleSuggestionClick(suggestion);
  };

  const handleSuggestionKeyDown = (e: React.KeyboardEvent, suggestion: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void handleSuggestionClick(suggestion);
    }
  };

  const handleSuggestionClickWrapper = (suggestion: string) => () => void handleSuggestionClick(suggestion);

  const handleSuggestionClickAccessible = (suggestion: string) => {
    void handleSuggestionClick(suggestion);
  };

  if (loading) {
    return (
      <div className="flex-1 p-4 bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <SparklesIcon size={24} className="animate-pulse" />
            <span className="flex">
              <span className="animate-bounce">.</span>
              <span className="animate-bounce" style={{ animationDelay: '0.1s' }}>.</span>
              <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>.</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!analysisData || proposals.length === 0) {
    return (
      <div className="flex-1 p-4 bg-white flex items-center justify-center">
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted py-20 px-8 max-w-[500px]">
          <div className="mx-auto flex max-w-[420px] flex-col items-center justify-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <SparklesIcon className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">No Comparative Analysis Found</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              You haven't created any comparative analysis yet. Get started by creating your first comparative analysis to compare multiple proposals.
            </p>
            <Button
              onClick={() => router.push('/app/comparative/create')}
              className="flex items-center gap-2"
            >
              <SparklesIcon className="h-4 w-4" />
              Create Comparative Analysis
            </Button>
          </div>
        </div>
      </div>
    );
  }

  function SummaryTab() {
    const finalRec = analysisData?.final_recommendation;
    const timelineSummaryObj = useMemo(() => formatTimeline(timelineSummaryRaw), [timelineSummaryRaw]);
    const anlysisTitle = analysisData?.rfp_title;


    return (
      <>
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold">RFP Proposal Comparative Analysis</h1>
            <div className="text-sm text-gray-500 mt-1">
              {anlysisTitle}
            </div>
          </div>
        </div>

        <div className="flex items-center mt-4 gap-3">
          <StatCard label="Budget" value={budgetSummary} />
          <StatCard label="Timeline" value={<span title={timelineSummaryObj.full}> {timelineSummaryObj.short} </span>} />
          <StatCard label="Proposals Recommended" value={recommendedCount} />
          <StatCard label="Proposals Analysed" value={analysedCount} />
        </div>

        <div className="mb-6 mt-6">
          <div className="rounded border p-4 bg-white">
            <h2 className="font-medium">Executive Summary</h2>
            <p className="mt-2 text-sm text-gray-700">
              {rfpSummary?.executive_summary || `This analysis evaluates ${analysedCount} vendor proposals against the requirements outlined in your RFP. Results below are generated by the analyzer and mapped to a deterministic display.`}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <div className="rounded-lg border border-gray-200 p-6 bg-white shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Final Recommendation</h3>
            <div className="space-y-4">
              {finalRec?.comparative_analysis ? (
                <>
                  <div className="p-4 rounded-lg bg-slate-50">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {finalRec.comparative_analysis}
                    </p>
                  </div>

                  {finalRec.key_findings?.length ? (
                    <div className="p-4 rounded-lg bg-slate-50">
                      <h4 className="font-medium text-sm mb-2">Key Findings</h4>
                      <ul className="space-y-2 text-sm text-gray-700">
                        {finalRec.key_findings.map((f, i) => <li key={i}>• {f}</li>)}
                      </ul>
                    </div>
                  ) : null}

                  {finalRec.recommended_proposal ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-gray-600 mb-1">Recommended Proposal</div>
                        <div className="text-sm font-medium">{finalRec.recommended_proposal}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">Recommended Organization</div>
                        <div className="text-sm font-medium">{finalRec.recommended_organization}</div>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  {finalRec ? (
                    <div className="p-4 rounded-lg bg-slate-50">
                      <p className="text-sm text-gray-700">
                        {finalRec.final_recommendation || "No final recommendation text available."}
                      </p>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500">No recommendation available.</div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  function MatrixTab() {
    return (
      <div className="mb-6">
        <div className="rounded-lg border border-gray-200 p-6 bg-white shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Proposal Evaluation Matrix</h2>
          </div>
          <div className="grid grid-cols-12 gap-4 mb-4 pb-3 border-b border-gray-200 text-sm font-semibold text-gray-700">
            <div className="col-span-3">Organisation</div>
            <div className="col-span-1 text-center">
              <div>WHY</div>
              <div className="text-xs font-normal text-gray-500 mt-1 leading-tight">Purpose</div>
            </div>
            <div className="col-span-1 text-center">
              <div>HOW</div>
              <div className="text-xs font-normal text-gray-500 mt-1 leading-tight">Plan</div>
            </div>
            <div className="col-span-1 text-center">
              <div>WHAT</div>
              <div className="text-xs font-normal text-gray-500 mt-1 leading-tight">Qualification</div>
            </div>
            <div className="col-span-2 text-center">Budget</div>
            <div className="col-span-2 text-center">Timeline</div>
            <div className="col-span-2 text-center">Status</div>
          </div>

          <div className="space-y-3">
            {proposals.map((proposal) => (
              <MatrixRow key={proposal.filename} proposal={proposal} />
            ))}
          </div>

          <div className="mt-8 pt-4 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Evaluation Criteria</h3>
            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center">
                  <FaRegCircleCheck className="w-5 h-5 text-ocean" />
                </div>
                <span>Meets all requirements</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full flex items-center justify-center">
                  <RxCrossCircled className="w-5 h-5 text-sunset" />
                </div>
                <span>Does not meet requirements</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function DetailsTab() {
    return (
      <div className="mb-6 space-y-4">
        <h3 className="text-lg font-semibold">Detailed Analysis</h3>
        {proposals.length > 0 ? (
          proposals.map((proposal, index) => (
            <div key={proposal.filename} className="rounded-lg border border-gray-200 p-6 bg-white shadow-sm">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h4 className="text-xl font-semibold">{proposal.organization_name}</h4>
                    <span className={`text-xs px-2 py-1 rounded-full ${proposal.recommendation === "Recommended" ? "bg-ocean text-white" :
                      proposal.recommendation === "Consider" ? "bg-tangerine text-gray-800" :
                        "bg-sunset text-white"
                      }`}>
                      {proposal.recommendation}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">{proposal.filename}</div>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <div>Budget: {proposal.budget === "Not described" ? "-" : proposal.budget}</div>
                  <div className="mt-1">Timeline: {proposal.timeline === "Not specified" ? "-" : proposal.timeline}</div>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-slate-50">
                <div className="flex items-center justify-between mb-4">
                  <h5 className="font-medium text-sm">Organization Verification</h5>
                  <div className="flex items-center gap-4">
                    {proposal.verification.verified ? (
                      <div className="text-xs px-2 py-1 flex  gap-2 rounded-full bg-green-100 text-green-800"><MdCheck className="mt-0.5" /> <span>Verified</span></div>
                    ) : (
                      <div className="text-xs px-2 py-1 flex  gap-2 rounded-full bg-red-100 text-red-800"><RxCross2 className="mt-0.5" /> <span>Not Verified</span></div>
                    )}
                    {proposal.verification.risk_level === "LOW" ? (
                      <div className="flex gap-1 text-xs px-2 py-1 rounded-full bg-green-100 text-green-800">
                        <div className="w-3.5 h-3.5 bg-green-800 rounded-full flex items-center justify-center"></div>
                        <span>Low Risk</span>
                      </div>
                    ) : proposal.verification.risk_level === "MEDIUM" ? (
                      <div className="flex gap-1 text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-800">
                        <div className="w-3.5 h-3.5 bg-tangerine text-yellow-800 rounded-full flex items-center justify-center"></div>
                        <span>Medium Risk</span>
                      </div>
                    ) : proposal.verification.risk_level === "HIGH" ? (
                      <div className="flex gap-1 text-xs px-2 py-1 rounded-full bg-orange-100 text-sunset">
                        <div className="w-3.5 h-3.5 bg-sunset text-orange-800 rounded-full flex items-center justify-center"></div>
                        <span>High Risk</span>
                      </div>
                    ) : proposal.verification.risk_level === "CRITICAL" ? (
                      <div className="flex gap-1 text-xs px-2 py-2 rounded-full bg-red-100 text-red-800">
                        <div className="w-3.5 h-3.5 bg-red-600 text-red-800 rounded-full flex items-center justify-center"></div>
                        <span>Critical Risk</span>
                      </div>
                    ) : (
                      <div className="flex gap-1 text-xs px-2 py-1 rounded-full bg-gray-200 text-slate-800">
                        <div className="w-3.5 h-3.5 bg-gray-300 text-slate-800 rounded-full flex items-center justify-center"></div>
                        <span>Unknown Risk</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-gray-600">Legal Name</div>
                    <div className="text-sm font-medium">{proposal.verification.legal_name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">EIN</div>
                    <div className="text-sm font-medium">{proposal.verification.ein}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Annual Revenue</div>
                    <div className="text-sm font-medium">
                      ${proposal.verification.revenue !== null && proposal.verification.revenue !== undefined
                        ? Number(proposal.verification.revenue).toLocaleString()
                        : "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Total Assets</div>
                    <div className="text-sm font-medium">
                      ${proposal.verification.assets !== null && proposal.verification.assets !== undefined
                        ? Number(proposal.verification.assets).toLocaleString()
                        : "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Tax Status</div>
                    <div className="text-sm font-medium">{proposal.verification.tax_status}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Filing Status</div>
                    <div className="text-sm font-medium">{proposal.verification.filing_status}</div>
                  </div>
                  {proposal.verification.sanction_checked && (
                    <div className="col-span-2">
                      <div className="text-xs text-gray-600">Sanction Screening</div>
                      {proposal.verification.sanction_clear ? (
                        <div className="text-sm font-medium text-green-600">Clear - No sanctions found</div>
                      ) : (
                        <div className="text-sm font-medium text-red-600">Sanctions Found</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="pl-4 border-l-4 border-blue-300">
                  <h5 className="font-medium text-sm mb-2">Alignment</h5>
                  {proposal.evidence.what?.length ? (
                    <ul className="list-disc list-inside text-sm space-y-1">
                      {proposal.evidence.what.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 flex-shrink-0 text-green-500">
                            <path d="M5 12l5 5L20 7" />
                          </svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No explicit evidence provided.</p>
                  )}
                </div>

                <div className="pl-4 border-l-4 border-blue-300">
                  <h5 className="font-medium text-sm mb-2">Implementation</h5>
                  {proposal.evidence.how?.length ? (
                    <ul className="list-disc list-inside text-sm space-y-1">
                      {proposal.evidence.how.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 flex-shrink-0 text-green-500">
                            <path d="M5 12l5 5L20 7" />
                          </svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No explicit implementation detail.</p>
                  )}
                </div>

                <div className="pl-4 border-l-4 border-blue-300">
                  <h5 className="font-medium text-sm mb-2">Qualifications</h5>
                  {proposal.evidence.who?.length ? (
                    <ul className="list-disc list-inside text-sm space-y-1">
                      {proposal.evidence.who.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 flex-shrink-0 text-green-500">
                            <path d="M5 12l5 5L20 7" />
                          </svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">Vendor qualifications not described.</p>
                  )}
                </div>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-slate-50">
                <h5 className="font-medium text-sm mb-2">Reasoning</h5>
                <p className="text-sm text-gray-700">{proposal.alignment.why_text || "No additional reasoning provided."}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-gray-500">No proposals analyzed yet.</div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 bg-white">
      <div className="flex items-start gap-3">
        <div className="size-8 shrink-0 items-center justify-center rounded-full bg-background ring-1 ring-border p-2 flex">
          <SparklesIcon size={16} />
        </div>
      </div>

      <div className="max-w-6xl mx-8 items-center">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
          </div>
          <div className="ml-4">
            <div className="inline-flex rounded-lg bg-white ring-1 ring-border overflow-hidden">
              <button
                onClick={() => router.push("?tab=summary")}
                className={cn(
                  "px-5 py-2 text-sm font-medium focus:outline-none",
                  activeTab === "summary" ? "bg-ocean text-white" : "text-gray-600 hover:bg-slate-50"
                )}
              >
                Summary
              </button>
              <button
                onClick={() => router.push("?tab=matrix")}
                className={cn(
                  "px-5 py-2 text-sm font-medium focus:outline-none border-l border-gray-100",
                  activeTab === "matrix" ? "bg-ocean text-white" : "text-gray-600 hover:bg-slate-50"
                )}
              >
                Evaluation Matrix
              </button>
              <button
                onClick={() => router.push("?tab=details")}
                className={cn(
                  "px-5 py-2 text-sm font-medium focus:outline-none border-l border-gray-100",
                  activeTab === "details" ? "bg-ocean text-white" : "text-gray-600 hover:bg-slate-50"
                )}
              >
                Detailed Analysis
              </button>
            </div>
          </div>
        </div>

        <div className="mt-2">
          {activeTab === "summary" && <SummaryTab />}
          {activeTab === "matrix" && <MatrixTab />}
          {activeTab === "details" && <DetailsTab />}
        </div>

        <section className="p-4 mt-6">
          <h2 className="font-medium mb-3">Need help understanding this comparison?</h2>

          <div className="flex flex-wrap gap-2 mb-4">
            {SUGGESTIONS.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => handleSuggestionClickButton(suggestion)}
                onKeyDown={(e) => handleSuggestionKeyDown(e, suggestion)}
                className="px-4 py-2 text-sm rounded-lg border border-input bg-white hover:bg-slate-50 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="space-y-3 mb-4">
            {messages.map((msg, index) => (
              <PreviewMessage key={msg.id} message={msg} />
            ))}


            {isLoading && (
              <div className="flex gap-3 mb-3 max-w-[85%] justify-start">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background ring-1 ring-border">
                  <SparklesIcon size={14} />
                </div>
                <div className="rounded-xl px-4 py-3 text-sm bg-muted text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <div className="font-medium">{loadingMessage}</div>
                    <div className="flex">
                      <span className="animate-bounce">.</span>
                      <span className="animate-bounce" style={{ animationDelay: '0.1s' }}>.</span>
                      <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <CustomMultimodalInput
            value={input}
            onChange={handleInputChange}
            onSubmit={handleSubmit}
            disabled={isLoading}
          />
        </section>
      </div>
    </div>
  );
}