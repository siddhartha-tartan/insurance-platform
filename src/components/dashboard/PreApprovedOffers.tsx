import React from "react";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";

export const PreApprovedOffers: React.FC = () => {
  const plans = mockEmployeeInsuranceSnapshot.recommendedPlans;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recommended Coverage Upgrades</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Add top-ups and riders to protect what matters</p>
        </div>
        <button className="text-primary dark:text-primary/80 hover:underline text-sm font-medium">
          Browse all plans
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="group relative bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-lg transition-all duration-300 flex flex-col"
          >
            {/* Badge */}
            {plan.badge && (
              <div className="absolute top-4 right-4">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary">
                  {plan.badge}
                </span>
              </div>
            )}

            {/* Icon & Title */}
            <div className="mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                {plan.category.replace("_", " ")}
              </p>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight mb-2">{plan.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{plan.shortDescription}</p>
            </div>

            {/* Main Benefit/Amount */}
            <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
               <div className="flex items-end justify-between mb-4">
                 <div>
                   <p className="text-xs text-gray-500 mb-0.5">Coverage</p>
                   <p className="text-lg font-bold text-gray-900 dark:text-white">{plan.coverageLabel}</p>
                   <p className="text-xs text-gray-500 mt-1">{plan.premiumLabel}</p>
                 </div>
               </div>
               <Button className="w-full bg-[#222222] dark:bg-white text-white dark:text-gray-900 hover:bg-black dark:hover:bg-gray-200 transition-colors">
                 View details
               </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
