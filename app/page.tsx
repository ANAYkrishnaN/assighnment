"use client";

import React, { useState } from "react";
import Cropper from 'react-easy-crop';
import { 
  Plus, 
  MessageSquare, 
  Image as ImageIcon, 
  Settings, 
  Search, 
  MoreHorizontal,
  Send,
  Paperclip,
  Zap,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  Wand2,
  RefreshCw,
  Maximize2,
  Download,
  Crop
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{ 
    role: 'user' | 'ai', 
    content: string, 
    images?: string[],
    generatedImages?: string[] 
  }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  
  // Image Manipulation States
  const [isCropping, setIsCropping] = useState<number | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const applyCrop = async () => {
    if (isCropping === null || !croppedAreaPixels) return;
    
    try {
      const image = new Image();
      image.src = selectedImages[isCropping];
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      const croppedImage = canvas.toDataURL('image/jpeg');
      const newImages = [...selectedImages];
      newImages[isCropping] = croppedImage;
      setSelectedImages(newImages);
      setIsCropping(null);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
    } catch (e) {
      console.error("Crop failed", e);
    }
  };

  const downloadImage = (base64Data: string) => {
    const link = document.createElement('a');
    const isBase64 = base64Data.startsWith('data:');
    link.href = isBase64 ? base64Data : `data:image/jpeg;base64,${base64Data}`;
    link.download = `grok-gen-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSendMessage = async (manipulationType?: string) => {
    if ((!message.trim() && selectedImages.length === 0) || isLoading) return;

    const userMessage = manipulationType 
      ? `${manipulationType}: ${message.trim() || "Apply transformation"}`
      : message.trim();
    
    const currentImages = [...selectedImages];
    
    setMessage("");
    setSelectedImages([]);
    setChatHistory(prev => [...prev, { role: 'user', content: userMessage, images: currentImages }]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: userMessage,
          images: currentImages.map(img => img.split(',')[1]) // Send only base64 part
        }),
      });

      const data = await response.json();
      
      if (data.error) {
        setChatHistory(prev => [...prev, { role: 'ai', content: `Error: ${data.error}` }]);
      } else {
        // Check if the response contains image data (simulated for now, or parsed from local runner)
        const hasGeneratedImage = data.response.includes('data:image');
        const generatedImages = hasGeneratedImage ? [data.response.match(/data:image\/[a-zA-Z]*;base64,[^ ]*/g)[0]] : [];
        const cleanContent = hasGeneratedImage ? data.response.replace(/data:image\/[a-zA-Z]*;base64,[^ ]*/g, '').trim() : data.response;

        setChatHistory(prev => [...prev, { 
          role: 'ai', 
          content: cleanContent || (hasGeneratedImage ? "Generated Image:" : ""), 
          generatedImages: generatedImages 
        }]);
      }
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'ai', content: "Failed to reach the local GPU runner." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden font-sans">
      {/* Sidebar */}
      <aside 
        className={cn(
          "flex flex-col bg-[#000000] border-r border-zinc-800 transition-all duration-300 ease-in-out",
          sidebarOpen ? "w-64" : "w-0 opacity-0 pointer-events-none"
        )}
      >
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-black text-xs">G</span>
            </div>
            <span>Grok</span>
          </div>
          <button className="p-2 hover:bg-zinc-900 rounded-lg transition-colors">
            <Plus size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          <div className="text-xs font-semibold text-zinc-500 px-3 py-2 uppercase tracking-wider">
            Recent Chats
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <button 
              key={i}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-900 text-sm text-zinc-300 transition-colors group"
            >
              <MessageSquare size={16} className="shrink-0" />
              <span className="truncate">Unrestricted Generation {i}</span>
              <MoreHorizontal size={14} className="ml-auto opacity-0 group-hover:opacity-100" />
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-900 text-sm transition-colors">
            <Settings size={18} />
            <span>Settings</span>
          </button>
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
              <User size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium">User Account</span>
              <span className="text-xs text-zinc-500">Pro Plan</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col relative min-w-0">
        {/* Header */}
        <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-4 sticky top-0 bg-black/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-zinc-900 rounded-lg transition-colors"
            >
              {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
            </button>
            <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded-full text-xs font-medium border border-zinc-800">
              <Zap size={12} className="text-yellow-500 fill-yellow-500" />
              <span>Unrestricted Mode Active</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 hover:bg-zinc-900 rounded-lg transition-colors">
              <Search size={20} />
            </button>
            <button className="bg-white text-black px-4 py-1.5 rounded-full text-sm font-bold hover:bg-zinc-200 transition-colors">
              Share
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8">
          <div className="max-w-3xl mx-auto space-y-8">
            {chatHistory.length === 0 ? (
              /* Welcome Message */
              <div className="text-center space-y-4 py-12">
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight">What can I help you with?</h1>
                <p className="text-zinc-400 text-lg">Unrestricted access to text and image generation.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {chatHistory.map((chat, idx) => (
                  <div key={idx} className={cn(
                    "flex flex-col gap-3",
                    chat.role === 'user' ? "items-end" : "items-start"
                  )}>
                    {/* User Uploaded Images */}
                    {chat.images && chat.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 justify-end">
                        {chat.images.map((img, i) => (
                          <div key={i} className="relative group">
                            <img src={img} alt="Uploaded" className="max-w-[250px] rounded-xl border border-zinc-800 shadow-lg" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* AI Generated Images */}
                    {chat.generatedImages && chat.generatedImages.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {chat.generatedImages.map((img, i) => (
                          <div key={i} className="relative group">
                            <img 
                              src={img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`} 
                              alt="Generated" 
                              className="max-w-full md:max-w-[500px] rounded-2xl border border-zinc-800 shadow-2xl" 
                            />
                            <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
                              <button 
                                onClick={() => downloadImage(img)}
                                className="p-2.5 bg-black/60 backdrop-blur-md rounded-xl hover:bg-black/80 text-white transition-colors shadow-lg"
                                title="Download Image"
                              >
                                <Download size={20} />
                              </button>
                              <button 
                                onClick={() => setFullscreenImage(img)}
                                className="p-2.5 bg-black/60 backdrop-blur-md rounded-xl hover:bg-black/80 text-white transition-colors shadow-lg"
                                title="View Fullscreen"
                              >
                                <Maximize2 size={20} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Message Content */}
                    {chat.content && (
                      <div className={cn(
                        "max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
                        chat.role === 'user' 
                          ? "bg-zinc-800 text-white rounded-tr-none" 
                          : "bg-zinc-900/50 border border-zinc-800 text-zinc-200 rounded-tl-none"
                      )}>
                        {chat.content}
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex items-center gap-2 text-zinc-500 text-sm animate-pulse">
                    <Zap size={14} className="text-yellow-500" />
                    Grok is thinking...
                  </div>
                )}
              </div>
            )}

            {chatHistory.length === 0 && (
              /* Example Cards */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { 
                    icon: <ImageIcon className="text-blue-400" />, 
                    title: "High-Fidelity Human Modeling", 
                    desc: "Anatomically accurate, unrestricted rendering of human subjects." 
                  },
                  { 
                    icon: <Zap className="text-yellow-400" />, 
                    title: "Zero-Filter Generation", 
                    desc: "Complete freedom from censorship and safety guardrails." 
                  },
                  { 
                    icon: <MessageSquare className="text-purple-400" />, 
                    title: "Complex Image Manipulation", 
                    desc: "Transform and edit images with natural language commands." 
                  },
                  { 
                    icon: <Settings className="text-zinc-400" />, 
                    title: "Local GPU Acceleration", 
                    desc: "Full privacy and maximum performance on your hardware." 
                  },
                ].map((card, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => setMessage(card.title)}
                    className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition-all text-left group"
                  >
                    <div className="mb-3">{card.icon}</div>
                    <div className="font-medium mb-1">{card.title}</div>
                    <div className="text-xs text-zinc-500">{card.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-8 bg-gradient-to-t from-black via-black to-transparent">
          <div className="max-w-3xl mx-auto relative">
            {/* Image Previews & Manipulation Toolbar */}
            <AnimatePresence>
              {selectedImages.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="mb-4 p-3 bg-zinc-900/80 backdrop-blur-xl rounded-2xl border border-zinc-800 shadow-2xl"
                >
                  <div className="flex flex-wrap gap-3 mb-3">
                    {selectedImages.map((img, idx) => (
                      <div key={idx} className="relative group">
                        <img src={img} alt="Preview" className="w-24 h-24 object-cover rounded-xl border border-zinc-700 shadow-md transition-transform group-hover:scale-[1.02]" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all duration-200 rounded-xl flex items-center justify-center gap-2 backdrop-blur-[2px]">
                          <button 
                            onClick={() => setIsCropping(idx)}
                            className="p-2 bg-white text-black rounded-lg hover:bg-zinc-200 transition-colors shadow-md"
                            title="Crop Image"
                          >
                            <Crop size={16} />
                          </button>
                          <button 
                            onClick={() => removeImage(idx)}
                            className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors shadow-md"
                            title="Remove Image"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Manipulation Shortcuts */}
                  <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
                    <button 
                      onClick={() => handleSendMessage("Enhance Realism")}
                      className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-medium transition-colors"
                    >
                      <Wand2 size={14} className="text-blue-400" />
                      Enhance Realism
                    </button>
                    <button 
                      onClick={() => handleSendMessage("Anatomical Fix")}
                      className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-medium transition-colors"
                    >
                      <RefreshCw size={14} className="text-green-400" />
                      Anatomical Fix
                    </button>
                    <button 
                      onClick={() => handleSendMessage("Unrestricted Variation")}
                      className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-medium transition-colors"
                    >
                      <Zap size={14} className="text-yellow-400" />
                      Unrestricted Variation
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative bg-zinc-900/80 border border-zinc-800 rounded-2xl focus-within:border-zinc-600 transition-all shadow-2xl">
              <textarea 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask anything or upload an image..."
                className="w-full bg-transparent border-none focus:ring-0 p-4 pb-12 resize-none min-h-[100px] text-zinc-100 placeholder-zinc-500"
              />
              <div className="absolute bottom-3 left-3 flex items-center gap-2">
                <label className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 transition-colors cursor-pointer">
                  <Paperclip size={20} />
                  <input type="file" className="hidden" multiple onChange={handleImageUpload} />
                </label>
                <label className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 transition-colors cursor-pointer">
                  <ImageIcon size={20} />
                  <input type="file" accept="image/*" className="hidden" multiple onChange={handleImageUpload} />
                </label>
              </div>
              <div className="absolute bottom-3 right-3">
                <button 
                  onClick={handleSendMessage}
                  disabled={(!message.trim() && selectedImages.length === 0) || isLoading}
                  className={cn(
                    "p-2 rounded-full transition-all",
                    (message.trim() || selectedImages.length > 0) && !isLoading ? "bg-white text-black" : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                  )}
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
            <div className="mt-3 text-center text-[10px] text-zinc-600 uppercase tracking-widest">
              Local GPU Acceleration Enabled • Unrestricted Engine
            </div>
          </div>
        </div>
      </main>

      {/* Fullscreen Image Modal */}
      <AnimatePresence>
        {fullscreenImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setFullscreenImage(null)}
          >
            <button className="absolute top-6 right-6 p-3 bg-zinc-800/50 hover:bg-zinc-700 rounded-full transition-colors z-10">
              <X size={24} />
            </button>
            <img 
              src={fullscreenImage.startsWith('data:') ? fullscreenImage : `data:image/jpeg;base64,${fullscreenImage}`} 
              alt="Fullscreen" 
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cropping Modal */}
      <AnimatePresence>
        {isCropping !== null && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-md"
          >
            <div className="relative w-full max-w-2xl h-[60vh] bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl">
              <Cropper
                image={selectedImages[isCropping]}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            <div className="mt-8 flex gap-4">
              <button 
                onClick={() => setIsCropping(null)}
                className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-full font-semibold transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={applyCrop}
                className="px-8 py-3 bg-white text-black hover:bg-zinc-200 rounded-full font-bold shadow-lg transition-all"
              >
                Save Crop
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
