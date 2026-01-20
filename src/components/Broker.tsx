import React, { useState } from "react";
import { AppLayout } from "./AppLayout";
import { BrokerContent } from "./BrokerContent";

interface BrokerProps {
  onLogout: () => void;
}

export const Broker: React.FC<BrokerProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<string>("quotes");

  return (
    <AppLayout onLogout={onLogout} currentPage={activeTab} onNavigate={setActiveTab}>
      <BrokerContent activeTab={activeTab} onTabChange={setActiveTab} />
    </AppLayout>
  );
};

