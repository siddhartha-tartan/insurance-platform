import React, { useEffect, useMemo, useRef, useState } from "react";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";
import { FileText, Shield, Users } from "lucide-react";
import { useMockBackend } from "@/contexts/MockBackendContext";
import { formatInr, todayIsoDate } from "@/mockBackend/utils";
import { motion } from "framer-motion";

interface InsuranceConciergeProps {
  onLogout: () => void;
  onNavigate?: (page: "dashboard" | "orders" | "agent") => void;
}

type MessageType = "user" | "assistant" | "thinking" | "card";

type CardAction =
  | "open_claims"
  | "open_policies"
  | "start_claim"
  | "add_dependent"
  | "buy_topup"
  | "start_topup_flow"
  | "topup_set_amount"
  | "topup_set_deductible"
  | "topup_set_coverage"
  | "topup_set_payment"
  | "topup_set_start_date"
  | "topup_accept_terms"
  | "topup_accept_medical"
  | "topup_submit";

interface Message {
  type: MessageType;
  text?: string;
  timestamp: number;
  card?: {
    title: string;
    subtitle?: string;
    bullets?: string[];
    cta?: { label: string; action: CardAction };
    actions?: Array<{ label: string; action: CardAction; payload?: any; variant?: "primary" | "outline" }>;
    badge?: string;
  };
}

export const InsuranceConcierge: React.FC<InsuranceConciergeProps> = ({ onLogout, onNavigate }) => {
  const snapshot = mockEmployeeInsuranceSnapshot;
  const { state, actions } = useMockBackend();

  const employee = actions.getEmployee(snapshot.employeeId);
  const latestTopupReq = [...state.endorsements]
    .filter((e) => e.employeeId === snapshot.employeeId && e.action === "BuyTopup")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const topupEffectiveStatus: "None" | "Pending" | "Active" =
    employee?.policies.topup ? "Active" : latestTopupReq && ["PendingApproval", "PendingOnInsurer"].includes(latestTopupReq.status) ? "Pending" : "None";

  const activePolicyCount = snapshot.policies.length + (topupEffectiveStatus === "Active" ? 1 : 0);

  const welcomeText =
    `Hi ${snapshot.employeeName.split(" ")[0]} — I'm your Insurance Concierge.\n` +
    `I can help with claims, coverage questions, dependents, and top-ups.`;

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [readyForSuggestions, setReadyForSuggestions] = useState(false);

  // Top-up flow state (chat-only)
  type TopupStep = "amount" | "deductible" | "coverage" | "payment" | "start_date" | "consent" | null;
  const [topupStep, setTopupStep] = useState<TopupStep>(null);
  const [topupDraft, setTopupDraft] = useState<{
    amount: number;
    deductible: number;
    coverageType: "Self" | "Family";
    paymentMethod: "UPI_Autopay" | "Card" | "PayrollDeduction";
    startDate: string;
    consentTerms: boolean;
    consentMedical: boolean;
  }>(() => ({
    amount: 1000000,
    deductible: 500000,
    coverageType: "Family",
    paymentMethod: "UPI_Autopay",
    startDate: todayIsoDate(),
    consentTerms: false,
    consentMedical: false,
  }));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Micro-interaction: welcome bubble animates in chat.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setMessages([{ type: "assistant", timestamp: Date.now(), text: welcomeText }]);
      setReadyForSuggestions(true);
    }, 350);
    return () => window.clearTimeout(t);
  }, [welcomeText]);

  const quickActions = useMemo(
    () => [
      {
        id: "start_claim" as const,
        title: "Start a claim",
        subtitle: "Get a checklist and next steps",
        Icon: FileText,
      },
      {
        id: "open_claims" as const,
        title: "Track my claim",
        subtitle: "See live status and actions",
        Icon: Shield,
      },
      {
        id: "add_dependent" as const,
        title: "Add a dependent",
        subtitle: "Spouse/child/parent enrollment",
        Icon: Users,
      },
      {
        id: "buy_topup" as const,
        title: "Buy a top-up",
        subtitle: "Increase your coverage",
        Icon: Shield,
      },
    ],
    []
  );

  const pushThinking = (text: string) => {
    setMessages((prev) => [
      ...prev.filter((m) => m.type !== "thinking"),
      { type: "thinking", timestamp: Date.now(), text },
    ]);
  };

  const clearThinking = () => setMessages((prev) => prev.filter((m) => m.type !== "thinking"));

  const respond = async (intent: CardAction, originalUserText?: string, payload?: any) => {
    setIsThinking(true);
    pushThinking("Checking your coverage and recent activity…");
    await new Promise((r) => setTimeout(r, 650));
    pushThinking("Preparing the next best steps…");
    await new Promise((r) => setTimeout(r, 650));
    clearThinking();
    setIsThinking(false);

    if (intent === "open_claims") {
      setMessages((prev) => [
        ...prev,
        {
          type: "card",
          timestamp: Date.now(),
          card: {
            title: "Claims",
            subtitle: `${snapshot.claims.length} total • ${snapshot.claims.filter((c) => !["Paid", "Rejected"].includes(c.status)).length} in progress`,
            bullets: snapshot.claims.slice(0, 3).map((c) => `${c.type}: ${c.status} • ${c.amountLabel}`),
            cta: { label: "Open Policies & Claims", action: "open_policies" },
            badge: "Shortcut",
          },
        },
      ]);
      return;
    }

    if (intent === "open_policies") {
      onNavigate?.("orders");
      return;
    }

    if (intent === "start_topup_flow") {
      setTopupStep("amount");
      setTopupDraft({
        amount: 1000000,
        deductible: 500000,
        coverageType: "Family",
        paymentMethod: "UPI_Autopay",
        startDate: todayIsoDate(),
        consentTerms: false,
        consentMedical: false,
      });
      setMessages((prev) => [
        ...prev,
        {
          type: "assistant",
          timestamp: Date.now(),
          text: "Perfect — I’ll set up your top-up in a few quick questions.",
        },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 1/6: Choose top-up amount",
            subtitle: "This is additional cover over your base corporate plan.",
            bullets: ["You can change your selection at each step.", "Typical activation time: a few minutes (demo)."],
            actions: [
              { label: "₹5L", action: "topup_set_amount", payload: { amount: 500000 } },
              { label: "₹10L (recommended)", action: "topup_set_amount", payload: { amount: 1000000 } },
              { label: "₹20L", action: "topup_set_amount", payload: { amount: 2000000 } },
            ],
            badge: "Top-up",
          },
        },
      ]);
      return;
    }

    if (intent === "start_claim") {
      setMessages((prev) => [
        ...prev,
        {
          type: "card",
          timestamp: Date.now(),
          card: {
            title: "Start a claim (guided)",
            subtitle: "Choose claim type and upload documents when ready.",
            bullets: [
              "Pick Cashless vs Reimbursement",
              "Select policy + member",
              "Upload: bills, discharge summary, reports",
              "Track SLA and get reminders",
            ],
            cta: { label: "Go to Claims", action: "open_policies" },
            badge: "Guided",
          },
        },
      ]);
      return;
    }

    if (intent === "add_dependent") {
      setMessages((prev) => [
        ...prev,
        {
          type: "card",
          timestamp: Date.now(),
          card: {
            title: "Add a dependent",
            subtitle: "We’ll verify eligibility and capture details.",
            bullets: [
              "Select relation (spouse/child/parent)",
              "Enter name + DOB",
              "Upload ID proof if required",
              "HR approval may apply (based on plan rules)",
            ],
            cta: { label: "View policies (members)", action: "open_policies" },
            badge: "Enrollment",
          },
        },
      ]);
      return;
    }

    if (intent === "buy_topup") {
      const topup = snapshot.recommendedPlans.find((p) => p.id.includes("topup"));
      if (topupEffectiveStatus === "Active") {
        setMessages((prev) => [
          ...prev,
          {
            type: "card",
            timestamp: Date.now(),
            card: {
              title: "Top-up is already active",
              subtitle: employee?.topupSumInsured ? `You have ${formatInr(employee.topupSumInsured)} additional cover.` : "Your voluntary top-up is active.",
              bullets: ["You can view it under Policies & Claims.", "If you want to change cover amount, contact HR (demo)."],
              actions: [{ label: "Start a new top-up enrollment", action: "start_topup_flow" }],
              cta: { label: "Open Policies & Claims", action: "open_policies" },
              badge: "Active",
            },
          },
        ]);
        return;
      }

      if (topupEffectiveStatus === "Pending") {
        setMessages((prev) => [
          ...prev,
          {
            type: "card",
            timestamp: Date.now(),
            card: {
              title: "Top-up enrollment in progress",
              subtitle: latestTopupReq ? `Request ${latestTopupReq.orderId} • ${latestTopupReq.status}` : "Your request is being processed.",
              bullets: ["Next: HR approval → insurer confirmation (demo).", "You can track it under Policies & Claims."],
              actions: [{ label: "Start a new top-up enrollment", action: "start_topup_flow" }],
              cta: { label: "Open Policies & Claims", action: "open_policies" },
              badge: "Pending",
            },
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          type: "card",
          timestamp: Date.now(),
          card: {
            title: "Top-up recommendation",
            subtitle: topup ? `${topup.name} • ${topup.coverageLabel}` : "Top-up options available",
            bullets: topup?.features?.slice(0, 4),
            cta: { label: "Start top-up enrollment", action: "start_topup_flow" },
            badge: "Recommended",
          },
        },
      ]);
      return;
    }

    // Top-up conversational steps
    if (intent === "topup_set_amount") {
      const amount = Number(payload?.amount ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) return;
      setTopupDraft((d) => ({ ...d, amount }));
      setTopupStep("deductible");
      setMessages((prev) => [
        ...prev,
        { type: "user", timestamp: Date.now(), text: `I want a ${formatInr(amount)} top-up.` },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 2/6: Choose deductible",
            subtitle: "A super top-up pays after this threshold (base plan typically covers up to deductible).",
            actions: [
              { label: "₹3L", action: "topup_set_deductible", payload: { deductible: 300000 } },
              { label: "₹5L (recommended)", action: "topup_set_deductible", payload: { deductible: 500000 } },
              { label: "₹10L", action: "topup_set_deductible", payload: { deductible: 1000000 } },
            ],
            badge: "Top-up",
          },
        },
      ]);
      return;
    }

    if (intent === "topup_set_deductible") {
      const deductible = Number(payload?.deductible ?? 0);
      if (!Number.isFinite(deductible) || deductible <= 0) return;
      setTopupDraft((d) => ({ ...d, deductible }));
      setTopupStep("coverage");
      setMessages((prev) => [
        ...prev,
        { type: "user", timestamp: Date.now(), text: `Set deductible to ${formatInr(deductible)}.` },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 3/6: Who should be covered?",
            subtitle: "Use the same members as your base plan.",
            bullets: (snapshot.policies[0]?.members ?? []).slice(0, 4).map((m) => `${m.relation.toUpperCase()}: ${m.name}`),
            actions: [
              { label: "Family floater", action: "topup_set_coverage", payload: { coverageType: "Family" } },
              { label: "Self only", action: "topup_set_coverage", payload: { coverageType: "Self" } },
            ],
            badge: "Top-up",
          },
        },
      ]);
      return;
    }

    if (intent === "topup_set_coverage") {
      const coverageType = payload?.coverageType === "Self" ? "Self" : "Family";
      setTopupDraft((d) => ({ ...d, coverageType }));
      setTopupStep("payment");
      setMessages((prev) => [
        ...prev,
        { type: "user", timestamp: Date.now(), text: `Cover ${coverageType === "Family" ? "family floater" : "self only"}.` },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 4/6: Choose payment method",
            subtitle: "This is employee-paid (demo).",
            actions: [
              { label: "UPI Autopay", action: "topup_set_payment", payload: { paymentMethod: "UPI_Autopay" } },
              { label: "Card", action: "topup_set_payment", payload: { paymentMethod: "Card" } },
              { label: "Payroll deduction", action: "topup_set_payment", payload: { paymentMethod: "PayrollDeduction" } },
            ],
            badge: "Top-up",
          },
        },
      ]);
      return;
    }

    if (intent === "topup_set_payment") {
      const paymentMethod: "UPI_Autopay" | "Card" | "PayrollDeduction" =
        payload?.paymentMethod === "Card" ? "Card" : payload?.paymentMethod === "PayrollDeduction" ? "PayrollDeduction" : "UPI_Autopay";
      setTopupDraft((d) => ({ ...d, paymentMethod }));
      setTopupStep("start_date");
      const today = todayIsoDate();
      const nextMonth = (() => {
        const [y, m, d] = today.split("-").map((x) => Number(x));
        const date = new Date(y, m - 1, d);
        date.setMonth(date.getMonth() + 1);
        return date.toISOString().slice(0, 10);
      })();
      setMessages((prev) => [
        ...prev,
        { type: "user", timestamp: Date.now(), text: `Pay via ${paymentMethod.replace("_", " ")}.` },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 5/6: Pick start date",
            subtitle: "When should coverage start?",
            actions: [
              { label: `Start today (${today})`, action: "topup_set_start_date", payload: { startDate: today } },
              { label: `Start next month (${nextMonth})`, action: "topup_set_start_date", payload: { startDate: nextMonth } },
            ],
            badge: "Top-up",
          },
        },
      ]);
      return;
    }

    if (intent === "topup_set_start_date") {
      const startDate = String(payload?.startDate ?? "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return;
      const nextDraft = { ...topupDraft, startDate };
      setTopupDraft(nextDraft);
      setTopupStep("consent");
      setMessages((prev) => [
        ...prev,
        { type: "user", timestamp: Date.now(), text: `Start date: ${startDate}.` },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Step 6/6: Review & consent",
            subtitle: "Confirm the details and submit.",
            bullets: [
              `Top-up cover: ${formatInr(nextDraft.amount)}`,
              `Deductible: ${formatInr(nextDraft.deductible)}`,
              `Coverage: ${nextDraft.coverageType}`,
              `Payment: ${nextDraft.paymentMethod.replace("_", " ")}`,
              `Start date: ${startDate}`,
            ],
            actions: [
              { label: nextDraft.consentTerms ? "Terms accepted" : "Accept terms", action: "topup_accept_terms", variant: "outline" },
              { label: nextDraft.consentMedical ? "Medical accepted" : "Accept medical declaration", action: "topup_accept_medical", variant: "outline" },
              { label: "Submit top-up request", action: "topup_submit" },
            ],
            badge: "Review",
          },
        },
      ]);
      return;
    }

    if (intent === "topup_accept_terms") {
      setTopupDraft((d) => ({ ...d, consentTerms: true }));
      setMessages((prev) => [...prev, { type: "user", timestamp: Date.now(), text: "I accept the terms." }]);
      return;
    }

    if (intent === "topup_accept_medical") {
      setTopupDraft((d) => ({ ...d, consentMedical: true }));
      setMessages((prev) => [...prev, { type: "user", timestamp: Date.now(), text: "I accept the medical declaration." }]);
      return;
    }

    if (intent === "topup_submit") {
      if (!topupDraft.consentTerms || !topupDraft.consentMedical) {
        setMessages((prev) => [
          ...prev,
          {
            type: "assistant",
            timestamp: Date.now(),
            text: "Before I submit, please accept both the terms and the medical declaration.",
          },
        ]);
        return;
      }

      const premiumFrequency: "Monthly" | "Annual" = "Monthly";
      const premiumAmount = computePremium(topupDraft.amount, premiumFrequency);
      const planId = "plan-topup-health-10l";

      const endorsementId = actions.submitEndorsement({
        source: "Employee",
        requestedBy: { role: "employee", name: snapshot.employeeName },
        employeeId: snapshot.employeeId,
        employeeName: snapshot.employeeName,
        payload: {
          action: "BuyTopup",
          employeeId: snapshot.employeeId,
          topupPlanId: planId,
          topupSumInsured: topupDraft.amount,
          coverageType: topupDraft.coverageType,
          deductible: topupDraft.deductible,
          premiumAmount,
          premiumFrequency,
          paymentMethod: topupDraft.paymentMethod,
          startDate: topupDraft.startDate,
          consent: { termsAccepted: true, medicalDeclarationAccepted: true },
        },
      });

      setTopupStep(null);

      setMessages((prev) => [
        ...prev,
        {
          type: "assistant",
          timestamp: Date.now(),
          text:
            "Done — I’ve submitted your top-up enrollment request.\n" +
            "In this demo, HR approval and insurer confirmation will happen automatically in a moment.",
        },
        {
          type: "card",
          timestamp: Date.now() + 1,
          card: {
            title: "Top-up enrollment submitted",
            subtitle: `Cover: ${formatInr(topupDraft.amount)} • Premium: ${formatInr(premiumAmount)}/month`,
            bullets: ["Step 1: HR approval", "Step 2: Insurer confirmation", "Then it appears under Policies & Claims"],
            cta: { label: "Open Policies & Claims", action: "open_policies" },
            badge: "Submitted",
          },
        },
      ]);

      // Auto-approve & confirm (demo)
      setTimeout(() => actions.approveEndorsement(endorsementId, "HR Admin", "Auto-approved (demo)"), 1200);
      setTimeout(() => actions.confirmByInsurer(endorsementId, "Insurer Ops"), 2600);

      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        type: "assistant",
        timestamp: Date.now(),
        text:
          `I can help with claims, coverage, dependents, and top-ups.\n` +
          `Try one of the quick actions above.`,
      },
    ]);
  };

  const classifyIntent = (text: string): Message["card"]["cta"]["action"] => {
    const q = text.toLowerCase();
    if (q.includes("claim") || q.includes("reimbursement") || q.includes("cashless")) return "start_claim";
    if (q.includes("track") || q.includes("status")) return "open_claims";
    if (q.includes("dependent") || q.includes("spouse") || q.includes("child") || q.includes("parent")) return "add_dependent";
    if (q.includes("top up") || q.includes("top-up") || q.includes("topup")) return "buy_topup";
    if (q.includes("policy") || q.includes("coverage")) return "open_policies";
    return "start_claim";
  };

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text) return;
    setInputValue("");
    setMessages((prev) => [...prev, { type: "user", timestamp: Date.now(), text }]);
    const intent = classifyIntent(text);
    await respond(intent, text);
  };

  const computePremium = (sumInsured: number, frequency: "Monthly" | "Annual") => {
    // Simple demo pricing table
    const monthly = sumInsured >= 2000000 ? 499 : sumInsured >= 1000000 ? 299 : 199;
    return frequency === "Monthly" ? monthly : monthly * 12;
  };

  const flowInProgress = isThinking || topupStep !== null;
  const showSuggestionBubbles = readyForSuggestions && !flowInProgress;

  return (
    <AppLayout onLogout={onLogout} currentPage="agent" onNavigate={onNavigate}>
      <PageTransition pageKey="agent">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="p-0 overflow-hidden border border-gray-200 dark:border-gray-700">
            {/* Compact header inside chat panel */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">Concierge</div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => onNavigate?.("orders")}>
                      Policies ({activePolicyCount})
                    </Button>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 border-green-200">Online</Badge>
                </div>
              </div>
            </div>

            {/* Chat body */}
            <div className="relative h-[calc(100vh-220px)] min-h-[540px] overflow-y-auto p-4 space-y-3 bg-gray-50/40 dark:bg-gray-900/20">
              {messages.map((m) => (
                <div key={m.timestamp} className={m.type === "user" ? "flex justify-end" : "flex justify-start"}>
                  {m.type === "card" && m.card ? (
                    <div className="w-full max-w-[560px]">
                      <Card className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-gray-900 dark:text-white">{m.card.title}</div>
                            {m.card.subtitle && (
                              <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">{m.card.subtitle}</div>
                            )}
                          </div>
                          {m.card.badge && (
                            <Badge className="bg-primary/10 text-primary dark:bg-primary/20">{m.card.badge}</Badge>
                          )}
                        </div>
                        {m.card.bullets && m.card.bullets.length > 0 && (
                          <ul className="mt-3 space-y-1">
                            {m.card.bullets.filter(Boolean).map((b, idx) => (
                              <li key={idx} className="text-xs text-gray-700 dark:text-gray-300 flex gap-2">
                                <span className="text-primary">•</span>
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {(m.card.actions && m.card.actions.length > 0) || m.card.cta ? (
                          <div className="mt-4 space-y-2">
                            {(m.card.actions ?? []).map((a, idx) => (
                              <Button
                                key={idx}
                                size="sm"
                                variant={a.variant === "outline" ? "outline" : "default"}
                                className={a.variant === "outline" ? "w-full" : "w-full bg-[#222222] hover:bg-black text-white"}
                                onClick={() => void respond(a.action, undefined, a.payload)}
                              >
                                {a.label}
                              </Button>
                            ))}
                            {m.card.cta && (
                              <Button
                                size="sm"
                                className="w-full bg-[#222222] hover:bg-black text-white"
                                onClick={() => void respond(m.card!.cta!.action)}
                              >
                                {m.card.cta.label}
                              </Button>
                            )}
                          </div>
                        ) : null}
                      </Card>
                    </div>
                  ) : (
                    (() => {
                      const className =
                        m.type === "user"
                          ? "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-[#222222] text-white"
                          : m.type === "thinking"
                            ? "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-primary/10 text-primary"
                            : "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700";

                      const isWelcome = m.type === "assistant" && m.text === welcomeText;
                      const content = <p className="whitespace-pre-line">{m.text}</p>;

                      return isWelcome ? (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.35, ease: "easeOut" }}
                          className={className}
                        >
                          {content}
                        </motion.div>
                      ) : (
                        <div className={className}>{content}</div>
                      );
                    })()
                  )}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
              {/* Suggestion bubbles (chat-style) */}
              <div className="mb-3 min-h-[44px]">
                <div className={`overflow-x-auto ${showSuggestionBubbles ? "" : "opacity-0 pointer-events-none"}`}>
                  <div className="flex gap-2 min-w-max">
                    {quickActions.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setMessages((prev) => [...prev, { type: "user", timestamp: Date.now(), text: a.title }]);
                          void respond(a.id);
                        }}
                        disabled={isThinking}
                        className="px-3 py-2 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 hover:bg-white dark:hover:bg-gray-800 transition-colors text-sm font-medium text-gray-900 dark:text-white whitespace-nowrap inline-flex items-center gap-2"
                      >
                        <a.Icon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                        <span>{a.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleSend();
                  }}
                  placeholder="E.g., I want a ₹10L top-up starting next month…"
                  className="flex-1"
                  disabled={isThinking}
                />
                <Button onClick={() => void handleSend()} disabled={!inputValue.trim() || isThinking}>
                  Send
                </Button>
              </div>
              <div className="mt-2 sm:hidden">
                <Button variant="outline" className="w-full" onClick={() => onNavigate?.("orders")}>
                  View policies & claims
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </PageTransition>
    </AppLayout>
  );
};

