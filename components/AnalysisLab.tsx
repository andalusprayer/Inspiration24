import React, { useState } from 'react';
import { Upload, FileAudio, FileImage, FileVideo, AlertCircle } from 'lucide-react';
import { AnalysisMode } from '../types';
import { analyzeMedia } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

export const AnalysisLab: React.FC = () => {
  const [mode, setMode] = useState<AnalysisMode>(AnalysisMode.Visual);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      
      if (f.type.startsWith('image/')) {
        setPreview(URL.createObjectURL(f));
      } else {
        setPreview(null);
      }
    }
  };

  const handleAnalyze = async () => {
    if (!file || (!prompt && mode !== AnalysisMode.Audio)) return;
    
    // For audio transcription, prompt is optional but helps context
    const effectivePrompt = prompt || (mode === AnalysisMode.Audio ? "Transcribe this audio." : "");

    setIsLoading(true);
    setResult('');
    
    try {
      const response = await analyzeMedia(file, effectivePrompt, file.type);
      setResult(response.text || "Analysis complete, but no text returned.");
    } catch (error: any) {
      console.error(error);
      setResult(`Error: ${error.message || "Failed to analyze media."}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto h-full flex flex-col">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Media Analyst</h2>
        <p className="text-slate-500">Upload images, videos, or audio for deep understanding and transcription.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
        {/* Input Section */}
        <div className="space-y-6">
           <div className="flex gap-2 bg-white p-1 rounded-xl border border-slate-200">
              <button onClick={() => setMode(AnalysisMode.Visual)} className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors ${mode === AnalysisMode.Visual ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>
                Visual (Image/Video)
              </button>
              <button onClick={() => setMode(AnalysisMode.Audio)} className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors ${mode === AnalysisMode.Audio ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>
                Audio Transcription
              </button>
           </div>

           <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 flex flex-col items-center justify-center bg-slate-50 hover:bg-white transition-colors cursor-pointer relative">
             <input 
               type="file" 
               onChange={handleFileChange}
               accept={mode === AnalysisMode.Visual ? "image/*,video/*" : "audio/*"}
               className="absolute inset-0 opacity-0 cursor-pointer"
             />
             {file ? (
               <div className="text-center">
                 <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                   {file.type.startsWith('image') ? <FileImage size={32} /> : file.type.startsWith('video') ? <FileVideo size={32} /> : <FileAudio size={32} />}
                 </div>
                 <p className="font-medium text-slate-800">{file.name}</p>
                 <p className="text-xs text-slate-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
               </div>
             ) : (
               <div className="text-center">
                 <Upload size={40} className="text-slate-400 mx-auto mb-3" />
                 <p className="font-medium text-slate-600">Click to upload or drag & drop</p>
                 <p className="text-sm text-slate-400 mt-1">
                   {mode === AnalysisMode.Visual ? "Supports JPG, PNG, MP4, MOV" : "Supports MP3, WAV, AAC"}
                 </p>
               </div>
             )}
           </div>
           
           {preview && (
             <div className="relative rounded-xl overflow-hidden border border-slate-200 h-48">
               <img src={preview} alt="Preview" className="w-full h-full object-cover" />
             </div>
           )}

           <div className="space-y-3">
             <label className="text-sm font-medium text-slate-700">Prompt / Instructions</label>
             <textarea 
               value={prompt}
               onChange={(e) => setPrompt(e.target.value)}
               placeholder={mode === AnalysisMode.Visual ? "Describe what's happening in this image/video..." : "Optional instructions for transcription..."}
               className="w-full p-3 rounded-xl border border-slate-200 h-24 resize-none focus:ring-2 focus:ring-indigo-500 outline-none"
             />
           </div>

           <button 
             onClick={handleAnalyze}
             disabled={isLoading || !file}
             className="w-full py-4 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-lg shadow-slate-900/10"
           >
             {isLoading ? 'Analyzing Media...' : 'Start Analysis'}
           </button>
        </div>

        {/* Output Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 flex flex-col h-full overflow-hidden">
           <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
             <AlertCircle size={18} className="text-indigo-500" />
             Analysis Results
           </h3>
           
           <div className="flex-1 overflow-y-auto pr-2">
             {result ? (
               <div className="prose prose-indigo max-w-none text-slate-700">
                 <ReactMarkdown>{result}</ReactMarkdown>
               </div>
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-100 rounded-xl">
                 <p>Results will appear here after analysis</p>
               </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};