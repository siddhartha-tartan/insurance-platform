import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { EmployeeDataSource, HRJourney, PaymentMode, Quote } from "@/mockBackend/types";
import { formatDateTimeInIndia, generateId, nowIso } from "@/mockBackend/utils";
import { parseCsv, toCsv, validateQuoteEmployeeCsv } from "@/mockBackend/csv";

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

function isoToDDMMYYYY(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export const HRJourneys: React.FC = () => {
  const { state, actions } = useMockBackend();
  const [search, setSearch] = useState("");
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [showJourney, setShowJourney] = useState(false);

  const [source, setSource] = useState<EmployeeDataSource>("HRMS");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>("NEFT/RTGS");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentPaidAt, setPaymentPaidAt] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [paymentNotes, setPaymentNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const quotesSorted = useMemo(() => {
    const fav = state.favorites.hrQuoteId;
    const q = search.trim().toLowerCase();
    const base = state.quotes.filter((x) => {
      if (!q) return true;
      return x.code.toLowerCase().includes(q) || x.plan.toLowerCase().includes(q) || x.status.toLowerCase().includes(q);
    });
    base.sort((a, b) => {
      const af = fav && a.id === fav ? 1 : 0;
      const bf = fav && b.id === fav ? 1 : 0;
      if (af !== bf) return bf - af;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return base;
  }, [state.quotes, state.favorites.hrQuoteId, search]);

  const journeyFor = (quoteId: string): HRJourney | undefined => state.hrJourneys.find((j) => j.quoteId === quoteId);

  const ensureJourney = (q: Quote): HRJourney => {
    const existing = journeyFor(q.id);
    if (existing) return existing;
    const now = nowIso();
    const created: HRJourney = {
      id: generateId("journey"),
      quoteId: q.id,
      createdAt: now,
      lastUpdatedAt: now,
      stage: "QuoteSelected",
      insurerDecision: { status: "Pending" },
    };
    actions.upsertJourney(created);
    return created;
  };

  const openJourney = (q: Quote) => {
    setSelectedQuote(q);
    setShowJourney(true);
    setError(null);
    const j = ensureJourney(q);
    if (j.finalPremiumAmount && j.finalPremiumAmount > 0) setPaymentAmount(j.finalPremiumAmount);
  };

  const collateCsvFromHrms = async (quote: Quote) => {
    const headers = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date"];
    const rows: Record<string, string>[] = [];
    state.employees
      .filter((e) => e.status === "Active")
      .forEach((e) => {
        rows.push({
          "Employee ID": e.employeeId,
          Relationship: "Self",
          "Member Name": e.name,
          DOB: isoToDDMMYYYY(e.dob),
          Gender: e.gender,
          Email: e.email,
          Mobile: e.mobile,
          "Joining Date": isoToDDMMYYYY(e.joiningDate),
        });
        e.dependents
          .filter((d) => d.status === "Active")
          .forEach((d) => {
            rows.push({
              "Employee ID": e.employeeId,
              Relationship: d.relationship,
              "Member Name": d.name,
              DOB: isoToDDMMYYYY(d.dob),
              Gender: d.gender,
              Email: "",
              Mobile: "",
              "Joining Date": "",
            });
          });
      });

    const csv = toCsv(headers, rows);
    const fileId = actions.storeTextFile("QuoteCSV", `hr_employee_data_${quote.code}.csv`, "text/csv", csv);
    const j = ensureJourney(quote);
    const now = nowIso();
    actions.upsertJourney({
      ...j,
      stage: "EmployeeDataCollated",
      employeeDataSource: "HRMS",
      collatedEmployeeCsvFileId: fileId,
      lastUpdatedAt: now,
    });
  };

  const collateFromCsvUpload = async (quote: Quote) => {
    if (!csvFile) {
      setError("Upload a CSV file.");
      return;
    }
    const text = await csvFile.text();
    const parsed = parseCsv(text);
    const res = validateQuoteEmployeeCsv(parsed.rows, { requireSumInsuredColumn: false });
    setCsvErrors(res.errors);
    if (!res.valid) {
      setError("Fix CSV validation errors.");
      return;
    }
    const fileId = await actions.storeBrowserFile("QuoteCSV", csvFile);
    const now = nowIso();
    const existing = ensureJourney(quote);
    actions.upsertJourney({
      ...existing,
      stage: "EmployeeDataCollated",
      employeeDataSource: "CSV",
      collatedEmployeeCsvFileId: fileId,
      lastUpdatedAt: now,
    });
  };

  const mockUploadEmployeeCsv = () => {
    const headers = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date"];
    const rows: Record<string, string>[] = [
      {
        "Employee ID": "EMP12345",
        Relationship: "Self",
        "Member Name": "Rahul Sharma",
        DOB: "18-08-1993",
        Gender: "Male",
        Email: "rahul.sharma@democorp.com",
        Mobile: "9876543210",
        "Joining Date": "01-04-2022",
      },
      { "Employee ID": "EMP12345", Relationship: "Spouse", "Member Name": "Ananya Sharma", DOB: "11-02-1995", Gender: "Female", Email: "", Mobile: "", "Joining Date": "" },
      {
        "Employee ID": "EMP10002",
        Relationship: "Self",
        "Member Name": "Amit Kumar",
        DOB: "21-05-1991",
        Gender: "Male",
        Email: "amit.kumar@democorp.com",
        Mobile: "9899001122",
        "Joining Date": "15-01-2021",
      },
    ];
    const csv = toCsv(headers, rows);
    const f = new File([csv], "hr_employee_upload_demo.csv", { type: "text/csv" });
    setCsvFile(f);
    setCsvErrors([]);
    setError(null);
  };

  const collateFromSftp = async (quote: Quote) => {
    const headers = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date"];
    const rows = [
      {
        "Employee ID": "EMP20001",
        Relationship: "Self",
        "Member Name": "SFTP Employee",
        DOB: "01-01-1998",
        Gender: "Other",
        Email: "sftp.employee@democorp.com",
        Mobile: "9000000000",
        "Joining Date": "01-01-2024",
      },
    ];
    const csv = toCsv(headers, rows);
    const fileId = actions.storeTextFile("QuoteCSV", `sftp_employee_data_${quote.code}.csv`, "text/csv", csv);
    const now = nowIso();
    const existing = ensureJourney(quote);
    actions.upsertJourney({
      ...existing,
      stage: "EmployeeDataCollated",
      employeeDataSource: "SFTP",
      collatedEmployeeCsvFileId: fileId,
      lastUpdatedAt: now,
    });
  };

  const submitPayment = (quote: Quote) => {
    setError(null);
    const j = journeyFor(quote.id);
    if (!j) return;
    if (!j.finalPremiumAmount || j.finalPremiumAmount <= 0) {
      setError("Waiting for insurer to share final premium details.");
      return;
    }
    if (!paymentRef.trim()) {
      setError("Payment reference is required.");
      return;
    }
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError("Payment amount must be valid.");
      return;
    }
    const now = nowIso();
    actions.upsertJourney({
      ...j,
      stage: "WaitingInsurerApproval",
      paymentDetails: {
        mode: paymentMode,
        reference: paymentRef.trim(),
        amount: paymentAmount,
        paidAt: new Date(paymentPaidAt).toISOString(),
        notes: paymentNotes.trim() || undefined,
      },
      lastUpdatedAt: now,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Quotes</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Pick a quote, add employee data, submit payment, and track approvals.</p>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search quotes..." />
        </div>
        <Badge variant="secondary">{quotesSorted.length} quotes</Badge>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Fav</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quote</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Plan</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Journey stage</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {quotesSorted.map((q) => {
                const fav = state.favorites.hrQuoteId === q.id;
                const j = journeyFor(q.id);
                return (
                  <tr key={q.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        className={`text-xl leading-none ${fav ? "text-yellow-500" : "text-gray-300 hover:text-gray-400"}`}
                        onClick={() => actions.setFavoriteQuote("hr", fav ? undefined : q.id)}
                        aria-label="Toggle favourite"
                      >
                        ★
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{q.code}</p>
                      <p className="text-xs text-gray-500">{q.coverage}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{q.plan}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={q.status === "SubmittedToInsurer" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"}>{q.status}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{j?.stage ?? "Not started"}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <Button size="sm" onClick={() => openJourney(q)}>
                        {j ? "Continue" : "Start"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {quotesSorted.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                    No quotes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={showJourney && !!selectedQuote}
        title={selectedQuote ? `Journey • ${selectedQuote.code}` : "Journey"}
        description={selectedQuote ? `${selectedQuote.plan} • ${selectedQuote.coverage}` : undefined}
        onClose={() => setShowJourney(false)}
        maxWidthClassName="max-w-4xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{error ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowJourney(false)}>
                Close
              </Button>
            </div>
          </div>
        }
      >
        {selectedQuote && (
          <div className="space-y-6">
            {(() => {
              const j = journeyFor(selectedQuote.id);
              return (
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Stage: {j?.stage ?? "Not started"}</Badge>
                  <Badge variant="secondary">Premium: {j?.finalPremiumAmount ? `₹${j.finalPremiumAmount.toLocaleString("en-IN")}` : "—"}</Badge>
                  <Badge variant="secondary">Decision: {j?.insurerDecision?.status ?? "Pending"}</Badge>
                  {j?.finalPremiumUpdatedAt && <Badge variant="secondary">Priced: {formatDateTimeInIndia(j.finalPremiumUpdatedAt)}</Badge>}
                </div>
              );
            })()}

            {/* Step 1: Employee addition */}
            <Card className="p-5">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Step 1: Employee addition</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Choose a data source. Data is collated into a single CSV and shared on insurer console.</p>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Source:</label>
                <select
                  value={source}
                  onChange={(e) => { setSource(e.target.value as EmployeeDataSource); setError(null); }}
                  className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="HRMS">HRMS Sync</option>
                  <option value="CSV">CSV upload</option>
                  <option value="SFTP">SFTP</option>
                </select>
              </div>

              {source === "HRMS" && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Uses current employee directory as source of truth.</p>
                  <Button onClick={() => void collateCsvFromHrms(selectedQuote)}>Collate & share CSV</Button>
                </div>
              )}

              {source === "SFTP" && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Simulated SFTP ingest.</p>
                  <Button onClick={() => void collateFromSftp(selectedQuote)}>Generate & share CSV</Button>
                </div>
              )}

              {source === "CSV" && (
                <div className="space-y-3">
                  <Button variant="outline" onClick={mockUploadEmployeeCsv}>
                    Upload CSV
                  </Button>
                  {csvFile && (
                    <p className="text-[11px] text-gray-500">Uploaded: <span className="font-medium">{csvFile.name}</span></p>
                  )}
                  {csvErrors.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                      <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">Validation errors</p>
                      <ul className="list-disc ml-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                        {csvErrors.slice(0, 10).map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <Button onClick={() => void collateFromCsvUpload(selectedQuote)}>Validate & share CSV</Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Step 2: Payment */}
            <Card className="p-5">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Step 2: Payment details</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Premium is provided by insurer. HR enters payment details (NEFT/RTGS or cheque).</p>

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                    className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                  >
                    <option value="NEFT/RTGS">NEFT/RTGS</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-600">Reference *</label>
                  <Input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="UTR / cheque number" />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Amount (INR) *</label>
                  <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Paid at *</label>
                  <Input type="datetime-local" value={paymentPaidAt} onChange={(e) => setPaymentPaidAt(e.target.value)} />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-600">Notes (optional)</label>
                  <Input value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <Button onClick={() => submitPayment(selectedQuote)}>Submit payment for approval</Button>
              </div>
              {journeyFor(selectedQuote.id)?.insurerDecision?.status === "Rejected" && (
                <p className="text-sm text-red-600 mt-3">
                  Rejected by insurer: {journeyFor(selectedQuote.id)?.insurerDecision?.reason ?? "—"} (You can re-submit payment details.)
                </p>
              )}
            </Card>

            {/* Step 3: Approval status */}
            <Card className="p-5">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Step 3: Approval status</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Insurer reviews payment and approves/rejects. On approval, you can invite employees.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">Decision: {journeyFor(selectedQuote.id)?.insurerDecision?.status ?? "Pending"}</Badge>
                {journeyFor(selectedQuote.id)?.collatedEmployeeCsvFileId ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const f = state.files.find((x) => x.id === journeyFor(selectedQuote.id)?.collatedEmployeeCsvFileId);
                      if (!f) return;
                      downloadText(f.fileName, f.data, f.mimeType || "text/csv");
                    }}
                  >
                    Download shared CSV
                  </Button>
                ) : null}
                {journeyFor(selectedQuote.id)?.insurerDecision?.status === "Approved" && (
                  <Button size="sm" onClick={() => setError("Invites sent (mock).")}>
                    Invite employees
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};

