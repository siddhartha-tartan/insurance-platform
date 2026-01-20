import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { CDTransaction } from "@/mockBackend/types";
import { formatDateTimeInIndia, formatInr, generateInvoiceId, nowIso } from "@/mockBackend/utils";
import { toCsv } from "@/mockBackend/csv";

const statusBadge: Record<CDTransaction["status"], string> = {
  Success: "bg-green-100 text-green-700 dark:bg-green-900/30",
  Failed: "bg-red-100 text-red-700 dark:bg-red-900/30",
  Processing: "bg-blue-100 text-blue-700 dark:bg-blue-900/30",
  Canceled: "bg-gray-100 text-gray-700 dark:bg-gray-800/40",
};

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

export const HRCDashboard: React.FC = () => {
  const { state, actions } = useMockBackend();
  const balance = actions.getCdBalance();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState<CDTransaction | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [search, setSearch] = useState("");

  const [addForm, setAddForm] = useState(() => ({
    amount: 0,
    reference: "",
    description: "",
  }));
  const [formError, setFormError] = useState<string | null>(null);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.cd.transactions.filter((t) => {
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        (t.reference ?? "").toLowerCase().includes(q)
      );
    });
  }, [state.cd.transactions, search]);

  const openTxn = (t: CDTransaction) => {
    setSelectedTxn(t);
    setShowDetails(true);
  };

  const submitTopup = () => {
    setFormError(null);
    if (!Number.isFinite(Number(addForm.amount)) || Number(addForm.amount) <= 0) {
      setFormError("Enter a valid amount.");
      return;
    }
    const txnId = actions.createCdTopup({
      amount: Number(addForm.amount),
      reference: addForm.reference.trim() || undefined,
      description: addForm.description.trim() || "CD top-up",
    });

    // Simulate processing → success
    setTimeout(() => actions.setCdTransactionStatus(txnId, "Success", "Bank confirmation received"), 1200);

    setShowAdd(false);
    setAddForm({ amount: 0, reference: "", description: "" });
  };

  const downloadStatement = () => {
    const headers = ["Transaction ID", "Amount", "Date and Time", "Status", "Transaction Type"];
    const rows = state.cd.transactions.map((t) => ({
      "Transaction ID": t.id,
      Amount: t.amount,
      "Date and Time": formatDateTimeInIndia(t.createdAt),
      Status: t.status,
      "Transaction Type": t.type,
    }));
    const csv = toCsv(headers, rows);
    downloadText(`cd_statement_${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv");
  };

  const downloadInvoice = (t: CDTransaction) => {
    const content = [
      `Invoice: ${t.invoiceId}`,
      `Transaction ID: ${t.id}`,
      `Type: ${t.type}`,
      `Status: ${t.status}`,
      `Amount: ${formatInr(t.amount)}`,
      `Date: ${formatDateTimeInIndia(t.createdAt)}`,
      t.reference ? `Reference: ${t.reference}` : "",
      t.description ? `Description: ${t.description}` : "",
      "",
      "Timeline:",
      ...t.timeline.map((x) => `- ${x.state} • ${formatDateTimeInIndia(x.at)}${x.note ? ` • ${x.note}` : ""}`),
      "",
      `Generated at: ${formatDateTimeInIndia(nowIso())}`,
    ]
      .filter(Boolean)
      .join("\n");
    downloadText(`invoice_${t.invoiceId}.txt`, content);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">CD Balance</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">View and manage all CD balance transactions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={downloadStatement}>
            Download Statement
          </Button>
          <Button onClick={() => { setFormError(null); setShowAdd(true); }}>
            Add CD Balance
          </Button>
        </div>
      </div>

      <Card className="p-6 mb-6">
        <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Current CD Balance</p>
        <p className="text-4xl font-bold text-gray-900 dark:text-white">{formatInr(balance)}</p>
      </Card>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by transaction id, type, status, reference..." />
        </div>
        <Badge variant="secondary">{filteredTxns.length} transactions</Badge>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Transaction ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date & Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTxns.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t.id}</p>
                    <p className="text-xs text-gray-500">{t.invoiceId}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{formatInr(t.amount)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatDateTimeInIndia(t.createdAt)}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge className={statusBadge[t.status]}>{t.status}</Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{t.type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openTxn(t)}>
                        View Details
                      </Button>
                      {t.type === "Top-up" && t.status === "Processing" && (
                        <Button size="sm" variant="outline" onClick={() => actions.setCdTransactionStatus(t.id, "Canceled", "Canceled by user")}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTxns.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Balance Modal */}
      <Modal
        open={showAdd}
        title="Add CD Balance"
        description="Enter payment details after transferring to insurer account."
        onClose={() => setShowAdd(false)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{formError ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button onClick={submitTopup}>Record transaction</Button>
            </div>
          </div>
        }
      >
        <Card className="p-4 mb-4">
          <p className="text-xs text-gray-500 mb-2">Insurer bank details</p>
          <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-900 dark:text-white">
            <div>
              <span className="text-gray-500">Account name:</span> {state.cd.insurerBankDetails.accountName}
            </div>
            <div>
              <span className="text-gray-500">Bank:</span> {state.cd.insurerBankDetails.bankName}
            </div>
            <div>
              <span className="text-gray-500">A/C:</span> {state.cd.insurerBankDetails.accountNumber}
            </div>
            <div>
              <span className="text-gray-500">IFSC:</span> {state.cd.insurerBankDetails.ifsc}
            </div>
          </div>
        </Card>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Amount (INR) *</label>
            <Input type="number" value={addForm.amount} onChange={(e) => setAddForm({ ...addForm, amount: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Reference (UTR/Cheque) *</label>
            <Input value={addForm.reference} onChange={(e) => setAddForm({ ...addForm, reference: e.target.value })} placeholder="e.g. UTR123..." />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Description (optional)</label>
            <Input value={addForm.description} onChange={(e) => setAddForm({ ...addForm, description: e.target.value })} placeholder="e.g. January top-up" />
          </div>
        </div>
      </Modal>

      {/* Details Modal */}
      <Modal
        open={showDetails && !!selectedTxn}
        title={selectedTxn ? `Transaction • ${selectedTxn.id}` : "Transaction"}
        description={selectedTxn ? `${selectedTxn.type} • ${selectedTxn.status}` : undefined}
        onClose={() => setShowDetails(false)}
        footer={
          selectedTxn ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">Invoice: {selectedTxn.invoiceId}</div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => downloadInvoice(selectedTxn)}>
                  Download invoice
                </Button>
                <Button variant="outline" onClick={() => setShowDetails(false)}>
                  Close
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedTxn && (
          <div className="space-y-4">
            <Card className="p-4">
              <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-900 dark:text-white">
                <div>
                  <span className="text-gray-500">Transaction ID:</span> {selectedTxn.id}
                </div>
                <div>
                  <span className="text-gray-500">Type:</span> {selectedTxn.type}
                </div>
                <div>
                  <span className="text-gray-500">Status:</span> {selectedTxn.status}
                </div>
                <div>
                  <span className="text-gray-500">Amount:</span> {formatInr(selectedTxn.amount)}
                </div>
                <div>
                  <span className="text-gray-500">Date:</span> {formatDateTimeInIndia(selectedTxn.createdAt)}
                </div>
                <div>
                  <span className="text-gray-500">Reference:</span> {selectedTxn.reference ?? "—"}
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Transaction timeline</p>
              <div className="space-y-2">
                {selectedTxn.timeline.map((x, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-900 dark:text-white">
                        {x.state} <span className="text-xs text-gray-500">• {formatDateTimeInIndia(x.at)}</span>
                      </p>
                      {x.note && <p className="text-xs text-gray-600 dark:text-gray-400">{x.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};

