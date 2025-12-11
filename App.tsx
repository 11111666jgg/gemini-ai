import React, { useState, useRef, useCallback } from 'react';
import { UploadIcon, WandIcon, RefreshIcon, DownloadIcon, XIcon, AlertCircleIcon } from './components/Icons';
import { EXPRESSION_LIST, INTENSITY_MARKS } from './constants';
import { ExpressionType, ProcessingState } from './types';
import { generateExpressionImage } from './services/gemini';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [selectedExpressions, setSelectedExpressions] = useState<ExpressionType[]>([ExpressionType.HAPPY]);
  // Use a map to store intensity for each expression type, default to 50
  const [intensities, setIntensities] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<ProcessingState>({
    isUploading: false,
    isGenerating: false,
    error: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatus(prev => ({ ...prev, error: '请上传有效的图片文件 (JPG, PNG, WebP)' }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      setStatus(prev => ({ ...prev, error: '图片大小不能超过 5MB' }));
      return;
    }

    setStatus(prev => ({ ...prev, isUploading: true, error: null }));

    const reader = new FileReader();
    reader.onload = (e) => {
      setOriginalImage(e.target?.result as string);
      setGeneratedImage(null); // Reset generated image on new upload
      setStatus(prev => ({ ...prev, isUploading: false }));
    };
    reader.onerror = () => {
      setStatus(prev => ({ ...prev, isUploading: false, error: '读取图片失败' }));
    };
    reader.readAsDataURL(file);
  };

  const handleExpressionToggle = (exp: ExpressionType) => {
    setSelectedExpressions(prev => {
      // If already selected, remove it
      if (prev.includes(exp)) {
        // Prevent removing the last one so there is always at least one selected
        if (prev.length === 1) return prev;
        return prev.filter(e => e !== exp);
      }
      
      // If not selected
      if (prev.length < 2) {
        return [...prev, exp];
      } else {
        // If 2 are already selected, replace the second one (allows quick switching of the modifier)
        return [prev[0], exp];
      }
    });
  };

  const handleIntensityChange = (expId: string, value: number) => {
    setIntensities(prev => ({
      ...prev,
      [expId]: value
    }));
  };

  const getIntensity = (expId: string) => {
    return intensities[expId] ?? 50;
  };

  const handleGenerate = async () => {
    if (!originalImage) return;

    setStatus(prev => ({ ...prev, isGenerating: true, error: null }));

    try {
      // Map selected expressions to their current intensity values
      const currentIntensities = selectedExpressions.map(exp => getIntensity(exp));
      
      const result = await generateExpressionImage(
        originalImage, 
        selectedExpressions, 
        currentIntensities
      );
      setGeneratedImage(result);
    } catch (err: any) {
      setStatus(prev => ({ ...prev, error: err.message || '生成失败，请重试' }));
    } finally {
      setStatus(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `expression_adjusted_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setOriginalImage(null);
    setGeneratedImage(null);
    setStatus({ isUploading: false, isGenerating: false, error: null });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 flex flex-col items-center py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-10 text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 text-transparent bg-clip-text">
          人物表情调整器
        </h1>
        <p className="text-zinc-400 max-w-lg mx-auto">
          上传人物设计图，AI 智能调整面部表情。您可以同时选择两种表情进行混合，并分别调整强度。
        </p>
      </header>

      {/* Main Workspace */}
      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Controls & Input */}
        <section className="lg:col-span-5 space-y-6">
          
          {/* File Upload Area */}
          <div className={`relative group border-2 border-dashed rounded-2xl transition-all duration-300 ${originalImage ? 'border-zinc-700 bg-zinc-900/50' : 'border-indigo-500/50 bg-indigo-500/10 hover:bg-indigo-500/20 hover:border-indigo-400'}`}>
            {!originalImage ? (
              <div 
                className="h-64 flex flex-col items-center justify-center cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon className="w-12 h-12 text-indigo-400 mb-4" />
                <p className="text-lg font-medium text-zinc-300">点击上传人物图片</p>
                <p className="text-sm text-zinc-500 mt-2">支持 JPG, PNG (最大 5MB)</p>
              </div>
            ) : (
              <div className="relative h-64 w-full flex items-center justify-center bg-zinc-900 rounded-2xl overflow-hidden">
                <img 
                  src={originalImage} 
                  alt="Original" 
                  className="max-h-full max-w-full object-contain"
                />
                <button 
                  onClick={handleReset}
                  className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-colors"
                  title="Remove image"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileUpload}
            />
          </div>

          {/* Controls Panel (Only visible if image uploaded) */}
          <div className={`space-y-6 transition-opacity duration-500 ${originalImage ? 'opacity-100 pointer-events-auto' : 'opacity-40 pointer-events-none'}`}>
            
            {/* Expression Selector */}
            <div className="bg-zinc-900/80 p-5 rounded-2xl border border-zinc-800">
              <div className="flex justify-between items-end mb-4">
                <label className="block text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                  选择表情 (最多2项)
                </label>
                <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">
                   已选: {selectedExpressions.length}/2
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EXPRESSION_LIST.map((exp) => {
                   const isSelected = selectedExpressions.includes(exp.id);
                   return (
                    <button
                      key={exp.id}
                      onClick={() => handleExpressionToggle(exp.id)}
                      className={`flex items-center justify-center gap-2 p-3 rounded-lg text-sm font-medium transition-all duration-200 relative overflow-hidden ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 ring-1 ring-indigo-400' 
                          : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      <span className="text-lg relative z-10">{exp.emoji}</span>
                      <span className="relative z-10">{exp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Intensity Sliders - Dynamic based on selection */}
            {selectedExpressions.map((expId) => {
              const expConfig = EXPRESSION_LIST.find(e => e.id === expId);
              if (!expConfig) return null;
              const val = getIntensity(expId);

              return (
                <div key={expId} className="bg-zinc-900/80 p-5 rounded-2xl border border-zinc-800 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex justify-between items-center mb-4">
                    <label className="text-sm font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                      <span className="text-lg">{expConfig.emoji}</span>
                      <span>{expConfig.label} 强度</span>
                    </label>
                    <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded text-sm">
                      {val}%
                    </span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={val} 
                    onChange={(e) => handleIntensityChange(expId, Number(e.target.value))}
                    className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <div className="flex justify-between mt-2 text-xs text-zinc-500 px-1">
                    {INTENSITY_MARKS.map(mark => (
                      <span key={mark.value} className={Math.abs(val - mark.value) < 10 ? 'text-indigo-400 font-medium' : ''}>
                        {mark.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Action Button */}
            <button
              onClick={handleGenerate}
              disabled={status.isGenerating}
              className={`w-full py-4 px-6 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300 ${
                status.isGenerating 
                  ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-xl shadow-indigo-900/30 transform hover:-translate-y-0.5'
              }`}
            >
              {status.isGenerating ? (
                <>
                  <RefreshIcon className="w-5 h-5 animate-spin" />
                  正在生成...
                </>
              ) : (
                <>
                  <WandIcon className="w-5 h-5" />
                  生成新表情
                </>
              )}
            </button>

            {/* Error Message */}
            {status.error && (
              <div className="p-4 bg-red-900/30 border border-red-800 rounded-xl flex items-start gap-3 text-red-200 text-sm">
                <AlertCircleIcon className="w-5 h-5 flex-shrink-0 text-red-400 mt-0.5" />
                <span>{status.error}</span>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Result Display */}
        <section className="lg:col-span-7 flex flex-col">
           <div className="flex-grow min-h-[400px] lg:min-h-[600px] bg-zinc-900/50 rounded-3xl border border-zinc-800 flex items-center justify-center p-6 relative overflow-hidden group">
              
              {/* Background Pattern */}
              <div className="absolute inset-0 opacity-20 pointer-events-none" 
                   style={{ 
                     backgroundImage: 'radial-gradient(#3f3f46 1px, transparent 1px)', 
                     backgroundSize: '24px 24px' 
                   }}>
              </div>

              {/* Empty State */}
              {!generatedImage && !status.isGenerating && (
                <div className="text-center text-zinc-500 z-10">
                  <WandIcon className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg">生成的图片将显示在这里</p>
                </div>
              )}

              {/* Loading State */}
              {status.isGenerating && (
                 <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/80 backdrop-blur-sm">
                    <div className="relative w-24 h-24 mb-4">
                      <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-t-indigo-500 rounded-full animate-spin"></div>
                    </div>
                    <p className="text-indigo-400 font-medium animate-pulse">AI 正在绘制...</p>
                    <p className="text-zinc-500 text-sm mt-2">大约需要 5-10 秒</p>
                 </div>
              )}

              {/* Result Image */}
              {generatedImage && (
                <div className="relative z-10 w-full h-full flex items-center justify-center">
                   <img 
                    src={generatedImage} 
                    alt="Generated Expression" 
                    className="max-h-full max-w-full rounded-lg shadow-2xl ring-1 ring-zinc-700/50 object-contain"
                   />
                </div>
              )}
           </div>

           {/* Result Actions */}
           {generatedImage && (
             <div className="mt-6 flex justify-end gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <button 
                  onClick={() => setGeneratedImage(null)}
                  className="px-6 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 hover:text-white transition-colors flex items-center gap-2"
               >
                 <XIcon className="w-4 h-4" />
                 清除
               </button>
               <button 
                  onClick={handleDownload}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-900/20 transition-all flex items-center gap-2"
               >
                 <DownloadIcon className="w-4 h-4" />
                 下载图片
               </button>
             </div>
           )}
        </section>
      </main>
    </div>
  );
};

export default App;
