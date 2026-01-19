import React, { useState } from "react";
import { Package, Shield, Zap } from "lucide-react";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";

export const ProductMarketplace: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All Plans', Icon: Package },
    { id: 'health', label: 'Health', Icon: Shield },
    { id: 'life', label: 'Life', Icon: Shield },
    { id: 'accident', label: 'Accident', Icon: Shield },
    { id: 'critical_illness', label: 'Critical Illness', Icon: Shield },
    { id: 'wellness', label: 'Wellness', Icon: Zap },
  ];

  const plans = mockEmployeeInsuranceSnapshot.catalogPlans;

  const filteredPlans =
    selectedCategory === "all"
      ? plans
      : plans.filter((p) => p.category === selectedCategory);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Insurance Catalog</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Explore plans, riders and wellness benefits available to you</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex overflow-x-auto gap-3 mb-8 pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all duration-300 ${
              selectedCategory === cat.id
                ? 'bg-primary text-white shadow-lg scale-105'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:scale-105'
            }`}
          >
            <span className="inline-flex items-center"><cat.Icon className="w-4 h-4 mr-1" /></span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="grid md:grid-cols-3 lg:grid-cols-3 gap-6">
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            className="group bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col h-full hover:border-[#FF9F1C]/20"
          >
            <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center group-hover:bg-[#FF9F1C]/10 transition-colors duration-300 group-hover:scale-110">
                  <Shield className="w-6 h-6 text-gray-600 dark:text-gray-300 group-hover:text-[#FF9F1C] transition-colors" />
                </div>
                {plan.badge && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#FF9F1C]/10 text-[#FF9F1C] dark:bg-[#FF9F1C]/20 dark:text-[#FF9F1C] group-hover:shadow-sm transition-all">
                    {plan.badge}
                  </span>
                )}
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-1 group-hover:text-[#FF9F1C] transition-colors" title={plan.name}>{plan.name}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 line-clamp-2">{plan.shortDescription}</p>
              
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 group-hover:bg-gray-100 dark:group-hover:bg-gray-700 transition-colors">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {plan.coverageLabel}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{plan.premiumLabel}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between group-hover:border-[#FF9F1C]/10 transition-colors">
               <span className="text-sm font-medium text-gray-500 group-hover:text-[#222222] dark:group-hover:text-white transition-colors">View details</span>
               <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-gray-700 flex items-center justify-center group-hover:bg-[#222222] group-hover:text-white transition-all duration-300 group-hover:rotate-45">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                 </svg>
               </div>
            </div>
          </div>
        ))}
      </div>

      {filteredPlans.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">No products found in this category</p>
        </div>
      )}
    </div>
  );
};
