import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { EmployeeInsuranceSnapshot } from "@/domain/insurance/types";
import { Shield, FileText, Zap } from "lucide-react";

interface InsuranceOverviewCardsProps {
  snapshot: EmployeeInsuranceSnapshot;
  onNavigate?: (page: "dashboard" | "orders" | "agent") => void;
}

export const InsuranceOverviewCards: React.FC<InsuranceOverviewCardsProps> = ({ snapshot, onNavigate }) => {
  const activePolicies = snapshot.policies.filter((p) => p.status === "Active");
  const openClaims = snapshot.claims.filter((c) => !["Paid", "Rejected"].includes(c.status));

  const primaryPolicy = activePolicies[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Coverage */}
      <Card className="p-6 border-gray-200 dark:border-gray-700 flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">My Coverage</p>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
              {activePolicies.length} active {activePolicies.length === 1 ? "policy" : "policies"}
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary" />
          </div>
        </div>

        {primaryPolicy ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{primaryPolicy.planName}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{primaryPolicy.coverageSummary}</p>
            <div className="flex items-center gap-2">
              <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30">Active</Badge>
              <span className="text-xs text-gray-500">Renews {primaryPolicy.endDate}</span>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">No active policies found.</p>
        )}

        <div className="mt-auto pt-5">
          <Button variant="outline" className="w-full" onClick={() => onNavigate?.("orders")}>
            View policies
          </Button>
        </div>
      </Card>

      {/* Claims */}
      <Card className="p-6 border-gray-200 dark:border-gray-700 flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Claims</p>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
              {openClaims.length} in progress
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FF9F1C]/10 flex items-center justify-center">
            <FileText className="w-5 h-5 text-[#FF9F1C]" />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {openClaims.length > 0 ? (
            <>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Latest: <span className="font-semibold text-gray-900 dark:text-white">{openClaims[0].status}</span>
              </p>
              {openClaims[0].nextAction && (
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  Next: {openClaims[0].nextAction}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400">No open claims right now.</p>
          )}
        </div>

        <div className="mt-auto pt-5">
          <Button className="w-full bg-[#222222] hover:bg-black text-white" onClick={() => onNavigate?.("orders")}>
            Track claims
          </Button>
        </div>
      </Card>

      {/* Wellness */}
      <Card className="p-6 border-gray-200 dark:border-gray-700 flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Wellness</p>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
              Score {snapshot.wellness.score}/100
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <Zap className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{snapshot.wellness.nextRecommendedAction}</p>
          <p className="text-xs text-gray-500">Updated {snapshot.wellness.lastUpdated}</p>
        </div>

        <div className="mt-auto pt-5">
          <Button variant="outline" className="w-full" onClick={() => onNavigate?.("dashboard")}>
            Explore wellness
          </Button>
        </div>
      </Card>
    </div>
  );
};

