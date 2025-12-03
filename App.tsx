
import React, { useState, useEffect } from 'react';
import { AppStep, ImageAsset, HistoryItem } from './types';
import { PRESET_PERSONS, PRESET_CLOTHES } from './constants';
import * as GeminiService from './services/geminiService';
import TopCards from './components/TopCards';
import StepActions from './components/StepActions';
import Gallery from './components/Gallery';
import ImageModal from './components/ImageModal';
import { Snowflake } from 'lucide-react';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.SELECT_PERSON);
  const [selectedPerson, setSelectedPerson] = useState<ImageAsset | null>(null);
  const [selectedCloth, setSelectedCloth] = useState<ImageAsset | null>(null);
  const [generatedResult, setGeneratedResult] = useState<string | null>(null);
  
  // Local state for dynamic presets (including generated clothes)
  const [clothPresets, setClothPresets] = useState<ImageAsset[]>(PRESET_CLOTHES);
  
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  // Handlers
  const handleSelectPerson = (person: ImageAsset) => {
    setSelectedPerson(person);
    setStep(AppStep.SELECT_CLOTH);
  };

  const handleSelectCloth = (cloth: ImageAsset) => {
    setSelectedCloth(cloth);
    // Note: We stay on SELECT_CLOTH step to allow adjustment or changing selection
  };

  const handleGenerateCloth = async (prompt: string) => {
    setLoading(true);
    try {
      const base64Image = await GeminiService.generateClothImage(prompt);
      const newCloth: ImageAsset = {
        id: `gen-cloth-${Date.now()}`,
        url: base64Image,
        type: 'cloth',
        label: prompt.slice(0, 10) + '...'
      };
      
      // Add to presets
      setClothPresets(prev => [newCloth, ...prev]);
      // Select it automatically
      setSelectedCloth(newCloth);
      // Stay on SELECT_CLOTH step
    } catch (error) {
      alert("生成服饰失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustCloth = async (prompt: string) => {
    if (!selectedCloth) return;
    setLoading(true);
    try {
      // Need base64 of current cloth
      let currentClothBase64 = selectedCloth.url;
      if (!currentClothBase64.startsWith('data:')) {
          currentClothBase64 = await GeminiService.urlToBase64(selectedCloth.url);
      }

      const newBase64 = await GeminiService.adjustClothImage(currentClothBase64, prompt);
      
      const adjustedCloth: ImageAsset = {
          id: `adj-cloth-${Date.now()}`,
          url: newBase64,
          type: 'cloth',
          label: `${selectedCloth.label} (Adjusted)`
      };

      setClothPresets(prev => [adjustedCloth, ...prev]);
      setSelectedCloth(adjustedCloth);
    } catch (error) {
        console.error(error);
        alert("调整服饰失败，请重试");
    } finally {
        setLoading(false);
    }
  };

  const handleStartTryOn = async () => {
    if (!selectedPerson || !selectedCloth) return;
    
    setStep(AppStep.GENERATING);
    setLoading(true);

    try {
      // Prepare images. We need base64 for the API.
      // If it's a data URL, strip header. If it's a remote URL, fetch it.
      
      const getBase64 = async (asset: ImageAsset) => {
        if (asset.url.startsWith('data:')) {
            return asset.url.split(',')[1];
        } else {
            return await GeminiService.urlToBase64(asset.url);
        }
      };

      const personB64 = await getBase64(selectedPerson);
      const clothB64 = await getBase64(selectedCloth);

      // Pass bounding box if it exists
      const resultBase64 = await GeminiService.generateTryOnResult(
          personB64, 
          clothB64, 
          "", 
          selectedPerson.boundingBox
      );
      
      setGeneratedResult(resultBase64);
      
      // Add to history
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        personImage: selectedPerson.url,
        clothImage: selectedCloth.url,
        resultImage: resultBase64
      };
      setHistory(prev => [newHistoryItem, ...prev]);
      
      setStep(AppStep.RESULT);
    } catch (error) {
      console.error(error);
      alert("换装失败，请检查网络或更换图片重试");
      setStep(AppStep.SELECT_CLOTH); // Go back
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustResult = async (prompt: string) => {
    if (!generatedResult) return;
    setLoading(true);
    try {
      const newResult = await GeminiService.adjustTryOnResult(generatedResult, prompt);
      setGeneratedResult(newResult);
      
      // Add to history
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        personImage: selectedPerson?.url || '',
        clothImage: selectedCloth?.url || '',
        resultImage: newResult
      };
      setHistory(prev => [newHistoryItem, ...prev]);
      
    } catch (e) {
      console.error(e);
      alert("调整失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(AppStep.SELECT_PERSON);
    setSelectedPerson(null);
    setSelectedCloth(null);
    setGeneratedResult(null);
  };

  const handleZoom = (url: string) => {
    setZoomedImageUrl(url);
  };

  return (
    <div className="min-h-screen font-sans text-slate-800 pb-12 relative overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
            <Snowflake className="absolute top-10 left-10 text-white/30 w-12 h-12 animate-float" />
            <Snowflake className="absolute top-20 right-20 text-white/20 w-8 h-8 animate-float" style={{animationDelay: '1s'}} />
            <div className="absolute top-1/2 left-[-100px] w-64 h-64 bg-blue-400/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-[-50px] right-[-50px] w-80 h-80 bg-purple-400/10 rounded-full blur-3xl"></div>
        </div>

        {/* Header */}
        <header className="relative z-10 pt-8 pb-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 drop-shadow-sm font-serif tracking-wide">
             Frozen AI Wardrobe
            </h1>
            <p className="text-ice-600 mt-2 text-sm tracking-widest uppercase">Nano Banana Powered Experience</p>
        </header>

        {/* Main Content */}
        <main className="relative z-10 w-full max-w-5xl mx-auto">
            {/* Top Cards Section */}
            <TopCards 
                person={selectedPerson}
                cloth={selectedCloth}
                result={generatedResult}
                currentStep={step}
                onZoom={handleZoom}
            />

            {/* Operations Section */}
            <div className="mx-4 mt-6 glass-panel rounded-2xl shadow-xl border border-white/60 min-h-[400px]">
                <StepActions 
                    step={step === AppStep.GENERATING && !loading && !generatedResult ? AppStep.GENERATING : step === AppStep.RESULT ? AppStep.RESULT : loading ? AppStep.GENERATING : step}
                    personPresets={PRESET_PERSONS}
                    clothPresets={clothPresets}
                    currentPerson={selectedPerson}
                    selectedCloth={selectedCloth}
                    onSelectPerson={handleSelectPerson}
                    onSelectCloth={handleSelectCloth}
                    onGenerateCloth={handleGenerateCloth}
                    onStartTryOn={handleStartTryOn}
                    onAdjustResult={handleAdjustResult}
                    onAdjustCloth={handleAdjustCloth}
                    onReset={handleReset}
                    loading={loading}
                />
            </div>

            {/* History Gallery */}
            <Gallery items={history} onZoom={handleZoom} />
        </main>
        
        {/* Zoom Modal */}
        {zoomedImageUrl && (
            <ImageModal imageUrl={zoomedImageUrl} onClose={() => setZoomedImageUrl(null)} />
        )}
    </div>
  );
};

export default App;
