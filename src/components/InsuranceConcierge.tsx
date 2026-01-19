import React, { useEffect, useMemo, useRef, useState } from "react";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";
import { FileText, Shield, Users } from "lucide-react";

interface InsuranceConciergeProps {
  onLogout: () => void;
  onNavigate?: (page: "dashboard" | "orders" | "agent") => void;
}

type MessageType = "user" | "assistant" | "thinking" | "card";

interface Message {
  type: MessageType;
  text?: string;
  timestamp: number;
  card?: {
    title: string;
    subtitle?: string;
    bullets?: string[];
    cta?: { label: string; action: "open_claims" | "open_policies" | "start_claim" | "add_dependent" | "buy_topup" };
    badge?: string;
  };
}

export const InsuranceConcierge: React.FC<InsuranceConciergeProps> = ({ onLogout, onNavigate }) => {
  const snapshot = mockEmployeeInsuranceSnapshot;
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      type: "assistant",
      timestamp: Date.now(),
      text:
        `Hi ${snapshot.employeeName.split(" ")[0]} — I'm your Insurance Concierge.\n` +
        `I can help with claims, coverage questions, dependents, and top-ups.`,
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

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

  const respond = async (intent: Message["card"]["cta"]["action"], originalUserText?: string) => {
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
      setMessages((prev) => [
        ...prev,
        {
          type: "card",
          timestamp: Date.now(),
          card: {
            title: "Top-up recommendation",
            subtitle: topup ? `${topup.name} • ${topup.coverageLabel}` : "Top-up options available",
            bullets: topup?.features?.slice(0, 4),
            cta: { label: "Browse plans", action: "open_claims" },
            badge: "Recommended",
          },
        },
      ]);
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

  return (
    <AppLayout onLogout={onLogout} currentPage="agent" onNavigate={onNavigate}>
      <PageTransition pageKey="agent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Insurance Concierge</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Claims, coverage and wellness support — in one place
              </p>
            </div>
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 border-green-200">
              Online
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Quick actions */}
            <div className="lg:col-span-1 space-y-4">
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Quick actions</h3>
                <div className="space-y-2">
                  {quickActions.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setMessages((prev) => [...prev, { type: "user", timestamp: Date.now(), text: a.title }]);
                        void respond(a.id);
                      }}
                      className="w-full text-left rounded-xl border border-gray-200 dark:border-gray-700 hover:border-primary/60 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors p-3"
                      disabled={isThinking}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <a.Icon className="w-4.5 h-4.5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-gray-900 dark:text-white">{a.title}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{a.subtitle}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Your active cover</h3>
                <div className="space-y-2">
                  {snapshot.policies.slice(0, 2).map((p) => (
                    <div key={p.id} className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white">{p.planName}</div>
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30">Active</Badge>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{p.coverageSummary}</div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-3" onClick={() => onNavigate?.("orders")}>
                  View policies & claims
                </Button>
              </Card>
            </div>

            {/* Right: Chat */}
            <div className="lg:col-span-2">
              <Card className="p-0 overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900 dark:text-white">Concierge chat</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Ask about claims, coverage, dependents, and top-ups
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-primary/10 text-primary dark:bg-primary/20">
                      Demo
                    </Badge>
                  </div>
                </div>

                <div className="h-[520px] overflow-y-auto p-4 space-y-3 bg-gray-50/40 dark:bg-gray-900/20">
                  {messages.map((m) => (
                    <div key={m.timestamp} className={m.type === "user" ? "flex justify-end" : "flex justify-start"}>
                      {m.type === "card" && m.card ? (
                        <div className="w-full max-w-[520px]">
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
                            {m.card.cta && (
                              <div className="mt-4">
                                <Button
                                  size="sm"
                                  className="w-full bg-[#222222] hover:bg-black text-white"
                                  onClick={() => void respond(m.card!.cta!.action)}
                                >
                                  {m.card.cta.label}
                                </Button>
                              </div>
                            )}
                          </Card>
                        </div>
                      ) : (
                        <div
                          className={
                            m.type === "user"
                              ? "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-[#222222] text-white"
                              : m.type === "thinking"
                                ? "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-primary/10 text-primary"
                                : "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700"
                          }
                        >
                          <p className="whitespace-pre-line">{m.text}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={endRef} />
                </div>

                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                  <div className="flex items-center gap-2">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSend();
                      }}
                      placeholder="E.g., Start a reimbursement claim for hospital bills…"
                      className="flex-1"
                      disabled={isThinking}
                    />
                    <Button onClick={() => void handleSend()} disabled={!inputValue.trim() || isThinking}>
                      Send
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </PageTransition>
    </AppLayout>
  );
};

