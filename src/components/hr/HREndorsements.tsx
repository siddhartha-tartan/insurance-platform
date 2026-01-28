import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useMockBackend } from "@/contexts/MockBackendContext";
import type { Dependent, DependentEventType, Employee, EndorsementRequest, Gender } from "@/mockBackend/types";
import { formatDateTimeInIndia, formatInr, generateId, isIsoDateWithinLastNDays, nowIso, todayIsoDate, toIsoDateFromDDMMYYYY } from "@/mockBackend/utils";
import { parseCsv, validateBulkEmployeeAddCsv, validateBulkEmployeeRemoveCsv } from "@/mockBackend/csv";

type View = "requests" | "directory" | "bulk" | "hrms";

const statusBadgeClass: Record<string, string> = {
  PendingApproval: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30",
  PendingOnInsurer: "bg-blue-100 text-blue-700 dark:bg-blue-900/30",
  Active: "bg-green-100 text-green-700 dark:bg-green-900/30",
  Inactive: "bg-gray-100 text-gray-700 dark:bg-gray-800/40",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-900/30",
};

function labelForAction(action: EndorsementRequest["action"]): string {
  switch (action) {
    case "AddEmployee":
      return "Add Employee";
    case "RemoveEmployee":
      return "Remove Employee";
    case "AddDependent":
      return "Add Dependent";
    case "RemoveDependent":
      return "Remove Dependent";
    case "BuyTopup":
      return "Buy Top-up";
    default:
      return action;
  }
}

function toIsoDateLoose(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  return toIsoDateFromDDMMYYYY(v);
}

export const HREndorsements: React.FC = () => {
  const { state, actions } = useMockBackend();
  const [view, setView] = useState<View>("requests");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Requests UI
  const [selectedRequest, setSelectedRequest] = useState<EndorsementRequest | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");

  // Directory UI
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [showRemoveEmployee, setShowRemoveEmployee] = useState(false);
  const [manageEmployeeId, setManageEmployeeId] = useState<string | null>(null);

  const [addEmployeeForm, setAddEmployeeForm] = useState(() => ({
    employeeId: "",
    name: "",
    email: "",
    mobile: "",
    joiningDate: todayIsoDate(),
    dob: "1995-01-01",
    gender: "Male" as Gender,
    sumInsured: 500000,
    policies: { gmc: true, gpa: false, topup: false },
    dependents: [] as Array<{ relationship: "Spouse" | "Child" | "Parent"; name: string; dob: string; gender: Gender }>,
  }));
  const [removeEmployeeForm, setRemoveEmployeeForm] = useState(() => ({
    employeeId: "",
    reason: "",
    leavingDate: todayIsoDate(),
  }));

  const [dependentAddForm, setDependentAddForm] = useState(() => ({
    eventType: "Marriage" as DependentEventType,
    eventDate: todayIsoDate(),
    proofProvided: false,
    name: "",
    dob: todayIsoDate(),
    gender: "Female" as Gender,
  }));
  const [dependentRemoveForm, setDependentRemoveForm] = useState(() => ({
    dependentId: "",
    eventType: "Divorce" as DependentEventType,
    eventDate: todayIsoDate(),
    documentProvided: false,
  }));
  const [showAddDependent, setShowAddDependent] = useState(false);
  const [showRemoveDependent, setShowRemoveDependent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Bulk UI
  const [bulkAddPreview, setBulkAddPreview] = useState<{ errors: string[]; rows: any[] } | null>(null);
  const [bulkRemovePreview, setBulkRemovePreview] = useState<{ errors: string[]; rows: any[] } | null>(null);
  const [bulkPolicies, setBulkPolicies] = useState({ gmc: true, gpa: false, topup: false });

  // HRMS UI
  const [hrmsChanges, setHrmsChanges] = useState<
    Array<
      | { id: string; type: "Add"; employee: Employee; selected: boolean }
      | { id: string; type: "Exit"; employeeId: string; reason: string; leavingDate: string; selected: boolean }
    >
  >([]);
  const [lastHrmsSync, setLastHrmsSync] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { PendingApproval: 0, PendingOnInsurer: 0, Active: 0, Inactive: 0, Rejected: 0 };
    state.endorsements.forEach((e) => {
      if (e.status in c) (c as any)[e.status] += 1;
    });
    return c;
  }, [state.endorsements]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.endorsements
      .filter((e) => (statusFilter === "all" ? true : e.status === statusFilter))
      .filter((e) => {
        if (!q) return true;
        return (
          e.employeeId.toLowerCase().includes(q) ||
          e.employeeName.toLowerCase().includes(q) ||
          e.orderId.toLowerCase().includes(q) ||
          labelForAction(e.action).toLowerCase().includes(q)
        );
      });
  }, [state.endorsements, statusFilter, search]);

  const directoryEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.employees.filter((e) => {
      if (!q) return true;
      return e.employeeId.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q);
    });
  }, [state.employees, search]);

  const openRequest = (req: EndorsementRequest) => {
    setSelectedRequest(req);
    setApprovalComment("");
    setShowRequestModal(true);
  };

  const approve = (req: EndorsementRequest) => {
    actions.approveEndorsement(req.id, "HR Admin", approvalComment || undefined);
    setShowRequestModal(false);
  };

  const reject = (req: EndorsementRequest) => {
    actions.rejectEndorsement(req.id, "HR Admin", approvalComment || undefined);
    setShowRequestModal(false);
  };

  const confirmInsurer = (req: EndorsementRequest) => {
    actions.confirmByInsurer(req.id, "Insurer Ops");
    setShowRequestModal(false);
  };

  const submitAddEmployee = () => {
    setFormError(null);
    const f = addEmployeeForm;
    if (!f.employeeId.trim() || !f.name.trim() || !f.email.trim() || !f.mobile.trim()) {
      setFormError("Please fill Employee ID, Name, Email, and Mobile.");
      return;
    }
    if (!f.joiningDate || !f.dob) {
      setFormError("Please provide Joining Date and DOB.");
      return;
    }
    if (!Number.isFinite(Number(f.sumInsured)) || Number(f.sumInsured) <= 0) {
      setFormError("Sum Insured must be a positive number.");
      return;
    }

    const now = nowIso();
    const dependents: Dependent[] = f.dependents
      .filter((d) => d.name.trim())
      .map((d) => ({
        id: generateId("dep"),
        relationship: d.relationship,
        name: d.name.trim(),
        dob: d.dob,
        gender: d.gender,
        status: "Active",
        createdAt: now,
      }));

    const employeePayload = {
      employeeId: f.employeeId.trim(),
      name: f.name.trim(),
      email: f.email.trim(),
      mobile: f.mobile.trim(),
      joiningDate: f.joiningDate,
      dob: f.dob,
      gender: f.gender,
      sumInsured: Number(f.sumInsured),
      policies: f.policies,
      dependents,
    };

    actions.submitEndorsement({
      source: "HR",
      requestedBy: { role: "hr", name: "HR Admin" },
      employeeId: employeePayload.employeeId,
      employeeName: employeePayload.name,
      payload: { action: "AddEmployee", employee: employeePayload },
    });

    setShowAddEmployee(false);
    setAddEmployeeForm({
      employeeId: "",
      name: "",
      email: "",
      mobile: "",
      joiningDate: todayIsoDate(),
      dob: "1995-01-01",
      gender: "Male",
      sumInsured: 500000,
      policies: { gmc: true, gpa: false, topup: false },
      dependents: [],
    });
  };

  const submitRemoveEmployee = () => {
    setFormError(null);
    const f = removeEmployeeForm;
    if (!f.employeeId) {
      setFormError("Select an employee to remove.");
      return;
    }
    if (!f.reason.trim()) {
      setFormError("Reason for exit is required.");
      return;
    }
    if (!f.leavingDate) {
      setFormError("Date of leaving is required.");
      return;
    }
    const emp = actions.getEmployee(f.employeeId);
    actions.submitEndorsement({
      source: "HR",
      requestedBy: { role: "hr", name: "HR Admin" },
      employeeId: f.employeeId,
      employeeName: emp?.name ?? f.employeeId,
      payload: { action: "RemoveEmployee", employeeId: f.employeeId, reason: f.reason.trim(), leavingDate: f.leavingDate },
    });
    setShowRemoveEmployee(false);
    setRemoveEmployeeForm({ employeeId: "", reason: "", leavingDate: todayIsoDate() });
  };

  const submitAddDependent = () => {
    setFormError(null);
    if (!manageEmployeeId) return;
    if (!isIsoDateWithinLastNDays(dependentAddForm.eventDate, 45)) {
      setFormError("Event date must be within the last 45 days.");
      return;
    }
    if (!dependentAddForm.name.trim()) {
      setFormError("Dependent name is required.");
      return;
    }
    if (!dependentAddForm.dob) {
      setFormError("Dependent DOB is required.");
      return;
    }
    const relationship = dependentAddForm.eventType === "Marriage" ? "Spouse" : "Child";
    const emp = actions.getEmployee(manageEmployeeId);
    actions.submitEndorsement({
      source: "HR",
      requestedBy: { role: "hr", name: "HR Admin" },
      employeeId: manageEmployeeId,
      employeeName: emp?.name ?? manageEmployeeId,
      payload: {
        action: "AddDependent",
        employeeId: manageEmployeeId,
        eventType: dependentAddForm.eventType,
        eventDate: dependentAddForm.eventDate,
        proofProvided: dependentAddForm.proofProvided,
        dependent: {
          id: generateId("dep_req"),
          relationship,
          name: dependentAddForm.name.trim(),
          dob: dependentAddForm.dob,
          gender: dependentAddForm.gender,
        },
      },
    });
    setShowAddDependent(false);
    setDependentAddForm({
      eventType: "Marriage",
      eventDate: todayIsoDate(),
      proofProvided: false,
      name: "",
      dob: todayIsoDate(),
      gender: "Female",
    });
  };

  const submitRemoveDependent = () => {
    setFormError(null);
    if (!manageEmployeeId) return;
    if (!dependentRemoveForm.dependentId) {
      setFormError("Select a dependent to remove.");
      return;
    }
    if (!isIsoDateWithinLastNDays(dependentRemoveForm.eventDate, 45)) {
      setFormError("Event date must be within the last 45 days.");
      return;
    }
    const emp = actions.getEmployee(manageEmployeeId);
    actions.submitEndorsement({
      source: "HR",
      requestedBy: { role: "hr", name: "HR Admin" },
      employeeId: manageEmployeeId,
      employeeName: emp?.name ?? manageEmployeeId,
      payload: {
        action: "RemoveDependent",
        employeeId: manageEmployeeId,
        eventType: dependentRemoveForm.eventType,
        eventDate: dependentRemoveForm.eventDate,
        documentProvided: dependentRemoveForm.documentProvided,
        dependentId: dependentRemoveForm.dependentId,
      },
    });
    setShowRemoveDependent(false);
    setDependentRemoveForm({ dependentId: "", eventType: "Divorce", eventDate: todayIsoDate(), documentProvided: false });
  };

  const onBulkAddFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseCsv(text);
    const res = validateBulkEmployeeAddCsv(parsed.rows);
    setBulkAddPreview({ errors: res.errors, rows: res.parsed });
  };

  const onBulkRemoveFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseCsv(text);
    const res = validateBulkEmployeeRemoveCsv(parsed.rows);
    setBulkRemovePreview({ errors: res.errors, rows: res.parsed });
  };

  const mockUploadBulkAdd = async () => {
    const headers = ["Employee ID", "Relationship", "Member Name", "DOB", "Gender", "Email", "Mobile", "Joining Date", "Sum Insured"];
    const csv = [
      headers.join(","),
      ["EMP20001", "Self", "New Joiner 1", "01-01-1998", "Other", "new.joiner1@democorp.com", "+91 9000000001", "01-01-2024", "300000"].join(","),
      ["EMP20002", "Self", "New Joiner 2", "02-02-1997", "Female", "new.joiner2@democorp.com", "+91 9000000002", "05-02-2024", "500000"].join(","),
    ].join("\n");
    const f = new File([csv], "bulk_add_employees_demo.csv", { type: "text/csv" });
    await onBulkAddFile(f);
  };

  const mockUploadBulkRemove = async () => {
    const headers = ["Employee ID", "Date of Leaving", "Reason"];
    const csv = [
      headers.join(","),
      ["EMP10004", "10-01-2026", "Employee exit (demo)"].join(","),
      ["EMP10001", "12-01-2026", "Exit confirmed by HRMS (demo)"].join(","),
    ].join("\n");
    const f = new File([csv], "bulk_remove_employees_demo.csv", { type: "text/csv" });
    await onBulkRemoveFile(f);
  };

  const submitBulkAdd = () => {
    if (!bulkAddPreview || bulkAddPreview.errors.length > 0) return;
    const batchId = actions.createEndorsementBatch({ createdBy: { role: "hr", name: "HR Admin" }, source: "CSV", total: bulkAddPreview.rows.length });
    const now = nowIso();
    bulkAddPreview.rows.forEach((r: any) => {
      const joiningIso = toIsoDateLoose(r.joiningDate) ?? todayIsoDate();
      const dobIso = toIsoDateFromDDMMYYYY(r.dob) ?? todayIsoDate();
      const employeePayload = {
        employeeId: r.employeeId,
        name: r.memberName,
        email: r.email,
        mobile: r.mobile,
        joiningDate: joiningIso,
        dob: dobIso,
        gender: r.gender,
        sumInsured: r.sumInsured,
        policies: bulkPolicies,
        dependents: [] as Dependent[],
      };
      actions.submitEndorsement({
        source: "CSV",
        requestedBy: { role: "hr", name: "HR Admin" },
        employeeId: r.employeeId,
        employeeName: r.memberName,
        batchId,
        payload: { action: "AddEmployee", employee: employeePayload },
      });
    });
    setBulkAddPreview(null);
  };

  const submitBulkRemove = () => {
    if (!bulkRemovePreview || bulkRemovePreview.errors.length > 0) return;
    const batchId = actions.createEndorsementBatch({ createdBy: { role: "hr", name: "HR Admin" }, source: "CSV", total: bulkRemovePreview.rows.length });
    bulkRemovePreview.rows.forEach((r: any) => {
      const leavingIso = toIsoDateLoose(r.leavingDate) ?? todayIsoDate();
      const emp = actions.getEmployee(r.employeeId);
      actions.submitEndorsement({
        source: "CSV",
        requestedBy: { role: "hr", name: "HR Admin" },
        employeeId: r.employeeId,
        employeeName: emp?.name ?? r.employeeId,
        batchId,
        payload: { action: "RemoveEmployee", employeeId: r.employeeId, reason: r.reason, leavingDate: leavingIso },
      });
    });
    setBulkRemovePreview(null);
  };

  const syncHrms = () => {
    const now = nowIso();
    setLastHrmsSync(formatDateTimeInIndia(now));
    const changes: typeof hrmsChanges = [];

    // Add 2 mock joiners
    for (let i = 0; i < 2; i++) {
      const empId = `EMP${Math.floor(20000 + Math.random() * 80000)}`;
      changes.push({
        id: generateId("hrms"),
        type: "Add",
        selected: true,
        employee: {
          employeeId: empId,
          name: `New Joiner ${i + 1}`,
          email: `new.joiner${i + 1}@democorp.com`,
          mobile: `+91 9${Math.floor(100000000 + Math.random() * 899999999)}`,
          joiningDate: todayIsoDate(),
          dob: "1998-01-01",
          gender: "Other",
          sumInsured: 300000,
          policies: { gmc: true, gpa: false, topup: false },
          status: "Active",
          lastEndorsedAt: now,
          dependents: [],
        },
      });
    }

    // Exit 1 existing employee (if any)
    const active = state.employees.find((e) => e.status === "Active" && e.employeeId !== "EMP12345");
    if (active) {
      changes.push({
        id: generateId("hrms"),
        type: "Exit",
        selected: true,
        employeeId: active.employeeId,
        reason: "Employee Exit (HRMS detected)",
        leavingDate: todayIsoDate(),
      });
    }
    setHrmsChanges(changes);
  };

  const submitHrmsForEndorsement = () => {
    const selected = hrmsChanges.filter((c) => c.selected);
    if (selected.length === 0) return;
    const batchId = actions.createEndorsementBatch({ createdBy: { role: "hr", name: "HR Admin" }, source: "HRMS", total: selected.length });
    selected.forEach((c) => {
      if (c.type === "Add") {
        const emp = c.employee;
        actions.submitEndorsement({
          source: "HRMS",
          requestedBy: { role: "hr", name: "HR Admin" },
          employeeId: emp.employeeId,
          employeeName: emp.name,
          batchId,
          payload: {
            action: "AddEmployee",
            employee: {
              employeeId: emp.employeeId,
              name: emp.name,
              email: emp.email,
              mobile: emp.mobile,
              joiningDate: emp.joiningDate,
              dob: emp.dob,
              gender: emp.gender,
              sumInsured: emp.sumInsured,
              policies: emp.policies,
              dependents: [],
            },
          },
        });
      } else {
        const emp = actions.getEmployee(c.employeeId);
        actions.submitEndorsement({
          source: "HRMS",
          requestedBy: { role: "hr", name: "HR Admin" },
          employeeId: c.employeeId,
          employeeName: emp?.name ?? c.employeeId,
          batchId,
          payload: { action: "RemoveEmployee", employeeId: c.employeeId, reason: c.reason, leavingDate: c.leavingDate },
        });
      }
    });
    setHrmsChanges([]);
  };

  const cdBalance = actions.getCdBalance();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Endorsements</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Handle post-policy changes (new joinees, exits, marriage, childbirth, divorce, death) with maker-checker approvals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-primary/10 text-primary dark:bg-primary/20 border-primary/20">CD: {formatInr(cdBalance)}</Badge>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {(
          [
            ["PendingApproval", "Pending Approval"],
            ["PendingOnInsurer", "Pending on Insurer"],
            ["Active", "Active"],
            ["Inactive", "Inactive"],
            ["Rejected", "Rejected"],
          ] as const
        ).map(([k, label]) => (
          <Card key={k} className="p-4">
            <p className="text-xs text-gray-600 dark:text-gray-400">{label}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{(counts as any)[k]}</p>
          </Card>
        ))}
      </div>

      {/* View Switch */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {(
            [
              ["requests", "Requests"],
              ["directory", "Directory"],
              ["bulk", "Bulk CSV"],
              ["hrms", "HRMS Sync"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === k ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-600 dark:text-gray-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-[220px]">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by employee, order ID, action..." />
        </div>

        {view === "requests" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="PendingApproval">Pending Approval</option>
            <option value="PendingOnInsurer">Pending on Insurer</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Rejected">Rejected</option>
          </select>
        )}

        {view === "directory" && (
          <>
            <Button onClick={() => { setFormError(null); setShowAddEmployee(true); }}>Add Employee</Button>
            <Button variant="outline" onClick={() => { setFormError(null); setShowRemoveEmployee(true); }}>
              Remove Employee
            </Button>
          </>
        )}
        {view === "hrms" && (
          <>
            <Button variant="outline" onClick={syncHrms}>
              Sync HRMS
            </Button>
            <Button onClick={submitHrmsForEndorsement} disabled={hrmsChanges.filter((c) => c.selected).length === 0}>
              Send for endorsement
            </Button>
          </>
        )}
      </div>

      {/* Requests */}
      {view === "requests" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Order ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Requester</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredRequests.map((e) => (
                  <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{e.orderId}</p>
                      {e.batchId && <p className="text-xs text-gray-500">Batch: {e.batchId.slice(-8)}</p>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{e.employeeName}</p>
                      <p className="text-xs text-gray-500">{e.employeeId}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{labelForAction(e.action)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm text-gray-900 dark:text-white">{e.requestedBy.name}</p>
                      <p className="text-xs text-gray-500">{e.source}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatDateTimeInIndia(e.createdAt)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={statusBadgeClass[e.status] ?? "bg-gray-100 text-gray-700"}>{e.status}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openRequest(e)}>
                          View
                        </Button>
                        {e.status === "PendingApproval" && (
                          <>
                            <Button size="sm" onClick={() => openRequest(e)}>
                              Approve/Reject
                            </Button>
                          </>
                        )}
                        {e.status === "PendingOnInsurer" && (
                          <Button size="sm" onClick={() => actions.confirmByInsurer(e.id, "Insurer Ops")}>
                            Confirm
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredRequests.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                      No endorsement requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Directory */}
      {view === "directory" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Sum Insured</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Dependents</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Endorsed</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {directoryEmployees.map((e) => (
                  <tr key={e.employeeId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{e.name}</p>
                      <p className="text-xs text-gray-500">{e.employeeId}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{e.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{formatInr(e.sumInsured)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {e.dependents.filter((d) => d.status === "Active").length}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={e.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>{e.status}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{e.lastEndorsedAt ? formatDateTimeInIndia(e.lastEndorsedAt) : "—"}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <Button size="sm" variant="outline" onClick={() => { setFormError(null); setManageEmployeeId(e.employeeId); }}>
                        Manage Dependents
                      </Button>
                    </td>
                  </tr>
                ))}
                {directoryEmployees.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Bulk CSV */}
      {view === "bulk" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Add Employees (Bulk CSV)</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Upload CSV (one row per employee, Relationship=Self). Each row creates a separate endorsement request.
            </p>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Policies:</label>
              {(["gmc", "gpa", "topup"] as const).map((k) => (
                <label key={k} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={(bulkPolicies as any)[k]}
                    onChange={(e) => setBulkPolicies({ ...bulkPolicies, [k]: e.target.checked })}
                  />
                  <span className="uppercase">{k}</span>
                </label>
              ))}
            </div>
            <Button variant="outline" onClick={() => void mockUploadBulkAdd()}>
              Upload CSV
            </Button>
            {bulkAddPreview && (
              <div className="mt-4">
                {bulkAddPreview.errors.length > 0 ? (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">Validation errors</p>
                    <ul className="list-disc ml-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                      {bulkAddPreview.errors.slice(0, 10).map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                    <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                      Ready to submit {bulkAddPreview.rows.length} employees
                    </p>
                  </div>
                )}
                <div className="mt-3">
                  <Button onClick={submitBulkAdd} disabled={!bulkAddPreview || bulkAddPreview.errors.length > 0}>
                    Submit for approval
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Remove Employees (Bulk CSV)</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Upload CSV with Employee ID, Date of Leaving, Reason. Each row creates a separate endorsement request.
            </p>
            <Button variant="outline" onClick={() => void mockUploadBulkRemove()}>
              Upload CSV
            </Button>
            {bulkRemovePreview && (
              <div className="mt-4">
                {bulkRemovePreview.errors.length > 0 ? (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">Validation errors</p>
                    <ul className="list-disc ml-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                      {bulkRemovePreview.errors.slice(0, 10).map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                    <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                      Ready to submit {bulkRemovePreview.rows.length} removals
                    </p>
                  </div>
                )}
                <div className="mt-3">
                  <Button onClick={submitBulkRemove} disabled={!bulkRemovePreview || bulkRemovePreview.errors.length > 0}>
                    Submit for approval
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* HRMS */}
      {view === "hrms" && (
        <Card className="p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">HRMS Re-sync</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Review detected additions and exits, then send as endorsements.</p>
            </div>
            <div className="text-xs text-gray-500">{lastHrmsSync ? `Last synced: ${lastHrmsSync}` : "Not synced yet"}</div>
          </div>

          {hrmsChanges.length === 0 ? (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Click <span className="font-semibold">Sync HRMS</span> to detect changes.
            </div>
          ) : (
            <div className="space-y-3">
              {hrmsChanges.map((c) => (
                <div key={c.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                  <input
                    type="checkbox"
                    checked={c.selected}
                    onChange={(e) => setHrmsChanges((prev) => prev.map((x) => (x.id === c.id ? { ...x, selected: e.target.checked } : x)) as any)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    {c.type === "Add" ? (
                      <>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">New joinee: {c.employee.name}</p>
                        <p className="text-xs text-gray-500">{c.employee.employeeId}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">Exit: {c.employeeId}</p>
                        <p className="text-xs text-gray-500">{c.reason}</p>
                      </>
                    )}
                  </div>
                  <Badge className={c.type === "Add" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>{c.type}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Request Details */}
      <Modal
        open={showRequestModal && !!selectedRequest}
        title={selectedRequest ? `${labelForAction(selectedRequest.action)} • ${selectedRequest.orderId}` : "Request"}
        description={selectedRequest ? `${selectedRequest.employeeName} (${selectedRequest.employeeId})` : undefined}
        onClose={() => setShowRequestModal(false)}
        footer={
          selectedRequest ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Status: <span className="font-semibold">{selectedRequest.status}</span>
              </div>
              <div className="flex gap-2">
                {selectedRequest.status === "PendingApproval" && (
                  <>
                    <Button variant="outline" onClick={() => reject(selectedRequest)}>
                      Reject
                    </Button>
                    <Button onClick={() => approve(selectedRequest)}>Approve</Button>
                  </>
                )}
                {selectedRequest.status === "PendingOnInsurer" && <Button onClick={() => confirmInsurer(selectedRequest)}>Confirm by Insurer</Button>}
                <Button variant="outline" onClick={() => setShowRequestModal(false)}>
                  Close
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge className={statusBadgeClass[selectedRequest.status] ?? "bg-gray-100 text-gray-700"}>{selectedRequest.status}</Badge>
              <Badge variant="secondary">{selectedRequest.source}</Badge>
              {selectedRequest.batchId && <Badge variant="secondary">Batch {selectedRequest.batchId.slice(-8)}</Badge>}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4">
                <p className="text-xs text-gray-500 mb-1">Requester</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedRequest.requestedBy.name}</p>
                <p className="text-xs text-gray-500">{formatDateTimeInIndia(selectedRequest.createdAt)}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-gray-500 mb-1">Approval</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedRequest.approval.status}</p>
                {selectedRequest.approval.by && <p className="text-xs text-gray-500">By {selectedRequest.approval.by}</p>}
                {selectedRequest.approval.comments && <p className="text-xs text-gray-500">Comment: {selectedRequest.approval.comments}</p>}
              </Card>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Comment (optional)</label>
              <Input value={approvalComment} onChange={(e) => setApprovalComment(e.target.value)} placeholder="Add comments for approve/reject..." />
            </div>

            <Card className="p-4">
              <p className="text-xs text-gray-500 mb-3">Request details</p>

              {selectedRequest.payload.action === "AddEmployee" && (
                <div className="space-y-3">
                  <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-900 dark:text-white">
                    <div>
                      <span className="text-gray-500">Employee:</span> {selectedRequest.payload.employee.name} ({selectedRequest.payload.employee.employeeId})
                    </div>
                    <div>
                      <span className="text-gray-500">Sum Insured:</span> {formatInr(selectedRequest.payload.employee.sumInsured)}
                    </div>
                    <div>
                      <span className="text-gray-500">Email:</span> {selectedRequest.payload.employee.email}
                    </div>
                    <div>
                      <span className="text-gray-500">Mobile:</span> {selectedRequest.payload.employee.mobile}
                    </div>
                    <div>
                      <span className="text-gray-500">Joining Date:</span> {selectedRequest.payload.employee.joiningDate}
                    </div>
                    <div>
                      <span className="text-gray-500">Policies:</span>{" "}
                      <span className="inline-flex gap-2">
                        {selectedRequest.payload.employee.policies.gmc && <Badge variant="secondary">GMC</Badge>}
                        {selectedRequest.payload.employee.policies.gpa && <Badge variant="secondary">GPA</Badge>}
                        {selectedRequest.payload.employee.policies.topup && <Badge variant="secondary">Top-up</Badge>}
                        {!selectedRequest.payload.employee.policies.gmc &&
                          !selectedRequest.payload.employee.policies.gpa &&
                          !selectedRequest.payload.employee.policies.topup && <span className="text-gray-500">—</span>}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-2">Dependents</p>
                    {selectedRequest.payload.employee.dependents.length === 0 ? (
                      <p className="text-sm text-gray-600 dark:text-gray-400">None</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedRequest.payload.employee.dependents.map((d) => (
                          <div key={d.id} className="flex items-center justify-between p-2 rounded-md bg-gray-50 dark:bg-gray-900/40">
                            <div className="text-sm text-gray-900 dark:text-white">
                              {d.relationship}: {d.name} <span className="text-xs text-gray-500">({d.dob})</span>
                            </div>
                            <Badge variant="secondary">{d.gender}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedRequest.payload.action === "RemoveEmployee" && (
                <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-900 dark:text-white">
                  <div>
                    <span className="text-gray-500">Employee ID:</span> {selectedRequest.payload.employeeId}
                  </div>
                  <div>
                    <span className="text-gray-500">Leaving Date:</span> {selectedRequest.payload.leavingDate}
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-gray-500">Reason:</span> {selectedRequest.payload.reason}
                  </div>
                </div>
              )}

              {selectedRequest.payload.action === "AddDependent" && (
                <div className="space-y-3">
                  <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-900 dark:text-white">
                    <div>
                      <span className="text-gray-500">Event:</span> {selectedRequest.payload.eventType}
                    </div>
                    <div>
                      <span className="text-gray-500">Event Date:</span> {selectedRequest.payload.eventDate}
                    </div>
                    <div>
                      <span className="text-gray-500">Proof provided:</span> {selectedRequest.payload.proofProvided ? "Yes" : "No"}
                    </div>
                  </div>
                  <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-900/40">
                    <p className="text-xs text-gray-500 mb-1">Dependent</p>
                    <p className="text-sm text-gray-900 dark:text-white">
                      {selectedRequest.payload.dependent.relationship}: {selectedRequest.payload.dependent.name}{" "}
                      <span className="text-xs text-gray-500">({selectedRequest.payload.dependent.dob})</span>
                    </p>
                    <p className="text-xs text-gray-500">Gender: {selectedRequest.payload.dependent.gender}</p>
                  </div>
                </div>
              )}

              {selectedRequest.payload.action === "RemoveDependent" && (
                <div className="space-y-3">
                  <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-900 dark:text-white">
                    <div>
                      <span className="text-gray-500">Event:</span> {selectedRequest.payload.eventType}
                    </div>
                    <div>
                      <span className="text-gray-500">Event Date:</span> {selectedRequest.payload.eventDate}
                    </div>
                    <div>
                      <span className="text-gray-500">Document provided:</span> {selectedRequest.payload.documentProvided ? "Yes" : "No"}
                    </div>
                  </div>
                  {(() => {
                    const emp = actions.getEmployee(selectedRequest.payload.employeeId);
                    const dep = emp?.dependents.find((d) => d.id === selectedRequest.payload.dependentId);
                    return (
                      <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-900/40">
                        <p className="text-xs text-gray-500 mb-1">Dependent</p>
                        <p className="text-sm text-gray-900 dark:text-white">
                          {dep ? `${dep.relationship}: ${dep.name}` : selectedRequest.payload.dependentId}
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}

              {selectedRequest.payload.action === "BuyTopup" && (
                <div className="space-y-3">
                  <div className="grid md:grid-cols-2 gap-3 text-sm text-gray-900 dark:text-white">
                    <div>
                      <span className="text-gray-500">Plan:</span> {selectedRequest.payload.topupPlanId}
                    </div>
                    <div>
                      <span className="text-gray-500">Top-up cover:</span> {formatInr(selectedRequest.payload.topupSumInsured)}
                    </div>
                    <div>
                      <span className="text-gray-500">Premium:</span> {formatInr(selectedRequest.payload.premiumAmount)} / {selectedRequest.payload.premiumFrequency}
                    </div>
                    <div>
                      <span className="text-gray-500">Start date:</span> {selectedRequest.payload.startDate}
                    </div>
                    <div className="md:col-span-2">
                      <span className="text-gray-500">Payment method:</span> {selectedRequest.payload.paymentMethod}
                    </div>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Consent: terms {selectedRequest.payload.consent.termsAccepted ? "accepted" : "not accepted"} • medical declaration{" "}
                    {selectedRequest.payload.consent.medicalDeclarationAccepted ? "accepted" : "not accepted"}
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}
      </Modal>

      {/* Add Employee */}
      <Modal
        open={showAddEmployee}
        title="Add employee"
        description="Creates an endorsement request (maker-checker)."
        onClose={() => setShowAddEmployee(false)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{formError ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowAddEmployee(false)}>
                Cancel
              </Button>
              <Button onClick={submitAddEmployee}>Submit</Button>
            </div>
          </div>
        }
      >
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Employee ID *</label>
            <Input value={addEmployeeForm.employeeId} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, employeeId: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Name *</label>
            <Input value={addEmployeeForm.name} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, name: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Email *</label>
            <Input value={addEmployeeForm.email} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, email: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Mobile *</label>
            <Input value={addEmployeeForm.mobile} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, mobile: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Joining Date *</label>
            <Input type="date" value={addEmployeeForm.joiningDate} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, joiningDate: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">DOB *</label>
            <Input type="date" value={addEmployeeForm.dob} onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, dob: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Gender</label>
            <select
              value={addEmployeeForm.gender}
              onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, gender: e.target.value as Gender })}
              className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
            >
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Sum Insured (INR) *</label>
            <Input
              type="number"
              value={addEmployeeForm.sumInsured}
              onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, sumInsured: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Policies</label>
          <div className="flex flex-wrap gap-4 mt-2">
            {(["gmc", "gpa", "topup"] as const).map((k) => (
              <label key={k} className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={(addEmployeeForm.policies as any)[k]}
                  onChange={(e) => setAddEmployeeForm({ ...addEmployeeForm, policies: { ...addEmployeeForm.policies, [k]: e.target.checked } })}
                />
                <span className="uppercase">{k}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Dependents (optional)</h4>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setAddEmployeeForm({
                  ...addEmployeeForm,
                  dependents: [...addEmployeeForm.dependents, { relationship: "Spouse", name: "", dob: todayIsoDate(), gender: "Female" }],
                })
              }
            >
              Add dependent
            </Button>
          </div>
          {addEmployeeForm.dependents.length === 0 ? (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">No dependents added.</p>
          ) : (
            <div className="space-y-3 mt-3">
              {addEmployeeForm.dependents.map((d, idx) => (
                <Card key={idx} className="p-4">
                  <div className="grid md:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Relationship</label>
                      <select
                        value={d.relationship}
                        onChange={(e) => {
                          const next = addEmployeeForm.dependents.slice();
                          next[idx] = { ...next[idx], relationship: e.target.value as any };
                          setAddEmployeeForm({ ...addEmployeeForm, dependents: next });
                        }}
                        className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                      >
                        <option value="Spouse">Spouse</option>
                        <option value="Child">Child</option>
                        <option value="Parent">Parent</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Name</label>
                      <Input
                        value={d.name}
                        onChange={(e) => {
                          const next = addEmployeeForm.dependents.slice();
                          next[idx] = { ...next[idx], name: e.target.value };
                          setAddEmployeeForm({ ...addEmployeeForm, dependents: next });
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 dark:text-gray-300">DOB</label>
                      <Input
                        type="date"
                        value={d.dob}
                        onChange={(e) => {
                          const next = addEmployeeForm.dependents.slice();
                          next[idx] = { ...next[idx], dob: e.target.value };
                          setAddEmployeeForm({ ...addEmployeeForm, dependents: next });
                        }}
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Gender</label>
                        <select
                          value={d.gender}
                          onChange={(e) => {
                            const next = addEmployeeForm.dependents.slice();
                            next[idx] = { ...next[idx], gender: e.target.value as Gender };
                            setAddEmployeeForm({ ...addEmployeeForm, dependents: next });
                          }}
                          className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                        >
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAddEmployeeForm({ ...addEmployeeForm, dependents: addEmployeeForm.dependents.filter((_, i) => i !== idx) })}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Remove Employee */}
      <Modal
        open={showRemoveEmployee}
        title="Remove employee"
        description="Creates an endorsement request (maker-checker)."
        onClose={() => setShowRemoveEmployee(false)}
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{formError ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowRemoveEmployee(false)}>
                Cancel
              </Button>
              <Button onClick={submitRemoveEmployee}>Submit</Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Employee *</label>
            <select
              value={removeEmployeeForm.employeeId}
              onChange={(e) => setRemoveEmployeeForm({ ...removeEmployeeForm, employeeId: e.target.value })}
              className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
            >
              <option value="">Select…</option>
              {state.employees
                .filter((e) => e.status === "Active")
                .map((e) => (
                  <option key={e.employeeId} value={e.employeeId}>
                    {e.name} ({e.employeeId})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Reason for exit *</label>
            <Input value={removeEmployeeForm.reason} onChange={(e) => setRemoveEmployeeForm({ ...removeEmployeeForm, reason: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Date of leaving *</label>
            <Input type="date" value={removeEmployeeForm.leavingDate} onChange={(e) => setRemoveEmployeeForm({ ...removeEmployeeForm, leavingDate: e.target.value })} />
          </div>
        </div>
      </Modal>

      {/* Manage Dependents */}
      <Modal
        open={!!manageEmployeeId}
        title="Manage dependents"
        description={manageEmployeeId ? `${actions.getEmployee(manageEmployeeId)?.name ?? manageEmployeeId} (${manageEmployeeId})` : undefined}
        onClose={() => {
          setManageEmployeeId(null);
          setShowAddDependent(false);
          setShowRemoveDependent(false);
          setFormError(null);
        }}
        footer={
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-red-600">{formError ?? ""}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setManageEmployeeId(null)}>
                Close
              </Button>
            </div>
          </div>
        }
      >
        {manageEmployeeId && (
          <div className="space-y-6">
            <Card className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500">Current dependents</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {(actions.getEmployee(manageEmployeeId)?.dependents ?? []).filter((d) => d.status === "Active").length} active
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setFormError(null); setShowAddDependent(true); }}>
                    Add dependent
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setFormError(null); setShowRemoveDependent(true); }}>
                    Remove dependent
                  </Button>
                </div>
              </div>
            </Card>

            <div className="space-y-2">
              {(actions.getEmployee(manageEmployeeId)?.dependents ?? []).map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {d.relationship}: {d.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      DOB {d.dob} • {d.gender} • {d.status}
                    </p>
                  </div>
                  <Badge className={d.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>{d.status}</Badge>
                </div>
              ))}
              {(actions.getEmployee(manageEmployeeId)?.dependents ?? []).length === 0 && (
                <p className="text-sm text-gray-600 dark:text-gray-400">No dependents found.</p>
              )}
            </div>

            {showAddDependent && (
              <Card className="p-4">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Add dependent (endorsement)</h4>
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event *</label>
                    <select
                      value={dependentAddForm.eventType}
                      onChange={(e) => setDependentAddForm({ ...dependentAddForm, eventType: e.target.value as DependentEventType })}
                      className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                    >
                      <option value="Marriage">Marriage (add spouse)</option>
                      <option value="Childbirth">Childbirth (add child)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event date *</label>
                    <Input type="date" value={dependentAddForm.eventDate} onChange={(e) => setDependentAddForm({ ...dependentAddForm, eventDate: e.target.value })} />
                    <p className="text-[11px] text-gray-500 mt-1">Must be within 45 days</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent name *</label>
                    <Input value={dependentAddForm.name} onChange={(e) => setDependentAddForm({ ...dependentAddForm, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent DOB *</label>
                    <Input type="date" value={dependentAddForm.dob} onChange={(e) => setDependentAddForm({ ...dependentAddForm, dob: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Gender</label>
                    <select
                      value={dependentAddForm.gender}
                      onChange={(e) => setDependentAddForm({ ...dependentAddForm, gender: e.target.value as Gender })}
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
                        checked={dependentAddForm.proofProvided}
                        onChange={(e) => setDependentAddForm({ ...dependentAddForm, proofProvided: e.target.checked })}
                      />
                      Proof provided (optional)
                    </label>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => setShowAddDependent(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={submitAddDependent}>
                    Submit for approval
                  </Button>
                </div>
              </Card>
            )}

            {showRemoveDependent && (
              <Card className="p-4">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Remove dependent (endorsement)</h4>
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Dependent *</label>
                    <select
                      value={dependentRemoveForm.dependentId}
                      onChange={(e) => setDependentRemoveForm({ ...dependentRemoveForm, dependentId: e.target.value })}
                      className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                    >
                      <option value="">Select…</option>
                      {(actions.getEmployee(manageEmployeeId)?.dependents ?? [])
                        .filter((d) => d.status === "Active")
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.relationship}: {d.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event *</label>
                    <select
                      value={dependentRemoveForm.eventType}
                      onChange={(e) => setDependentRemoveForm({ ...dependentRemoveForm, eventType: e.target.value as DependentEventType })}
                      className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                    >
                      <option value="Divorce">Divorce (remove spouse)</option>
                      <option value="Death">Death</option>
                      <option value="ParentDeath">Parent Death</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Event date *</label>
                    <Input
                      type="date"
                      value={dependentRemoveForm.eventDate}
                      onChange={(e) => setDependentRemoveForm({ ...dependentRemoveForm, eventDate: e.target.value })}
                    />
                    <p className="text-[11px] text-gray-500 mt-1">Must be within 45 days</p>
                  </div>
                  <div className="flex items-end">
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={dependentRemoveForm.documentProvided}
                        onChange={(e) => setDependentRemoveForm({ ...dependentRemoveForm, documentProvided: e.target.checked })}
                      />
                      Document provided (optional)
                    </label>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => setShowRemoveDependent(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={submitRemoveDependent}>
                    Submit for approval
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

