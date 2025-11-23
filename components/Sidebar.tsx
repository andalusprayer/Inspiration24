import React from 'react';
import { SidebarTab } from '../types';
import { MessageSquare, Search, Palette, Microscope, Sparkles } from 'lucide-react';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const navItems: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
    { id: 'chat', label: 'Chat & Reasoning', icon: <MessageSquare size={20} /> },
    { id: 'research', label: 'Research & Maps', icon: <Search size={20} /> },
    { id: 'creative', label: 'Creative Studio', icon: <Palette size={20} /> },
    { id: 'analysis', label: 'Media Analysis', icon: <Microscope size={20} /> },
  ];

  return (
    <div className="flex flex-col h-full p-4 bg-slate-900 text-slate-300 border-r border-slate-800">
      <div className="flex items-center gap-2 mb-8 px-2">
        <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
          <Sparkles size={18} />
        </div>
        <h1 className="text-lg font-bold text-white tracking-tight">Gemini Omni</h1>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === item.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-slate-800">
        <div className="text-xs text-slate-500 px-2">
          <p>Powered by Gemini API</p>
          <p className="mt-1 opacity-50">v2.5 / v3.1 Preview</p>
        </div>
      </div>
    </div>
  );
};