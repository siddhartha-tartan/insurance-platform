import React, { useMemo, useState } from "react";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { DependentEventType, Gender } from "@/mockBackend/types";
import { formatDateTimeInIndia, generateId, isIsoDateWithinLastNDays, todayIsoDate } from "@/mockBackend/utils";

interface EmployeeProfileProps {
  onLogout: () => void;
  onNavigate?: (page: any) => void;
}

export const EmployeeProfile: React.FC<EmployeeProfileProps> = ({ onLogout, onNavigate }) => {
  const { state, actions } = useMockBackend();
  const employeeId = "EMP12345";
  const employee = actions.getEmployee(employeeId);

  const myRequests = useMemo(
    () => state.endorsements.filter((e) => e.employeeId === employeeId),
    [state.endorsements, employeeId],
  );

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mode, setMode] = useState<"add" | "remove">("add");

  const [addForm, setAddForm] = useState(() => ({
    eventType: "Marriage" as DependentEventType,
    eventDate: todayIsoDate(),
    proofProvided: false,
    name: "",
    dob: todayIsoDate(),
    gender: "Female" as Gender,
  }));

  const [removeForm, setRemoveForm] = useState(() => ({
    dependentId: "",
    eventType: "Divorce" as DependentEventType,
    eventDate: todayIsoDate(),
    documentProvided: false,
  }));

  const submitRequest = () => {
    setFormError(null);
    if (!employee) {
      setFormError("Employee record not found in directory.");
      return;
    }

    if (mode === "add") {
      const eventType = addForm.eventType;
      const relationship = eventType === "Marriage" ? "Spouse" : "Child";
      const eventDate = eventType === "Childbirth" ? addForm.dob : addForm.eventDate;

      if (!eventDate) {
        setFormError("Event date is required.");
        return;
      }
      if (!isIsoDateWithinLastNDays(eventDate, 45)) {
        setFormError("Event date must be within the last 45 days.");
        return;
      }
      if (!addForm.name.trim()) {
        setFormError("Dependent name is required.");
        return;
      }
      if (!addForm.dob) {
        setFormError("Dependent DOB is required.");
        return;
      }

      actions.submitEndorsement({
        source: "Employee",
        requestedBy: { role: "employee", name: employee.name },
        employeeId: employee.employeeId,
        employeeName: employee.name,
        payload: {
          action: "AddDependent",
          employeeId: employee.employeeId,
          eventType,
          eventDate,
          proofProvided: addForm.proofProvided,
          dependent: {
            id: generateId("dep_req"),
            relationship,
            name: addForm.name.trim(),
            dob: addForm.dob,
            gender: addForm.gender,
          },
        },
      });
    } else {
      if (!removeForm.dependentId) {
        setFormError("Select a dependent to remove.");
        return;
      }
      if (!removeForm.eventDate) {
        setFormError("Event date is required.");
        return;
      }
      if (!isIsoDateWithinLastNDays(removeForm.eventDate, 45)) {
        setFormError("Event date must be within the last 45 days.");
        return;
      }

      actions.submitEndorsement({
        source: "Employee",
        requestedBy: { role: "employee", name: employee.name },
        employeeId: employee.employeeId,
        employeeName: employee.name,
        payload: {
          action: "RemoveDependent",
          employeeId: employee.employeeId,
          eventType: removeForm.eventType,
          eventDate: removeForm.eventDate,
          documentProvided: removeForm.documentProvided,
          dependentId: removeForm.dependentId,
        },
      });
    }

    setShowRequestModal(false);
    setFormError(null);
    setMode("add");
    setAddForm({ eventType: "Marriage", eventDate: todayIsoDate(), proofProvided: false, name: "", dob: todayIsoDate(), gender: "Female" });
    setRemoveForm({ dependentId: "", eventType: "Divorce", eventDate: todayIsoDate(), documentProvided: false });
  };

  const removableDependents = useMemo(() => {
    if (!employee) return [];
    const deps = employee.dependents.filter((d) => d.status === "Active");
    if (mode !== "remove") return deps;
    if (removeForm.eventType === "Divorce") return deps.filter((d) => d.relationship === "Spouse");
    if (removeForm.eventType === "ParentDeath") return deps.filter((d) => d.relationship === "Parent");
    return deps;
  }, [employee, mode, removeForm.eventType]);

  return (
    <AppLayout onLogout={onLogout} currentPage="profile" onNavigate={onNavigate}>
      <PageTransition pageKey="profile">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Profile</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Request dependent changes via endorsements (maker-checker).</p>
            </div>
            <Button
              onClick={() => {
                setFormError(null);
                setShowRequestModal(true);
              }}
            >
              Request change
            </Button>
          </div>

          {!employee ? (
            <Card className="p-6">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Employee record not found. (For demo, this profile is mapped to <span className="font-semibold">EMP12345</span>.)
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Personal + dependents */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white">{employee.name}</h2>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{employee.employeeId}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{employee.email}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{employee.mobile}</p>
                    </div>
                    <Badge className={employee.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>{employee.status}</Badge>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Dependents</h3>
                    <Badge variant="secondary">{employee.dependents.filter((d) => d.status === "Active").length} active</Badge>
                  </div>
                  <div className="space-y-3">
                    {employee.dependents.length === 0 ? (
                      <p className="text-sm text-gray-600 dark:text-gray-400">No dependents on file.</p>
                    ) : (
                      employee.dependents.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                              {d.relationship}: {d.name}
                            </p>
                            <p className="text-xs text-gray-500">DOB {d.dob} • {d.gender}</p>
                          </div>
                          <Badge className={d.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>{d.status}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>

              {/* Right: My requests */}
              <div className="space-y-6">
                <Card className="p-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">My endorsement requests</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Status flow: Pending Approval → Pending on Insurer → Active / Inactive
                  </p>
                  <div className="space-y-3">
                    {myRequests.length === 0 ? (
                      <p className="text-sm text-gray-600 dark:text-gray-400">No requests yet.</p>
                    ) : (
                      myRequests.slice(0, 8).map((r) => (
                        <div key={r.id} className="p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{r.orderId}</p>
                            <Badge className={r.status === "Active" ? "bg-green-100 text-green-700" : r.status === "Rejected" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}>
                              {r.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{r.action}</p>
                          <p className="text-xs text-gray-500 mt-1">{formatDateTimeInIndia(r.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      </PageTransition>

      <Modal
        open={showRequestModal}
        title="Request dependent change"
        description="All requests require HR approval (maker-checker)."
        onClose={() => setShowRequestModal(false)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{formError ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowRequestModal(false)}>
                Cancel
              </Button>
              <Button onClick={submitRequest} disabled={!employee}>
                Submit
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit mb-4">
          <button
            onClick={() => { setMode("add"); setFormError(null); }}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === "add" ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-600 dark:text-gray-400"}`}
          >
            Add dependent
          </button>
          <button
            onClick={() => { setMode("remove"); setFormError(null); }}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === "remove" ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-600 dark:text-gray-400"}`}
          >
            Remove dependent
          </button>
        </div>

        {mode === "add" ? (
          <Card className="p-4">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event *</label>
                <select
                  value={addForm.eventType}
                  onChange={(e) => setAddForm({ ...addForm, eventType: e.target.value as DependentEventType })}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="Marriage">Marriage (add spouse)</option>
                  <option value="Childbirth">Childbirth (add child)</option>
                </select>
              </div>
              {addForm.eventType !== "Childbirth" && (
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event date *</label>
                  <Input type="date" value={addForm.eventDate} onChange={(e) => setAddForm({ ...addForm, eventDate: e.target.value })} />
                  <p className="text-[11px] text-gray-500 mt-1">Must be within 45 days</p>
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent name *</label>
                <Input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent DOB *</label>
                <Input type="date" value={addForm.dob} onChange={(e) => setAddForm({ ...addForm, dob: e.target.value })} />
                {addForm.eventType === "Childbirth" && <p className="text-[11px] text-gray-500 mt-1">DOB is used as event date (must be within 45 days)</p>}
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Gender</label>
                <select
                  value={addForm.gender}
                  onChange={(e) => setAddForm({ ...addForm, gender: e.target.value as Gender })}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={addForm.proofProvided}
                    onChange={(e) => setAddForm({ ...addForm, proofProvided: e.target.checked })}
                  />
                  Proof provided (optional)
                </label>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-4">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event *</label>
                <select
                  value={removeForm.eventType}
                  onChange={(e) => setRemoveForm({ ...removeForm, eventType: e.target.value as DependentEventType, dependentId: "" })}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="Divorce">Divorce (remove spouse)</option>
                  <option value="Death">Death</option>
                  <option value="ParentDeath">Parent Death</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event date *</label>
                <Input type="date" value={removeForm.eventDate} onChange={(e) => setRemoveForm({ ...removeForm, eventDate: e.target.value })} />
                <p className="text-[11px] text-gray-500 mt-1">Must be within 45 days</p>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent *</label>
                <select
                  value={removeForm.dependentId}
                  onChange={(e) => setRemoveForm({ ...removeForm, dependentId: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="">Select…</option>
                  {removableDependents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.relationship}: {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={removeForm.documentProvided}
                    onChange={(e) => setRemoveForm({ ...removeForm, documentProvided: e.target.checked })}
                  />
                  Document provided (optional)
                </label>
              </div>
            </div>
          </Card>
        )}
      </Modal>
    </AppLayout>
  );
};

