

import React, { useState, useRef } from 'react';
import { Customer, Purchase, AppSettings } from '../types';
import { Plus, Trash2, Phone, Calendar, ShoppingBag, Search, X, Edit, StickyNote, ArrowUpDown, Award, CreditCard, Send, Minus, ChevronRight, FileText, Upload, FileSpreadsheet } from 'lucide-react';
import * as StorageService from '../services/storageService';
import { LoyaltyCardModal } from './LoyaltyCardModal';

interface Props {
  customers: Customer[];
  onUpdate: () => void;
  settings: AppSettings;
}

type SortOption = 'newest' | 'name' | 'purchases' | 'points';

export const CustomerManager: React.FC<Props> = ({ customers, onUpdate, settings }) => {
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [isLoyaltyModalOpen, setIsLoyaltyModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  
  // Ledger / Details View
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  
  // Customer Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cBday, setCBday] = useState('');
  const [cAnniv, setCAnniv] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [cPoints, setCPoints] = useState<number>(0);

  // Purchase Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedCustomerForCard, setSelectedCustomerForCard] = useState<Customer | null>(null);
  const [pDate, setPDate] = useState('');
  const [pAmount, setPAmount] = useState('');
  const [pSummary, setPSummary] = useState('');

  // Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvContent, setCsvContent] = useState('');

  // Reset forms when modals close
  const resetCustomerForm = () => {
    setEditingId(null);
    setCName('');
    setCPhone('');
    setCBday('');
    setCAnniv('');
    setCNotes('');
    setCPoints(0);
  };

  const resetPurchaseForm = () => {
    setSelectedCustomerId(null);
    setPDate(new Date().toISOString().split('T')[0]);
    setPAmount('');
    setPSummary('');
  };

  // Open Edit Modal
  const handleEditClick = (customer: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(customer.id);
    setCName(customer.name);
    setCPhone(customer.phoneNumber);
    setCBday(customer.birthday || '');
    setCAnniv(customer.anniversary || '');
    setCNotes(customer.notes || '');
    setCPoints(customer.loyaltyPoints || 0);
    setIsCustomerModalOpen(true);
  };

  // Open Purchase Modal
  const handleAddPurchaseClick = (customerId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedCustomerId(customerId);
    setPDate(new Date().toISOString().split('T')[0]);
    setIsPurchaseModalOpen(true);
  };

  // Open Loyalty Card Modal
  const handleOpenLoyaltyCard = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedCustomerForCard(customer);
    setIsLoyaltyModalOpen(true);
  };

  // Save Customer (Add or Update)
  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName || !cPhone) return;

    if (editingId) {
        // Update existing
        const updatedCustomer: Customer = {
            id: editingId,
            name: cName,
            phoneNumber: cPhone,
            birthday: cBday,
            anniversary: cAnniv,
            notes: cNotes,
            loyaltyPoints: cPoints,
            purchases: customers.find(c => c.id === editingId)?.purchases || []
        };
        StorageService.updateCustomer(updatedCustomer);
        // If we are currently viewing this customer in ledger, update the view state too
        if (viewingCustomer?.id === editingId) {
            setViewingCustomer(updatedCustomer);
        }
    } else {
        // Create new
        const newCustomer: Customer = {
            id: crypto.randomUUID(),
            name: cName,
            phoneNumber: cPhone,
            birthday: cBday,
            anniversary: cAnniv,
            notes: cNotes,
            loyaltyPoints: cPoints,
            purchases: []
        };
        StorageService.addCustomer(newCustomer);
    }

    onUpdate();
    setIsCustomerModalOpen(false);
    resetCustomerForm();
  };

  // Save Manual Purchase
  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || !pAmount || !pSummary) return;

    const newPurchase: Purchase = {
        id: crypto.randomUUID(),
        date: new Date(pDate).toISOString(),
        totalAmount: parseFloat(pAmount),
        summary: pSummary,
        items: [] // Manual entry
    };

    StorageService.addPurchaseToCustomer(selectedCustomerId, newPurchase);
    onUpdate();
    
    // Update view state if open
    if (viewingCustomer?.id === selectedCustomerId) {
        const updated = StorageService.getCustomers().find(c => c.id === selectedCustomerId);
        if (updated) setViewingCustomer(updated);
    }

    setIsPurchaseModalOpen(false);
    resetPurchaseForm();
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this customer?')) {
      StorageService.deleteCustomer(id);
      if (viewingCustomer?.id === id) setViewingCustomer(null);
      onUpdate();
    }
  };

  const adjustPoints = (id: string, currentPoints: number, amount: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newPoints = Math.max(0, (currentPoints || 0) + amount);
    StorageService.updateLoyaltyPoints(id, newPoints);
    onUpdate();
    if (viewingCustomer?.id === id) {
        const updated = StorageService.getCustomers().find(c => c.id === id);
        if (updated) setViewingCustomer(updated);
    }
  };

  const sendPointsUpdate = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const message = `Hello ${customer.name}! 🌟 Your updated loyalty points balance at ${settings.shopName} is: ${customer.loyaltyPoints || 0}. Thank you for shopping with us!`;
    const url = `https://wa.me/${customer.phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // --- Bulk Import Logic ---
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
        const text = evt.target?.result as string;
        setCsvContent(text);
    };
    reader.readAsText(file);
  };

  const processCsvImport = () => {
    if (!csvContent) return;
    
    const lines = csvContent.split('\n');
    const newCustomers: Customer[] = [];
    
    // Simple CSV parser: Name, Phone, Birthday, Anniversary, Notes
    // Skip header row if "Name" is first
    let startIdx = 0;
    if (lines[0].toLowerCase().includes('name')) startIdx = 1;

    for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const cols = line.split(',').map(c => c.trim());
        if (cols.length < 2) continue; // Minimum Name, Phone

        newCustomers.push({
            id: crypto.randomUUID(),
            name: cols[0],
            phoneNumber: cols[1], // User must ensure this is formatted cleanly for now
            birthday: cols[2] || undefined,
            anniversary: cols[3] || undefined,
            notes: cols[4] || undefined,
            loyaltyPoints: 0,
            purchases: []
        });
    }

    StorageService.addCustomersBulk(newCustomers);
    onUpdate();
    setIsImportModalOpen(false);
    setCsvContent('');
    alert(`Imported ${newCustomers.length} customers successfully.`);
  };

  // Filtering and Sorting
  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phoneNumber.includes(searchTerm)
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'purchases') return b.purchases.length - a.purchases.length;
    if (sortBy === 'points') return (b.loyaltyPoints || 0) - (a.loyaltyPoints || 0);
    // newest
    return -1; 
  });

  // If a customer is selected for viewing (Ledger Mode)
  if (viewingCustomer) {
      return (
          <div className="space-y-6">
              <button 
                onClick={() => setViewingCustomer(null)}
                className="text-gray-500 hover:text-gray-800 flex items-center gap-1 font-medium"
              >
                  <ChevronRight size={16} className="rotate-180" /> Back to Customers
              </button>
              
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-6 border-b border-gray-100 flex justify-between items-start">
                      <div>
                          <h2 className="text-2xl font-bold text-gray-800">{viewingCustomer.name}</h2>
                          <p className="text-gray-500 flex items-center gap-2 mt-1"><Phone size={14}/> {viewingCustomer.phoneNumber}</p>
                          <div className="flex gap-4 mt-3 text-sm">
                              {viewingCustomer.birthday && <span className="text-pink-600 flex items-center gap-1"><Calendar size={14}/> {viewingCustomer.birthday}</span>}
                              <span className="text-amber-600 font-bold flex items-center gap-1"><Award size={14}/> {viewingCustomer.loyaltyPoints} Points</span>
                          </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                            onClick={(e) => handleEditClick(viewingCustomer, e)}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm transition-colors"
                        >
                            <Edit size={16} /> Edit
                        </button>
                        <button 
                            onClick={() => handleAddPurchaseClick(viewingCustomer.id)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 text-sm transition-colors shadow-lg shadow-blue-200"
                        >
                            <Plus size={16} /> Add Transaction
                        </button>
                      </div>
                  </div>

                  <div className="p-6 bg-gray-50">
                      <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><FileText size={18}/> Customer Ledger</h3>
                      
                      {viewingCustomer.purchases.length === 0 ? (
                          <div className="text-center py-10 text-gray-400 bg-white rounded-xl border border-gray-200">
                              No transaction history found.
                          </div>
                      ) : (
                          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                              <table className="w-full text-left">
                                  <thead>
                                      <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                                          <th className="p-4">Date</th>
                                          <th className="p-4">Summary / Items</th>
                                          <th className="p-4 text-right">Amount</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100">
                                      {/* Reverse chronological order */}
                                      {[...viewingCustomer.purchases].reverse().map(p => (
                                          <tr key={p.id} className="hover:bg-gray-50">
                                              <td className="p-4 text-sm text-gray-600 font-mono">
                                                  {new Date(p.date).toLocaleDateString()}
                                                  <div className="text-xs text-gray-400">{new Date(p.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                              </td>
                                              <td className="p-4">
                                                  <div className="font-medium text-gray-800">{p.summary}</div>
                                                  {p.items && p.items.length > 0 && (
                                                      <div className="text-xs text-gray-500 mt-1">
                                                          {p.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                                      </div>
                                                  )}
                                              </td>
                                              <td className="p-4 text-right font-bold text-gray-800">
                                                  {settings.currencySymbol}{p.totalAmount.toFixed(2)}
                                              </td>
                                          </tr>
                                      ))}
                                  </tbody>
                                  <tfoot className="bg-gray-50">
                                      <tr>
                                          <td colSpan={2} className="p-4 text-right font-bold text-gray-600">Total Spent:</td>
                                          <td className="p-4 text-right font-bold text-gray-900 text-lg">
                                              {settings.currencySymbol}
                                              {viewingCustomer.purchases.reduce((sum, p) => sum + p.totalAmount, 0).toFixed(2)}
                                          </td>
                                      </tr>
                                  </tfoot>
                              </table>
                          </div>
                      )}
                  </div>
              </div>
              
              {/* Modals Reuse */}
              {isCustomerModalOpen && (
                <CustomerModal 
                    isOpen={isCustomerModalOpen} 
                    onClose={() => setIsCustomerModalOpen(false)} 
                    onSubmit={handleSaveCustomer}
                    isEditing={!!editingId}
                    formState={{cName, setCName, cPhone, setCPhone, cBday, setCBday, cAnniv, setCAnniv, cNotes, setCNotes, cPoints, setCPoints}}
                />
              )}
              {isPurchaseModalOpen && (
                 <PurchaseModal 
                    isOpen={isPurchaseModalOpen}
                    onClose={() => setIsPurchaseModalOpen(false)}
                    onSubmit={handleSavePurchase}
                    settings={settings}
                    formState={{pDate, setPDate, pAmount, setPAmount, pSummary, setPSummary}}
                 />
              )}
          </div>
      );
  }

  // --- Main List View ---

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Customers</h2>
        <div className="flex gap-2 w-full sm:w-auto">
            <button 
                onClick={() => setIsImportModalOpen(true)}
                className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg flex items-center gap-2 transition-all flex-1 sm:flex-none justify-center"
            >
                <Upload size={18} />
                <span>Import</span>
            </button>
            <button 
            onClick={() => { resetCustomerForm(); setIsCustomerModalOpen(true); }}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg shadow-green-600/20 transition-all flex-1 sm:flex-none justify-center"
            >
            <Plus size={20} />
            <span>Add Customer</span>
            </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
            type="text" 
            placeholder="Search by name or phone..." 
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        
        <div className="relative min-w-[200px]">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 appearance-none bg-white"
            >
                <option value="newest">Sort: Recently Added</option>
                <option value="name">Sort: Name (A-Z)</option>
                <option value="purchases">Sort: Most Purchases</option>
                <option value="points">Sort: Most Points</option>
            </select>
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-400">
            No customers found matching your criteria.
          </div>
        ) : (
          sorted.map(customer => (
            <div 
                key={customer.id} 
                className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative group cursor-pointer"
                onClick={() => setViewingCustomer(customer)}
            >
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-100 to-green-200 text-green-700 flex items-center justify-center font-bold text-lg">
                        {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                        <h3 className="font-semibold text-gray-800">{customer.name}</h3>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Phone size={12} />
                            {customer.phoneNumber}
                        </div>
                        </div>
                    </div>
                    {/* Actions */}
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={(e) => handleEditClick(customer, e)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Details"
                        >
                            <Edit size={16} />
                        </button>
                        <button 
                            onClick={(e) => handleDelete(customer.id, e)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>

                <div className="space-y-3 text-sm text-gray-600">
                    {/* Loyalty Points Section */}
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-xl border border-gray-200" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-2">
                             <div className="flex items-center gap-2 text-amber-600 font-bold">
                                <Award size={16} />
                                <span>{customer.loyaltyPoints || 0} Points</span>
                             </div>
                             <div className="flex gap-1">
                                <button 
                                    onClick={(e) => handleOpenLoyaltyCard(customer, e)}
                                    className="p-1.5 bg-white text-gray-600 rounded-lg hover:text-amber-600 hover:shadow-sm border border-gray-200 transition-all"
                                    title="View Loyalty Card"
                                >
                                    <CreditCard size={14} />
                                </button>
                                <button 
                                    onClick={(e) => sendPointsUpdate(customer, e)}
                                    className="p-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 hover:shadow-sm border border-green-600 transition-all"
                                    title="Send Points Update via WhatsApp"
                                >
                                    <Send size={14} />
                                </button>
                             </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                             <button 
                                onClick={(e) => adjustPoints(customer.id, customer.loyaltyPoints || 0, -10, e)}
                                className="flex-1 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg py-1 flex items-center justify-center text-xs font-medium text-gray-600"
                             >
                                <Minus size={12} className="mr-1"/> 10
                             </button>
                             <button 
                                onClick={(e) => adjustPoints(customer.id, customer.loyaltyPoints || 0, 1, e)}
                                className="w-8 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg py-1 flex items-center justify-center text-xs font-medium text-gray-600"
                             >
                                +1
                             </button>
                             <button 
                                onClick={(e) => adjustPoints(customer.id, customer.loyaltyPoints || 0, 10, e)}
                                className="flex-1 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg py-1 flex items-center justify-center text-xs font-medium text-gray-600"
                             >
                                <Plus size={12} className="mr-1"/> 10
                             </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2">
                            <ShoppingBag size={14} className="text-blue-500"/>
                            <span>Purchases</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-semibold">{customer.purchases.length}</span>
                        </div>
                    </div>

                    {(customer.birthday || customer.anniversary) && (
                    <div className="flex items-center gap-2 p-2">
                        <Calendar size={14} className="text-pink-500"/>
                        <span className="truncate">
                        {customer.birthday && `🎂 ${customer.birthday} `}
                        {customer.anniversary && `💍 ${customer.anniversary}`}
                        </span>
                    </div>
                    )}
                </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Customer Modal (Reused) */}
      {isCustomerModalOpen && (
        <CustomerModal 
            isOpen={isCustomerModalOpen} 
            onClose={() => setIsCustomerModalOpen(false)} 
            onSubmit={handleSaveCustomer}
            isEditing={!!editingId}
            formState={{cName, setCName, cPhone, setCPhone, cBday, setCBday, cAnniv, setCAnniv, cNotes, setCNotes, cPoints, setCPoints}}
        />
      )}

      {/* Manual Purchase Modal (Reused) */}
      {isPurchaseModalOpen && (
         <PurchaseModal 
            isOpen={isPurchaseModalOpen}
            onClose={() => setIsPurchaseModalOpen(false)}
            onSubmit={handleSavePurchase}
            settings={settings}
            formState={{pDate, setPDate, pAmount, setPAmount, pSummary, setPSummary}}
         />
      )}

      {/* Loyalty Card Modal */}
      {isLoyaltyModalOpen && selectedCustomerForCard && (
        <LoyaltyCardModal 
            customer={selectedCustomerForCard} 
            onClose={() => setIsLoyaltyModalOpen(false)} 
        />
      )}

      {/* Bulk Import Modal */}
      {isImportModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in duration-200">
                <button 
                onClick={() => setIsImportModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                <X size={24} />
                </button>
                <h3 className="text-xl font-bold mb-2">Bulk Import Customers</h3>
                <p className="text-sm text-gray-500 mb-4">
                    Upload a CSV file or paste CSV content below.<br/>
                    Format: <code className="bg-gray-100 px-1 rounded">Name, Phone, Bday(MM-DD), Anniv(MM-DD), Notes</code>
                </p>

                <div className="mb-4">
                     <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50 rounded-xl p-6 text-center cursor-pointer transition-colors"
                    >
                        <FileSpreadsheet className="mx-auto text-blue-500 mb-2" size={32} />
                        <span className="text-gray-600 text-sm font-medium">Click to upload .csv file</span>
                        <input type="file" ref={fileInputRef} accept=".csv" onChange={handleCsvUpload} className="hidden" />
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Or Paste CSV Content</label>
                    <textarea 
                        value={csvContent}
                        onChange={(e) => setCsvContent(e.target.value)}
                        className="w-full h-32 p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-xs font-mono"
                        placeholder="John Doe, 1234567890, 01-20, , Likes Blue"
                    />
                </div>

                <div className="flex gap-2">
                    <button 
                        onClick={() => { setCsvContent(''); setIsImportModalOpen(false); }}
                        className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={processCsvImport}
                        disabled={!csvContent}
                        className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                        Process Import
                    </button>
                </div>
            </div>
          </div>
      )}
    </div>
  );
};

// Sub-components for Modals to reduce code duplication
const CustomerModal = ({ isOpen, onClose, onSubmit, isEditing, formState }: any) => {
    if(!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
            <h3 className="text-xl font-bold mb-4">{isEditing ? 'Edit Customer' : 'Add New Customer'}</h3>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input required value={formState.cName} onChange={e => formState.setCName(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number *</label>
                <input required value={formState.cPhone} type="tel" onChange={e => formState.setCPhone(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="1234567890 (No +)" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Birthday</label>
                  <input value={formState.cBday} onChange={e => formState.setCBday(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="MM-DD" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Anniversary</label>
                  <input value={formState.cAnniv} onChange={e => formState.setCAnniv(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="MM-DD" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loyalty Points</label>
                <input type="number" value={formState.cPoints} onChange={e => formState.setCPoints(parseInt(e.target.value) || 0)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea 
                    value={formState.cNotes} 
                    onChange={e => formState.setCNotes(e.target.value)} 
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none h-20 resize-none" 
                    placeholder="Preferences, sizes, dislikes..." 
                />
              </div>

              <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors mt-2">
                {isEditing ? 'Update Customer' : 'Save Customer'}
              </button>
            </form>
          </div>
        </div>
    )
}

const PurchaseModal = ({ isOpen, onClose, onSubmit, settings, formState }: any) => {
    if(!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 relative animate-in fade-in zoom-in duration-200">
                <button 
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                <X size={24} />
                </button>
                
                <h3 className="text-xl font-bold mb-4">Add Manual Transaction</h3>
                
                <form onSubmit={onSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <input type="date" required value={formState.pDate} onChange={e => formState.setPDate(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
                        <input required value={formState.pSummary} onChange={e => formState.setPSummary(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Jeans and T-Shirt" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                                {settings.currencySymbol}
                            </span>
                            <input type="number" step="0.01" required value={formState.pAmount} onChange={e => formState.setPAmount(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="0.00" />
                        </div>
                    </div>

                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors mt-2">
                        Add Record
                    </button>
                </form>
            </div>
        </div>
    )
}