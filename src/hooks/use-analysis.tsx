"use client";

import { useCallback, useRef, useState } from "react";
import { normalizeBackendSubmission } from "@/lib/analyze";


export function useAnalyze() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef<boolean>(false);

  const uploadFiles = useCallback(async (formData: FormData) => {
    if (inFlightRef.current) {
      throw new Error("Request already in progress");
    }
    inFlightRef.current = true;
    setLoading(true);
    setError(null);

    try {
      if (formData.has("context") && !formData.has("instructions")) {
        const ctx = formData.get("context");
        if (typeof ctx === "string") {
          formData.set("instructions", ctx);
        } else if (ctx instanceof Blob) {
          try {
            const txt = await ctx.text();
            formData.set("instructions", txt);
          } catch (error) {
            console.warn("[useAnalyze] Failed to convert context blob to text", error);
          }
        }
      }


      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        let errorText = await response.text();
        try {
          const errorJson = JSON.parse(errorText);
          errorText = errorJson.error || errorText;
        } catch (error){
          setError((error as Error).message);
        }
        if (response.status === 401) {
          throw new Error("Authentication failed: " + (errorText || "Please log in again."));
        }
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      const json = await response.json();
      const normalized = normalizeBackendSubmission(json);
      try {
        sessionStorage.setItem("currentAnalysis", JSON.stringify(normalized));
      } catch (error){ 
        setError((error as Error).message);
      }

      try {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("analysis:created", { detail: normalized }));
        }
      } catch (error) {
        setError((error as Error).message);
      }

      return normalized;
    } catch (error) {
      setError((error as Error).message);
      throw error;
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  return { loading, error, uploadFiles };
}

