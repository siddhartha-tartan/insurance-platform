import React from "react";
import { CheckCircle2, Clock, Shield } from "lucide-react";

interface AIHeroSectionProps {
  userName: string;
  onOpenChat: () => void;
  onNavigate?: (page: 'dashboard' | 'orders' | 'agent') => void;
}

export const AIHeroSection: React.FC<AIHeroSectionProps> = ({ userName, onOpenChat, onNavigate }) => {
  const benefits = [
    { text: "Cashless hospitalization", sub: "Network hospitals enabled" },
    { text: "Family coverage options", sub: "Add dependents & top-ups" },
    { text: "Wellness rewards", sub: "Earn incentives for healthy habits" }
  ];

  return (
    <div className="relative overflow-hidden rounded-xl bg-black border border-gray-800 p-8 shadow-2xl">
      {/* Subtle Red Accents/Background Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FF9F1C]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#FF9F1C]/10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4"></div>
      </div>

      <div className="relative z-10 flex flex-col gap-8">
        {/* Top Section: Header, CTA, Visual */}
        <div className="flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="flex-1 space-y-6">
            <div className="space-y-2">
              <h3 className="text-gray-400 font-medium flex items-center gap-2">
                Welcome back, {userName.split(' ')[0]} 👋
              </h3>
              <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                Your <span className="text-[#FF9F1C]">insurance cover</span> is active
              </h2>
              <p className="text-gray-400 text-lg max-w-xl">
                Review your coverage, track claims, and unlock wellness benefits from your corporate plan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => (onNavigate ? onNavigate('orders') : onOpenChat())}
                className="group flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#E88F10] text-white text-base px-7 py-3.5 rounded-lg font-semibold transition-all shadow-lg shadow-black/10"
              >
                View policies & claims
                <Shield className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
              </button>
              <button
                onClick={() => (onNavigate ? onNavigate('agent') : onOpenChat())}
                className="group flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white text-base px-7 py-3.5 rounded-lg font-semibold transition-all border border-white/10"
              >
                Ask the concierge
                <svg className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <Clock className="w-4 h-4 text-[#FF9F1C]" />
                <span>Most actions take 2–5 mins</span>
              </div>
            </div>
          </div>

          {/* Right Visual - Tilted 3D Card Effect */}
          <div className="hidden md:block relative w-56 h-32 flex-shrink-0 mr-4 mt-2">
             <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black rounded-xl border border-gray-700 flex flex-col justify-between p-4 shadow-2xl transform rotate-6 hover:rotate-0 transition-transform duration-500 group cursor-pointer origin-bottom-right">
                <div className="flex justify-between items-start">
                  <div className="text-lg font-bold text-white">GHI</div>
                  <div className="w-6 h-4 rounded bg-yellow-500/20 border border-yellow-500/50"></div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-mono mb-1">Policy •••• 1982</div>
                  <div className="text-xs text-[#FF9F1C] uppercase tracking-wider font-bold">₹5L base cover</div>
                </div>
             </div>
             {/* Back card for depth */}
             <div className="absolute inset-0 bg-[#FF9F1C]/20 rounded-xl transform rotate-12 -z-10 scale-95 translate-y-2"></div>
          </div>
        </div>

        {/* Bottom Section: Benefits Strip */}
        <div className="border-t border-gray-800 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start gap-3 group">
                <div className="bg-gray-900 p-2 rounded-full group-hover:bg-[#FF9F1C]/10 transition-colors">
                  <CheckCircle2 className="w-5 h-5 text-[#FF9F1C]" />
                </div>
                <div>
                  <div className="font-semibold text-gray-200">{benefit.text}</div>
                  <div className="text-sm text-gray-500">{benefit.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
