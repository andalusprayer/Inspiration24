import React, { useState } from 'react';
import { Search, MapPin, Zap, ExternalLink, Navigation } from 'lucide-react';
import { ResearchMode } from '../types';
import { performResearch } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

export const ResearchLab: React.FC = () => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<ResearchMode>(ResearchMode.Search);
  const [result, setResult] = useState<string | null>(null);
  const [groundingChunks, setGroundingChunks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleResearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    setGroundingChunks([]);

    try {
      let coords: GeolocationCoordinates | undefined;
      
      if (mode === ResearchMode.Maps) {
        // Request location for Maps mode
        try {
           const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
           });
           coords = pos.coords;
        } catch (e) {
          console.warn("Location access denied, proceeding without it.");
        }
      }

      const serviceMode = mode === ResearchMode.Search ? 'search' : mode === ResearchMode.Maps ? 'maps' : 'fast';
      const response = await performResearch(query, serviceMode, coords);
      
      setResult(response.text || "No text content returned.");
      
      if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        setGroundingChunks(response.candidates[0].groundingMetadata.groundingChunks);
      }
    } catch (err) {
      console.error(err);
      setResult("Error performing research. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto h-full flex flex-col">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Research Lab</h2>
        <p className="text-slate-500">Access real-time information with Google Search and Maps grounding.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <button
            onClick={() => setMode(ResearchMode.Search)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${mode === ResearchMode.Search ? 'bg-blue-50 border-blue-200 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <Search size={18} /> Search Grounding
          </button>
          <button
            onClick={() => setMode(ResearchMode.Maps)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${mode === ResearchMode.Maps ? 'bg-green-50 border-green-200 text-green-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <MapPin size={18} /> Maps Grounding
          </button>
          <button
            onClick={() => setMode(ResearchMode.Fast)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${mode === ResearchMode.Fast ? 'bg-amber-50 border-amber-200 text-amber-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <Zap size={18} /> Fast Answers
          </button>
        </div>

        <div className="relative">
          <input 
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleResearch()}
            placeholder={mode === ResearchMode.Maps ? "Find Italian restaurants nearby..." : "Who won the 2024 Olympics..."}
            className="w-full p-4 pr-32 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 outline-none text-lg"
          />
          <button 
            onClick={handleResearch}
            disabled={loading}
            className="absolute right-2 top-2 bottom-2 px-6 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-70 transition-colors"
          >
            {loading ? 'Searching...' : 'Go'}
          </button>
        </div>
      </div>

      {/* Results Area */}
      {result && (
        <div className="flex-1 overflow-y-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 animate-fade-in">
           <div className="prose prose-slate max-w-none mb-8">
             <ReactMarkdown>{result}</ReactMarkdown>
           </div>

           {/* Grounding Sources */}
           {groundingChunks.length > 0 && (
             <div className="border-t border-slate-100 pt-6">
               <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Sources</h4>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 {groundingChunks.map((chunk, idx) => {
                   if (chunk.web) {
                     return (
                       <a key={idx} href={chunk.web.uri} target="_blank" rel="noreferrer" className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-blue-50 transition-colors border border-slate-100 group">
                         <div className="mt-1 bg-white p-1.5 rounded shadow-sm text-blue-600 group-hover:text-blue-700">
                           <ExternalLink size={14} />
                         </div>
                         <div className="overflow-hidden">
                           <div className="font-medium text-sm text-slate-800 truncate">{chunk.web.title}</div>
                           <div className="text-xs text-slate-500 truncate">{chunk.web.uri}</div>
                         </div>
                       </a>
                     );
                   } else if (chunk.maps) {
                      return (
                        <a key={idx} href={chunk.maps.uri} target="_blank" rel="noreferrer" className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-green-50 transition-colors border border-slate-100 group">
                          <div className="mt-1 bg-white p-1.5 rounded shadow-sm text-green-600 group-hover:text-green-700">
                            <Navigation size={14} />
                          </div>
                          <div className="overflow-hidden">
                            <div className="font-medium text-sm text-slate-800 truncate">{chunk.maps.title}</div>
                            <div className="text-xs text-slate-500 truncate">View on Google Maps</div>
                          </div>
                        </a>
                      )
                   }
                   return null;
                 })}
               </div>
             </div>
           )}
        </div>
      )}
    </div>
  );
};