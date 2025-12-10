"use client";

import { api } from "@/trpc/react";
import { ArrowRight, Plus, ChevronDown, FileText } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { ComparativeAnalysisListItem } from "@/services/django-api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type AnalysisType = "single" | "comparative";

export function RecentEvaluations() {
  const [analysisType, setAnalysisType] = useState<AnalysisType>("single");
  const [comparativeAnalyses, setComparativeAnalyses] = useState<ComparativeAnalysisListItem[]>([]);
  const [comparativeLoading, setComparativeLoading] = useState(false);

  const { data: singleAnalyses } = api.subject.list.useQuery({
    limit: 3,
  });

  useEffect(() => {
    async function fetchComparative() {
      setComparativeLoading(true);
      try {
        const response = await fetch("/api/analyze", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        
        if (response.ok) {
          const data = await response.json();
          const sorted = data
            .sort((a: ComparativeAnalysisListItem, b: ComparativeAnalysisListItem) => 
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            )
            .slice(0, 3);
          setComparativeAnalyses(sorted);
        }
      } catch (error) {
        console.error("Failed to fetch comparative analyses:", error);
      } finally {
        setComparativeLoading(false);
      }
    }

    fetchComparative();
  }, []);

  const currentData = analysisType === "single" ? singleAnalyses : comparativeAnalyses;
  const isLoading = analysisType === "single" ? false : comparativeLoading;
  const createLink = analysisType === "single" ? "/app/subject" : "/app/comparative/create";

  return (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium">Your Recent Analyses</h2>
        
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg border border-gray-200 bg-mint px-3 py-1.5 text-sm font-medium transition-colors hover:bg-gray-50">
            {analysisType === "single" ? "Single" : "Comparative"}
            <ChevronDown className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => setAnalysisType("single")}
              className={analysisType === "single" ? "bg-gray-100" : ""}
            >
              Single Analysis
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setAnalysisType("comparative")}
              className={analysisType === "comparative" ? "bg-gray-100" : ""}
            >
              Comparative Analysis
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {isLoading ? (
          <div className="col-span-3 flex h-24 items-center justify-center text-sm text-gray-500">
            Loading...
          </div>
        ) : (
          <>
            {analysisType === "single" && singleAnalyses?.map((analysis) => (
              <Link key={analysis.id} href={`/app/subject/${analysis.id}`}>
                <div className="h-24 cursor-pointer rounded-lg border border-gray-200 bg-white p-3 transition-colors hover:border-gray-300">
                  <div className="mb-2 truncate text-sm font-medium">
                    {analysis.title}
                  </div>
                  <div className="space-y-0.5 text-xs text-gray-600">
                    {analysis.documents.slice(0, 2).map((doc, index) => (
                      <div key={index} className="truncate">
                        {doc.name}
                      </div>
                    ))}
                    {analysis.documents.length > 2 && (
                      <div className="text-gray-400">
                        +{analysis.documents.length - 2} more
                      </div>
                    )}
                    {analysis.documents.length === 0 && (
                      <div className="text-gray-400">No documents</div>
                    )}
                  </div>
                </div>
              </Link>
            ))}

            {analysisType === "comparative" && comparativeAnalyses.map((analysis) => (
              <Link key={analysis.id} href={`/app/comparative/analysis/${analysis.id}`}>
                <div className="h-24 cursor-pointer rounded-lg border border-gray-200 bg-white p-3 transition-colors hover:border-gray-300">
                  <div className="mb-2 truncate text-sm font-medium">
                    {analysis.title || `Analysis ${analysis.id.slice(0, 8)}`}
                  </div>
                  <div className="space-y-0.5 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      <span>
                        {analysis.proposal_count} {analysis.proposal_count === 1 ? "proposal" : "proposals"}
                      </span>
                    </div>
                    {analysis.rfp_filename && (
                      <div className="truncate text-gray-500">
                        {analysis.rfp_filename}
                      </div>
                    )}
                    {!analysis.rfp_filename && analysis.instructions && (
                      <div className="truncate text-gray-500">
                        {analysis.instructions.slice(0, 30)}...
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}

            {currentData && currentData.length < 3 && (
              <>
                {Array.from({ length: 3 - currentData.length }, (_, index) => (
                  <div key={`empty-${index}`} className="h-24"></div>
                ))}
              </>
            )}
          </>
        )}

        <Link href={createLink}>
          <div className="flex h-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-3 transition-colors hover:border-gray-400">
            <Plus className="mb-1 h-4 w-4 text-gray-400" />
            <div className="text-xs font-medium text-gray-500">Create</div>
          </div>
        </Link>
      </div>

      {currentData && currentData.length > 0 && (
        <div className="mt-4 flex justify-end">
          <Link
            href="/app/subject/list"
            className="flex items-center gap-1 text-sm text-gray-600 transition-colors hover:text-gray-900"
          >
            See all
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}