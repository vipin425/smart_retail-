

import React, { useState, useRef } from 'react';
import { Product, AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, X, Filter, Upload, FileSpreadsheet, Layers, RefreshCcw, CheckSquare, Square, ScanLine } from 'lucide-react';

interface Props {
  products: Product[];
  onUpdate: () => void;
  settings: AppSettings;
}

export const Inventory: React.FC<Props> = ({ products, onUpdate, settings }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockAdjModalOpen, setIsStockAdjModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'low_stock'>('all');
  
  // Selection for Batch Ops
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form State - Product
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pStock, setPStock] = useState('');
  const [pCategory, setPCategory] = useState('');
  const [pLowThreshold, setPLowThreshold] = useState('5');

  // Form State - Stock Adjustment
  const [adjProductId, setAdjProductId] = useState<string | null>(null);
  const [adjQty, setAdjQty] = useState('');
  const [adjType, setAdjType] = useState<'add' | 'remove'>('add');
  const [adjReason, setAdjReason] = useState('restock');
  const [adjNote, setAdjNote] = useState('');

  // CSV Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvContent, setCsvContent] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setPName('');
    setPSku('');
    setPBarcode('');
    setPPrice('');
    setPStock('');
    setPCategory('');
    setPLowThreshold('5');
  };

  // --- Handlers ---

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setPName(product.name);
    setPSku(product.sku);
    setPBarcode(product.barcode || '');
    setPPrice(product.price.toString());
    setPStock(product.stock.toString());
    setPCategory(product.category);
    setPLowThreshold(product.lowStockThreshold?.toString() || '5');
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this product?')) {
      StorageService.deleteProduct(id);
      onUpdate();
      // Remove from selection if present
      if (selectedIds.has(id)) {
        const newSet = new Set(selectedIds);
        newSet.delete(id);
        setSelectedIds(newSet);
      }
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName || !pPrice) return;

    const productData = {
      name: pName,
      sku: pSku || `SKU-${Date.now()}`,
      barcode: pBarcode,
      price: parseFloat(pPrice),
      stock: parseInt(pStock) || 0,
      category: pCategory || 'General',
      lowStockThreshold: parseInt(pLowThreshold) || 5,
    };

    if (editingId) {
      StorageService.updateProduct({ ...productData, id: editingId });
    } else {
      StorageService.addProduct({ ...productData, id: crypto.randomUUID() });
    }

    onUpdate();
    setIsModalOpen(false);
    resetForm();
  };

  const openStockAdjustment = (product: Product) => {
    setAdjProductId(product.id);
    setAdjQty('');
    setAdjReason('restock');
    setAdjNote('');
    setIsStockAdjModalOpen(true);
  };

  const handleStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId || !adjQty) return;
    
    const qty = parseInt(adjQty);
    const finalQty = adjType === 'add' ? qty : -qty;
    
    StorageService.updateStock(adjProductId, finalQty, adjReason as any, adjNote);
    onUpdate();
    setIsStockAdjModalOpen(false);
  };

  // --- Bulk / CSV Handlers ---

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
        setSelectedIds(new Set());
    } else {
        setSelectedIds(new Set(filtered.map(p => p.id)));
    }
  };

  const handleBatchDelete = () => {
      if (confirm(`Delete ${selectedIds.size} products?`)) {
          selectedIds.forEach(id => StorageService.deleteProduct(id));
          setSelectedIds(new Set());
          onUpdate();
      }
  };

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
    const newProducts: Product[] = [];
    
    // Simple CSV parser: Name, Price, Stock, Category, SKU, Barcode
    // Skip header row if "Name" is first
    let startIdx = 0;
    if (lines[0].toLowerCase().includes('name')) startIdx = 1;

    for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const cols = line.split(',').map(c => c.trim());
        if (cols.length < 3) continue; // Minimum Name, Price, Stock

        newProducts.push({
            id: crypto.randomUUID(),
            name: cols[0],
            price: parseFloat(cols[1]) || 0,
            stock: parseInt(cols[2]) || 0,
            category: cols[3] || 'General',
            sku: cols[4] || `SKU-${Date.now()}-${i}`,
            barcode: cols[5] || '', // 6th column is barcode
            lowStockThreshold: 5
        });
    }

    StorageService.addProductsBulk(newProducts);
    onUpdate();
    setIsImportModalOpen(false);
    setCsvContent('');
    alert(`Imported ${newProducts.length} products successfully.`);
  };

  // --- Filtering ---

  const filtered = products.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(term) || 
                          p.sku.toLowerCase().includes(term) ||
                          (p.barcode && p.barcode.toLowerCase().includes(term)) ||
                          p.category.toLowerCase().includes(term);
    
    if (filterType === 'low_stock') {
        return matchesSearch && p.stock <= (p.lowStockThreshold || 5);
    }
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Inventory Management</h2>
            <p className="text-sm text-gray-500">Manage stock, prices, barcodes, and bulk updates.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
            <button 
                onClick={() => setIsImportModalOpen(true)}
                className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg flex items-center gap-2 transition-all flex-1 sm:flex-none justify-center"
            >
            <Upload size={18} />
            <span>Import</span>
            </button>
            <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="bg-gray-900 hover:bg-black text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg transition-all flex-1 sm:flex-none justify-center"
            >
            <Plus size={18} />
            <span>Add Product</span>
            </button>
        </div>
      </div>

      {/* Batch Actions Bar */}
      {selectedIds.size > 0 && (
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl flex items-center justify-between animate-in slide-in-from-top-2">
              <span className="text-blue-800 font-medium px-2">{selectedIds.size} items selected</span>
              <div className="flex gap-2">
                  <button 
                    onClick={handleBatchDelete}
                    className="text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors"
                  >
                      <Trash2 size={16} /> Delete Selected
                  </button>
                  <button 
                    onClick={() => setSelectedIds(new Set())}
                    className="text-gray-600 hover:bg-gray-200 px-3 py-1.5 rounded-lg text-sm transition-colors"
                  >
                      Cancel
                  </button>
              </div>
          </div>
      )}

      {/* Controls & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
          <div className="bg-white p-3 rounded-xl border border-gray-200 flex gap-2 flex-1 shadow-sm">
            <Search className="text-gray-400" size={20} />
            <input 
            type="text" 
            placeholder="Search items by name, SKU, Barcode, or category..." 
            className="flex-1 outline-none"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            />
        </div>
        
        <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm shrink-0">
            <button 
                onClick={() => setFilterType('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filterType === 'all' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
                All Items
            </button>
            <button 
                onClick={() => setFilterType('low_stock')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${filterType === 'low_stock' ? 'bg-red-50 text-red-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
                <AlertTriangle size={14} /> Low Stock
            </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-sm font-semibold text-gray-500 uppercase tracking-wider">
                <th className="p-4 w-10">
                    <button onClick={toggleSelectAll} className="text-gray-400 hover:text-gray-600">
                        {selectedIds.size === filtered.length && filtered.length > 0 ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                </th>
                <th className="p-4">Product Info</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock Level</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-gray-400">
                    <Package size={48} className="mx-auto mb-3 opacity-20" />
                    No products found matching your search.
                  </td>
                </tr>
              ) : (
                filtered.map(product => {
                  const isLow = product.stock <= (product.lowStockThreshold || 5);
                  return (
                    <tr key={product.id} className={`hover:bg-gray-50 transition-colors ${selectedIds.has(product.id) ? 'bg-blue-50/30' : ''}`}>
                        <td className="p-4">
                            <button onClick={() => toggleSelect(product.id)} className={`${selectedIds.has(product.id) ? 'text-blue-600' : 'text-gray-300'}`}>
                                {selectedIds.has(product.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                            </button>
                        </td>
                        <td className="p-4">
                            <div className="font-medium text-gray-800">{product.name}</div>
                            <div className="flex gap-2 text-xs text-gray-400 font-mono mt-0.5">
                                <span>SKU: {product.sku}</span>
                                {product.barcode && <span className="flex items-center gap-1"><ScanLine size={10} /> {product.barcode}</span>}
                            </div>
                        </td>
                        <td className="p-4 text-sm text-gray-600">
                            <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-500 uppercase tracking-wide">{product.category}</span>
                        </td>
                        <td className="p-4 font-bold text-gray-800">
                        {settings.currencySymbol}{product.price.toFixed(2)}
                        </td>
                        <td className="p-4">
                        <div className={`flex items-center gap-2 ${isLow ? 'text-red-600 font-bold' : 'text-green-600'}`}>
                            <Package size={16} />
                            {product.stock}
                            {isLow && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200">LOW</span>}
                        </div>
                        </td>
                        <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button 
                                onClick={() => openStockAdjustment(product)} 
                                className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg tooltip"
                                title="Adjust Stock"
                            >
                                <RefreshCcw size={16} />
                            </button>
                            <button onClick={() => handleEdit(product)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit Product">
                                <Edit size={16} />
                            </button>
                            <button onClick={() => handleDelete(product.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                                <Trash2 size={16} />
                            </button>
                        </div>
                        </td>
                    </tr>
                )})
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
            <h3 className="text-xl font-bold mb-4">{editingId ? 'Edit Product' : 'New Product'}</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                <input required value={pName} onChange={e => setPName(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                    <input value={pSku} onChange={e => setPSku(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <input value={pCategory} onChange={e => setPCategory(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. Shirts" />
                 </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1"><ScanLine size={14}/> Barcode (EAN/UPC)</label>
                <input value={pBarcode} onChange={e => setPBarcode(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-mono" placeholder="Scan or type..." />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                  <div className="relative">
                     <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{settings.currencySymbol}</span>
                     <input type="number" step="0.01" required value={pPrice} onChange={e => setPPrice(e.target.value)} className="w-full pl-8 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Qty</label>
                  <input type="number" required value={pStock} onChange={e => setPStock(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Low Alert</label>
                  <input type="number" value={pLowThreshold} onChange={e => setPLowThreshold(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="5" />
                </div>
              </div>
              <button type="submit" className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors mt-2">
                Save Product
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {isStockAdjModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 relative animate-in fade-in zoom-in duration-200">
                <button 
                onClick={() => setIsStockAdjModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                <X size={24} />
                </button>
                <h3 className="text-lg font-bold mb-4">Adjust Stock Level</h3>
                <form onSubmit={handleStockAdjustment} className="space-y-4">
                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        <button type="button" onClick={() => setAdjType('add')} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${adjType === 'add' ? 'bg-white shadow text-green-600' : 'text-gray-500'}`}>Add Stock</button>
                        <button type="button" onClick={() => setAdjType('remove')} className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${adjType === 'remove' ? 'bg-white shadow text-red-600' : 'text-gray-500'}`}>Remove Stock</button>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                        <input type="number" min="1" required value={adjQty} onChange={e => setAdjQty(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                        <select value={adjReason} onChange={e => setAdjReason(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white">
                            <option value="restock">New Shipment / Restock</option>
                            <option value="return">Customer Return</option>
                            <option value="correction">Inventory Correction</option>
                            <option value="sale">Manual Sale Entry</option>
                            <option value="damage">Damaged / Expired</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Note (Optional)</label>
                        <input value={adjNote} onChange={e => setAdjNote(e.target.value)} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Details..." />
                    </div>

                    <button type="submit" className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 transition-colors mt-2">
                        Update Stock
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative animate-in fade-in zoom-in duration-200">
                <button 
                onClick={() => setIsImportModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                <X size={24} />
                </button>
                <h3 className="text-xl font-bold mb-2">Bulk Import Products</h3>
                <p className="text-sm text-gray-500 mb-4">
                    Upload a CSV file or paste CSV content below.<br/>
                    Format: <code className="bg-gray-100 px-1 rounded">Name, Price, Stock, Category, SKU, Barcode</code>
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
                        placeholder="Shirt, 20.00, 10, Apparel, SKU-123, 890123123123"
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