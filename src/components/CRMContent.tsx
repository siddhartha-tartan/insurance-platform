import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageTransition } from "./PageTransition";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CorporateOnboardAgent } from "./CorporateOnboardAgent";

interface CRMContentProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const CRMContent: React.FC<CRMContentProps> = ({ activeTab, onTabChange }) => {
  const [selectedCorporate, setSelectedCorporate] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [analyticsQuery, setAnalyticsQuery] = useState("");
  const [analyticsResult, setAnalyticsResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [corporatesView, setCorporatesView] = useState<'grid' | 'list'>('list');
  const [employeeFilters, setEmployeeFilters] = useState({
    search: '',
    corporate: '',
    department: '',
    minSalary: '',
    maxSalary: '',
  });
  const [corporateFilters, setCorporateFilters] = useState({
    search: '',
    industry: '',
    location: '',
  });
  const [corporateDetailTab, setCorporateDetailTab] = useState<'employees' | 'products'>('employees');
  const [activatedProductsByCorp, setActivatedProductsByCorp] = useState<Record<string, Set<string>>>({});

  // Mock Data
  const corporates = [
    { id: 'CORP001', name: 'Tech Corp India', industry: 'Technology', employees: 15, activeProducts: 58, productPenetration: 78, location: 'Bangalore', since: '2019', topProducts: ['Group Health', 'GPA', 'Super Top-up'] },
    { id: 'CORP002', name: 'Global Finance Ltd', industry: 'Finance', employees: 12, activeProducts: 42, productPenetration: 62, location: 'Mumbai', since: '2020', topProducts: ['Group Health', 'Critical Illness', 'Check-ups'] },
    { id: 'CORP003', name: 'HealthCare Plus', industry: 'Healthcare', employees: 10, activeProducts: 35, productPenetration: 67, location: 'Delhi', since: '2021', topProducts: ['Group Health', 'GPA', 'Wellness'] },
    { id: 'CORP004', name: 'EduTech Solutions', industry: 'Education', employees: 8, activeProducts: 28, productPenetration: 69, location: 'Pune', since: '2022', topProducts: ['Group Health', 'Super Top-up', 'Wellness'] },
  ];

  // Expanded employees list with realistic Indian names
  const baseEmployees = [
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Rahul Sharma', designation: 'Senior Engineer', department: 'Engineering', salary: 850000, tenure: 3.5, creditScore: 78, products: 3, lastActive: '2 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Priya Mehta', designation: 'Marketing Manager', department: 'Marketing', salary: 650000, tenure: 2.1, creditScore: 72, products: 2, lastActive: '1 day ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Amit Kumar', designation: 'Sales Lead', department: 'Sales', salary: 720000, tenure: 4.2, creditScore: 81, products: 4, lastActive: '3 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Sneha Patel', designation: 'Product Manager', department: 'Product', salary: 780000, tenure: 2.8, creditScore: 75, products: 3, lastActive: '5 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Vikram Singh', designation: 'DevOps Engineer', department: 'Engineering', salary: 920000, tenure: 4.1, creditScore: 82, products: 4, lastActive: '1 hour ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Ananya Reddy', designation: 'UI/UX Designer', department: 'Design', salary: 680000, tenure: 1.9, creditScore: 70, products: 2, lastActive: '3 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Arjun Desai', designation: 'Data Scientist', department: 'Engineering', salary: 950000, tenure: 3.2, creditScore: 79, products: 3, lastActive: '4 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Kavya Nair', designation: 'HR Manager', department: 'HR', salary: 720000, tenure: 5.1, creditScore: 80, products: 3, lastActive: '2 days ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Rohan Gupta', designation: 'Business Analyst', department: 'Operations', salary: 690000, tenure: 2.5, creditScore: 74, products: 2, lastActive: '6 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Ishita Joshi', designation: 'Content Writer', department: 'Marketing', salary: 520000, tenure: 1.2, creditScore: 68, products: 1, lastActive: '1 day ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Karan Malhotra', designation: 'Finance Manager', department: 'Finance', salary: 890000, tenure: 6.3, creditScore: 84, products: 5, lastActive: '3 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Neha Kapoor', designation: 'QA Engineer', department: 'Engineering', salary: 620000, tenure: 2.0, creditScore: 71, products: 2, lastActive: '8 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Aditya Rao', designation: 'Operations Manager', department: 'Operations', salary: 810000, tenure: 4.7, creditScore: 77, products: 4, lastActive: '2 hours ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Pooja Iyer', designation: 'Sales Executive', department: 'Sales', salary: 580000, tenure: 1.8, creditScore: 69, products: 2, lastActive: '1 day ago' },
    { corpId: 'CORP001', corpName: 'Tech Corp India', name: 'Siddharth Verma', designation: 'Tech Lead', department: 'Engineering', salary: 1100000, tenure: 5.5, creditScore: 85, products: 5, lastActive: '30 mins ago' },
    
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Deepak Chopra', designation: 'Investment Banker', department: 'Finance', salary: 1200000, tenure: 7.2, creditScore: 88, products: 6, lastActive: '1 hour ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Ritika Bansal', designation: 'Financial Analyst', department: 'Finance', salary: 750000, tenure: 3.1, creditScore: 76, products: 3, lastActive: '4 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Manish Agarwal', designation: 'Risk Manager', department: 'Risk', salary: 980000, tenure: 5.8, creditScore: 83, products: 4, lastActive: '2 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Shruti Mishra', designation: 'Compliance Officer', department: 'Legal', salary: 820000, tenure: 4.3, creditScore: 78, products: 3, lastActive: '5 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Varun Saxena', designation: 'Portfolio Manager', department: 'Finance', salary: 1050000, tenure: 6.1, creditScore: 82, products: 5, lastActive: '3 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Megha Sinha', designation: 'Wealth Advisor', department: 'Finance', salary: 870000, tenure: 3.9, creditScore: 77, products: 4, lastActive: '1 day ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Nikhil Bhatt', designation: 'Credit Analyst', department: 'Finance', salary: 710000, tenure: 2.7, creditScore: 73, products: 3, lastActive: '6 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Anjali Pillai', designation: 'Operations Head', department: 'Operations', salary: 950000, tenure: 5.4, creditScore: 80, products: 4, lastActive: '2 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Rajesh Kulkarni', designation: 'Branch Manager', department: 'Operations', salary: 890000, tenure: 8.1, creditScore: 86, products: 5, lastActive: '4 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Tanya Khanna', designation: 'Marketing Head', department: 'Marketing', salary: 920000, tenure: 4.6, creditScore: 79, products: 4, lastActive: '1 day ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Abhishek Pandey', designation: 'IT Manager', department: 'IT', salary: 840000, tenure: 3.8, creditScore: 75, products: 3, lastActive: '7 hours ago' },
    { corpId: 'CORP002', corpName: 'Global Finance Ltd', name: 'Divya Menon', designation: 'Customer Service Lead', department: 'Operations', salary: 650000, tenure: 2.9, creditScore: 72, products: 2, lastActive: '5 hours ago' },

    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Dr. Suresh Raman', designation: 'Chief Medical Officer', department: 'Medical', salary: 1400000, tenure: 9.2, creditScore: 90, products: 6, lastActive: '2 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Nisha Ghosh', designation: 'Hospital Administrator', department: 'Administration', salary: 880000, tenure: 5.7, creditScore: 81, products: 4, lastActive: '3 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Akash Bose', designation: 'Pharmacist', department: 'Pharmacy', salary: 620000, tenure: 3.4, creditScore: 74, products: 3, lastActive: '1 day ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Simran Kaur', designation: 'Nursing Supervisor', department: 'Nursing', salary: 580000, tenure: 4.8, creditScore: 76, products: 3, lastActive: '6 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Ravi Krishnan', designation: 'Lab Technician', department: 'Laboratory', salary: 480000, tenure: 2.3, creditScore: 70, products: 2, lastActive: '8 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Pallavi Thakur', designation: 'Radiologist', department: 'Radiology', salary: 1100000, tenure: 6.9, creditScore: 84, products: 5, lastActive: '2 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Gaurav Dutta', designation: 'Physiotherapist', department: 'Therapy', salary: 550000, tenure: 2.1, creditScore: 71, products: 2, lastActive: '1 day ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Aarti Bhatia', designation: 'Dietician', department: 'Nutrition', salary: 520000, tenure: 1.9, creditScore: 68, products: 2, lastActive: '12 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Sunil Naidu', designation: 'Security Manager', department: 'Security', salary: 490000, tenure: 3.7, creditScore: 72, products: 2, lastActive: '4 hours ago' },
    { corpId: 'CORP003', corpName: 'HealthCare Plus', name: 'Preeti Rawat', designation: 'HR Executive', department: 'HR', salary: 560000, tenure: 2.6, creditScore: 70, products: 2, lastActive: '1 day ago' },

    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Sandeep Tripathi', designation: 'Product Head', department: 'Product', salary: 950000, tenure: 4.5, creditScore: 79, products: 4, lastActive: '3 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Lakshmi Subramaniam', designation: 'Content Developer', department: 'Content', salary: 620000, tenure: 2.8, creditScore: 73, products: 3, lastActive: '5 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Harsh Malik', designation: 'Software Engineer', department: 'Engineering', salary: 780000, tenure: 3.1, creditScore: 75, products: 3, lastActive: '2 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Ritu Sharma', designation: 'Sales Manager', department: 'Sales', salary: 720000, tenure: 4.0, creditScore: 77, products: 3, lastActive: '1 day ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Mohit Chauhan', designation: 'Customer Success Lead', department: 'Support', salary: 680000, tenure: 2.4, creditScore: 72, products: 3, lastActive: '6 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Tanvi Jain', designation: 'Marketing Manager', department: 'Marketing', salary: 710000, tenure: 3.3, creditScore: 74, products: 3, lastActive: '4 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Sanjay Varma', designation: 'Finance Head', department: 'Finance', salary: 920000, tenure: 5.2, creditScore: 80, products: 4, lastActive: '2 hours ago' },
    { corpId: 'CORP004', corpName: 'EduTech Solutions', name: 'Prerna Mishra', designation: 'UI Designer', department: 'Design', salary: 650000, tenure: 2.0, creditScore: 71, products: 2, lastActive: '8 hours ago' },
  ];

  // Repeat the employees to show a long list (70+ members)
  const enrollmentStatuses = ['Enrolled', 'Invite pending', 'Not enrolled', 'Enrollment started', 'Needs documents'];
  const baseWithSalaryAccounts = baseEmployees.map((emp, idx) => ({
    ...emp,
    salaryAccountBank: enrollmentStatuses[idx % enrollmentStatuses.length],
  }));
  const allEmployees = [
    ...baseWithSalaryAccounts.map((emp, idx) => ({ ...emp, id: `EMP${String(idx + 1).padStart(3, '0')}` })),
    ...baseWithSalaryAccounts.map((emp, idx) => ({ ...emp, id: `EMP${String(idx + 46).padStart(3, '0')}` })),
  ];

  const employeeDetails: Record<string, any> = {
    'EMP001': {
      products: [
        { id: 'P1', name: 'Group Health Insurance (Base)', type: 'Health', status: 'Active', detail: '₹5L family floater', since: 'Apr 2024' },
        { id: 'P2', name: 'Group Personal Accident (GPA)', type: 'Accident', status: 'Active', detail: '₹25L cover', since: 'Apr 2024' },
        { id: 'P3', name: 'Super Top-up', type: 'Health', status: 'Optional', detail: '₹10L top-up', since: '—' },
      ],
      applications: [
        { id: 'A1', product: 'Reimbursement Claim', amount: '₹34,280', appliedOn: '2 days ago', status: 'Under Review', stage: 'Medical Review' },
        { id: 'A2', product: 'Dependent Enrollment', amount: 'Spouse', appliedOn: '1 week ago', status: 'Approved', stage: 'Completed' },
      ],
      approvals: [
        { id: 'AP1', product: 'Cashless Pre-auth', date: 'Aug 03, 2024', decision: 'Approved', detail: 'Settled ₹1.12L' },
        { id: 'AP2', product: 'Dependent Enrollment', date: 'Jul 18, 2024', decision: 'Approved', detail: 'Spouse added' },
        { id: 'AP3', product: 'Top-up Enrollment', date: 'Jun 20, 2024', decision: 'Rejected', detail: 'Outside enrollment window' },
      ],
    },
  };

  const [productRules, setProductRules] = useState<Array<{
    id: string;
    name: string;
    type: string;
    tier: string;
    icon: string;
    gradient: string;
    eligible: number;
    approvalRate: number;
    criteria: string[];
    benefits: string[];
  }>>([
    { 
      id: 'R1',
      name: 'Group Health Insurance (Base)',
      type: 'Health',
      tier: 'Base',
      icon: '🛡️',
      gradient: 'from-primary to-primary/80',
      eligible: 1247,
      approvalRate: 78,
      criteria: ['All full-time employees', 'Eligible dependents as per policy', 'Active employment'], 
      benefits: ['Cashless hospitalization', 'Pre/post hospitalization cover', 'Network hospitals access'] 
    },
    { 
      id: 'R2',
      name: 'Super Top-up (₹10L)',
      type: 'Health',
      tier: 'Optional',
      icon: '➕',
      gradient: 'from-green-500 to-emerald-600',
      eligible: 892,
      approvalRate: 34,
      criteria: ['Enrolled in base plan', 'Opt-in during enrollment window', 'Family floater option'],
      benefits: ['Higher sum insured', 'Protects against large bills', 'Cashless where applicable'] 
    },
    { 
      id: 'R3',
      name: 'Group Personal Accident (GPA)',
      type: 'Accident',
      tier: 'Base',
      icon: '🚑',
      gradient: 'from-yellow-500 to-orange-500',
      eligible: 567,
      approvalRate: 92,
      criteria: ['All employees', 'Active employment'],
      benefits: ['Accidental death & disability cover', 'Fast-track claim checklist', 'Hospital cash add-on (optional)'] 
    },
    { 
      id: 'R4',
      name: 'Critical Illness Rider (₹20L)',
      type: 'Rider',
      tier: 'Optional',
      icon: '🛡️',
      gradient: 'from-primary to-primary/80',
      eligible: 420,
      approvalRate: 18,
      criteria: ['Opt-in during enrollment window', 'Eligibility bands apply', 'Active employment'],
      benefits: ['Lump-sum payout on diagnosis', 'Simple documentation', 'Second opinion (where applicable)'] 
    },
  ]);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProductForm, setNewProductForm] = useState({ name: '', type: 'Health', tier: 'Optional', criteria: '', benefits: '' });
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ criteria: string[]; benefits: string[] }>({ criteria: [], benefits: [] });
  const [statusByEmpId, setStatusByEmpId] = useState<Record<string, string>>({});
  const generateSignupLink = (empId: string) => `https://insurance.example.com/enroll?member=${empId}`;
  const markStatus = (empId: string, status: string) => {
    setStatusByEmpId(prev => ({ ...prev, [empId]: status }));
  };
  const handleInviteSMS = (emp: any) => {
    markStatus(emp.id, 'Enrollment invite sent');
  };
  const handleInviteEmail = (emp: any) => {
    markStatus(emp.id, 'Enrollment invite sent');
  };
  const handleCopyLink = async (emp: any) => {
    const link = generateSignupLink(emp.id);
    try {
      await navigator.clipboard.writeText(link);
      markStatus(emp.id, 'Link Copied');
    } catch {
      markStatus(emp.id, 'Link Ready');
    }
  };
  const handleScheduleKYC = (emp: any) => {
    markStatus(emp.id, 'Call scheduled');
  };

  const handleAnalyticsQuery = async () => {
    setIsAnalyzing(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const query = analyticsQuery.toLowerCase();
    
    // Enrollment / adoption
    if ((query.includes('enrollment') || query.includes('adoption')) && (query.includes('month') || query.includes('this month'))) {
      setAnalyticsResult({
        query: analyticsQuery,
        summary: 'Enrollment rate is 72% across active accounts this month',
        metrics: [
          { label: 'Enrollment Rate', value: '72%', percentage: 72 },
          { label: 'Enrolled Members', value: '912' },
          { label: 'Invites Pending', value: '187', percentage: 20 },
        ],
        topCorporate: 'Tech Corp India (78% enrollment)',
        recommendation: 'Enrollment is healthy overall. Focus on reducing pending invites via HR-driven nudges and a 2-week open enrollment window for EduTech Solutions.'
      });
    }
    // Claims ratio / loss ratio
    else if (query.includes('claims') && (query.includes('ratio') || query.includes('loss'))) {
      setAnalyticsResult({
        query: analyticsQuery,
        summary: 'Claims ratio is stable, with one segment showing higher utilization',
        metrics: [
          { label: 'Loss Ratio', value: '64%', percentage: 64 },
          { label: 'Open Claims', value: '84' },
          { label: 'Avg TAT', value: '4.2 days', percentage: 70 },
        ],
        topCorporate: 'HealthCare Plus (higher utilization)',
        recommendation: 'HealthCare Plus shows higher utilization. Recommend targeted wellness campaigns (check-ups + chronic care) and network hospital steering to control trend.'
      });
    }
    // Renewal readiness
    else if (query.includes('renewal') || query.includes('renewals')) {
      setAnalyticsResult({
        query: analyticsQuery,
        summary: '2 accounts are renewal-ready; 1 needs action on claims trend',
        metrics: [
          { label: 'Renewals in 60d', value: '2' },
          { label: 'At-risk Accounts', value: '1', percentage: 50 },
          { label: 'Pricing Uplift', value: '+6%', percentage: 106 },
        ],
        topCorporate: 'Global Finance Ltd (renewal-ready)',
        recommendation: 'Prepare renewal packs with claims narrative, wellness participation, and recommended plan adjustments. For the at-risk account, propose SI banding and wellness incentives.'
      });
    }
    // Premium / portfolio size
    else if (query.includes('premium') || query.includes('portfolio')) {
      setAnalyticsResult({
        query: analyticsQuery,
        summary: 'Portfolio is tracking ₹1.9Cr premium with improving engagement',
        metrics: [
          { label: 'Premium Booked', value: '₹1.9Cr' },
          { label: 'Active Policies', value: corporates.reduce((sum, c) => sum + c.activeProducts, 0).toString() },
          { label: 'Avg Enrollment', value: Math.round(corporates.reduce((sum, c) => sum + c.productPenetration, 0) / corporates.length) + '%', percentage: Math.round(corporates.reduce((sum, c) => sum + c.productPenetration, 0) / corporates.length) },
        ],
        topCorporate: 'Tech Corp India (largest account)',
        recommendation: 'Push optional riders during open enrollment (top-up + critical illness) and pair with check-up drives to improve engagement and reduce avoidable claims.'
      });
    }
    // Default
    else {
      setAnalyticsResult({
        query: analyticsQuery,
        summary: 'Overall Corporate Insurance Portfolio',
        metrics: [
          { label: 'Total Accounts', value: corporates.length.toString() },
          { label: 'Total Members', value: allEmployees.length.toString() },
          { label: 'Active Policies', value: corporates.reduce((sum, c) => sum + c.activeProducts, 0).toString() },
          { label: 'Avg Enrollment', value: Math.round(corporates.reduce((sum, c) => sum + c.productPenetration, 0) / corporates.length) + '%', percentage: Math.round(corporates.reduce((sum, c) => sum + c.productPenetration, 0) / corporates.length) },
        ],
        topCorporate: 'Tech Corp India (highest enrollment)',
        recommendation: 'Maintain enrollment momentum with HR co-marketing, introduce wellness incentives, and review claims TAT and network coverage for improved member satisfaction.'
      });
    }
    
    setIsAnalyzing(false);
  };

  const selectedEmp = allEmployees.find(e => e.id === selectedEmployee);
  const empDetails = selectedEmployee ? employeeDetails[selectedEmployee] : null;
  const industries = Array.from(new Set(corporates.map(c => c.industry))).sort();
  const locations = Array.from(new Set(corporates.map(c => c.location))).sort();
  const filteredCorporates = corporates.filter((c) => {
    const matchesSearch = !corporateFilters.search ||
      c.name.toLowerCase().includes(corporateFilters.search.toLowerCase()) ||
      c.id.toLowerCase().includes(corporateFilters.search.toLowerCase());
    const matchesIndustry = !corporateFilters.industry || c.industry === corporateFilters.industry;
    const matchesLocation = !corporateFilters.location || c.location === corporateFilters.location;
    return matchesSearch && matchesIndustry && matchesLocation;
  });
  const currentCorp = corporates.find(c => c.id === selectedCorporate);

  // Dedicated full-height layout for AI-style corporate onboarding
  if (activeTab === 'onboard') {
    return (
      <PageTransition pageKey={activeTab}>
        <div className="h-full px-4 sm:px-6 lg:px-8 py-4">
          <CorporateOnboardAgent />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition pageKey={activeTab}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dashboard view removed for RM portal */}

      {/* Corporates Tab */}
      {activeTab === 'corporates' && (
        <div className="space-y-6">
          {/* Header Section */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10 dark:from-gray-800 dark:to-gray-800/50 border border-gray-200 dark:border-gray-700 p-6">
            <div className="relative z-10">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Corporate Insurance Accounts</h2>
                  <p className="text-gray-600 dark:text-gray-400">{corporates.length} active corporate accounts</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white/80 dark:bg-gray-900/60 border-gray-200 dark:border-gray-700 text-xs shadow-sm hover:bg-white dark:hover:bg-gray-900"
                  onClick={() => onTabChange('onboard')}
                >
                  <svg className="w-3.5 h-3.5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 20h4v-8H4v8zm6 0h4V4h-4v16zm6 0h4v-5h-4v5z" />
                  </svg>
                  Onboard account
                </Button>
              </div>

              {/* Stats Section - Inside the gradient card */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Total Corporates</p>
                    <div className="w-8 h-8 bg-primary/10 dark:bg-primary/20 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{corporates.length}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Active partnerships</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Total Members</p>
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{allEmployees.length}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Across all accounts</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Active Policies</p>
                    <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{corporates.reduce((sum, c) => sum + c.activeProducts, 0)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Policies in force</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Enrollment Rate</p>
                    <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                    {Math.round(corporates.reduce((sum, c) => sum + c.productPenetration, 0) / corporates.length)}%
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Members enrolled</p>
                </div>
              </div>
            </div>
          </div>

          {/* Filters + View Toggle Section */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">All Accounts</h3>
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => setCorporatesView('grid')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  corporatesView === 'grid'
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setCorporatesView('list')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  corporatesView === 'list'
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* Filters */}
          <Card className="p-4 mb-2">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Search</label>
                <Input
                  placeholder="Company name or ID..."
                  value={corporateFilters.search}
                  onChange={(e) => setCorporateFilters({ ...corporateFilters, search: e.target.value })}
                  className="h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Industry</label>
                <select
                  value={corporateFilters.industry}
                  onChange={(e) => setCorporateFilters({ ...corporateFilters, industry: e.target.value })}
                  className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  <option value="">All Industries</option>
                  {industries.map(ind => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Location</label>
                <select
                  value={corporateFilters.location}
                  onChange={(e) => setCorporateFilters({ ...corporateFilters, location: e.target.value })}
                  className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  <option value="">All Locations</option>
                  {locations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                {(corporateFilters.search || corporateFilters.industry || corporateFilters.location) && (
                  <Button 
                    variant="outline"
                    onClick={() => setCorporateFilters({ search: '', industry: '', location: '' })}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Grid View */}
          {corporatesView === 'grid' && (
            <div className="grid md:grid-cols-2 gap-4">
            {filteredCorporates.map((corp) => (
              <Card key={corp.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{corp.name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{corp.industry} • {corp.location}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Client since {corp.since}</p>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30">Active</Badge>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Members</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{corp.employees}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Policies</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{corp.activeProducts}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Enrollment</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{corp.productPenetration}%</p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Popular Plans:</p>
                  <div className="flex flex-wrap gap-2">
                    {corp.topProducts.map((product, idx) => (
                      <span key={idx} className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-md text-xs text-gray-700 dark:text-gray-300">
                        {product}
                      </span>
                    ))}
                  </div>
                </div>

                <Button 
                  className="w-full"
                  variant="outline"
                  onClick={() => {
                    setSelectedCorporate(corp.id);
                    setCorporateDetailTab('employees');
                    onTabChange('corporate');
                  }}
                >
                  Open Account
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Button>
              </Card>
            ))}
            </div>
          )}

          {/* List View */
          }
          {corporatesView === 'list' && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Industry</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Location</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Members</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Policies</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Enrollment</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Since</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredCorporates.map((corp) => (
                      <tr key={corp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center text-white font-bold text-sm mr-3">
                              {corp.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">{corp.name}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">{corp.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary rounded-full">
                            {corp.industry}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{corp.location}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">
                          {allEmployees.filter(e => e.corpId === corp.id).length}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">{corp.activeProducts}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className="text-sm font-semibold text-gray-900 dark:text-white mr-2">{corp.productPenetration}%</span>
                            <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <div className="bg-green-600 h-2 rounded-full" style={{ width: `${corp.productPenetration}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{corp.since}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setSelectedCorporate(corp.id);
                              setCorporateDetailTab('employees');
                              onTabChange('corporate');
                            }}
                          >
                            Open
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Employees Tab */}
      {activeTab === 'employees' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Members</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {allEmployees.filter(emp => {
                  const matchesSearch = !employeeFilters.search || 
                    emp.name.toLowerCase().includes(employeeFilters.search.toLowerCase()) ||
                    emp.designation.toLowerCase().includes(employeeFilters.search.toLowerCase());
                  const matchesCorp = !employeeFilters.corporate || emp.corpId === employeeFilters.corporate;
                  const matchesDept = !employeeFilters.department || emp.department === employeeFilters.department;
                  const matchesMinSalary = !employeeFilters.minSalary || emp.salary >= parseInt(employeeFilters.minSalary);
                  const matchesMaxSalary = !employeeFilters.maxSalary || emp.salary <= parseInt(employeeFilters.maxSalary);
                  return matchesSearch && matchesCorp && matchesDept && matchesMinSalary && matchesMaxSalary;
                }).length} members found
              </p>
            </div>
            <Button onClick={() => setEmployeeFilters({ search: '', corporate: '', department: '', minSalary: '', maxSalary: '' })}>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Clear Filters
            </Button>
          </div>

          {/* Filters */}
          <Card className="p-4">
            <div className="grid grid-cols-5 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Search</label>
                <Input
                  placeholder="Name or designation..."
                  value={employeeFilters.search}
                  onChange={(e) => setEmployeeFilters({ ...employeeFilters, search: e.target.value })}
                  className="h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Corporate</label>
                <select
                  value={employeeFilters.corporate}
                  onChange={(e) => setEmployeeFilters({ ...employeeFilters, corporate: e.target.value })}
                  className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  <option value="">All Corporates</option>
                  {corporates.map(corp => (
                    <option key={corp.id} value={corp.id}>{corp.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Department</label>
                <select
                  value={employeeFilters.department}
                  onChange={(e) => setEmployeeFilters({ ...employeeFilters, department: e.target.value })}
                  className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  <option value="">All Departments</option>
                  {Array.from(new Set(allEmployees.map(e => e.department))).sort().map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Min Salary (₹)</label>
                <Input
                  type="number"
                  placeholder="Min..."
                  value={employeeFilters.minSalary}
                  onChange={(e) => setEmployeeFilters({ ...employeeFilters, minSalary: e.target.value })}
                  className="h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Max Salary (₹)</label>
                <Input
                  type="number"
                  placeholder="Max..."
                  value={employeeFilters.maxSalary}
                  onChange={(e) => setEmployeeFilters({ ...employeeFilters, maxSalary: e.target.value })}
                  className="h-9"
                />
              </div>
            </div>
          </Card>

          {/* Employees Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Corporate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Department</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Salary</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tenure</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Enrollment</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plans</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Last Active</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {allEmployees
                    .filter(emp => {
                      const matchesSearch = !employeeFilters.search || 
                        emp.name.toLowerCase().includes(employeeFilters.search.toLowerCase()) ||
                        emp.designation.toLowerCase().includes(employeeFilters.search.toLowerCase());
                      const matchesCorp = !employeeFilters.corporate || emp.corpId === employeeFilters.corporate;
                      const matchesDept = !employeeFilters.department || emp.department === employeeFilters.department;
                      const matchesMinSalary = !employeeFilters.minSalary || emp.salary >= parseInt(employeeFilters.minSalary);
                      const matchesMaxSalary = !employeeFilters.maxSalary || emp.salary <= parseInt(employeeFilters.maxSalary);
                      return matchesSearch && matchesCorp && matchesDept && matchesMinSalary && matchesMaxSalary;
                    })
                    .map((emp) => (
                      <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-bold text-sm mr-3">
                              {emp.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">{emp.name}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">{emp.designation}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">{emp.corpName}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{emp.corpId}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full">
                            {emp.department}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">
                          ₹{(emp.salary / 100000).toFixed(1)}L
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {emp.tenure} yrs
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm ${emp.salaryAccountBank === 'Enrolled' ? 'text-green-700 dark:text-green-400 font-semibold' : 'text-gray-900 dark:text-white'}`}>
                              {emp.salaryAccountBank}
                            </span>
                            {emp.salaryAccountBank === 'Enrolled' ? null : statusByEmpId[emp.id] ? (
                              <Badge className="bg-gray-100 text-gray-600 border border-gray-200 dark:bg-gray-800/40 dark:text-gray-300 dark:border-gray-700 opacity-80 text-[10px] font-medium">
                                {statusByEmpId[emp.id]}
                              </Badge>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="sm" variant="outline">
                                    Invite
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                  <DropdownMenuItem onClick={() => handleInviteSMS(emp)}>Send enrollment invite (SMS)</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleInviteEmail(emp)}>Send enrollment invite (Email)</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleCopyLink(emp)}>Copy enrollment link</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleScheduleKYC(emp)}>Schedule enrollment call</DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 rounded-full">
                            {emp.products}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {emp.lastActive}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Corporate Detail Tab */}
      {activeTab === 'corporate' && selectedCorporate && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
          <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{currentCorp?.name}</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">{currentCorp?.industry} • {currentCorp?.location} • Since {currentCorp?.since}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => { onTabChange('corporates'); setSelectedCorporate(null); }}>Back to Corporates</Button>
            </div>
          </div>

          {/* Subtabs */}
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
            <button
              onClick={() => setCorporateDetailTab('employees')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                corporateDetailTab === 'employees'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Members
            </button>
            <button
              onClick={() => setCorporateDetailTab('products')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                corporateDetailTab === 'products'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Plans
            </button>
          </div>

          {/* Members list for account */}
          {corporateDetailTab === 'employees' && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Member</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Salary</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tenure</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Enrollment</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plans</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {allEmployees
                      .filter(emp => emp.corpId === selectedCorporate)
                      .map((emp) => (
                        <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-bold text-sm mr-3">
                                {emp.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">{emp.name}</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">{emp.designation}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-1 text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full">
                              {emp.department}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">
                            ₹{(emp.salary / 100000).toFixed(1)}L
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {emp.tenure} yrs
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                            <span className={`text-sm ${emp.salaryAccountBank === 'Enrolled' ? 'text-green-700 dark:text-green-400 font-semibold' : 'text-gray-900 dark:text-white'}`}>
                                {emp.salaryAccountBank}
                              </span>
                            {emp.salaryAccountBank === 'Enrolled' ? null : statusByEmpId[emp.id] ? (
                                <Badge className="bg-gray-100 text-gray-600 border border-gray-200 dark:bg-gray-800/40 dark:text-gray-300 dark:border-gray-700 opacity-80 text-[10px] font-medium">
                                  {statusByEmpId[emp.id]}
                                </Badge>
                              ) : (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="outline">
                                      Invite
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="start">
                                    <DropdownMenuItem onClick={() => handleInviteSMS(emp)}>Send enrollment invite (SMS)</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleInviteEmail(emp)}>Send enrollment invite (Email)</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleCopyLink(emp)}>Copy enrollment link</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleScheduleKYC(emp)}>Schedule enrollment call</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-1 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 rounded-full">
                              {emp.products}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {emp.lastActive}
                          </td>
                        </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Plans for account */}
          {corporateDetailTab === 'products' && (
          <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">Plans</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">Manage activated plans and eligibility rules</p>
                </div>
              </div>

              <div className="space-y-4">
                {productRules.map((rule) => {
                  const activeSet = activatedProductsByCorp[selectedCorporate] || new Set<string>();
                  const isActive = activeSet.has(rule.id);
                  return (
                    <Card key={rule.id} className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="text-3xl">{rule.icon}</div>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{rule.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{rule.type} • {rule.tier} Tier</p>
                          </div>
                        </div>
                        <label className="inline-flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => {
                              const current = activatedProductsByCorp[selectedCorporate] || new Set<string>();
                              const next = new Set(current);
                              if (next.has(rule.id)) next.delete(rule.id); else next.add(rule.id);
                              setActivatedProductsByCorp({ ...activatedProductsByCorp, [selectedCorporate]: next });
                            }}
                          />
                          <span>{isActive ? 'Activated' : 'Inactive'}</span>
                        </label>
                      </div>

                      <div className="grid md:grid-cols-3 gap-6">
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Eligibility Requirements</h4>
                          <div className="space-y-2">
                            {rule.criteria.map((c, idx) => (
                              <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                                <span className="text-primary mr-2">•</span>
                                <span>{c}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Product Benefits</h4>
                          <div className="space-y-2">
                            {rule.benefits.map((b, idx) => (
                              <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                                <span className="text-green-600 mr-2">✓</span>
                                <span>{b}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Actions</h4>
                          <div className="space-x-2">
                            <Button 
                              variant="outline"
                              size="sm"
                              onClick={() => onTabChange('products')}
                            >
                              Edit Eligibility
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Plans</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">{productRules.length} plans with eligibility rules</p>
            </div>
            <Button onClick={() => setIsAddingProduct((v) => !v)}>{isAddingProduct ? 'Close' : 'Add Plan'}</Button>
          </div>

          {isAddingProduct && (
            <Card className="p-6">
              <div className="grid md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Name</label>
                  <Input value={newProductForm.name} onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })} placeholder="e.g., Group Health Insurance (Base)" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Type</label>
                  <select
                    value={newProductForm.type}
                    onChange={(e) => setNewProductForm({ ...newProductForm, type: e.target.value })}
                    className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option>Health</option>
                    <option>Accident</option>
                    <option>Life</option>
                    <option>Rider</option>
                    <option>Wellness</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Tier</label>
                  <select
                    value={newProductForm.tier}
                    onChange={(e) => setNewProductForm({ ...newProductForm, tier: e.target.value })}
                    className="w-full h-9 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option>Base</option>
                    <option>Optional</option>
                    <option>Voluntary</option>
                    <option>Wellness</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={() => {
                      if (!newProductForm.name.trim()) return;
                      const nextId = `R${productRules.length + 1}`;
                      const newRule = {
                        id: nextId,
                        name: newProductForm.name.trim(),
                        type: newProductForm.type,
                        tier: newProductForm.tier,
                        icon: newProductForm.type === 'Health' ? '🛡️' : newProductForm.type === 'Accident' ? '🚑' : newProductForm.type === 'Wellness' ? '🧘' : '🛡️',
                        gradient: 'from-gray-500 to-gray-600',
                        eligible: 0,
                        approvalRate: 0,
                        criteria: newProductForm.criteria.split('\n').filter(Boolean),
                        benefits: newProductForm.benefits.split('\n').filter(Boolean),
                      };
                      setProductRules((prev) => [...prev, newRule]);
                      setNewProductForm({ name: '', type: 'Health', tier: 'Optional', criteria: '', benefits: '' });
                      setIsAddingProduct(false);
                    }}
                  >
                    Save Plan
                  </Button>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Eligibility Criteria (one per line)</label>
                  <textarea
                    className="w-full h-24 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={newProductForm.criteria}
                    onChange={(e) => setNewProductForm({ ...newProductForm, criteria: e.target.value })}
                    placeholder={"e.g.\nSalary ≥ ₹5L\nCredit Score ≥ 700"}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Benefits (one per line)</label>
                  <textarea
                    className="w-full h-24 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={newProductForm.benefits}
                    onChange={(e) => setNewProductForm({ ...newProductForm, benefits: e.target.value })}
                    placeholder={"e.g.\n2% cashback\nTravel insurance"}
                  />
                </div>
              </div>
            </Card>
          )}

          <div className="space-y-4">
            {productRules.map((rule) => (
              <Card key={rule.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="text-3xl">{rule.icon}</div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{rule.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{rule.type} • {rule.tier} Tier</p>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30">Active</Badge>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Eligibility Requirements</h4>
                    <div className="space-y-2">
                      {rule.criteria.map((c, idx) => (
                        <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                          <span className="text-primary mr-2">•</span>
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Product Benefits</h4>
                    <div className="space-y-2">
                      {rule.benefits.map((b, idx) => (
                        <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                          <span className="text-green-600 mr-2">✓</span>
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Actions</h4>
                    {editingProductId === rule.id ? (
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2 block">Eligibility Criteria</label>
                          <div className="space-y-2">
                            {editForm.criteria.map((c, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <Input
                                  value={c}
                                  onChange={(e) => {
                                    const next = [...editForm.criteria];
                                    next[idx] = e.target.value;
                                    setEditForm({ ...editForm, criteria: next });
                                  }}
                                  placeholder="e.g., Salary ≥ ₹5L"
                                  className="h-9 flex-1"
                                />
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const next = editForm.criteria.filter((_, i) => i !== idx);
                                    setEditForm({ ...editForm, criteria: next });
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditForm({ ...editForm, criteria: [...editForm.criteria, ''] })}
                            >
                              Add Criterion
                            </Button>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2 block">Benefits</label>
                          <div className="space-y-2">
                            {editForm.benefits.map((b, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <Input
                                  value={b}
                                  onChange={(e) => {
                                    const next = [...editForm.benefits];
                                    next[idx] = e.target.value;
                                    setEditForm({ ...editForm, benefits: next });
                                  }}
                                  placeholder="e.g., 2% cashback"
                                  className="h-9 flex-1"
                                />
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const next = editForm.benefits.filter((_, i) => i !== idx);
                                    setEditForm({ ...editForm, benefits: next });
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditForm({ ...editForm, benefits: [...editForm.benefits, ''] })}
                            >
                              Add Benefit
                            </Button>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              setProductRules((prev) => prev.map((r) => r.id === rule.id ? {
                                ...r,
                                criteria: editForm.criteria.filter(Boolean),
                                benefits: editForm.benefits.filter(Boolean),
                              } : r));
                              setEditingProductId(null);
                            }}
                          >
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingProductId(null)}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Eligible Employees</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{rule.eligible}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Approval Rate</p>
                        <div className="flex items-baseline space-x-2">
                          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{rule.approvalRate}%</p>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
                          <div className="bg-green-600 h-2 rounded-full" style={{ width: `${rule.approvalRate}%` }} />
                        </div>
                      </div>
                        <div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingProductId(rule.id);
                              setEditForm({
                                criteria: [...rule.criteria],
                                benefits: [...rule.benefits],
                              });
                            }}
                          >
                            Edit Eligibility
                          </Button>
                    </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-purple-50/30 dark:from-gray-800 dark:to-gray-800/50 border border-gray-200 dark:border-gray-700 p-8">
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-3 text-gray-900 dark:text-white">Portfolio Insights 🤖</h2>
              <p className="text-lg text-gray-600 dark:text-gray-300">Ask about enrollment, claims ratio, renewals, and premium</p>
            </div>
          </div>

            <Card className="p-6">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div className="flex-1">
                <Input
                  placeholder="e.g., What is the enrollment rate this month?"
                  value={analyticsQuery}
                  onChange={(e) => setAnalyticsQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && analyticsQuery && handleAnalyticsQuery()}
                  className="text-base h-12 mb-3"
                />
                <div className="flex flex-wrap gap-2">
                  {[
                    'What is the enrollment rate this month?',
                    'Show claims ratio and open claims across accounts',
                    'Which accounts are up for renewal in 60 days?'
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => setAnalyticsQuery(q)}
                      className="text-xs px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full text-gray-700 dark:text-gray-300"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <Button 
                onClick={handleAnalyticsQuery}
                disabled={!analyticsQuery || isAnalyzing}
                size="lg"
                className="h-12"
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </Button>
            </div>
          </Card>

          {/* Loading State */}
          {isAnalyzing && (
            <Card className="p-12">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Analyzing your data...</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Processing query across portfolio</p>
              </div>
            </Card>
          )}

          {/* Results */}
          {!isAnalyzing && analyticsResult && (
            <Card className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Query: {analyticsResult.query}</p>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{analyticsResult.summary}</h3>
                </div>
                <Button variant="outline" size="sm" onClick={() => setAnalyticsResult(null)}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                {analyticsResult.metrics.map((metric: any, idx: number) => (
                  <div key={idx} className="bg-gradient-to-br from-primary/5 to-primary/10 dark:from-gray-900 dark:to-gray-800 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{metric.label}</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{metric.value}</p>
                    {metric.percentage !== undefined && (
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
                        <div className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full" style={{ width: `${metric.percentage}%` }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-primary/5 dark:bg-gray-900 rounded-xl p-4 mb-4">
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">🏆 Top Performer:</p>
                <p className="text-gray-700 dark:text-gray-300">{analyticsResult.topCorporate}</p>
              </div>

              <div className="bg-purple-50 dark:bg-gray-900 rounded-xl p-4">
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">💡 Recommendation:</p>
                <p className="text-gray-700 dark:text-gray-300">{analyticsResult.recommendation}</p>
              </div>
            </Card>
          )}
        </div>
      )}
      </div>
    </PageTransition>
  );
};

