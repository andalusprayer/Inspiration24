import { GoogleGenAI, Type, Modality } from "@google/genai";

// NOTE: API Key is managed via process.env.API_KEY or window.aistudio for paid features.
const apiKey = process.env.API_KEY;
const ai = new GoogleGenAI({ apiKey });

// --- CHAT & REASONING ---

export const sendMessageToChat = async (
  history: { role: string; parts: { text: string }[] }[],
  message: string,
  isThinkingMode: boolean = false
) => {
  const modelName = 'gemini-3-pro-preview'; // Always use Pro for chat as per req, or specific thinking model
  
  const config: any = {
    systemInstruction: "You are a helpful AI assistant.",
  };

  if (isThinkingMode) {
    config.thinkingConfig = { thinkingBudget: 32768 };
    // IMPORTANT: Do NOT set maxOutputTokens when thinking is enabled as per instructions
  }

  const chat = ai.chats.create({
    model: modelName,
    history: history,
    config: config,
  });

  const response = await chat.sendMessageStream({ message });
  return response;
};

// --- RESEARCH (SEARCH, MAPS, FAST) ---

export const performResearch = async (query: string, mode: 'search' | 'maps' | 'fast', location?: GeolocationCoordinates) => {
  let model = 'gemini-2.5-flash';
  let tools: any[] = [];
  let toolConfig: any = undefined;

  if (mode === 'search') {
    tools = [{ googleSearch: {} }];
  } else if (mode === 'maps') {
    tools = [{ googleMaps: {} }];
    if (location) {
      toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: location.latitude,
            longitude: location.longitude
          }
        }
      };
    }
  } else if (mode === 'fast') {
    model = 'gemini-2.5-flash-lite';
  }

  const response = await ai.models.generateContent({
    model,
    contents: query,
    config: {
      tools: tools.length > 0 ? tools : undefined,
      toolConfig,
    }
  });

  return response;
};

// --- CREATIVE (VIDEO, IMAGE, TTS) ---

// Video (Veo)
export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16') => {
  // Must use a specific fresh instance with selected key for Veo
  // NOTE: Assuming window.aistudio logic is handled in component to trigger UI, 
  // but we need to create the client here potentially if we pass the key, 
  // or rely on the global one if the env is updated (which it isn't).
  // The instructions say: "Create a new GoogleGenAI instance right before making an API call to ensure it always uses the most up-to-date API key from the dialog."
  
  // Ideally we would get the key from the selector, but the instructions say 
  // "The selected API key is available via process.env.API_KEY".
  // So we just re-instantiate.
  
  const freshAi = new GoogleGenAI({ apiKey: process.env.API_KEY });

  let operation = await freshAi.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '1080p', 
      aspectRatio: aspectRatio
    }
  });

  return operation;
};

export const checkVideoOperation = async (operationName: string) => {
  const freshAi = new GoogleGenAI({ apiKey: process.env.API_KEY });
  // Reconstruct a minimal operation object to pass to getVideosOperation
  const dummyOp = { name: operationName, done: false }; 
  return await freshAi.operations.getVideosOperation({ operation: dummyOp });
};

// Image Gen
export const generateImage = async (prompt: string, aspectRatio: string) => {
  const freshAi = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Using gemini-3-pro-image-preview as requested
  const response = await freshAi.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: prompt,
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any,
        imageSize: "1K" // Defaulting to 1K
      }
    }
  });
  return response;
};

// TTS
export const generateSpeech = async (text: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Choosing a deeper voice
        },
      },
    },
  });
  return response;
};

// --- ANALYSIS (VISUAL, AUDIO) ---

export const analyzeMedia = async (file: File, prompt: string, mimeType: string) => {
  // Determine model based on media type
  // Image Analysis: gemini-3-pro-preview
  // Video Analysis: gemini-3-pro-preview
  // Audio Transcription: gemini-2.5-flash
  
  let model = 'gemini-3-pro-preview';
  if (mimeType.startsWith('audio/')) {
    model = 'gemini-2.5-flash';
  }

  // Convert file to base64
  const base64Data = await fileToGenerativePart(file);

  const response = await ai.models.generateContent({
    model: model,
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        },
        { text: prompt }
      ]
    }
  });

  return response;
};

// Helper
async function fileToGenerativePart(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
