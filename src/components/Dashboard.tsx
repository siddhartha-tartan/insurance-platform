import React from "react";
import { AIHeroSection } from "./dashboard/AIHeroSection";
import { PreApprovedOffers } from "./dashboard/PreApprovedOffers";
import { ProductMarketplace } from "./dashboard/ProductMarketplace";
import { InsuranceOverviewCards } from "./dashboard/InsuranceOverviewCards";
import { AppLayout } from "./AppLayout";
import { PageTransition } from "./PageTransition";
import { mockEmployeeInsuranceSnapshot } from "@/domain/insurance/mock";

interface DashboardProps {
  onLogout: () => void;
  onNavigate?: (page: 'dashboard' | 'orders' | 'agent') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onLogout, onNavigate }) => {
  const snapshot = mockEmployeeInsuranceSnapshot;

  return (
    <AppLayout 
      onLogout={onLogout} 
      currentPage="dashboard"
      onNavigate={onNavigate}
    >
      <PageTransition pageKey="dashboard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-8">
            {/* AI Hero Section */}
            <AIHeroSection 
              userName={snapshot.employeeName}
              onOpenChat={() => onNavigate?.('agent')}
              onNavigate={onNavigate}
            />

            {/* Overview Cards */}
            <section>
              <InsuranceOverviewCards snapshot={snapshot} onNavigate={onNavigate} />
            </section>

            {/* Recommended Plans */}
            <section>
              <PreApprovedOffers />
            </section>

            {/* Insurance Catalog */}
            <section>
              <ProductMarketplace />
            </section>
          </div>
        </div>
      </PageTransition>
    </AppLayout>
  );
};
