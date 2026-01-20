import React, { useState } from "react";
import { AppLayout } from "./AppLayout";
import { InsurerContent } from "./InsurerContent";

interface InsurerProps {
  onLogout: () => void;
}

export const Insurer: React.FC<InsurerProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<string>("quotes");

  return (
    <AppLayout onLogout={onLogout} currentPage={activeTab} onNavigate={setActiveTab}>
      <InsurerContent activeTab={activeTab} onTabChange={setActiveTab} />
    </AppLayout>
  );
};

