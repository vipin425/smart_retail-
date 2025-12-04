
import React, { useState, useRef } from 'react';
import { Customer, Purchase, AppSettings } from '../types';
import { analyzeBillImage } from '../services/geminiService';
import * as StorageService from '../services/storageService';
import { Upload, Camera, Check, Loader2, AlertCircle } from 'lucide-react';

interface Props {
  customers: Customer[];
  onUpdate: () => void;
  settings: AppSettings;
}

export const BillScanner: React.FC<Props> = ({ customers, onUpdate, settings }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setAnalysisResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;
    
    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await analyzeBillImage(selectedImage);
      setAnalysisResult(result);
    } catch (err: any) {
      setError(err.message || "Failed to analyze bill. Please try again or enter manually.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!selectedCustomerId || !analysisResult) return;

    const purchase: Purchase = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      items: analysisResult.items || [],
      totalAmount: analysisResult.total || 0,
      summary: analysisResult.summary || "Manual Entry",
    };

    StorageService.addPurchaseToCustomer(selectedCustomerId, purchase);
    onUpdate();
    
    // Reset
    setSelectedImage(null);
    setAnalysisResult(null);
    alert("Purchase saved successfully!");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Scan Bill & Add Purchase</h2>
      
      {/* 1. Select Customer */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <label className="block text-sm font-medium text-gray-700 mb-2">Assign to Customer</label>
        <select 
          value={selectedCustomerId}
          onChange={(e) => setSelectedCustomerId(e.target.value)}
          className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
        >
          <option value="">Select a customer...</option>
          {customers.map(c => (
            <option key={c.id} value={c.id}>{c.name} ({c.phoneNumber})</option>
          ))}
        </select>
      </div>

      {/* 2. Upload Image */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                selectedImage ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-green-400 hover:bg-gray-50'
            }`}
        >
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
            />
            {selectedImage ? (
                <img src={selectedImage} alt="Preview" className="max-h-64 object-contain rounded-lg shadow-sm" />
            ) : (
                <>
                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-3">
                        <Camera size={32} />
                    </div>
                    <p className="text-gray-600 font-medium">Click to upload bill image</p>
                    <p className="text-xs text-gray-400 mt-1">Supports PNG, JPG</p>
                </>
            )}
        </div>

        {selectedImage && !analysisResult && (
             <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
                {isAnalyzing ? (
                    <>
                        <Loader2 className="animate-spin" /> Analyzing Bill...
                    </>
                ) : (
                    <>
                        <Upload size={20} /> Analyze with AI
                    </>
                )}
            </button>
        )}

        {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 text-sm">
                <AlertCircle size={16} />
                {error}
            </div>
        )}
      </div>

      {/* 3. Review & Save */}
      {analysisResult && (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-green-200 animate-in slide-in-from-bottom-4 duration-300">
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-green-800">
                <Check size={20} className="text-green-600"/> Analysis Complete
            </h3>
            
            <div className="bg-gray-50 p-4 rounded-xl mb-4 space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-gray-500">Summary</span>
                    <span className="font-medium text-gray-900">{analysisResult.summary}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Items Found</span>
                    <span className="font-medium text-gray-900">{analysisResult.items?.length || 0}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2 mt-2">
                    <span className="text-gray-800">Total</span>
                    <span className="text-green-600">{settings.currencySymbol}{analysisResult.total}</span>
                </div>
            </div>

            <button 
                onClick={handleSave}
                disabled={!selectedCustomerId}
                className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {selectedCustomerId ? "Save to Customer Record" : "Select a Customer to Save"}
            </button>
        </div>
      )}
    </div>
  );
};
