import React, { useState, useEffect } from 'react';
import { Video, Image as ImageIcon, Mic, Download, Play, Key, Sparkles } from 'lucide-react';
import { CreativeMode, AspectRatio, ExtendedAspectRatio } from '../types';
import { generateVideo, checkVideoOperation, generateImage, generateSpeech } from '../services/geminiService';

export const CreativeStudio: React.FC = () => {
  const [mode, setMode] = useState<CreativeMode>(CreativeMode.Image);
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<ExtendedAspectRatio>("16:9");
  const [isLoading, setIsLoading] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    checkKey();
  }, []);

  const checkKey = async () => {
    const win = window as any;
    if (win.aistudio && await win.aistudio.hasSelectedApiKey()) {
      setHasKey(true);
    }
  };

  const handleSelectKey = async () => {
    const win = window as any;
    if (win.aistudio) {
      await win.aistudio.openSelectKey();
      // Race condition mitigation: assume success immediately after dialog interaction as per instructions
      setHasKey(true);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    // Veo and Pro Image require paid key check
    if ((mode === CreativeMode.Video || mode === CreativeMode.Image) && !hasKey) {
      setStatusMessage("Please select an API Key first.");
      return;
    }

    setIsLoading(true);
    setOutputUrl(null);
    setStatusMessage("Initializing generation...");

    try {
      if (mode === CreativeMode.Video) {
        // Force 16:9 or 9:16 for Veo
        const safeRatio = (aspectRatio === "9:16" || aspectRatio === "16:9") ? aspectRatio : "16:9";
        
        setStatusMessage("Requesting video generation... This may take a few minutes.");
        let op = await generateVideo(prompt, safeRatio);
        
        while (!op.done) {
          setStatusMessage("Veo is rendering your video... please wait.");
          await new Promise(resolve => setTimeout(resolve, 10000)); // 10s polling
          op = await checkVideoOperation(op.name);
        }

        if (op.response?.generatedVideos?.[0]?.video?.uri) {
           const uri = op.response.generatedVideos[0].video.uri;
           // Fetch with key appended
           const vidRes = await fetch(`${uri}&key=${process.env.API_KEY}`);
           const blob = await vidRes.blob();
           setOutputUrl(URL.createObjectURL(blob));
           setStatusMessage("Video generated successfully!");
        } else {
           setStatusMessage("Failed to retrieve video URI.");
        }

      } else if (mode === CreativeMode.Image) {
        setStatusMessage("Generating high-quality image...");
        const res = await generateImage(prompt, aspectRatio);
        
        // Iterate to find image part
        let found = false;
        if (res.candidates?.[0]?.content?.parts) {
          for (const part of res.candidates[0].content.parts) {
            if (part.inlineData) {
              const base64 = part.inlineData.data;
              setOutputUrl(`data:image/png;base64,${base64}`);
              found = true;
              break;
            }
          }
        }
        if (found) setStatusMessage("Image generated!");
        else setStatusMessage("No image returned. Check prompts for safety.");

      } else if (mode === CreativeMode.TTS) {
        setStatusMessage("Synthesizing speech...");
        const res = await generateSpeech(prompt);
        const base64Audio = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        
        if (base64Audio) {
          // Decode raw PCM - simplified for this context, usually we wrap in WAV or use AudioContext
          // For simplicity in this React view, we'll try to use a data URI if possible, 
          // but raw PCM usually needs AudioContext processing. 
          // Let's implement the AudioContext play method directly here for instant feedback.
          playPcmAudio(base64Audio);
          setStatusMessage("Audio playing...");
        } else {
          setStatusMessage("No audio content generated.");
        }
      }
    } catch (error: any) {
      console.error(error);
      if (error.message && error.message.includes("Requested entity was not found")) {
          setStatusMessage("API Key Error. Please re-select your key.");
          setHasKey(false);
      } else {
          setStatusMessage(`Error: ${error.message || "Unknown error"}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const playPcmAudio = async (base64: string) => {
    try {
      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const buffer = audioContext.createBuffer(1, bytes.length / 2, 24000);
      const channelData = buffer.getChannelData(0);
      
      const dataInt16 = new Int16Array(bytes.buffer);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }

      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start();
    } catch (e) {
      console.error("Audio play error", e);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto h-full flex flex-col">
      <div className="mb-8 flex justify-between items-end">
        <div>
           <h2 className="text-3xl font-bold text-slate-800 mb-2">Creative Studio</h2>
           <p className="text-slate-500">Generate high-fidelity media with Gemini & Veo.</p>
        </div>
        {(!hasKey && (mode === CreativeMode.Video || mode === CreativeMode.Image)) && (
          <button 
            onClick={handleSelectKey}
            className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-800 rounded-lg hover:bg-amber-200 text-sm font-medium"
          >
            <Key size={16} /> Select Paid API Key
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 overflow-hidden">
        {/* Controls */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
          <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setMode(CreativeMode.Image)} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === CreativeMode.Image ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Image</button>
            <button onClick={() => setMode(CreativeMode.Video)} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === CreativeMode.Video ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Video</button>
            <button onClick={() => setMode(CreativeMode.TTS)} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === CreativeMode.TTS ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Audio</button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 text-sm h-32 resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder={mode === CreativeMode.TTS ? "Enter text to speak..." : "Describe what you want to create..."}
              />
            </div>

            {mode !== CreativeMode.TTS && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Aspect Ratio</label>
                <select 
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as ExtendedAspectRatio)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  <option value="1:1">1:1 (Square)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="9:16">9:16 (Portrait)</option>
                  <option value="4:3">4:3</option>
                  <option value="3:4">3:4</option>
                  {mode === CreativeMode.Image && (
                    <>
                       <option value="2:3">2:3</option>
                       <option value="3:2">3:2</option>
                       <option value="21:9">21:9</option>
                    </>
                  )}
                </select>
                {mode === CreativeMode.Video && (aspectRatio !== "16:9" && aspectRatio !== "9:16") && (
                  <p className="text-xs text-amber-600 mt-1">Veo only supports 16:9 or 9:16. Defaulting to 16:9.</p>
                )}
              </div>
            )}

            <button 
              onClick={handleGenerate}
              disabled={isLoading || !prompt}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>Processing...</>
              ) : (
                <>
                  {mode === CreativeMode.Video && <Video size={18} />}
                  {mode === CreativeMode.Image && <ImageIcon size={18} />}
                  {mode === CreativeMode.TTS && <Mic size={18} />}
                  Generate
                </>
              )}
            </button>
            
            <div className="text-xs text-slate-400 pt-2 border-t border-slate-100">
              {mode === CreativeMode.Video && "Powered by Veo 3.1"}
              {mode === CreativeMode.Image && "Powered by Gemini 3 Pro Image"}
              {mode === CreativeMode.TTS && "Powered by Gemini 2.5 Flash TTS"}
            </div>
            {(mode === CreativeMode.Video || mode === CreativeMode.Image) && (
                <div className="text-xs text-blue-600">
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="hover:underline">
                        Pricing & Billing Info
                    </a>
                </div>
            )}
          </div>
        </div>

        {/* Output Stage */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden min-h-[400px]">
           {isLoading ? (
             <div className="text-center text-white p-6">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-lg font-medium animate-pulse">{statusMessage}</p>
                {mode === CreativeMode.Video && <p className="text-sm text-slate-400 mt-2">Video generation is complex. Please don't close this tab.</p>}
             </div>
           ) : outputUrl ? (
             <div className="w-full h-full flex items-center justify-center bg-black">
               {mode === CreativeMode.Video ? (
                 <video src={outputUrl} controls className="max-h-full max-w-full" />
               ) : mode === CreativeMode.Image ? (
                 <img src={outputUrl} alt="Generated" className="max-h-full max-w-full object-contain" />
               ) : (
                 <div className="text-center p-8 bg-slate-800 rounded-xl">
                    <div className="w-24 h-24 bg-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Play size={40} className="text-white ml-1" />
                    </div>
                    <p className="text-white font-medium mb-2">Audio Generated</p>
                    <p className="text-slate-400 text-sm">Audio played automatically via Web Audio API</p>
                 </div>
               )}
             </div>
           ) : (
             <div className="text-slate-600 flex flex-col items-center">
               <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                 <Sparkles size={32} className="text-slate-600" />
               </div>
               <p>Your creation will appear here</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};