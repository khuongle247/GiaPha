import React from 'react';
import AuthVisualCanvas from './AuthVisualCanvas';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  visualTitle?: string;
  visualSubtitle?: string;
}

export default function AuthSplitLayout({
  children,
  visualTitle,
  visualSubtitle
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-stretch justify-center p-3 sm:p-6 lg:p-10">
      <div className="w-full max-w-6xl mx-auto rounded-3xl border border-amber-600/20 dark:border-amber-400/15 bg-white/70 dark:bg-zinc-900/70 shadow-xl overflow-hidden grid lg:grid-cols-12">
        {/* Left Column: Visual Canvas (Desktop Only 50%) */}
        <div className="hidden lg:block lg:col-span-6 bg-amber-500/5 dark:bg-zinc-950/60 border-r border-amber-600/15 dark:border-amber-400/10 relative">
          <AuthVisualCanvas title={visualTitle} subtitle={visualSubtitle} />
        </div>

        {/* Right Column: Form Container (Mobile 100%, Desktop 50%) */}
        <div className="lg:col-span-6 flex flex-col justify-center p-6 sm:p-10 lg:p-12 relative">
          {/* Subtle mobile backdrop glow */}
          <div 
            className="lg:hidden absolute -top-10 -right-10 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl pointer-events-none -z-10" 
            aria-hidden="true" 
          />
          <div className="w-full max-w-md mx-auto">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
