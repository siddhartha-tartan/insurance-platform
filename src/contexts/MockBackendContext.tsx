import React, { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type {
  BankDetails,
  CDTransaction,
  Employee,
  EndorsementBatch,
  EndorsementPayload,
  EndorsementRequest,
  EndorsementSource,
  HRJourney,
  Insurer,
  MockBackendState,
  Quote,
  StoredFile,
  UserRole,
} from "@/mockBackend/types";
import { MOCK_BACKEND_SEED_VERSION, createSeedState } from "@/mockBackend/seed";
import { generateId, generateInvoiceId, generateOrderId, nowIso, todayIsoDate } from "@/mockBackend/utils";

const STORAGE_KEY = "mock_backend_state_v1";
const CURRENT_SEED_VERSION = MOCK_BACKEND_SEED_VERSION;

type Action =
  | { type: "RESET"; state: MockBackendState }
  | { type: "ADD_FILE"; file: StoredFile }
  | { type: "SET_EMPLOYEES"; employees: Employee[] }
  | { type: "UPSERT_EMPLOYEE"; employee: Employee }
  | { type: "ADD_ENDORSEMENT_BATCH"; batch: EndorsementBatch }
  | { type: "ADD_ENDORSEMENT"; endorsement: EndorsementRequest; batch?: EndorsementBatch }
  | { type: "UPDATE_ENDORSEMENT"; endorsement: EndorsementRequest }
  | { type: "ADD_CD_TRANSACTION"; txn: CDTransaction }
  | { type: "UPDATE_CD_TRANSACTION"; txn: CDTransaction }
  | { type: "ADD_INSURER"; insurer: Insurer }
  | { type: "ADD_INSURERS"; insurers: Insurer[] }
  | { type: "ADD_QUOTE"; quote: Quote; dateKey: string; seq: number }
  | { type: "UPDATE_QUOTE"; quote: Quote }
  | { type: "DELETE_QUOTE"; quoteId: string }
  | { type: "SET_FAVORITE_QUOTE"; role: "hr" | "broker"; quoteId?: string }
  | { type: "UPSERT_HR_JOURNEY"; journey: HRJourney };

function safeLoadState(): MockBackendState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as MockBackendState;
    if (!parsed || typeof parsed !== "object") return createSeedState();
    // Very light validation (avoid runtime crashes)
    if (!Array.isArray(parsed.employees)) return createSeedState();
    if (!Array.isArray(parsed.endorsements)) return createSeedState();
    if (!Array.isArray((parsed as any).endorsementBatches)) (parsed as any).endorsementBatches = [];
    if (!parsed.cd || !Array.isArray(parsed.cd.transactions)) return createSeedState();
    if (!(parsed as any).cd.insurerBankDetails) (parsed as any).cd.insurerBankDetails = createSeedState().cd.insurerBankDetails;
    if (!Array.isArray(parsed.insurers)) return createSeedState();
    if (!Array.isArray(parsed.quotes)) return createSeedState();
    if (!Array.isArray(parsed.hrJourneys)) return createSeedState();
    if (!Array.isArray(parsed.files)) parsed.files = [];
    if (!parsed.favorites) parsed.favorites = {};
    if (!parsed.meta) (parsed as any).meta = { seedVersion: 0, quoteCodeSequenceByDate: {} };
    if (!(parsed as any).meta.seedVersion) (parsed as any).meta.seedVersion = 0;
    if (!(parsed as any).meta.quoteCodeSequenceByDate) (parsed as any).meta.quoteCodeSequenceByDate = {};

    return upgradeStateIfNeeded(parsed);
  } catch {
    return createSeedState();
  }
}

function mergeUnique<T>(existing: T[], seed: T[], keyFn: (t: T) => string): T[] {
  const seen = new Set(existing.map(keyFn));
  const additions = seed.filter((x) => !seen.has(keyFn(x)));
  return [...existing, ...additions];
}

function mergeQuoteCodeSeq(existing: Record<string, number>, seed: Record<string, number>): Record<string, number> {
  const merged: Record<string, number> = { ...existing };
  for (const [k, v] of Object.entries(seed)) {
    const cur = merged[k];
    merged[k] = cur === undefined ? v : Math.max(cur, v);
  }
  return merged;
}

function upgradeStateIfNeeded(state: MockBackendState): MockBackendState {
  const seedVersion = state.meta?.seedVersion ?? 0;
  if (seedVersion >= CURRENT_SEED_VERSION) return state;

  const seed = createSeedState();

  return {
    ...state,
    employees: mergeUnique(state.employees ?? [], seed.employees, (e) => (e as Employee).employeeId),
    endorsements: mergeUnique(state.endorsements ?? [], seed.endorsements, (e) => (e as EndorsementRequest).id),
    endorsementBatches: mergeUnique(state.endorsementBatches ?? [], seed.endorsementBatches, (b) => (b as EndorsementBatch).id),
    cd: {
      insurerBankDetails: state.cd?.insurerBankDetails ?? seed.cd.insurerBankDetails,
      transactions: mergeUnique(state.cd?.transactions ?? [], seed.cd.transactions, (t) => (t as CDTransaction).id),
    },
    insurers: mergeUnique(state.insurers ?? [], seed.insurers, (i) => (i as Insurer).id),
    files: mergeUnique(state.files ?? [], seed.files, (f) => (f as StoredFile).id),
    quotes: mergeUnique(state.quotes ?? [], seed.quotes, (q) => (q as Quote).id),
    // Use quoteId as key to avoid multiple journeys per quote
    hrJourneys: mergeUnique(state.hrJourneys ?? [], seed.hrJourneys, (j) => (j as HRJourney).quoteId),
    favorites: {
      ...seed.favorites,
      ...(state.favorites ?? {}),
    },
    meta: {
      seedVersion: CURRENT_SEED_VERSION,
      quoteCodeSequenceByDate: mergeQuoteCodeSeq(state.meta?.quoteCodeSequenceByDate ?? {}, seed.meta.quoteCodeSequenceByDate ?? {}),
    },
  };
}

function upsertBy<T>(arr: T[], predicate: (t: T) => boolean, next: T): T[] {
  const idx = arr.findIndex(predicate);
  if (idx === -1) return [next, ...arr];
  const copy = arr.slice();
  copy[idx] = next;
  return copy;
}

function reducer(state: MockBackendState, action: Action): MockBackendState {
  switch (action.type) {
    case "RESET":
      return action.state;
    case "ADD_FILE":
      return { ...state, files: [action.file, ...state.files] };
    case "SET_EMPLOYEES":
      return { ...state, employees: action.employees };
    case "UPSERT_EMPLOYEE":
      return { ...state, employees: upsertBy(state.employees, (e) => e.employeeId === action.employee.employeeId, action.employee) };
    case "ADD_ENDORSEMENT_BATCH":
      return { ...state, endorsementBatches: [action.batch, ...state.endorsementBatches] };
    case "ADD_ENDORSEMENT":
      return {
        ...state,
        endorsementBatches: action.batch ? [action.batch, ...state.endorsementBatches] : state.endorsementBatches,
        endorsements: [action.endorsement, ...state.endorsements],
      };
    case "UPDATE_ENDORSEMENT":
      return { ...state, endorsements: upsertBy(state.endorsements, (e) => e.id === action.endorsement.id, action.endorsement) };
    case "ADD_CD_TRANSACTION":
      return { ...state, cd: { ...state.cd, transactions: [action.txn, ...state.cd.transactions] } };
    case "UPDATE_CD_TRANSACTION":
      return { ...state, cd: { ...state.cd, transactions: upsertBy(state.cd.transactions, (t) => t.id === action.txn.id, action.txn) } };
    case "ADD_INSURER":
      return { ...state, insurers: [action.insurer, ...state.insurers] };
    case "ADD_INSURERS":
      return { ...state, insurers: [...action.insurers, ...state.insurers] };
    case "ADD_QUOTE":
      return {
        ...state,
        quotes: [action.quote, ...state.quotes],
        meta: {
          ...state.meta,
          quoteCodeSequenceByDate: { ...state.meta.quoteCodeSequenceByDate, [action.dateKey]: action.seq },
        },
      };
    case "UPDATE_QUOTE":
      return { ...state, quotes: upsertBy(state.quotes, (q) => q.id === action.quote.id, action.quote) };
    case "DELETE_QUOTE":
      return { ...state, quotes: state.quotes.filter((q) => q.id !== action.quoteId) };
    case "SET_FAVORITE_QUOTE":
      return {
        ...state,
        favorites: {
          ...state.favorites,
          ...(action.role === "hr" ? { hrQuoteId: action.quoteId } : { brokerQuoteId: action.quoteId }),
        },
      };
    case "UPSERT_HR_JOURNEY":
      return { ...state, hrJourneys: upsertBy(state.hrJourneys, (j) => j.id === action.journey.id, action.journey) };
    default:
      return state;
  }
}

type MockBackendActions = {
  resetToSeed: () => void;

  // Files
  storeTextFile: (kind: StoredFile["kind"], fileName: string, mimeType: string, data: string) => string;
  storeBrowserFile: (kind: StoredFile["kind"], file: File) => Promise<string>;

  // Employees
  getEmployee: (employeeId: string) => Employee | undefined;

  // Endorsements
  submitEndorsement: (input: {
    source: EndorsementSource;
    requestedBy: { role: UserRole; name: string };
    employeeId: string;
    employeeName: string;
    payload: EndorsementPayload;
    batchId?: string;
  }) => string;
  createEndorsementBatch: (input: { createdBy: { role: UserRole; name: string }; source: EndorsementSource; total: number }) => string;
  approveEndorsement: (endorsementId: string, approverName: string, comments?: string) => void;
  rejectEndorsement: (endorsementId: string, approverName: string, comments?: string) => void;
  confirmByInsurer: (endorsementId: string, insurerUser?: string) => void;

  // CD
  getCdBalance: () => number;
  createCdTopup: (input: { amount: number; reference?: string; description?: string }) => string;
  setCdTransactionStatus: (txnId: string, status: CDTransaction["status"], note?: string) => void;

  // Insurers
  addInsurer: (input: { name: string; code: string; bankDetails?: BankDetails }) => string;

  // Quotes
  createQuote: (input: Omit<Quote, "id" | "code" | "createdAt" | "status"> & { status?: Quote["status"] }) => string;
  updateQuote: (quote: Quote) => void;
  deleteQuote: (quoteId: string) => void;
  setFavoriteQuote: (role: "hr" | "broker", quoteId?: string) => void;

  // HR Journeys
  upsertJourney: (journey: HRJourney) => void;
  createJourneyForQuote: (quoteId: string) => string;
};

type MockBackendContextValue = {
  state: MockBackendState;
  actions: MockBackendActions;
};

const MockBackendContext = createContext<MockBackendContextValue | undefined>(undefined);

export const MockBackendProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, safeLoadState);

  // If hot reload preserved old state, upgrade once on mount.
  useEffect(() => {
    if ((state.meta?.seedVersion ?? 0) < CURRENT_SEED_VERSION) {
      dispatch({ type: "RESET", state: upgradeStateIfNeeded(state) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const actions: MockBackendActions = useMemo(() => {
    const storeTextFile: MockBackendActions["storeTextFile"] = (kind, fileName, mimeType, data) => {
      const fileId = generateId("file");
      dispatch({
        type: "ADD_FILE",
        file: { id: fileId, kind, fileName, mimeType, data, uploadedAt: nowIso() },
      });
      return fileId;
    };

    const storeBrowserFile: MockBackendActions["storeBrowserFile"] = async (kind, file) => {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        if (kind === "QuoteCSV" || kind === "EndorsementCSV" || kind === "CDStatement") reader.readAsText(file);
        else reader.readAsDataURL(file);
      });
      return storeTextFile(kind, file.name, file.type || "application/octet-stream", data);
    };

    const getEmployee: MockBackendActions["getEmployee"] = (employeeId) =>
      state.employees.find((e) => e.employeeId === employeeId);

    const createEndorsementBatch: MockBackendActions["createEndorsementBatch"] = ({ createdBy, source, total }) => {
      const batchId = generateId("batch");
      dispatch({
        type: "ADD_ENDORSEMENT_BATCH",
        batch: { id: batchId, createdAt: nowIso(), createdBy, source, total },
      });
      return batchId;
    };

    const submitEndorsement: MockBackendActions["submitEndorsement"] = ({ source, requestedBy, employeeId, employeeName, payload, batchId }) => {
      const endorsementId = generateId("endorsement");
      const now = nowIso();
      const action = payload.action;
      const e: EndorsementRequest = {
        id: endorsementId,
        orderId: generateOrderId(),
        batchId,
        source,
        createdAt: now,
        requestedBy,
        employeeId,
        employeeName,
        action,
        status: "PendingApproval",
        payload,
        approval: { status: "Pending" },
        insurer: { status: "Pending" },
        lastUpdatedAt: now,
      };
      dispatch({ type: "ADD_ENDORSEMENT", endorsement: e });
      return endorsementId;
    };

    const approveEndorsement: MockBackendActions["approveEndorsement"] = (endorsementId, approverName, comments) => {
      const e = state.endorsements.find((x) => x.id === endorsementId);
      if (!e) return;
      if (e.status !== "PendingApproval") return;
      const now = nowIso();
      dispatch({
        type: "UPDATE_ENDORSEMENT",
        endorsement: {
          ...e,
          status: "PendingOnInsurer",
          approval: { status: "Approved", by: approverName, at: now, comments },
          lastUpdatedAt: now,
        },
      });
    };

    const rejectEndorsement: MockBackendActions["rejectEndorsement"] = (endorsementId, approverName, comments) => {
      const e = state.endorsements.find((x) => x.id === endorsementId);
      if (!e) return;
      if (e.status !== "PendingApproval") return;
      const now = nowIso();
      dispatch({
        type: "UPDATE_ENDORSEMENT",
        endorsement: {
          ...e,
          status: "Rejected",
          approval: { status: "Rejected", by: approverName, at: now, comments },
          lastUpdatedAt: now,
        },
      });
    };

    const confirmByInsurer: MockBackendActions["confirmByInsurer"] = (endorsementId, insurerUser) => {
      const e = state.endorsements.find((x) => x.id === endorsementId);
      if (!e) return;
      if (e.status !== "PendingOnInsurer") return;
      const now = nowIso();

      // Apply changes to employee directory
      const employees = state.employees.slice();
      const idx = employees.findIndex((emp) => emp.employeeId === e.employeeId);
      const makeEndorsementTxn = (amount: number) => {
        const txn: CDTransaction = {
          id: generateId("txn"),
          type: "Endorsement",
          status: "Success",
          amount,
          createdAt: now,
          description: `Endorsement adjustment (${e.action})`,
          relatedEndorsementId: e.id,
          invoiceId: generateInvoiceId(),
          timeline: [{ state: "Initiated", at: now }, { state: "Processing", at: now }, { state: "Success", at: now }],
        };
        dispatch({ type: "ADD_CD_TRANSACTION", txn });
      };

      let finalStatus: EndorsementRequest["status"] = "Active";
      if (e.payload.action === "AddEmployee") {
        const emp = e.payload.employee;
        const newEmp: Employee = { ...emp, status: "Active", lastEndorsedAt: now, dependents: emp.dependents };
        if (idx === -1) employees.unshift(newEmp);
        else employees[idx] = { ...employees[idx], ...newEmp };
        makeEndorsementTxn(-5000);
        finalStatus = "Active";
      } else if (e.payload.action === "RemoveEmployee") {
        if (idx !== -1) employees[idx] = { ...employees[idx], status: "Inactive", lastEndorsedAt: now };
        makeEndorsementTxn(3000);
        finalStatus = "Inactive";
      } else if (e.payload.action === "AddDependent") {
        if (idx !== -1) {
          const depId = generateId("dep");
          const dep = e.payload.dependent;
          const nextDep = {
            id: depId,
            relationship: dep.relationship,
            name: dep.name,
            dob: dep.dob,
            gender: dep.gender,
            status: "Active" as const,
            createdAt: now,
          };
          employees[idx] = {
            ...employees[idx],
            dependents: [nextDep, ...employees[idx].dependents],
            lastEndorsedAt: now,
          };
        }
        makeEndorsementTxn(-2000);
        finalStatus = "Active";
      } else if (e.payload.action === "RemoveDependent") {
        if (idx !== -1) {
          employees[idx] = {
            ...employees[idx],
            dependents: employees[idx].dependents.map((d) =>
              d.id === e.payload.dependentId ? { ...d, status: "Removed", removedAt: now } : d,
            ),
            lastEndorsedAt: now,
          };
        }
        makeEndorsementTxn(1000);
        finalStatus = "Inactive";
      } else if (e.payload.action === "BuyTopup") {
        // Employee voluntary add-on. Persist on employee record.
        if (idx !== -1) {
          employees[idx] = {
            ...employees[idx],
            policies: { ...employees[idx].policies, topup: true },
            topupSumInsured: e.payload.topupSumInsured,
            topupActivatedAt: now,
            lastEndorsedAt: now,
          };
        }
        // Simulate premium debit (employee-paid): record as a Purchase on CD ledger for demo tracking.
        // NOTE: In production this would be an employee payment, not corporate CD.
        dispatch({
          type: "ADD_CD_TRANSACTION",
          txn: {
            id: generateId("txn"),
            type: "Purchase",
            status: "Success",
            amount: -Math.abs(e.payload.premiumAmount),
            createdAt: now,
            description: `Top-up purchase (${e.payload.premiumFrequency.toLowerCase()})`,
            invoiceId: generateInvoiceId(),
            timeline: [{ state: "Initiated", at: now }, { state: "Processing", at: now }, { state: "Success", at: now }],
            relatedEndorsementId: e.id,
          },
        });
        finalStatus = "Active";
      }

      dispatch({ type: "SET_EMPLOYEES", employees });
      dispatch({
        type: "UPDATE_ENDORSEMENT",
        endorsement: {
          ...e,
          status: finalStatus,
          insurer: { status: "Confirmed", by: insurerUser ?? "Insurer Ops", at: now },
          lastUpdatedAt: now,
        },
      });
    };

    const getCdBalance: MockBackendActions["getCdBalance"] = () =>
      state.cd.transactions.reduce((sum, t) => (t.status === "Success" ? sum + t.amount : sum), 0);

    const createCdTopup: MockBackendActions["createCdTopup"] = ({ amount, reference, description }) => {
      const now = nowIso();
      const id = generateId("txn");
      dispatch({
        type: "ADD_CD_TRANSACTION",
        txn: {
          id,
          type: "Top-up",
          status: "Processing",
          amount: Math.abs(amount),
          createdAt: now,
          reference,
          description,
          invoiceId: generateInvoiceId(),
          timeline: [{ state: "Initiated", at: now }, { state: "Processing", at: now }],
        },
      });
      return id;
    };

    const setCdTransactionStatus: MockBackendActions["setCdTransactionStatus"] = (txnId, status, note) => {
      const txn = state.cd.transactions.find((t) => t.id === txnId);
      if (!txn) return;
      const now = nowIso();
      const timelineState = status === "Success" ? "Success" : status === "Failed" ? "Failed" : status === "Canceled" ? "Canceled" : "Processing";
      dispatch({
        type: "UPDATE_CD_TRANSACTION",
        txn: {
          ...txn,
          status,
          timeline: [...txn.timeline, { state: timelineState, at: now, note }],
        },
      });
    };

    const addInsurer: MockBackendActions["addInsurer"] = ({ name, code, bankDetails }) => {
      const id = generateId("insurer");
      dispatch({
        type: "ADD_INSURER",
        insurer: { id, name, code, bankDetails, createdAt: nowIso(), isActive: true },
      });
      return id;
    };

    const createQuote: MockBackendActions["createQuote"] = (input) => {
      const now = nowIso();
      const dateKey = todayIsoDate().split("-").reverse().join(""); // DDMMYYYY
      const prev = state.meta.quoteCodeSequenceByDate[dateKey] ?? 0;
      const seq = prev + 1;
      const code = `${dateKey}${String(seq).padStart(3, "0")}`;
      const id = generateId("quote");
      const quote: Quote = {
        ...input,
        id,
        code,
        createdAt: now,
        status: input.status ?? "SubmittedToInsurer",
      };
      dispatch({ type: "ADD_QUOTE", quote, dateKey, seq });
      return id;
    };

    const updateQuote: MockBackendActions["updateQuote"] = (quote) => dispatch({ type: "UPDATE_QUOTE", quote });
    const deleteQuote: MockBackendActions["deleteQuote"] = (quoteId) => dispatch({ type: "DELETE_QUOTE", quoteId });
    const setFavoriteQuote: MockBackendActions["setFavoriteQuote"] = (role, quoteId) =>
      dispatch({ type: "SET_FAVORITE_QUOTE", role, quoteId });

    const upsertJourney: MockBackendActions["upsertJourney"] = (journey) => dispatch({ type: "UPSERT_HR_JOURNEY", journey });

    const createJourneyForQuote: MockBackendActions["createJourneyForQuote"] = (quoteId) => {
      const id = generateId("journey");
      const now = nowIso();
      dispatch({
        type: "UPSERT_HR_JOURNEY",
        journey: {
          id,
          quoteId,
          createdAt: now,
          lastUpdatedAt: now,
          stage: "QuoteSelected",
          insurerDecision: { status: "Pending" },
        },
      });
      return id;
    };

    const resetToSeed = () => dispatch({ type: "RESET", state: createSeedState() });

    return {
      resetToSeed,
      storeTextFile,
      storeBrowserFile,
      getEmployee,
      submitEndorsement,
      createEndorsementBatch,
      approveEndorsement,
      rejectEndorsement,
      confirmByInsurer,
      getCdBalance,
      createCdTopup,
      setCdTransactionStatus,
      addInsurer,
      createQuote,
      updateQuote,
      deleteQuote,
      setFavoriteQuote,
      upsertJourney,
      createJourneyForQuote,
    };
  }, [state]);

  const value = useMemo<MockBackendContextValue>(() => ({ state, actions }), [state, actions]);

  return <MockBackendContext.Provider value={value}>{children}</MockBackendContext.Provider>;
};

export function useMockBackend(): MockBackendContextValue {
  const ctx = useContext(MockBackendContext);
  if (!ctx) throw new Error("useMockBackend must be used within MockBackendProvider");
  return ctx;
}

