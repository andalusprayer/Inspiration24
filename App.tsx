import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ResearchLab } from './components/ResearchLab';
import { SmartChat } from './components/SmartChat';
import { CreativeStudio } from './components/CreativeStudio';
import { AnalysisLab } from './components/AnalysisLab';
import { SidebarTab } from './types';
import { Menu } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderContent = () => {
    switch (activeTab) {
      case 'chat':
        return <SmartChat />;
      case 'research':
        return <ResearchLab />;
      case 'creative':
        return <CreativeStudio />;
      case 'analysis':
        return <AnalysisLab />;
      default:
        return <SmartChat />;
    }
  };

  return (
    <div className="flex h-full w-full bg-slate-50 relative">
      {/* Mobile Menu Button */}
      <button 
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="lg:hidden absolute top-4 left-4 z-50 p-2 bg-white rounded-md shadow-md border border-slate-200 text-slate-600"
      >
        <Menu size={24} />
      </button>

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out
        lg:relative lg:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar activeTab={activeTab} onTabChange={(tab) => {
          setActiveTab(tab);
          setMobileMenuOpen(false);
        }} />
      </div>

      {/* Main Content */}
      <main className="flex-1 h-full overflow-hidden flex flex-col w-full relative">
        <div className="flex-1 overflow-y-auto w-full">
          {renderContent()}
        </div>
      </main>
      
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default App;