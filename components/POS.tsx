
import React, { useState, useMemo } from 'react';
import { Customer, Product, AppSettings, Purchase } from '../types';
import * as StorageService from '../services/storageService';
import { ShoppingCart, Search, Plus, Minus, Trash2, User, Check, ScanLine, Tag, X, ChevronDown } from 'lucide-react';

interface Props {
  customers: Customer[];
  products: Product[];
  onUpdate: () => void;
  settings: AppSettings;
}

interface CartItem extends Product {
  quantity: number;
}

export const POS: React.FC<Props> = ({ customers, products, onUpdate, settings }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  
  // Customer Search State
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Discount State
  const [discountValue, setDiscountValue] = useState<string>('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('fixed');

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category));
    return ['All', ...Array.from(cats)];
  }, [products]);

  const filteredProducts = products.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(term) || 
                          p.sku.toLowerCase().includes(term) ||
                          (p.barcode && p.barcode.toLowerCase().includes(term));
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredCustomers = useMemo(() => {
    const term = customerSearchTerm.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(term) || 
      c.phoneNumber.includes(term)
    );
  }, [customers, customerSearchTerm]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
        alert("Out of stock!");
        return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev; // Limit to stock
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === id) {
          const product = products.find(p => p.id === id);
          const maxStock = product ? product.stock : 0;
          const newQty = item.quantity + delta;
          if (newQty > maxStock) return item; 
          if (newQty < 1) return item; 
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  
  const discountAmount = useMemo(() => {
      const val = parseFloat(discountValue) || 0;
      if (val <= 0) return 0;
      if (discountType === 'fixed') return Math.min(val, subtotal);
      if (discountType === 'percent') return Math.min(subtotal * (val / 100), subtotal);
      return 0;
  }, [discountValue, discountType, subtotal]);

  const total = subtotal - discountAmount;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (!selectedCustomerId) {
        alert("Please select a customer (or create a 'Walk-in' customer) to proceed.");
        return;
    }

    const purchase: Purchase = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        items: cart.map(c => ({
            name: c.name,
            price: c.price,
            quantity: c.quantity,
            productId: c.id
        })),
        subtotal: subtotal,
        discount: discountAmount > 0 ? discountAmount : undefined,
        discountType: discountAmount > 0 ? discountType : undefined,
        totalAmount: total,
        summary: `POS Sale: ${cart.map(c => c.name).join(', ')}`,
    };

    // 1. Deduct Stock
    cart.forEach(item => {
        StorageService.updateStock(item.id, -item.quantity);
    });

    // 2. Add Purchase to Customer
    StorageService.addPurchaseToCustomer(selectedCustomerId, purchase);

    // 3. Update Loyalty (Example: 1 point per 10 currency units)
    const customer = customers.find(c => c.id === selectedCustomerId);
    if (customer) {
        const pointsEarned = Math.floor(total / 10);
        StorageService.updateLoyaltyPoints(selectedCustomerId, (customer.loyaltyPoints || 0) + pointsEarned);
    }

    onUpdate();
    // Reset
    setCart([]);
    setSelectedCustomerId('');
    setCustomerSearchTerm('');
    setDiscountValue('');
    alert(`Sale completed! Total: ${settings.currencySymbol}${total.toFixed(2)}`);
  };

  const handleCustomerSelect = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerSearchTerm(c.name);
    setShowCustomerDropdown(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        const term = searchTerm.trim();
        if (!term) return;

        // Try exact match first (barcode or SKU)
        const exactMatch = products.find(p => 
            (p.barcode && p.barcode.toLowerCase() === term.toLowerCase()) || 
            p.sku.toLowerCase() === term.toLowerCase()
        );

        if (exactMatch) {
            addToCart(exactMatch);
            setSearchTerm(''); // Clear for next scan
        }
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-100px)] gap-4">
      {/* Left: Product Grid */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                    type="text" 
                    placeholder="Search name or Scan Barcode (Enter)..." 
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-medium"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                />
            </div>
            <select 
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="p-2 border border-gray-200 rounded-lg outline-none bg-gray-50 min-w-[150px]"
            >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-20">
                {filteredProducts.map(product => (
                    <div 
                        key={product.id} 
                        onClick={() => addToCart(product)}
                        className={`bg-white p-4 rounded-xl border transition-all cursor-pointer group hover:shadow-md ${
                            product.stock === 0 ? 'opacity-50 border-gray-100' : 'border-gray-200 hover:border-green-400'
                        }`}
                    >
                        <div className="flex justify-between items-start mb-2">
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-md">{product.category}</span>
                            <span className={`text-xs font-bold ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
                            </span>
                        </div>
                        <h3 className="font-semibold text-gray-800 mb-1 line-clamp-1 group-hover:text-green-700">{product.name}</h3>
                        <div className="flex justify-between items-end">
                            <p className="font-bold text-lg text-gray-900">{settings.currencySymbol}{product.price}</p>
                            {product.barcode && <ScanLine size={14} className="text-gray-300"/>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-full lg:w-96 bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
            <ShoppingCart size={20} className="text-gray-700"/>
            <h2 className="font-bold text-gray-800">Current Sale</h2>
            <span className="ml-auto bg-green-100 text-green-700 px-2 py-0.5 rounded-full text-xs font-bold">{cart.length} items</span>
        </div>

        {/* Customer Select (Searchable Dropdown) */}
        <div className="p-4 border-b border-gray-100 relative z-20">
            <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Customer</label>
            
            {/* Backdrop to close dropdown when clicking outside */}
            {showCustomerDropdown && (
                <div className="fixed inset-0 z-30 cursor-default" onClick={() => setShowCustomerDropdown(false)} />
            )}

            <div className="relative z-40">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                    type="text"
                    value={customerSearchTerm}
                    onChange={(e) => {
                        setCustomerSearchTerm(e.target.value);
                        setShowCustomerDropdown(true);
                        if (selectedCustomerId) setSelectedCustomerId(''); // Clear selection if typing
                    }}
                    onFocus={() => setShowCustomerDropdown(true)}
                    placeholder="Search Name or Phone..."
                    className={`w-full pl-9 pr-8 py-2 border rounded-lg text-sm outline-none focus:border-green-500 transition-colors ${selectedCustomerId ? 'border-green-500 bg-green-50 text-green-800 font-semibold' : 'border-gray-200 bg-white'}`}
                />
                
                {customerSearchTerm ? (
                    <button 
                        onClick={() => {
                            setCustomerSearchTerm('');
                            setSelectedCustomerId('');
                            setShowCustomerDropdown(true);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                    >
                        <X size={14} />
                    </button>
                ) : (
                    <button 
                        onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                        <ChevronDown size={14} />
                    </button>
                )}

                {/* Dropdown List */}
                {showCustomerDropdown && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto mt-1 animate-in fade-in slide-in-from-top-2 duration-100">
                        {filteredCustomers.length === 0 ? (
                            <div className="p-3 text-xs text-gray-400 text-center">No customers found</div>
                        ) : (
                            filteredCustomers.map(c => (
                                <div 
                                    key={c.id}
                                    onClick={() => handleCustomerSelect(c)}
                                    className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0 flex justify-between items-center group"
                                >
                                    <div>
                                        <p className="font-medium text-sm text-gray-800 group-hover:text-green-700">{c.name}</p>
                                        <p className="text-xs text-gray-500">{c.phoneNumber}</p>
                                    </div>
                                    {selectedCustomerId === c.id && <Check size={14} className="text-green-600"/>}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 z-10">
            {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                    <ShoppingCart size={48} className="mb-2" />
                    <p>Cart is empty</p>
                </div>
            ) : (
                cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center group">
                        <div className="flex-1">
                            <p className="font-medium text-gray-800 text-sm line-clamp-1">{item.name}</p>
                            <p className="text-xs text-gray-500">{settings.currencySymbol}{item.price} x {item.quantity}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                                <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded shadow-sm"><Minus size={12} /></button>
                                <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                                <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded shadow-sm"><Plus size={12} /></button>
                            </div>
                            <button onClick={() => removeFromCart(item.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={16}/></button>
                        </div>
                    </div>
                ))
            )}
        </div>

        {/* Discount Section */}
        {cart.length > 0 && (
            <div className="p-4 bg-gray-50 border-t border-gray-200 z-10">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                        <Tag size={12} /> Discount
                    </span>
                    <div className="flex bg-white rounded border border-gray-200">
                        <button 
                            onClick={() => setDiscountType('fixed')}
                            className={`px-2 py-1 text-xs font-bold ${discountType === 'fixed' ? 'bg-blue-50 text-blue-600' : 'text-gray-500'}`}
                        >
                            {settings.currencySymbol}
                        </button>
                        <button 
                            onClick={() => setDiscountType('percent')}
                            className={`px-2 py-1 text-xs font-bold ${discountType === 'percent' ? 'bg-blue-50 text-blue-600' : 'text-gray-500'}`}
                        >
                            %
                        </button>
                    </div>
                </div>
                <div className="relative">
                    <input 
                        type="number"
                        placeholder="Discount value"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500"
                    />
                    {discountAmount > 0 && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-green-600">
                            -{settings.currencySymbol}{discountAmount.toFixed(2)}
                        </span>
                    )}
                </div>
            </div>
        )}

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 z-10">
            <div className="space-y-1 mb-4">
                <div className="flex justify-between items-center text-sm text-gray-500">
                    <span>Subtotal</span>
                    <span>{settings.currencySymbol}{subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                    <div className="flex justify-between items-center text-sm text-green-600 font-medium">
                        <span>Discount</span>
                        <span>-{settings.currencySymbol}{discountAmount.toFixed(2)}</span>
                    </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                    <span className="text-gray-800 font-bold">Total Pay</span>
                    <span className="text-2xl font-bold text-gray-900">{settings.currencySymbol}{total.toFixed(2)}</span>
                </div>
            </div>
            
            <button 
                onClick={handleCheckout}
                disabled={cart.length === 0}
                className="w-full bg-gray-900 hover:bg-black text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-gray-200"
            >
                <Check size={20} /> Complete Sale
            </button>
        </div>
      </div>
    </div>
  );
};
