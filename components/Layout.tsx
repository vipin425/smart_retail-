
import React from 'react';
import { ViewState, AppSettings } from '../types';
import { LayoutDashboard, Users, ScanLine, MessageSquareQuote, Settings, ShoppingCart, Package, FileBarChart, Star, ExternalLink } from 'lucide-react';

// Declare chrome API for TypeScript (since we don't have @types/chrome installed)
declare const chrome: any;

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  setView: (view: ViewState) => void;
  settings: AppSettings;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, setView, settings }) => {
  const navItems = [
    { id: ViewState.DASHBOARD, icon: LayoutDashboard, label: 'Dash' },
    { id: ViewState.POS, icon: ShoppingCart, label: 'POS' },
    { id: ViewState.INVENTORY, icon: Package, label: 'Stock' },
    { id: ViewState.CUSTOMERS, icon: Users, label: 'People' },
    { id: ViewState.REPORTS, icon: FileBarChart, label: 'Reports' },
    { id: ViewState.SCAN_BILL, icon: ScanLine, label: 'Scan' },
    { id: ViewState.OFFER_MAKER, icon: MessageSquareQuote, label: 'Offers' },
    { id: ViewState.REVIEW_MANAGER, icon: Star, label: 'Reviews' },
    { id: ViewState.SETTINGS, icon: Settings, label: 'Settings' },
  ];

  const openInNewTab = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.runtime) {
       chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
    } else {
       window.open(window.location.href, '_blank');
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-sm shrink-0 h-16">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-600 rounded-lg flex items-center justify-center text-white font-bold shrink-0">
            {settings.shopName.charAt(0).toUpperCase()}
          </div>
          <h1 className="text-lg font-bold text-gray-800 tracking-tight truncate">
            {settings.shopName}
          </h1>
        </div>
        
        {/* Expand Button for Side Panel Users */}
        <button 
          onClick={openInNewTab}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          title="Open in Full Tab"
        >
          <ExternalLink size={20} />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6 max-w-7xl mx-auto w-full">
        {children}
      </main>

      {/* Mobile / Side Panel Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 flex justify-between md:hidden z-20 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] overflow-x-auto no-scrollbar gap-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`flex flex-col items-center p-2 min-w-[50px] rounded-lg transition-colors shrink-0 ${
              currentView === item.id ? 'text-green-600 bg-green-50' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <item.icon size={20} strokeWidth={currentView === item.id ? 2.5 : 2} />
            <span className="text-[9px] font-medium mt-1 truncate w-full text-center">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Desktop Sidebar (hidden on mobile/side panel) */}
      <div className="hidden md:flex flex-col fixed left-0 top-16 bottom-0 w-20 bg-white border-r border-gray-200 z-10 py-4 items-center gap-6">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`p-3 rounded-xl transition-all ${
              currentView === item.id 
                ? 'bg-green-50 text-green-600 shadow-sm' 
                : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'
            }`}
            title={item.label}
          >
            <item.icon size={26} />
          </button>
        ))}
      </div>
    </div>
  );
};
