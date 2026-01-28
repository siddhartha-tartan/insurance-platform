import React, { useState } from "react";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";
import { useMockBackend } from "@/contexts/MockBackendContext";
import { formatInr } from "@/mockBackend/utils";

interface OrdersProps {
  onLogout: () => void;
  onNavigate?: (page: 'dashboard' | 'orders' | 'agent') => void;
}

export const Orders: React.FC<OrdersProps> = ({ onLogout, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'policies' | 'claims'>('policies');
  const snapshot = mockEmployeeInsuranceSnapshot;
  const { state, actions } = useMockBackend();
  const employee = actions.getEmployee(snapshot.employeeId);

  const latestTopupReq = [...state.endorsements]
    .filter((e) => e.employeeId === snapshot.employeeId && e.action === "BuyTopup")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const topupEffectiveStatus: "None" | "Pending" | "Active" =
    employee?.policies.topup ? "Active" : latestTopupReq && ["PendingApproval", "PendingOnInsurer"].includes(latestTopupReq.status) ? "Pending" : "None";

  const topupSumInsured =
    employee?.topupSumInsured ??
    (latestTopupReq && latestTopupReq.payload.action === "BuyTopup" ? latestTopupReq.payload.topupSumInsured : undefined);

  const policies = (() => {
    const base = snapshot.policies.slice();
    if (topupEffectiveStatus === "None") return base;

    const statusLabel = topupEffectiveStatus === "Active" ? "Active" : "Pending";
    base.unshift({
      id: "pol-topup-001",
      policyNumber: topupEffectiveStatus === "Active" ? "TOPUP-2024-0007781" : "TOPUP-PENDING",
      planId: "plan-topup-health-10l",
      planName: "Super Top-up",
      status: statusLabel as any,
      coverageSummary: `${topupSumInsured ? `${formatInr(topupSumInsured)} additional over base cover` : "Additional cover over base plan"} • Family floater`,
      startDate: "—",
      endDate: "—",
      insurerName: snapshot.policies[0]?.insurerName ?? "Kotak General Insurance (Demo)",
      tpaName: snapshot.policies[0]?.tpaName,
      members: snapshot.policies[0]?.members ?? [{ relation: "self" as const, name: snapshot.employeeName }],
    });
    return base;
  })();
  const claims = snapshot.claims;

  return (
    <AppLayout 
      onLogout={onLogout} 
      currentPage="orders"
      onNavigate={onNavigate}
    >
      <PageTransition pageKey="orders">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Policies & Claims</h1>
          <p className="text-gray-600 dark:text-gray-400">View active policies and track claim status end-to-end</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-8 border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('policies')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'policies'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Policies ({policies.length})
          </button>
          <button
            onClick={() => setActiveTab('claims')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${
              activeTab === 'claims'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Claims ({claims.length})
          </button>
        </div>

        {/* Policies Tab */}
        {activeTab === 'policies' && (
          <div className="space-y-6">
            {policies.map((policy) => (
              <Card key={policy.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-start space-x-4">
                    <div className="text-5xl">🛡️</div>
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{policy.planName}</h3>
                        <Badge
                          variant="secondary"
                          className={
                            policy.status === 'Active'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30'
                              : policy.status === 'Pending'
                                ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-800/40'
                          }
                        >
                          {policy.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{policy.insurerName}</p>
                      <p className="text-xs text-gray-500 mt-1">Policy no: {policy.policyNumber}</p>
                      <p className="text-xs text-gray-500 mt-1">Valid: {policy.startDate} → {policy.endDate}</p>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Coverage</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{policy.coverageSummary}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Members</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{policy.members.length}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">TPA</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{policy.tpaName || '—'}</p>
                  </div>
                </div>

                {/* Members */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {policy.members.map((m, idx) => (
                    <Badge key={idx} variant="secondary" className="bg-primary/10 text-primary dark:bg-primary/20">
                      {m.relation.toUpperCase()}: {m.name}
                    </Badge>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {policy.status === "Pending" ? (
                    <>
                      <Button size="sm" onClick={() => onNavigate?.("agent")}>Track enrollment</Button>
                      <Button variant="outline" size="sm">View benefits</Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm">View e-card</Button>
                      <Button variant="outline" size="sm">Network hospitals</Button>
                      <Button variant="outline" size="sm">Download policy</Button>
                    </>
                  )}
                </div>
              </Card>
            ))}

            {policies.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🛡️</div>
                <p className="text-gray-600 dark:text-gray-400">No policies found</p>
              </div>
            )}
          </div>
        )}

        {/* Claims Tab */}
        {activeTab === 'claims' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {claims.map((claim) => (
              <Card key={claim.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-3">
                    <div className="text-3xl">{claim.type === 'Cashless' ? '🏥' : '🧾'}</div>
                    <div>
                      <div className="flex items-center space-x-2 mb-0.5">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{claim.policyName}</h3>
                        <Badge className={`px-2 py-0.5 text-xs ${claim.statusColorClassName}`}>
                          {claim.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{claim.type} claim</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Filed on {claim.filedOn}{claim.hospitalOrProvider ? ` • ${claim.hospitalOrProvider}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-gray-600 dark:text-gray-400">Claim Progress</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{claim.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        claim.status === 'Paid' || claim.status === 'Approved' ? 'bg-green-500' :
                        claim.status === 'Rejected' ? 'bg-red-500' :
                        'bg-blue-500'
                      }`}
                      style={{ width: `${claim.progress}%` }}
                    />
                  </div>
                </div>

                {/* Timeline */}
                <div className="mb-4">
                  <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-2">Claim Timeline</h4>
                  <div className="space-y-2">
                    {claim.timeline.map((step, idx) => (
                      <div key={idx} className="flex items-start space-x-2.5">
                        <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                          step.completed ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}>
                          {step.completed && (
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className={`text-xs ${step.completed ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500'}`}>
                            {step.step}
                          </p>
                          <p className="text-xs text-gray-500">{step.date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Next Action */}
                {claim.nextAction && (
                  <div className={`rounded-lg p-3 ${
                    claim.status === 'Rejected' ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' :
                    claim.status === 'Paid' || claim.status === 'Approved' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' :
                    'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                  }`}>
                    <p className="text-xs font-semibold mb-1">
                      {claim.status === 'Rejected' ? '❌ Update:' :
                       (claim.status === 'Paid' || claim.status === 'Approved') ? '✅ Next Steps:' :
                       '⏳ Action Required:'}
                    </p>
                    <p className="text-xs text-gray-700 dark:text-gray-300">{claim.nextAction}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {(claim.status === 'Under Review' || claim.status === 'Need Info' || claim.status === 'Submitted') && (
                    <>
                      <Button size="sm">Upload documents</Button>
                      <Button variant="outline" size="sm">View checklist</Button>
                    </>
                  )}
                  {(claim.status === 'Approved' || claim.status === 'Paid') && (
                    <>
                      <Button size="sm">Download settlement</Button>
                      <Button variant="outline" size="sm">View claim details</Button>
                    </>
                  )}
                  {claim.status === 'Rejected' && (
                    <>
                      <Button variant="outline" size="sm">View reason</Button>
                      <Button variant="outline" size="sm">Raise query</Button>
                    </>
                  )}
                </div>
              </Card>
            ))}

            {claims.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🧾</div>
                <p className="text-gray-600 dark:text-gray-400">No claims found</p>
              </div>
            )}
          </div>
        )}
        </div>
      </PageTransition>
    </AppLayout>
  );
};