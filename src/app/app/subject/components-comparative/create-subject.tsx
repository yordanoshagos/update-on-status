"use client";

import { authClient } from "@/lib/auth-client";
import { LogoSecondary } from "@/components/logo-secondary";
import { LoadingButton } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/react";
import { useState, useMemo, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { ComparativeFileUploadDropzone } from "./analysis-file-upload-dropzone";
import { useAnalyze } from "@/hooks/use-analysis";
import { ComplereLogoLoading } from "@/components/complere-logo-loading";
import { LoadingCardSpinner } from "@/features/shared/loading-spinner";
import { validateInstructions } from "@/lib/analyze";

export function CreateComparativeSubject() {
  const { uploadFiles, loading: analysisLoading } = useAnalyze();
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [context, setContext] = useState("");
  const [rfpFile, setRfpFile] = useState<File | null>(null);
  const [proposalFiles, setProposalFiles] = useState<File[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [contextValidation, setContextValidation] = useState<{ valid: boolean; missing: string[] }>(() => validateInstructions(""));

  const { data } = api.me.get.useQuery();

  useEffect(() => {
    let mounted = true;
    const checkAuth = async () => {
      try {
        const session = await authClient.getSession();
        if (!mounted) return;
        if (session?.data?.session) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          router.push("/signin");
        }
      } catch (error) {
        if (!mounted) return;
        setIsAuthenticated(false);
        router.push("/signin");
      }
    };

    checkAuth();
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleRfpFilesChange = useCallback((files?: File[]) => {
    setRfpFile(files?.[0] ?? null);
  }, []);

  const handleProposalFilesChange = useCallback((files: File[] = []) => {
    setProposalFiles(files);
  }, []);

  const canCreate = useMemo(() => {
    return proposalFiles.length > 0 && (rfpFile !== null || contextValidation.valid);
  }, [proposalFiles, rfpFile, contextValidation]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAuthenticated === false) {
      router.push("/signin");
      return;
    }

    if (proposalFiles.length === 0) {
      toast.error("Please upload at least one proposal");
      return;
    }

    if (!rfpFile && context.trim() === "") {
      toast.error("Please upload an RFP or provide the RFP requirements in the text box");
      return;
    }

    if (!rfpFile && context.trim() !== "" && !contextValidation.valid) {
      toast.error(
        `Your instructions are missing the following required pieces: ${contextValidation.missing.join(
          ", "
        )}. Please add them or upload an RFP.`
      );
      return;
    }

    setLoading(true);

    try {
      const session = await authClient.getSession();
      if (!session?.data?.session) {
        toast.error("Your session has expired. Please log in again.");
        setLoading(false);
        router.push("/signin");
        return;
      }

      const formData = new FormData();
      if (rfpFile) {
        formData.append("rfp", rfpFile);
      }

      proposalFiles.forEach((file) => formData.append("proposals", file));

      if (context.trim()) {
        formData.append("context", context.trim());
      }

      const result = await uploadFiles(formData);

      toast.success("Analysis started successfully!");
      
      // Redirect to the specific analysis view if we have an ID
      if (result?.rfp_id) {
        router.push(`/app/comparative/analysis/${result.rfp_id}`);
      } else {
        // Fallback to list page with comparative tab
        router.push("/app/subject/list");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      if (error?.message?.includes("401") || error?.message?.includes("Authentication")) {
        router.push("/signin");
      } else {
        toast.error(error?.message || "Failed to start analysis");
      }
      setLoading(false);
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="absolute flex items-center justify-center bg-white/20 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-3">
          <ComplereLogoLoading />
          <div className="text-sm font-medium text-gray-600">Just a moment...</div>
        </div>
      </div>
    );
  }

  if (loading || analysisLoading) {
    return (
      <div className="flex-col text-lg">
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white">
          <LoadingCardSpinner />
          <p className="py-2">Analysing, please wait...</p>
        </div>
     
       
      </div>
    );
  }



  return (
    <div className="flex flex-col space-y-8 pb-8 pt-0">
      <div className="flex flex-col justify-center gap-4">
        <LogoSecondary />
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-normal text-gray-900">
            Hi, {data?.firstName}. Let's get started.
          </h1>
          <p className="text-base text-gray-600">
          Start by adding files about a nonprofit, grantee, or proposal. This AI tool is currently in beta, and we welcome your feedback as we work to enhance the experience.          </p>
        </div>
      </div>

      <div className="mb-8 space-y-6">
        <div className="space-y-2">
          <div className="text-base font-semibold text-gray-900">Start with a file:</div>

          <div className="space-y-0 divide-y divide-gray-200">
            <div className="flex items-start gap-3 py-4">
              <label className="flex items-start gap-3 w-full cursor-pointer" onClick={(e) => e.preventDefault()}>
                <input type="checkbox" className="sr-only" checked aria-label="RFPs" readOnly />
                <div
                  aria-hidden
                  className="mt-0.5 h-5 w-5 flex-shrink-0 rounded flex items-center justify-center border-2 bg-cyan-500 border-cyan-500"
                >
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-gray-900">RFPs</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Get research-based feedback on an uploaded RFP or add your own context stating
                    all the requirements to be met by proposals.
                  </div>
                </div>
              </label>
            </div>

            <div className="flex items-start gap-3 py-4">
              <label className="flex items-start gap-3 w-full cursor-pointer" onClick={(e) => e.preventDefault()}>
                <input type="checkbox" className="sr-only" checked aria-label="Proposals" readOnly />
                <div
                  aria-hidden
                  className="mt-0.5 h-5 w-5 flex-shrink-0 rounded flex items-center justify-center border-2 bg-cyan-500 border-cyan-500"
                >
                  <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-gray-900">Proposals</div>
                  <div className="mt-1 text-sm text-gray-600">Formal or informal proposals for funding from grantees.</div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <div>
            <div className="mb-3 text-base font-semibold text-gray-900">Upload an RFP document (optional)</div>
            <div className="mb-4 rounded-md bg-blue-50 border border-gray-200 px-4 py-2.5">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Note:</span> This is optional but if not uploaded, you must specify requirements below for comparison.
              </p>
            </div>
            <ComparativeFileUploadDropzone
              group="rfp"
              label="Drop your RFP file here, or click to browse"
              onFilesChange={handleRfpFilesChange}
            />
          </div>

          <div>
            <Textarea
              placeholder="Specify requirements to be met by the proposals (e.g., budget, timeline, organization name, and key requirements)"
              value={context}
              onChange={(e) => {
                const instructions = e.target.value;
                setContext(instructions);
                setContextValidation(validateInstructions(instructions));
              }}
              className="rounded-md border-gray-300"
              rows={4}
            />
            {!rfpFile && context.trim() !== "" && !contextValidation.valid && (
              <div className="mt-2 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                <div className="font-medium mb-1">Your instructions are missing important pieces:</div>
                <ul className="list-disc list-inside">
                  {contextValidation.missing.map((m) => (
                    <li key={m}>{m.replace(/_/g, " ")}</li>
                  ))}
                </ul>
                <div className="mt-2 text-xs text-yellow-700">Add the missing items above or upload an RFP to proceed.</div>
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-base font-semibold text-gray-900">Upload proposal documents</div>
              <div className="text-sm text-gray-500">{proposalFiles.length}/15 proposals</div>
            </div>

            <ComparativeFileUploadDropzone
              group="proposal"
              multiple
              label="Drop proposal files here, or click to browse"
              onFilesChange={handleProposalFilesChange}
            />
          </div>

          <div className="flex justify-center pt-2">
            <LoadingButton
              type="submit"
              disabled={!canCreate}
              effect="expandIcon"
              size="lg"
              iconPlacement="right"
              icon={SendHorizontal}
              isLoading={loading || analysisLoading}
              className="px-8 py-3 bg-gray-800 hover:bg-gray-800 text-white font-medium rounded-lg "
            >
              Create Analysis
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}