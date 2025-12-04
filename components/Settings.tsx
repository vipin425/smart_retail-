
import React, { useState, useRef } from 'react';
import { AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Save, Store, Banknote, Database, Download, Upload, AlertCircle, Key } from 'lucide-react';

interface Props {
  settings: AppSettings;
  onUpdate: () => void;
}

export const Settings: React.FC<Props> = ({ settings, onUpdate }) => {
  const [shopName, setShopName] = useState(settings.shopName);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newSettings: AppSettings = {
      shopName,
      currencySymbol,
      apiKey
    };
    StorageService.saveSettings(newSettings);
    onUpdate();
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleBackup = () => {
    const data = StorageService.getFullBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart_retail_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm("Warning: Restoring will OVERWRITE all current data. Are you sure?")) {
        return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
        try {
            const data = JSON.parse(evt.target?.result as string);
            const success = StorageService.restoreBackup(data);
            if (success) {
                alert("Data restored successfully! The app will reload.");
                window.location.reload();
            } else {
                alert("Failed to restore data. Invalid file format.");
            }
        } catch (err) {
            alert("Error parsing backup file.");
        }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">App Settings</h2>

      <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
        
        {/* Shop Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
            <Store size={18} /> Shop Name
          </label>
          <input 
            type="text" 
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
            placeholder="e.g. My Smart Store"
          />
        </div>

        {/* Currency Symbol */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
            <Banknote size={18} /> Currency Symbol
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {['₹', '$', '€', '£'].map(sym => (
              <button
                key={sym}
                type="button"
                onClick={() => setCurrencySymbol(sym)}
                className={`p-2 rounded-lg border text-sm font-bold ${
                  currencySymbol === sym 
                    ? 'bg-green-50 border-green-500 text-green-700' 
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
          <input 
            type="text" 
            value={currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
            placeholder="Custom symbol (e.g. Rs)"
          />
          <p className="text-xs text-gray-500 mt-2">
            This symbol will be used for all price displays in the app.
          </p>
        </div>

        {/* API Key */}
        <div className="pt-4 border-t border-gray-100">
             <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Key size={18} className="text-purple-600"/> Gemini API Key
             </label>
             <div className="bg-purple-50 p-3 rounded-lg text-xs text-purple-800 mb-2">
                Required for AI features (Bill Scanning, Offer Generation).<br/>
                Get your key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold">Google AI Studio</a>.
             </div>
             <input 
                type="password" 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none font-mono text-sm"
                placeholder="Paste your API key here..."
            />
        </div>

        <button 
          type="submit" 
          className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold hover:bg-black transition-colors flex items-center justify-center gap-2"
        >
          <Save size={20} /> Save Settings
        </button>

        {showSuccess && (
          <div className="bg-green-100 text-green-800 p-3 rounded-xl text-center font-medium animate-in fade-in slide-in-from-top-2">
            Settings saved successfully!
          </div>
        )}
      </form>

      {/* Data Backup Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Database size={20} className="text-blue-600"/> Data Backup
        </h3>
        <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
            <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-blue-800">
                Since this app runs locally on your computer, all data is stored in your browser. 
                Please backup regularly to avoid data loss if you clear your browser cache.
            </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
            <button 
                onClick={handleBackup}
                className="flex-1 bg-white border border-gray-200 hover:border-blue-500 hover:text-blue-600 text-gray-700 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
            >
                <Download size={18} /> Download Backup
            </button>
            
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 bg-white border border-gray-200 hover:border-purple-500 hover:text-purple-600 text-gray-700 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
            >
                <Upload size={18} /> Restore Data
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".json" 
                onChange={handleRestore}
            />
        </div>
      </div>
    </div>
  );
};
