export type InsurancePlanCategory =
  | "health"
  | "life"
  | "accident"
  | "critical_illness"
  | "dental"
  | "vision"
  | "wellness";

export interface InsurancePlan {
  id: string;
  name: string;
  category: InsurancePlanCategory;
  shortDescription: string;
  coverageLabel: string;
  premiumLabel: string;
  features: string[];
  badge?: string;
  isRecommended?: boolean;
}

export type PolicyStatus = "Active" | "Pending" | "Expired" | "Cancelled";

export interface PolicyMember {
  relation: "self" | "spouse" | "child" | "parent" | "other";
  name: string;
  age?: number;
}

export interface Policy {
  id: string;
  policyNumber: string;
  planId: string;
  planName: string;
  status: PolicyStatus;
  coverageSummary: string;
  startDate: string;
  endDate: string;
  members: PolicyMember[];
  insurerName: string;
  tpaName?: string;
}

export type ClaimType = "Cashless" | "Reimbursement";
export type ClaimStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Need Info"
  | "Approved"
  | "Rejected"
  | "Paid";

export interface ClaimTimelineStep {
  step: string;
  completed: boolean;
  date: string;
}

export interface Claim {
  id: string;
  policyId: string;
  policyName: string;
  type: ClaimType;
  amountLabel: string;
  hospitalOrProvider?: string;
  filedOn: string;
  status: ClaimStatus;
  statusColorClassName: string;
  progress: number;
  timeline: ClaimTimelineStep[];
  nextAction?: string;
  note?: string;
}

export interface WellnessProfile {
  score: number;
  trend: "up" | "down" | "flat";
  lastUpdated: string;
  highlights: string[];
  nextRecommendedAction: string;
}

export interface EmployeeInsuranceSnapshot {
  employeeName: string;
  companyName: string;
  employeeId: string;
  recommendedPlans: InsurancePlan[];
  catalogPlans: InsurancePlan[];
  policies: Policy[];
  claims: Claim[];
  wellness: WellnessProfile;
}

