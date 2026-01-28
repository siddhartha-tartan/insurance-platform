import React, { useMemo, useState } from "react";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { CoveragePlan, PurchasePlan, Quote, SumInsuredMode } from "@/mockBackend/types";
import { formatDateTimeInIndia } from "@/mockBackend/utils";
import { parseCsv, toCsv, validateQuoteEmployeeCsv } from "@/mockBackend/csv";

interface BrokerContentProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

function downloadText(filename: string, content: string, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function canDeleteQuote(q: Quote): boolean {
  return q.status === "Draft" || q.status === "Tentative" || q.status === "QuoteFailed";
}

export const BrokerContent: React.FC<BrokerContentProps> = ({ activeTab, onTabChange }) => {
  const { state, actions } = useMockBackend();

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [createStep, setCreateStep] = useState<"select_plan" | "details">("select_plan");
  const [plan, setPlan] = useState<PurchasePlan | null>(null);
  const [coverage, setCoverage] = useState<CoveragePlan>("Employee");
  const [previousInsurerId, setPreviousInsurerId] = useState<string>("");
  const [sumInsuredMode, setSumInsuredMode] = useState<SumInsuredMode>("SameForAll");
  const [sumInsuredAmount, setSumInsuredAmount] = useState<number>(500000);
  const [employeeCsvFile, setEmployeeCsvFile] = useState<File | null>(null);
  const [employeeCsvErrors, setEmployeeCsvErrors] = useState<string[]>([]);
  const [employeeCsvSummary, setEmployeeCsvSummary] = useState<{ rows: number; employees: number } | null>(null);

  const [policyAgreementFile, setPolicyAgreementFile] = useState<File | null>(null);
  const [claimSummaryFile, setClaimSummaryFile] = useState<File | null>(null);
  const [claimMisFile, setClaimMisFile] = useState<File | null>(null);

  const quotesSorted = useMemo(() => {
    const fav = state.favorites.brokerQuoteId;
    const q = search.trim().toLowerCase();
    const base = state.quotes.filter((x) => {
      if (!q) return true;
      return (
        x.code.toLowerCase().includes(q) ||
        x.plan.toLowerCase().includes(q) ||
        x.coverage.toLowerCase().includes(q) ||
        x.status.toLowerCase().includes(q)
      );
    });
    base.sort((a, b) => {
      const af = fav && a.id === fav ? 1 : 0;
      const bf = fav && b.id === fav ? 1 : 0;
      if (af !== bf) return bf - af;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return base;
  }, [state.quotes, state.favorites.brokerQuoteId, search]);

  const validateAndSummarizeCsv = async (file: File, requireSI: boolean) => {
    const text = await file.text();
    const parsed = parseCsv(text);
    const res = validateQuoteEmployeeCsv(parsed.rows, { requireSumInsuredColumn: requireSI });
    setEmployeeCsvErrors(res.errors);
    if (res.valid) {
      const empIds = new Set(parsed.rows.map((r) => (r["Employee ID"] ?? r["employee_id"] ?? r["employeeId"] ?? "").trim()).filter(Boolean));
      setEmployeeCsvSummary({ rows: parsed.rows.length, employees: empIds.size });
    } else {
      setEmployeeCsvSummary(null);
    }
  };

  const mockUploadEmployeeCsv = async () => {
    const baseHeaders = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date"];
    const headers = sumInsuredMode === "DifferentByEmployee" ? [...baseHeaders, "Sum Insured"] : baseHeaders;
    const rows: Record<string, string | number>[]= [
      {
        "Employee ID": "EMP10001",
        Relationship: "Self",
        "Member Name": "Priya Mehta",
        DOB: "02-11-1996",
        Gender: "Female",
        Email: "priya.mehta@democorp.com",
        Mobile: "9811122233",
        "Joining Date": "10-07-2023",
        ...(sumInsuredMode === "DifferentByEmployee" ? { "Sum Insured": 500000 } : {}),
      },
      {
        "Employee ID": "EMP10001",
        Relationship: "Spouse",
        "Member Name": "Rohan Mehta",
        DOB: "11-03-1995",
        Gender: "Male",
        Email: "",
        Mobile: "",
        "Joining Date": "",
        ...(sumInsuredMode === "DifferentByEmployee" ? { "Sum Insured": "" } : {}),
      },
      {
        "Employee ID": "EMP10002",
        Relationship: "Self",
        "Member Name": "Amit Kumar",
        DOB: "21-05-1991",
        Gender: "Male",
        Email: "amit.kumar@democorp.com",
        Mobile: "9899001122",
        "Joining Date": "15-01-2021",
        ...(sumInsuredMode === "DifferentByEmployee" ? { "Sum Insured": 300000 } : {}),
      },
    ];
    const csv = toCsv(headers, rows);
    const f = new File([csv], `employee_upload_${sumInsuredMode === "DifferentByEmployee" ? "different_si" : "same_si"}.csv`, { type: "text/csv" });
    setEmployeeCsvFile(f);
    await validateAndSummarizeCsv(f, sumInsuredMode === "DifferentByEmployee");
  };

  const makeDocFile = (fileName: string) => {
    // Minimal placeholder bytes; stored as data URL by mock backend.
    const content = `Document: ${fileName}\nGenerated: ${new Date().toISOString()}\n`;
    return new File([content], fileName, { type: "application/pdf" });
  };

  const uploadRequiredDocs = () => {
    setPolicyAgreementFile(makeDocFile("policy_agreement.pdf"));
    setClaimSummaryFile(makeDocFile("claim_summary.pdf"));
    setClaimMisFile(makeDocFile("claim_mis.pdf"));
  };

  const resetCreate = () => {
    setCreateError(null);
    setCreateStep("select_plan");
    setPlan(null);
    setCoverage("Employee");
    setPreviousInsurerId("");
    setSumInsuredMode("SameForAll");
    setSumInsuredAmount(500000);
    setEmployeeCsvFile(null);
    setEmployeeCsvErrors([]);
    setEmployeeCsvSummary(null);
    setPolicyAgreementFile(null);
    setClaimSummaryFile(null);
    setClaimMisFile(null);
  };

  const choosePlan = (next: PurchasePlan) => {
    setCreateError(null);
    setPlan(next);
    setCreateStep("details");
    // Reset plan-dependent fields when switching types.
    if (next !== "Rollover") setPreviousInsurerId("");
    if (next === "New") {
      setPolicyAgreementFile(null);
      setClaimSummaryFile(null);
      setClaimMisFile(null);
    }
  };

  const createQuote = async (status: Quote["status"]) => {
    setCreateError(null);
    if (!plan) {
      setCreateError("Select a plan type to continue.");
      setCreateStep("select_plan");
      return;
    }
    if (plan === "Rollover" && !previousInsurerId) {
      setCreateError("Select the previous insurer for rollover.");
      return;
    }
    if (sumInsuredMode === "SameForAll" && (!Number.isFinite(sumInsuredAmount) || sumInsuredAmount <= 0)) {
      setCreateError("Select a valid Sum Insured amount.");
      return;
    }
    if (!employeeCsvFile) {
      setCreateError(sumInsuredMode === "DifferentByEmployee" ? "Upload the employee CSV (with Sum Insured)." : "Upload the employee CSV.");
      return;
    }
    if (employeeCsvErrors.length > 0) {
      setCreateError("Fix CSV validation errors before submitting.");
      return;
    }
    if ((plan === "Renewal" || plan === "Rollover") && (!policyAgreementFile || !claimSummaryFile || !claimMisFile)) {
      setCreateError("Upload Policy Agreement, Claim Summary, and Claim MIS documents.");
      return;
    }

    const employeeCsvFileId = await actions.storeBrowserFile("QuoteCSV", employeeCsvFile);
    const policyAgreementFileId = policyAgreementFile ? await actions.storeBrowserFile("QuoteDoc", policyAgreementFile) : undefined;
    const claimSummaryFileId = claimSummaryFile ? await actions.storeBrowserFile("QuoteDoc", claimSummaryFile) : undefined;
    const claimMisFileId = claimMisFile ? await actions.storeBrowserFile("QuoteDoc", claimMisFile) : undefined;

    actions.createQuote({
      createdBy: { role: "crm", name: "Sales Admin" },
      plan,
      coverage,
      previousInsurerId: plan === "Rollover" ? previousInsurerId : undefined,
      sumInsuredMode,
      sumInsuredAmount: sumInsuredMode === "SameForAll" ? sumInsuredAmount : undefined,
      employeeCsvFileId,
      policyAgreementFileId,
      claimSummaryFileId,
      claimMisFileId,
      status,
    });

    setShowCreate(false);
    resetCreate();
    onTabChange("quotes");
  };

  const downloadTemplate = (kind: "same" | "different" | "quote_creation") => {
    const baseHeaders = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date"];
    const headers = kind === "different" ? [...baseHeaders, "Sum Insured"] : baseHeaders;
    const rows = [
      {
        "Employee ID": "EMP10001",
        Relationship: "Self",
        "Member Name": "Priya Mehta",
        DOB: "02-11-1996",
        Gender: "Female",
        Email: "priya.mehta@democorp.com",
        Mobile: "9811122233",
        "Joining Date": "10-07-2023",
        ...(kind === "different" ? { "Sum Insured": "500000" } : {}),
      },
      {
        "Employee ID": "EMP10001",
        Relationship: "Spouse",
        "Member Name": "Rohan Mehta",
        DOB: "11-03-1995",
        Gender: "Male",
        Email: "",
        Mobile: "",
        "Joining Date": "",
        ...(kind === "different" ? { "Sum Insured": "" } : {}),
      },
      {
        "Employee ID": "EMP10001",
        Relationship: "Child",
        "Member Name": "Aarav Mehta",
        DOB: "05-10-2022",
        Gender: "Male",
        Email: "",
        Mobile: "",
        "Joining Date": "",
        ...(kind === "different" ? { "Sum Insured": "" } : {}),
      },
    ];
    const csv = toCsv(headers, rows);
    const fileName =
      kind === "same"
        ? "template_same_sum_insured.csv"
        : kind === "different"
          ? "template_different_sum_insured.csv"
          : "template_quote_creation.csv";
    downloadText(fileName, csv, "text/csv");
  };

  const InsurersList = () => (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Insurers</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Fetched from the insurer console (mock backend).</p>
      <div className="space-y-2">
        {state.insurers.map((i) => (
          <div key={i.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{i.name}</p>
              <p className="text-xs text-gray-500">{i.code}</p>
            </div>
            <Badge className={i.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>{i.isActive ? "Active" : "Inactive"}</Badge>
          </div>
        ))}
      </div>
    </Card>
  );

  if (activeTab === "insurers") {
    return (
      <PageTransition pageKey={activeTab}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <InsurersList />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition pageKey={activeTab}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Quotes</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Create and manage New / Renewal / Rollover quote proposals.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => downloadTemplate("same")}>
              Download CSV (Same SI)
            </Button>
            <Button variant="outline" onClick={() => downloadTemplate("different")}>
              Download CSV (Different SI)
            </Button>
            <Button onClick={() => { resetCreate(); setShowCreate(true); }}>Create Quote</Button>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by code, plan, status..." />
          </div>
          <Badge variant="secondary">{quotesSorted.length} quotes</Badge>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Fav</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quote Code</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Coverage</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">SI Mode</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {quotesSorted.map((q) => {
                  const isFav = state.favorites.brokerQuoteId === q.id;
                  return (
                    <tr key={q.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          className={`text-xl leading-none ${isFav ? "text-yellow-500" : "text-gray-300 hover:text-gray-400"}`}
                          onClick={() => actions.setFavoriteQuote("broker", isFav ? undefined : q.id)}
                          aria-label="Toggle favourite"
                        >
                          ★
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{q.code}</p>
                        <p className="text-xs text-gray-500">{q.id.slice(-8)}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{q.plan}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{q.coverage}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {q.sumInsuredMode}
                        {q.sumInsuredMode === "SameForAll" && q.sumInsuredAmount ? <span className="text-xs text-gray-500"> • ₹{q.sumInsuredAmount.toLocaleString("en-IN")}</span> : null}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className={q.status === "SubmittedToInsurer" ? "bg-blue-100 text-blue-700" : q.status === "QuoteFailed" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}>
                          {q.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatDateTimeInIndia(q.createdAt)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          {canDeleteQuote(q) && (
                            <Button size="sm" variant="outline" onClick={() => actions.deleteQuote(q.id)}>
                              Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {quotesSorted.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                      No quotes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Modal
        open={showCreate}
        title={createStep === "select_plan" ? "Select quote type" : "Create quote"}
        description={createStep === "select_plan" ? "Pick the plan type first. We’ll tailor the form accordingly." : "Validates CSV only (no computations)."}
        onClose={() => setShowCreate(false)}
        maxWidthClassName="max-w-3xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{createError ?? ""}</div>
            <div className="flex gap-2">
              {createStep === "details" && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setCreateError(null);
                    setCreateStep("select_plan");
                  }}
                >
                  Back
                </Button>
              )}
              <Button variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              {createStep === "select_plan" ? null : (
                <>
                  <Button variant="outline" onClick={() => void createQuote("Draft")}>
                    Save Draft
                  </Button>
                  <Button onClick={() => void createQuote("SubmittedToInsurer")}>Submit</Button>
                </>
              )}
            </div>
          </div>
        }
      >
        {createStep === "select_plan" ? (
          <div className="grid md:grid-cols-3 gap-3">
            {(
              [
                {
                  key: "New" as const,
                  title: "New",
                  subtitle: "Fresh quote for a new policy year",
                  bullets: ["No prior-policy docs required", "Upload employee CSV", "Submit to insurer"],
                },
                {
                  key: "Renewal" as const,
                  title: "Renewal",
                  subtitle: "Renew existing policy with claims context",
                  bullets: ["Requires: policy agreement", "Requires: claim summary + MIS", "Upload employee CSV"],
                },
                {
                  key: "Rollover" as const,
                  title: "Rollover",
                  subtitle: "Move from a previous insurer",
                  bullets: ["Select previous insurer", "Requires: policy + claims docs", "Upload employee CSV"],
                },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                onClick={() => choosePlan(p.key)}
                className="text-left rounded-2xl border border-gray-200 dark:border-gray-700 hover:border-primary/60 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-gray-900 dark:text-white">{p.title}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">{p.subtitle}</div>
                  </div>
                  <Badge className="bg-primary/10 text-primary dark:bg-primary/20">Select</Badge>
                </div>
                <ul className="mt-3 space-y-1">
                  {p.bullets.map((b, idx) => (
                    <li key={idx} className="text-xs text-gray-700 dark:text-gray-300 flex gap-2">
                      <span className="text-primary">•</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{plan}</Badge>
                <span className="text-xs text-gray-500">Quote type</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCreateError(null);
                  setCreateStep("select_plan");
                }}
              >
                Change plan
              </Button>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mt-4">
              <div className="md:col-span-3">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Coverage plan *</label>
                <select
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value as CoveragePlan)}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="Employee">Employee</option>
                  <option value="Employee+Spouse+Children">Employee + Spouse + Children</option>
                  <option value="Employee+Spouse+Children+Parents">Employee + Spouse + Children + Parents</option>
                </select>
              </div>
              {plan === "Rollover" && (
                <div className="md:col-span-3">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Previous insurer *</label>
                  <select
                    value={previousInsurerId}
                    onChange={(e) => setPreviousInsurerId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                  >
                    <option value="">Select…</option>
                    {state.insurers.filter((i) => i.isActive).map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

        <div className="mt-5">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Sum Insured mode *</label>
          <div className="flex gap-2 mt-2">
            <Button
              variant={sumInsuredMode === "SameForAll" ? "default" : "outline"}
              size="sm"
              onClick={() => setSumInsuredMode("SameForAll")}
            >
              Same for all employees
            </Button>
            <Button
              variant={sumInsuredMode === "DifferentByEmployee" ? "default" : "outline"}
              size="sm"
              onClick={() => setSumInsuredMode("DifferentByEmployee")}
            >
              Different by employee (CSV)
            </Button>
          </div>
        </div>

        {sumInsuredMode === "SameForAll" && (
          <div className="mt-4">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Sum Insured amount *</label>
            <div className="flex gap-2 mt-2">
              <select
                value={sumInsuredAmount}
                onChange={(e) => setSumInsuredAmount(Number(e.target.value))}
                className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
              >
                {[200000, 300000, 500000, 1000000, 1500000].map((v) => (
                  <option key={v} value={v}>
                    ₹{v.toLocaleString("en-IN")}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                value={sumInsuredAmount}
                onChange={(e) => setSumInsuredAmount(Number(e.target.value))}
                className="max-w-[220px]"
              />
            </div>
            <p className="text-[11px] text-gray-500 mt-1">If SI is same, upload CSV without SI values.</p>
          </div>
        )}

        <div className="mt-6">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Employee CSV *</p>
                <p className="text-xs text-gray-500">
                  {sumInsuredMode === "DifferentByEmployee"
                    ? "Upload CSV with employee-wise Sum Insured (required on Self row)."
                    : "Upload CSV without Sum Insured values."}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => downloadTemplate(sumInsuredMode === "DifferentByEmployee" ? "different" : "same")}>
                  Download template
                </Button>
              </div>
            </div>
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={() => void mockUploadEmployeeCsv()}>
                Upload CSV
              </Button>
              {employeeCsvFile && (
                <p className="text-[11px] text-gray-500 mt-2">
                  Uploaded: <span className="font-medium">{employeeCsvFile.name}</span>
                </p>
              )}
            </div>
            {employeeCsvSummary && employeeCsvErrors.length === 0 && (
              <div className="mt-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                  Valid CSV • {employeeCsvSummary.employees} employees • {employeeCsvSummary.rows} rows
                </p>
              </div>
            )}
            {employeeCsvErrors.length > 0 && (
              <div className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">Validation errors</p>
                <ul className="list-disc ml-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                  {employeeCsvErrors.slice(0, 10).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>

        {(plan === "Renewal" || plan === "Rollover") && (
          <div className="mt-6">
            <Card className="p-4">
              <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Required documents *</p>
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-xs text-gray-500">Upload the required documents below.</p>
                <Button variant="outline" size="sm" onClick={uploadRequiredDocs}>
                  Upload documents
                </Button>
              </div>
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Policy Agreement</label>
                  <Button variant="outline" size="sm" onClick={() => setPolicyAgreementFile(makeDocFile("policy_agreement.pdf"))}>
                    Upload
                  </Button>
                  {policyAgreementFile && <p className="text-[11px] text-gray-500 mt-1 truncate">{policyAgreementFile.name}</p>}
                </div>
                <div>
                  <label className="text-xs text-gray-600">Claim Summary</label>
                  <Button variant="outline" size="sm" onClick={() => setClaimSummaryFile(makeDocFile("claim_summary.pdf"))}>
                    Upload
                  </Button>
                  {claimSummaryFile && <p className="text-[11px] text-gray-500 mt-1 truncate">{claimSummaryFile.name}</p>}
                </div>
                <div>
                  <label className="text-xs text-gray-600">Claim MIS</label>
                  <Button variant="outline" size="sm" onClick={() => setClaimMisFile(makeDocFile("claim_mis.pdf"))}>
                    Upload
                  </Button>
                  {claimMisFile && <p className="text-[11px] text-gray-500 mt-1 truncate">{claimMisFile.name}</p>}
                </div>
              </div>
            </Card>
          </div>
        )}
          </>
        )}
      </Modal>
    </PageTransition>
  );
};

