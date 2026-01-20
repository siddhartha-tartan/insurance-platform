import React, { useState } from "react";
import { AppLayout } from "./AppLayout";
import { HRContent } from "./HRContent";
import { HREndorsements } from "./hr/HREndorsements";
import { HRCDashboard } from "./hr/HRCDashboard";
import { HRJourneys } from "./hr/HRJourneys";

interface HRProps {
  onLogout: () => void;
}

export const HR: React.FC<HRProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<string>('overview');

  return (
    <AppLayout 
      onLogout={onLogout}
      currentPage={activeTab}
      onNavigate={setActiveTab}
    >
      {activeTab === "endorsements" ? (
        <HREndorsements />
      ) : activeTab === "cd-balance" ? (
        <HRCDashboard />
      ) : activeTab === "quotes" ? (
        <HRJourneys />
      ) : (
        <HRContent activeTab={activeTab} onTabChange={setActiveTab} />
      )}
    </AppLayout>
  );
};
