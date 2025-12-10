"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AnalysisClient from "../analysis-client";
import Sidepanel from "../sidepanel";
import type { AnalysisData } from "../types";
import { LoadingCardSpinner } from "@/features/shared/loading-spinner";

export default function ComparativeAnalysisViewPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  
  const [collapsed, setCollapsed] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAnalysis() {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/analyze?id=${id}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch analysis: ${response.status}`);
        }
        
        const data = await response.json();
        setAnalysisData(data);
      } catch (err) {
        console.error("Failed to fetch analysis:", err);
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchAnalysis();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-white text-slate-800">
        <div className="flex-1 flex items-center justify-center">
          <LoadingCardSpinner />
        </div>
      </div>
    );
  }

  if (error || !analysisData) {
    return (
      <div className="flex min-h-screen bg-white text-slate-800">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-800">Analysis not found</h2>
            <p className="mt-2 text-gray-600">
              {error || "This analysis doesn't exist or you don't have access to it."}
            </p>
            <button
              onClick={() => router.push("/app/subject/list")}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Back to List
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white text-slate-800">
      <Sidepanel
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        analysisData={analysisData}
        loading={false}
      />

      <div className="flex-1">
        <AnalysisClient analysisData={analysisData} loading={false} />
      </div>
    </div>
  );
}