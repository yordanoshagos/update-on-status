"use client";

import React, { useEffect, useState } from "react";
import AnalysisClient from "./analysis-client";
import Sidepanel from "./sidepanel";
import type { AnalysisData } from "./types";
import { useAnalyze } from "@/hooks/use-analysis";
import { LoadingCardSpinner } from "@/features/shared/loading-spinner";



export default function AnalysisPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { loading: uploadLoading } = useAnalyze();

  useEffect(() => {
    let mounted = true;

    try {
      const cached = sessionStorage.getItem("currentAnalysis");
      if (cached) {
        const parsed = JSON.parse(cached) as AnalysisData;
        if (mounted) {
          setAnalysisData(parsed);
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      setError((error as Error).message)
    }

    if (mounted) {
      setAnalysisData(null);
      setLoading(false);
    }

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent;
      const normalized = custom?.detail as AnalysisData | null | undefined;
      if (normalized) {
        setAnalysisData(normalized);
        setLoading(false);
        try { sessionStorage.setItem("currentAnalysis", JSON.stringify(normalized)); } catch { }
      }
    };
    window.addEventListener("analysis:created", handler as EventListener);
    return () => {
      window.removeEventListener("analysis:created", handler as EventListener);
    };
  }, []);

  if (loading || uploadLoading) {
    return (
      <div className="flex min-h-screen bg-white text-slate-800">
        <div className="flex-1 flex items-center justify-center">
          <LoadingCardSpinner />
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
        loading={loading || uploadLoading}
      />

      <div className="flex-1">
        <AnalysisClient analysisData={analysisData} loading={loading || uploadLoading} />
      </div>
    </div>
  );
}