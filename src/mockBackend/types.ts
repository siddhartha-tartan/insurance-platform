export type UserRole = "employee" | "hr" | "broker" | "insurer" | "crm";

export type Gender = "Male" | "Female" | "Other";

export type Relationship = "Self" | "Spouse" | "Child" | "Parent";

export type PolicySelection = {
  gmc: boolean;
  gpa: boolean;
  topup: boolean;
};

export type EmployeeStatus = "Active" | "Inactive";

export interface Dependent {
  id: string;
  relationship: Exclude<Relationship, "Self">;
  name: string;
  dob: string; // ISO date YYYY-MM-DD
  gender: Gender;
  status: "Active" | "Removed";
  createdAt: string; // ISO datetime
  removedAt?: string; // ISO datetime
}

export interface Employee {
  employeeId: string;
  name: string;
  email: string;
  mobile: string;
  joiningDate: string; // ISO date YYYY-MM-DD
  dob: string; // ISO date YYYY-MM-DD
  gender: Gender;
  sumInsured: number; // INR
  policies: PolicySelection;
  status: EmployeeStatus;
  lastEndorsedAt?: string; // ISO datetime
  // Optional add-ons (e.g., voluntary top-up)
  topupSumInsured?: number; // INR (additional over base)
  topupActivatedAt?: string; // ISO datetime
  dependents: Dependent[];
}

export type EndorsementStatus =
  | "PendingApproval"
  | "PendingOnInsurer"
  | "Active"
  | "Inactive"
  | "Rejected";

export type EndorsementSource = "Employee" | "HR" | "CSV" | "HRMS";

export type EndorsementAction =
  | "AddEmployee"
  | "RemoveEmployee"
  | "AddDependent"
  | "RemoveDependent"
  | "BuyTopup";

export type DependentEventType =
  | "Marriage"
  | "Divorce"
  | "Childbirth"
  | "Death"
  | "ParentDeath";

export interface EndorsementApproval {
  status: "Pending" | "Approved" | "Rejected";
  by?: string;
  at?: string; // ISO datetime
  comments?: string;
}

export interface EndorsementInsurerResult {
  status: "Pending" | "Confirmed" | "Failed";
  by?: string;
  at?: string; // ISO datetime
  remarks?: string;
}

export interface EndorsementBatch {
  id: string;
  createdAt: string; // ISO datetime
  createdBy: { role: UserRole; name: string };
  source: EndorsementSource;
  total: number;
}

export type EndorsementPayload =
  | {
      action: "AddEmployee";
      employee: Omit<Employee, "status" | "lastEndorsedAt">;
    }
  | {
      action: "RemoveEmployee";
      employeeId: string;
      reason: string;
      leavingDate: string; // ISO date YYYY-MM-DD
    }
  | {
      action: "AddDependent";
      employeeId: string;
      eventType: DependentEventType;
      eventDate: string; // ISO date YYYY-MM-DD
      proofProvided?: boolean;
      dependent: Omit<Dependent, "status" | "createdAt" | "removedAt">;
    }
  | {
      action: "RemoveDependent";
      employeeId: string;
      eventType: DependentEventType;
      eventDate: string; // ISO date YYYY-MM-DD
      documentProvided?: boolean;
      dependentId: string;
    }
  | {
      action: "BuyTopup";
      employeeId: string;
      topupPlanId: string;
      topupSumInsured: number; // INR (additional cover)
      coverageType: "Self" | "Family";
      // Optional deductible for top-up/super top-up
      deductible?: number; // INR
      premiumAmount: number; // INR
      premiumFrequency: "Monthly" | "Annual";
      paymentMethod: "UPI_Autopay" | "Card" | "PayrollDeduction";
      startDate: string; // ISO date YYYY-MM-DD
      consent: {
        termsAccepted: boolean;
        medicalDeclarationAccepted: boolean;
      };
    };

export interface EndorsementRequest {
  id: string;
  orderId: string; // Maximus order id
  batchId?: string;
  source: EndorsementSource;
  createdAt: string; // ISO datetime
  requestedBy: { role: UserRole; name: string };
  employeeId: string;
  employeeName: string;
  action: EndorsementAction;
  status: EndorsementStatus;
  payload: EndorsementPayload;
  approval: EndorsementApproval;
  insurer: EndorsementInsurerResult;
  lastUpdatedAt: string; // ISO datetime
}

export type CDTransactionStatus = "Success" | "Failed" | "Processing" | "Canceled";
export type CDTransactionType = "Top-up" | "Purchase" | "Refund" | "Endorsement";

export type TransactionTimelineState =
  | "Initiated"
  | "Processing"
  | "Success"
  | "Failed"
  | "Canceled";

export interface TransactionTimelineItem {
  state: TransactionTimelineState;
  at: string; // ISO datetime
  note?: string;
}

export interface CDTransaction {
  id: string;
  type: CDTransactionType;
  status: CDTransactionStatus;
  amount: number; // INR; credits positive, debits negative
  createdAt: string; // ISO datetime
  reference?: string; // UTR/cheque/reference
  description?: string;
  relatedEndorsementId?: string;
  invoiceId: string;
  timeline: TransactionTimelineItem[];
}

export interface BankDetails {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  branch?: string;
}

export interface Insurer {
  id: string;
  name: string;
  code: string;
  bankDetails?: BankDetails;
  createdAt: string; // ISO datetime
  isActive: boolean;
}

export type StoredFileKind =
  | "EndorsementCSV"
  | "QuoteCSV"
  | "QuoteDoc"
  | "CDInvoice"
  | "CDStatement";

export interface StoredFile {
  id: string;
  kind: StoredFileKind;
  fileName: string;
  mimeType: string;
  data: string; // CSV text or data URL
  uploadedAt: string; // ISO datetime
}

export type PurchasePlan = "New" | "Renewal" | "Rollover";
export type CoveragePlan =
  | "Employee"
  | "Employee+Spouse+Children"
  | "Employee+Spouse+Children+Parents";

export type SumInsuredMode = "SameForAll" | "DifferentByEmployee";

export type QuoteStatus =
  | "Draft"
  | "Tentative"
  | "SubmittedToInsurer"
  | "QuoteFailed"
  | "FinalPremiumShared"
  | "PaymentApproved"
  | "PaymentRejected";

export interface Quote {
  id: string;
  code: string; // DDMMYYYYXXX
  createdAt: string; // ISO datetime
  createdBy: { role: UserRole; name: string };
  plan: PurchasePlan;
  coverage: CoveragePlan;
  previousInsurerId?: string; // for rollover
  sumInsuredMode: SumInsuredMode;
  sumInsuredAmount?: number; // if SameForAll
  employeeCsvFileId?: string; // StoredFile id
  quoteCreationCsvFileId?: string; // StoredFile id (optional)
  policyAgreementFileId?: string;
  claimSummaryFileId?: string;
  claimMisFileId?: string;
  status: QuoteStatus;
  insurerNotes?: string;
}

export type HRJourneyStage =
  | "QuoteSelected"
  | "EmployeeAddition"
  | "EmployeeDataCollated"
  | "PaymentDetailsAdded"
  | "WaitingInsurerApproval"
  | "Completed";

export type EmployeeDataSource = "HRMS" | "CSV" | "SFTP";

export type PaymentMode = "NEFT/RTGS" | "Cheque";

export interface PaymentDetails {
  mode: PaymentMode;
  reference: string;
  amount: number; // INR
  paidAt: string; // ISO datetime
  bankName?: string;
  notes?: string;
}

export interface HRJourney {
  id: string;
  quoteId: string;
  createdAt: string; // ISO datetime
  lastUpdatedAt: string; // ISO datetime
  stage: HRJourneyStage;
  employeeDataSource?: EmployeeDataSource;
  collatedEmployeeCsvFileId?: string;
  finalPremiumAmount?: number; // INR
  finalPremiumUpdatedAt?: string; // ISO datetime
  paymentDetails?: PaymentDetails;
  insurerDecision?: { status: "Pending" | "Approved" | "Rejected"; at?: string; by?: string; reason?: string };
}

export interface MockBackendState {
  employees: Employee[];
  endorsements: EndorsementRequest[];
  endorsementBatches: EndorsementBatch[];
  cd: {
    insurerBankDetails: BankDetails;
    transactions: CDTransaction[];
  };
  insurers: Insurer[];
  files: StoredFile[];
  quotes: Quote[];
  hrJourneys: HRJourney[];
  favorites: {
    hrQuoteId?: string;
    brokerQuoteId?: string;
  };
  meta: {
    seedVersion: number;
    quoteCodeSequenceByDate: Record<string, number>;
  };
}

