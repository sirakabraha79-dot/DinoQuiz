import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Question, Difficulty, Language } from '../types';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

// --- Audio Helper Functions ---

// Singleton AudioContext to prevent resource exhaustion and improve latency
let sharedAudioContext: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;

const getAudioContext = () => {
  if (!sharedAudioContext) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    sharedAudioContext = new AudioContextClass();
  }
  return sharedAudioContext;
};

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Sound Effects (Synthesized - 8-bit Mario Style) ---

export const playWinSound = () => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  // Super Mario "Coin" Sound
  // 8-bit Square wave: B5 (988 Hz) -> E6 (1319 Hz)
  osc.type = 'square';
  
  const now = ctx.currentTime;
  
  // First note (B5)
  osc.frequency.setValueAtTime(988, now);
  // Jump to second note (E6) quickly
  osc.frequency.setValueAtTime(1319, now + 0.08);

  // Envelope
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.setValueAtTime(0.1, now + 0.08);
  // Quick decay after second note
  gain.gain.linearRampToValueAtTime(0, now + 0.5);

  osc.start(now);
  osc.stop(now + 0.5);
};

export const playLossSound = () => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  // Super Mario "Pipe" / "Shrink" Sound
  // 8-bit Square wave sliding down rapidly
  osc.type = 'square';
  
  const now = ctx.currentTime;

  // Start mid-low and slide down very fast
  osc.frequency.setValueAtTime(450, now);
  osc.frequency.linearRampToValueAtTime(100, now + 0.15);

  // Envelope
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.15);

  osc.start(now);
  osc.stop(now + 0.15);
};


// --- API Functions ---

// Stops the currently playing audio immediately
export const stopAudio = () => {
  if (currentSource) {
    try {
      currentSource.stop();
    } catch (e) {
      // Ignore errors if already stopped or invalid state
    }
    currentSource.disconnect();
    currentSource = null;
  }
};

export const playAudioBuffer = async (buffer: AudioBuffer, onEnded?: () => void) => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  stopAudio();

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  
  source.onended = () => {
    if (currentSource === source) {
      currentSource = null;
    }
    if (onEnded) onEnded();
  };

  currentSource = source;
  source.start();
};

// Preloads speech audio without playing it. Returns the audio buffer.
export const preloadSpeech = async (text: string): Promise<AudioBuffer> => {
  const ai = getClient();
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' }, // Using Puck for a more playful tone
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
      throw new Error("No audio data returned");
    }

    // Decode using shared context (safe to do in background without user gesture)
    const ctx = getAudioContext();
    
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      ctx,
      24000,
      1,
    );

    return audioBuffer;

  } catch (error) {
    console.error("TTS Preload Error:", error);
    throw error;
  }
};

export const generateDinoQuestion = async (difficulty: Difficulty, language: Language, avoidList: string[] = []): Promise<Question> => {
  const ai = getClient();
  
  // Map language codes to full English names for better prompting
  const languageNames: Record<Language, string> = {
    sv: "Swedish", en: "English", es: "Spanish", de: "German", fr: "French",
    it: "Italian", pt: "Portuguese", nl: "Dutch", pl: "Polish", ru: "Russian",
    ja: "Japanese", zh: "Chinese (Simplified)", ko: "Korean", ar: "Arabic",
    hi: "Hindi", tr: "Turkish"
  };

  const targetLang = languageNames[language] || "English";

  const avoidString = avoidList.length > 0 
    ? `IMPORTANT: You must NOT create a question where the correct answer is any of these dinosaurs (as they were recently used): ${avoidList.join(', ')}.` 
    : '';

  // Prompt adjusted to be language-dynamic
  const prompt = `
    Create a quiz question about dinosaurs in the language: ${targetLang}.
    Difficulty: ${difficulty}.
    
    ${avoidString}

    Since an image will be shown, the question should usually be like "What dinosaur is this?" or "Name this dinosaur?" translated to ${targetLang}.
    The options must be realistic dinosaur names.
    Include a short interesting fact (explanation) explaining the answer, also in ${targetLang}.
  `;

  try {
    // Step 1: Generate the Text Question
    const textResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questionText: { type: Type.STRING },
            options: { 
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Four possible answers"
            },
            correctAnswer: { type: Type.STRING, description: "Must match one of the options exactly" },
            explanation: { type: Type.STRING },
            difficulty: { type: Type.STRING }
          },
          required: ["questionText", "options", "correctAnswer", "explanation"]
        }
      }
    });

    let questionData: Question;

    if (textResponse.text) {
      // CLEANUP: Handle Markdown code blocks if present
      let cleanText = textResponse.text.trim();
      if (cleanText.startsWith('```')) {
         cleanText = cleanText.replace(/^```(json)?|```$/g, '').trim();
      }
      
      questionData = JSON.parse(cleanText) as Question;
      // Force the difficulty to match what we requested so UI stays consistent
      questionData.difficulty = difficulty; 
    } else {
      throw new Error("No text data returned");
    }

    // Step 2: Generate the Image based on the correct answer
    try {
      const imagePrompt = `A realistic, high quality, full body illustration of the dinosaur known as ${questionData.correctAnswer}. White background.`;
      
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: imagePrompt }],
        },
      });

      // Find the image part in the response
      if (imageResponse.candidates?.[0]?.content?.parts) {
        for (const part of imageResponse.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64String = part.inlineData.data;
            const mimeType = part.inlineData.mimeType || 'image/png';
            questionData.imageUrl = `data:${mimeType};base64,${base64String}`;
            break;
          }
        }
      }
    } catch (imageError) {
      console.warn("Failed to generate image, continuing with text only:", imageError);
    }

    return questionData;

  } catch (error) {
    console.error("Gemini Error:", error);
    // Fallback question (defaulting to English/Universal if API fails)
    return {
      questionText: "Which dinosaur is known as the King of Tyrant Lizards?",
      options: ["Triceratops", "Tyrannosaurus Rex", "Velociraptor", "Stegosaurus"],
      correctAnswer: "Tyrannosaurus Rex",
      explanation: "Tyrannosaurus Rex literally means 'Tyrant Lizard King'.",
      difficulty: 'easy'
    };
  }
};