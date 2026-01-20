import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'employee' | 'hr' | 'crm';

interface RoleContextType {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRole, setCurrentRoleState] = useState<UserRole>(() => {
    // Check URL hash first
    const hash = window.location.hash.slice(1);
    if (hash === 'hr') return 'hr';
    if (hash === 'crm') return 'crm';
    // Backward-compatible aliases (broker/insurer now map to Sales/CRM)
    if (hash === 'broker' || hash === 'insurer') return 'crm';
    
    // Check localStorage
    const savedRoleRaw = localStorage.getItem('currentRole');
    if (savedRoleRaw === 'hr' || savedRoleRaw === 'crm' || savedRoleRaw === 'employee') return savedRoleRaw;
    if (savedRoleRaw === 'broker' || savedRoleRaw === 'insurer') return 'crm';
    return 'employee';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash === 'hr' && currentRole !== 'hr') {
        setCurrentRoleState('hr');
      } else if (hash === 'crm' && currentRole !== 'crm') {
        setCurrentRoleState('crm');
      } else if ((hash === 'broker' || hash === 'insurer') && currentRole !== 'crm') {
        setCurrentRoleState('crm');
      } else if (['dashboard', 'orders', 'agent', 'profile', 'links', 'link', ''].includes(hash) && currentRole !== 'employee') {
        setCurrentRoleState('employee');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentRole]);

  useEffect(() => {
    // Save to localStorage
    localStorage.setItem('currentRole', currentRole);
    
    // Update URL hash for non-employee roles
    const currentHash = window.location.hash.slice(1);
    if (currentRole === 'hr') {
      if (currentHash !== 'hr') {
        window.location.hash = 'hr';
      }
    } else if (currentRole === 'crm') {
      if (currentHash !== 'crm') {
        window.location.hash = 'crm';
      }
    } else {
      const allowedEmployeeHashes = ['dashboard', 'orders', 'agent', 'profile', 'links', 'link', ''];
      if (!allowedEmployeeHashes.includes(currentHash)) {
        window.location.hash = 'dashboard';
      }
    }
  }, [currentRole]);

  const setCurrentRole = (role: UserRole) => {
    setCurrentRoleState(role);
  };

  return (
    <RoleContext.Provider value={{ currentRole, setCurrentRole }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};

