import React, { useMemo, useState } from "react";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { HRJourney, Quote } from "@/mockBackend/types";
import { formatDateTimeInIndia, nowIso } from "@/mockBackend/utils";
import { parseCsv } from "@/mockBackend/csv";

interface InsurerContentProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

function downloadBlob(filename: string, data: string, mimeType: string) {
  const blob = new Blob([data], { type: mimeType || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadDataUrl(filename: string, dataUrl: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const InsurerContent: React.FC<InsurerContentProps> = ({ activeTab }) => {
  const { state, actions } = useMockBackend();
  const [search, setSearch] = useState("");
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);

  // Insurer management
  const [addForm, setAddForm] = useState(() => ({
    name: "",
    code: "",
  }));
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);

  // Pricing / approval
  const [premiumAmount, setPremiumAmount] = useState<number>(0);
  const [decisionReason, setDecisionReason] = useState("");

  const quotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.quotes.filter((x) => {
      if (!q) return true;
      return x.code.toLowerCase().includes(q) || x.plan.toLowerCase().includes(q) || x.status.toLowerCase().includes(q);
    });
  }, [state.quotes, search]);

  const journeyForQuote = (quoteId: string): HRJourney | undefined => state.hrJourneys.find((j) => j.quoteId === quoteId);

  const getFile = (fileId?: string) => (fileId ? state.files.find((f) => f.id === fileId) : undefined);

  const downloadFile = (fileId?: string) => {
    const f = getFile(fileId);
    if (!f) return;
    if (f.data.startsWith("data:")) {
      downloadDataUrl(f.fileName, f.data);
    } else {
      downloadBlob(f.fileName, f.data, f.mimeType || "text/plain");
    }
  };

  const openQuote = (q: Quote) => {
    setSelectedQuote(q);
    const j = journeyForQuote(q.id);
    setPremiumAmount(j?.finalPremiumAmount ?? 0);
    setDecisionReason("");
    setShowQuoteModal(true);
  };

  const savePremium = (quoteId: string) => {
    const j = journeyForQuote(quoteId);
    if (!j) return;
    actions.upsertJourney({ ...j, finalPremiumAmount: premiumAmount, finalPremiumUpdatedAt: nowIso(), lastUpdatedAt: nowIso() });
  };

  const approvePayment = (quoteId: string) => {
    const j = journeyForQuote(quoteId);
    if (!j) return;
    actions.upsertJourney({
      ...j,
      insurerDecision: { status: "Approved", at: nowIso(), by: "Insurer Ops" },
      stage: "Completed",
      lastUpdatedAt: nowIso(),
    });
  };

  const rejectPayment = (quoteId: string) => {
    const j = journeyForQuote(quoteId);
    if (!j) return;
    actions.upsertJourney({
      ...j,
      insurerDecision: { status: "Rejected", at: nowIso(), by: "Insurer Ops", reason: decisionReason || "Rejected" },
      stage: "PaymentDetailsAdded",
      lastUpdatedAt: nowIso(),
    });
  };

  const addInsurer = () => {
    const name = addForm.name.trim();
    const code = addForm.code.trim().toUpperCase();
    if (!name || !code) return;
    actions.addInsurer({ name, code });
    setAddForm({ name: "", code: "" });
  };

  const bulkUploadInsurers = async (file: File) => {
    const text = await file.text();
    const parsed = parseCsv(text);
    const errors: string[] = [];
    const nameKeys = ["Name", "Insurer Name", "insurer_name"];
    const codeKeys = ["Code", "Insurer Code", "insurer_code"];
    const pick = (row: Record<string, string>, keys: string[]) => keys.find((k) => k in row) ? (row[keys.find((k) => k in row)!] ?? "").trim() : "";
    parsed.rows.forEach((row, idx) => {
      const name = pick(row, nameKeys);
      const code = pick(row, codeKeys);
      if (!name) errors.push(`Row ${idx + 2}: Missing Name.`);
      if (!code) errors.push(`Row ${idx + 2}: Missing Code.`);
    });
    setBulkErrors(errors);
    if (errors.length > 0) return;
    parsed.rows.forEach((row) => {
      const name = (row["Name"] ?? row["Insurer Name"] ?? row["insurer_name"] ?? "").trim();
      const code = (row["Code"] ?? row["Insurer Code"] ?? row["insurer_code"] ?? "").trim().toUpperCase();
      if (name && code) actions.addInsurer({ name, code });
    });
  };

  const mockUploadInsurersCsv = async () => {
    const csv = ["Name,Code", "Kotak General Insurance,KOTAK", "ICICI Lombard,ICICIL", "HDFC ERGO,HDFCERGO"].join("\n");
    const f = new File([csv], "insurers_demo.csv", { type: "text/csv" });
    await bulkUploadInsurers(f);
  };

  return (
    <PageTransition pageKey={activeTab}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "insurers" ? (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Insurers</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Manage the insurer master list (manual + bulk upload).</p>
              </div>
            </div>

            <Card className="p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Add insurer</h3>
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-600">Name</label>
                  <Input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Code</label>
                  <Input value={addForm.code} onChange={(e) => setAddForm({ ...addForm, code: e.target.value })} placeholder="e.g. KOTAK" />
                </div>
                <div className="flex items-end">
                  <Button onClick={addInsurer}>Add</Button>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Bulk upload insurers (CSV)</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Headers supported: Name, Code</p>
              <Button variant="outline" onClick={() => void mockUploadInsurersCsv()}>
                Upload CSV
              </Button>
              {bulkErrors.length > 0 && (
                <div className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">Validation errors</p>
                  <ul className="list-disc ml-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                    {bulkErrors.slice(0, 10).map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">All insurers</h3>
                <Badge variant="secondary">{state.insurers.length}</Badge>
              </div>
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
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Quote Intake</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Review broker quotes, download CSVs, and handle approvals.</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by quote code, plan, status..." />
              </div>
              <Badge variant="secondary">{quotes.length} quotes</Badge>
            </div>

            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quote Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Plan</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Created</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {quotes.map((q) => (
                      <tr key={q.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{q.code}</p>
                          <p className="text-xs text-gray-500">{q.coverage}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{q.plan}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={q.status === "SubmittedToInsurer" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"}>{q.status}</Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatDateTimeInIndia(q.createdAt)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <Button size="sm" variant="outline" onClick={() => openQuote(q)}>
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {quotes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                          No quotes found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>

      <Modal
        open={showQuoteModal && !!selectedQuote}
        title={selectedQuote ? `Quote • ${selectedQuote.code}` : "Quote"}
        description={selectedQuote ? `${selectedQuote.plan} • ${selectedQuote.coverage}` : undefined}
        onClose={() => setShowQuoteModal(false)}
        maxWidthClassName="max-w-3xl"
        footer={
          selectedQuote ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">
                HR journey: {journeyForQuote(selectedQuote.id)?.stage ?? "Not started"}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowQuoteModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedQuote && (
          <div className="space-y-6">
            <Card className="p-4">
              <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-900 dark:text-white">
                <div>
                  <span className="text-gray-500">Code:</span> {selectedQuote.code}
                </div>
                <div>
                  <span className="text-gray-500">Status:</span> {selectedQuote.status}
                </div>
                <div>
                  <span className="text-gray-500">Plan:</span> {selectedQuote.plan}
                </div>
                <div>
                  <span className="text-gray-500">Coverage:</span> {selectedQuote.coverage}
                </div>
                <div>
                  <span className="text-gray-500">SI Mode:</span> {selectedQuote.sumInsuredMode}
                </div>
                <div>
                  <span className="text-gray-500">Created:</span> {formatDateTimeInIndia(selectedQuote.createdAt)}
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Uploaded files</p>
              <div className="flex flex-wrap gap-2">
                {selectedQuote.employeeCsvFileId && (
                  <Button size="sm" variant="outline" onClick={() => downloadFile(selectedQuote.employeeCsvFileId)}>
                    Download employee CSV
                  </Button>
                )}
                {selectedQuote.policyAgreementFileId && (
                  <Button size="sm" variant="outline" onClick={() => downloadFile(selectedQuote.policyAgreementFileId)}>
                    Policy Agreement
                  </Button>
                )}
                {selectedQuote.claimSummaryFileId && (
                  <Button size="sm" variant="outline" onClick={() => downloadFile(selectedQuote.claimSummaryFileId)}>
                    Claim Summary
                  </Button>
                )}
                {selectedQuote.claimMisFileId && (
                  <Button size="sm" variant="outline" onClick={() => downloadFile(selectedQuote.claimMisFileId)}>
                    Claim MIS
                  </Button>
                )}
              </div>
              {!selectedQuote.employeeCsvFileId && <p className="text-sm text-gray-600 dark:text-gray-400">No files attached.</p>}
            </Card>

            {journeyForQuote(selectedQuote.id) ? (
              <Card className="p-4">
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">HR Journey</p>
                {(() => {
                  const j = journeyForQuote(selectedQuote.id)!;
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">Stage: {j.stage}</Badge>
                        <Badge variant="secondary">Decision: {j.insurerDecision?.status ?? "Pending"}</Badge>
                      </div>

                      {j.collatedEmployeeCsvFileId && (
                        <Button size="sm" variant="outline" onClick={() => downloadFile(j.collatedEmployeeCsvFileId)}>
                          Download collated employee CSV
                        </Button>
                      )}

                      <div className="grid md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-600">Final premium (INR)</label>
                          <Input type="number" value={premiumAmount} onChange={(e) => setPremiumAmount(Number(e.target.value))} />
                          <p className="text-[11px] text-gray-500 mt-1">Shown to HR before payment initiation.</p>
                        </div>
                        <div className="flex items-end gap-2">
                          <Button variant="outline" onClick={() => savePremium(selectedQuote.id)}>
                            Save premium
                          </Button>
                        </div>
                      </div>

                      {j.paymentDetails ? (
                        <Card className="p-4">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Payment details (HR submitted)</p>
                          <p className="text-sm text-gray-900 dark:text-white">
                            {j.paymentDetails.mode} • ₹{j.paymentDetails.amount.toLocaleString("en-IN")} • Ref {j.paymentDetails.reference}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{formatDateTimeInIndia(j.paymentDetails.paidAt)}</p>
                          <div className="flex flex-wrap gap-2 mt-3">
                            <Button size="sm" onClick={() => approvePayment(selectedQuote.id)}>
                              Approve payment
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => rejectPayment(selectedQuote.id)}>
                              Reject
                            </Button>
                            <Input
                              value={decisionReason}
                              onChange={(e) => setDecisionReason(e.target.value)}
                              placeholder="Reject reason (optional)"
                              className="max-w-sm"
                            />
                          </div>
                        </Card>
                      ) : (
                        <p className="text-sm text-gray-600 dark:text-gray-400">No payment details submitted by HR yet.</p>
                      )}
                    </div>
                  );
                })()}
              </Card>
            ) : (
              <Card className="p-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">HR journey has not started for this quote yet.</p>
              </Card>
            )}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
};

