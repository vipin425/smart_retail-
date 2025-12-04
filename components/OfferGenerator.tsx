
import React, { useState, useMemo } from 'react';
import { Customer, OfferSuggestion, AppSettings } from '../types';
import { generateOfferSuggestions, generateGeneralOfferSuggestions } from '../services/geminiService';
import { Sparkles, Send, Copy, Gift, History, Loader2, Users, CheckCircle, Circle, MessageSquare, Search, User, ChevronDown, X, Check } from 'lucide-react';

interface Props {
  customers: Customer[];
  settings: AppSettings;
}

type TabMode = 'single' | 'bulk';

export const OfferGenerator: React.FC<Props> = ({ customers, settings }) => {
  const [activeTab, setActiveTab] = useState<TabMode>('single');
  
  // Single Mode State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [offers, setOffers] = useState<OfferSuggestion[]>([]);
  const [singleLoading, setSingleLoading] = useState(false);
  const [customMessage, setCustomMessage] = useState('');

  // Customer Search State (Combobox)
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Bulk Mode State
  const [bulkSelection, setBulkSelection] = useState<Set<string>>(new Set());
  const [bulkTopic, setBulkTopic] = useState('');
  const [bulkOptions, setBulkOptions] = useState<string[]>([]);
  const [finalBulkMessage, setFinalBulkMessage] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sentStatus, setSentStatus] = useState<Record<string, boolean>>({}); // Track sent messages

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  // Filtered Customers for Search
  const filteredCustomers = useMemo(() => {
    const term = customerSearchTerm.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(term) || 
      c.phoneNumber.includes(term)
    );
  }, [customers, customerSearchTerm]);

  // --- Single Mode Handlers ---

  const handleCustomerSelect = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerSearchTerm(c.name);
    setShowCustomerDropdown(false);
    setOffers([]);
    setCustomMessage('');
  };

  const handleGenerateSingle = async () => {
    if (!selectedCustomer) return;
    setSingleLoading(true);
    setOffers([]); 
    
    try {
        const suggestions = await generateOfferSuggestions(selectedCustomer);
        setOffers(suggestions);
    } catch (err: any) {
        setOffers([{ title: "Error", message: err.message || "Failed to generate offers.", type: "event" }]);
    } finally {
        setSingleLoading(false);
    }
  };

  const sendToWhatsApp = (phone: string, message: string) => {
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${phone}?text=${encoded}`;
    window.open(url, '_blank');
  };

  // --- Bulk Mode Handlers ---

  const toggleCustomerSelection = (id: string) => {
    const newSet = new Set(bulkSelection);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setBulkSelection(newSet);
  };

  const toggleSelectAll = () => {
    if (bulkSelection.size === customers.length) {
        setBulkSelection(new Set());
    } else {
        setBulkSelection(new Set(customers.map(c => c.id)));
    }
  };

  const handleGenerateBulk = async () => {
    if (!bulkTopic) return;
    setBulkLoading(true);
    setBulkOptions([]);

    try {
        const suggestions = await generateGeneralOfferSuggestions(bulkTopic);
        setBulkOptions(suggestions);
    } catch (err: any) {
        setBulkOptions([err.message || "Failed to generate."]);
    } finally {
        setBulkLoading(false);
    }
  };

  const markAsSent = (id: string) => {
    setSentStatus(prev => ({ ...prev, [id]: true }));
  };

  return (
    <div className="flex flex-col h-full space-y-4">
        {/* Tabs */}
        <div className="flex bg-white rounded-xl p-1 shadow-sm border border-gray-200 self-start">
            <button 
                onClick={() => setActiveTab('single')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === 'single' ? 'bg-green-100 text-green-700' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
                <Gift size={16} /> Personalized (1-on-1)
            </button>
            <button 
                onClick={() => setActiveTab('bulk')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === 'bulk' ? 'bg-purple-100 text-purple-700' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
                <Users size={16} /> Bulk Campaign
            </button>
        </div>

        {/* --- SINGLE MODE --- */}
        {activeTab === 'single' && (
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Left Col: Selection & History */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            Select Customer
                        </h2>
                        <div className="space-y-4">
                            
                            {/* Searchable Customer Input */}
                            <div className="relative">
                                {/* Backdrop to close dropdown */}
                                {showCustomerDropdown && (
                                    <div className="fixed inset-0 z-10 cursor-default" onClick={() => setShowCustomerDropdown(false)} />
                                )}

                                <div className="relative z-20">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input 
                                        type="text"
                                        value={customerSearchTerm}
                                        onChange={(e) => {
                                            setCustomerSearchTerm(e.target.value);
                                            setShowCustomerDropdown(true);
                                            if (selectedCustomerId) {
                                                setSelectedCustomerId('');
                                                setOffers([]);
                                            }
                                        }}
                                        onFocus={() => setShowCustomerDropdown(true)}
                                        placeholder="Type Name or Phone..."
                                        className={`w-full pl-10 pr-10 py-3 border rounded-xl text-base outline-none focus:ring-2 focus:ring-green-500 transition-colors ${selectedCustomerId ? 'border-green-500 bg-green-50 text-green-900 font-semibold' : 'border-gray-200 bg-white'}`}
                                    />
                                    
                                    {customerSearchTerm ? (
                                        <button 
                                            onClick={() => {
                                                setCustomerSearchTerm('');
                                                setSelectedCustomerId('');
                                                setShowCustomerDropdown(true);
                                                setOffers([]);
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                                        >
                                            <X size={16} />
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        >
                                            <ChevronDown size={16} />
                                        </button>
                                    )}

                                    {/* Dropdown List */}
                                    {showCustomerDropdown && (
                                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-y-auto mt-2 animate-in fade-in slide-in-from-top-2 duration-100 custom-scrollbar z-30">
                                            {filteredCustomers.length === 0 ? (
                                                <div className="p-4 text-sm text-gray-400 text-center">No customers found</div>
                                            ) : (
                                                filteredCustomers.map(c => (
                                                    <div 
                                                        key={c.id}
                                                        onClick={() => handleCustomerSelect(c)}
                                                        className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0 flex justify-between items-center group"
                                                    >
                                                        <div>
                                                            <p className="font-medium text-gray-800 group-hover:text-green-700">{c.name}</p>
                                                            <p className="text-xs text-gray-500">{c.phoneNumber}</p>
                                                        </div>
                                                        {selectedCustomerId === c.id && <Check size={16} className="text-green-600"/>}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {selectedCustomer && (
                                <button 
                                    onClick={handleGenerateSingle}
                                    disabled={singleLoading}
                                    className="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white py-3 rounded-xl font-semibold shadow-lg shadow-green-200 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                                >
                                    {singleLoading ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
                                    Generate AI Suggestions
                                </button>
                            )}
                        </div>
                    </div>

                    {selectedCustomer && (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                <History size={16} /> Purchase Context
                            </h3>
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                {selectedCustomer.purchases.length === 0 ? (
                                    <p className="text-sm text-gray-400 italic">No purchase history available.</p>
                                ) : (
                                    selectedCustomer.purchases.map(p => (
                                        <div key={p.id} className="text-sm border-l-2 border-gray-200 pl-3 py-1">
                                            <div className="flex justify-between text-gray-500 text-xs">
                                                <span>{p.date.split('T')[0]}</span>
                                                <span>{settings.currencySymbol}{p.totalAmount}</span>
                                            </div>
                                            <p className="text-gray-800 font-medium truncate">{p.summary}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Col: Offers */}
                <div className="space-y-4">
                    {singleLoading && (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 min-h-[300px]">
                            <Sparkles className="animate-pulse text-green-300" size={48} />
                            <p>AI is analyzing purchase history...</p>
                        </div>
                    )}

                    {!singleLoading && offers.length > 0 && (
                        <div className="space-y-4 animate-in slide-in-from-right duration-300">
                            <h3 className="text-lg font-bold text-gray-800">Suggested Personalized Offers</h3>
                            {offers.map((offer, idx) => (
                                <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 hover:border-green-400 transition-colors group">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`text-xs font-bold px-2 py-1 rounded-full uppercase tracking-wide
                                            ${offer.type === 'discount' ? 'bg-red-100 text-red-600' : 
                                            offer.type === 'event' ? 'bg-pink-100 text-pink-600' :
                                            'bg-blue-100 text-blue-600'
                                            }`}>
                                            {offer.type.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <p className="text-gray-700 mb-4 whitespace-pre-wrap">{offer.message}</p>
                                    
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => sendToWhatsApp(selectedCustomer!.phoneNumber, offer.message)}
                                            className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 transition-colors font-medium"
                                        >
                                            <Send size={16} /> Send
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setCustomMessage(offer.message);
                                            }}
                                            className="px-3 py-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                                            title="Copy to Editor"
                                        >
                                            <Copy size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {/* Manual Editor */}
                    {selectedCustomer && (
                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 mt-6">
                            <h3 className="font-bold text-gray-800 mb-2">Editor</h3>
                            <textarea 
                                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none h-24"
                                placeholder="Edit message here..."
                                value={customMessage}
                                onChange={(e) => setCustomMessage(e.target.value)}
                            />
                            <button 
                                onClick={() => sendToWhatsApp(selectedCustomer.phoneNumber, customMessage)}
                                disabled={!customMessage}
                                className="w-full mt-3 bg-gray-800 hover:bg-gray-900 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <Send size={18} /> Send Custom
                            </button>
                        </div>
                    )}
                </div>
            </div>
        )}

        {/* --- BULK MODE --- */}
        {activeTab === 'bulk' && (
            <div className="grid lg:grid-cols-12 gap-6 h-full">
                {/* Left: Customer Selection (4 Cols) */}
                <div className="lg:col-span-4 flex flex-col h-[calc(100vh-200px)]">
                    <div className="bg-white p-4 rounded-t-2xl shadow-sm border border-gray-200 flex items-center justify-between">
                        <h3 className="font-bold text-gray-800">Recipients</h3>
                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-bold">
                            {bulkSelection.size} Selected
                        </span>
                    </div>
                    <div className="bg-white border-x border-b border-gray-200 p-2 flex-1 overflow-y-auto custom-scrollbar">
                        <button 
                            onClick={toggleSelectAll}
                            className="w-full text-left px-3 py-2 text-sm text-purple-600 font-medium hover:bg-purple-50 rounded-lg mb-2"
                        >
                            {bulkSelection.size === customers.length ? "Deselect All" : "Select All"}
                        </button>
                        
                        {customers.map(c => (
                            <div 
                                key={c.id} 
                                onClick={() => toggleCustomerSelection(c.id)}
                                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors mb-1 ${
                                    bulkSelection.has(c.id) ? 'bg-purple-50 border border-purple-100' : 'hover:bg-gray-50 border border-transparent'
                                }`}
                            >
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                    bulkSelection.has(c.id) ? 'bg-purple-600 border-purple-600 text-white' : 'border-gray-300'
                                }`}>
                                    {bulkSelection.has(c.id) && <CheckCircle size={12} />}
                                </div>
                                <div className="overflow-hidden">
                                    <p className="font-medium text-gray-800 truncate">{c.name}</p>
                                    <p className="text-xs text-gray-500">{c.phoneNumber}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Middle: Message Creator (4 Cols) */}
                <div className="lg:col-span-4 flex flex-col space-y-4">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-purple-800">
                            <MessageSquare size={20} /> Create Campaign
                        </h2>
                        
                        <label className="block text-sm font-medium text-gray-700 mb-2">Campaign Topic</label>
                        <div className="flex gap-2 mb-4">
                            <input 
                                value={bulkTopic}
                                onChange={(e) => setBulkTopic(e.target.value)}
                                placeholder="e.g. Black Friday Sale, New Winter Collection..."
                                className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            />
                            <button 
                                onClick={handleGenerateBulk}
                                disabled={bulkLoading || !bulkTopic}
                                className="bg-purple-600 text-white p-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
                            >
                                {bulkLoading ? <Loader2 className="animate-spin" /> : <Sparkles />}
                            </button>
                        </div>

                        {/* AI Suggestions */}
                        {bulkOptions.length > 0 && (
                            <div className="mb-4 space-y-2">
                                <p className="text-xs font-bold text-gray-500 uppercase">AI Suggestions (Click to use)</p>
                                {bulkOptions.map((opt, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => setFinalBulkMessage(opt)}
                                        className="w-full text-left text-sm p-3 bg-purple-50 hover:bg-purple-100 text-purple-900 rounded-lg border border-purple-100 transition-colors"
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        )}

                        <label className="block text-sm font-medium text-gray-700 mb-2">Final Message</label>
                        <textarea 
                            value={finalBulkMessage}
                            onChange={(e) => setFinalBulkMessage(e.target.value)}
                            className="w-full h-32 p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                            placeholder="Select an AI suggestion or type here..."
                        />
                    </div>
                </div>

                {/* Right: Sender Action (4 Cols) */}
                <div className="lg:col-span-4 flex flex-col h-[calc(100vh-200px)]">
                    <div className="bg-white p-4 rounded-t-2xl shadow-sm border border-gray-200">
                        <h3 className="font-bold text-gray-800">Send Queue</h3>
                        <p className="text-xs text-gray-500">Click send for each customer</p>
                    </div>
                    <div className="bg-gray-50 border-x border-b border-gray-200 p-2 flex-1 overflow-y-auto custom-scrollbar space-y-2">
                        {bulkSelection.size === 0 ? (
                            <div className="text-center text-gray-400 py-10">
                                Select customers to start sending.
                            </div>
                        ) : (
                            customers.filter(c => bulkSelection.has(c.id)).map(c => {
                                const isSent = sentStatus[c.id];
                                return (
                                    <div key={c.id} className="bg-white p-3 rounded-xl border border-gray-100 flex items-center justify-between shadow-sm">
                                        <div>
                                            <p className="font-medium text-gray-800 text-sm">{c.name}</p>
                                            <p className="text-xs text-gray-500">{c.phoneNumber}</p>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                if (!finalBulkMessage) {
                                                    alert("Please create a message first.");
                                                    return;
                                                }
                                                sendToWhatsApp(c.phoneNumber, finalBulkMessage);
                                                markAsSent(c.id);
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                                                isSent 
                                                ? 'bg-gray-100 text-gray-500 cursor-default' 
                                                : 'bg-green-500 text-white hover:bg-green-600 shadow-md shadow-green-200'
                                            }`}
                                        >
                                            {isSent ? (
                                                <>Sent <CheckCircle size={12} /></>
                                            ) : (
                                                <>Send <Send size={12} /></>
                                            )}
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};
