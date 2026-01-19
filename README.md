# Insurance Wellness for Corporates

A corporate-branded, unified hub where employees can **understand coverage, manage claims, and engage in wellness programs**—and where HR and Sales teams can **administer plans and monitor adoption**.

## 🎯 Overview

This platform provides:
- **Employee Experience**: Coverage overview, policies, claims tracking, wellness nudges
- **Insurance Concierge**: Guided help for claims, dependents, and top-ups (prototype)
- **HR Admin**: HRMS connection (mock), member roster, plan controls (WIP)
- **Sales Portal**: Corporate onboarding + portfolio analytics (WIP)

## 🚀 Getting Started

```bash
npm install
npm run dev
```

The app will start on `http://localhost:5173`

## 🔐 Login Credentials

**Mock Authentication** - Use any credentials:
- **Phone**: Any 10-digit number
- **OTP**: Any 6-digit number

## 📱 Pages & Navigation

### Employee Interface
1. **Overview** (`#dashboard`)
   - Coverage snapshot + claims summary
   - Recommended coverage upgrades (plans/riders)
   - Insurance catalog (plan browsing)

2. **Policies & Claims** (`#orders`)
   - Policies list (members, validity, e-card/download placeholders)
   - Claims list with progress + next actions

3. **Insurance Concierge** (`#agent`)
   - Guided help for common insurance tasks (prototype)

### HR Portal
**Note**: The HR Portal is a separate interface for HR administrators (role-based access).

**To access the HR Portal**:
- Simply navigate to: `http://localhost:5173/#hr`
- Or append `#hr` to your current URL
- The HR portal will auto-authenticate (separate role in production)

**HR Features (WIP)**:
- HRMS connection + member roster (mock)
- Plan administration & enrollment flows (in progress)
- Claims/utilization insights (planned)

## 🎨 Design System

- **Framework**: React + TypeScript + Vite
- **Styling**: Tailwind CSS + shadcn/ui
- **Font**: Plus Jakarta Sans
- **Colors**: Brand theme
- **Components**: shadcn/ui (Button, Card, Badge, Input, etc.)

## 📂 Project Structure

```
src/
├── components/
│   ├── Login.tsx                 # Login page
│   ├── Dashboard.tsx             # Employee dashboard
│   ├── Orders.tsx                # My Orders page
│   ├── HR.tsx                    # HR Portal
│   ├── ui/                       # shadcn/ui components
│   └── dashboard/                # Dashboard components
├── App.tsx                       # Main app router
├── index.css                     # Global styles + brand theme
└── main.tsx                      # Entry point
```

## 📖 Documentation

See `PROJECT_DIRECTIONS.md` for comprehensive documentation including:
- Architecture and design philosophy
- Component structure
- User flows
- Mock data
- Development guidelines

## 🔧 Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **React Hooks** for state management

## 🎯 Key Features

### Insurance Concierge (prototype)
- Smart pre-configured actions (claims, dependents, top-ups)
- Guided checklists and next steps
- Mocked responses (no backend yet)

### Plan discovery & enrollment (prototype)
- Recommended upgrades (top-ups, riders)
- Catalog browsing by category

### Corporate administration (WIP)
- HR admin portal
- Sales portal for onboarding & portfolio

## 🚀 Future Enhancements

- Real API integration
- Role-based authentication
- Claims document upload + workflows
- Real HRMS sync + enrollment rules engine
- Policy servicing (endorsements, dependents, renewals)

---

**Prototype revamp in progress: Corporate Insurance Wellness**
