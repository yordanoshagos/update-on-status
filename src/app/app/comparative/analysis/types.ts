export type Proposal = {
  organization_name: string;
  filename: string;
  recommendation: string;
  budget: string;
  timeline: string;
  overall_alignment_score: number;
  alignment: {
    what_text: string;
    what_aligned: boolean;
    how_text: string;
    how_aligned: boolean;
    who_text: string;
    who_aligned: boolean;
    why_text: string;
  };
  evidence: {
    what: string[];
    how: string[];
    who: string[];
  };
  verification: {
    org_name: string;
    name_confidence: number;
    verified: boolean;
    ein: string | number;
    legal_name: string;
    irs_confidence: number;
    revenue: number | null;
    assets: number | null;
    tax_status: string;
    filing_status: string;
    tax_year: string;
    sanction_checked: boolean;
    sanction_clear: boolean | null;
    sanction_details: any[];
    sanction_lists: any[];
    risk_level: string;
    verified_at: string;
  };
};

export type RfpSummary = {
  title?: string;
  executive_summary: string;
  key_requirements: string[];
  target_population: string;
  budget_range: string;
  timeline_expectations: string;
  evaluation_criteria: string[];
};

export type FinalRecommendation = {
  final_recommendation: string;
  recommended_proposal: string;
  recommended_organization: string;
  comparative_analysis: string;
  key_findings: string[];
  selection_criteria_used: {
    primary_factors: string[];
    risk_considerations: string[];
    value_assessment: string[];
  };
};

export type AnalysisData = {
  rfp_id: string;
  rfp_title: string;
  rfp_file_url?: string | null;
  rfp_summary: RfpSummary;
  proposals: Proposal[];
  final_recommendation?: FinalRecommendation;
  analysis_type?: string;
  instructions?: string;
};