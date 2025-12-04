
import React from 'react';
import { Customer, AppSettings } from '../types';
import * as StorageService from '../services/storageService';
import { Users, TrendingUp, Calendar, DollarSign, Package, AlertTriangle, Activity } from 'lucide-react';

interface Props {
  customers: Customer[];
  settings: AppSettings;
}

export const Dashboard: React.FC<Props> = ({ customers, settings }) => {
  const dailySales = StorageService.getDailySalesSummary();
  const inventoryStats = StorageService.getInventorySummary();
  
  // Calculate today's birthdays or upcoming
  const today = new Date();
  const currentMonth = (today.getMonth() + 1).toString().padStart(2, '0');
  const currentDay = today.getDate().toString().padStart(2, '0');
  const todayStr = `${currentMonth}-${currentDay}`;

  const upcomingBirthdays = customers.filter(c => c.birthday && c.birthday.includes(todayStr));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
            <p className="text-gray-500 text-sm">Overview for {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex gap-2">
            <span className="text-sm font-medium bg-green-100 text-green-800 px-3 py-1 rounded-full border border-green-200 flex items-center gap-1">
                <Activity size={14} /> System Online
            </span>
        </div>
      </div>
      
      {/* Daily Summary Row */}
      <h3 className="text-lg font-bold text-gray-700 mt-2">Today's Sales</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg text-white">
            <div className="flex items-center gap-3 mb-2 opacity-90">
                <DollarSign size={20} />
                <p className="font-medium">Total Revenue</p>
            </div>
            <p className="text-3xl font-bold">{settings.currencySymbol} {dailySales.revenue.toLocaleString()}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <div className="flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium mb-1">Orders Today</p>
                    <p className="text-3xl font-bold text-gray-800">{dailySales.totalSales}</p>
                </div>
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                    <TrendingUp size={24} />
                </div>
             </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
             <div className="flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium mb-1">Items Sold</p>
                    <p className="text-3xl font-bold text-gray-800">{dailySales.itemsSold}</p>
                </div>
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center">
                    <Package size={24} />
                </div>
             </div>
        </div>
      </div>

      {/* Inventory & Customer Overview */}
      <h3 className="text-lg font-bold text-gray-700 mt-4">Inventory & Customers</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Inventory Value */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2 text-gray-500">
                <div className="p-2 bg-amber-50 rounded-lg text-amber-600"><DollarSign size={18} /></div>
                <span className="text-sm font-medium">Stock Value</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{settings.currencySymbol} {inventoryStats.totalValue.toLocaleString()}</p>
        </div>

        {/* Low Stock Alerts */}
        <div className={`p-5 rounded-2xl shadow-sm border ${inventoryStats.lowStockCount > 0 ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-3 mb-2 text-gray-500">
                <div className={`p-2 rounded-lg ${inventoryStats.lowStockCount > 0 ? 'bg-red-200 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                    <AlertTriangle size={18} />
                </div>
                <span className={`text-sm font-medium ${inventoryStats.lowStockCount > 0 ? 'text-red-700' : ''}`}>Low Stock Alerts</span>
            </div>
            <p className={`text-xl font-bold ${inventoryStats.lowStockCount > 0 ? 'text-red-700' : 'text-gray-900'}`}>
                {inventoryStats.lowStockCount} Items
            </p>
        </div>

        {/* Total Customers */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2 text-gray-500">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Users size={18} /></div>
                <span className="text-sm font-medium">Total Customers</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{customers.length}</p>
        </div>

        {/* Birthdays */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2 text-gray-500">
                <div className="p-2 bg-pink-50 rounded-lg text-pink-600"><Calendar size={18} /></div>
                <span className="text-sm font-medium">Birthdays Today</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{upcomingBirthdays.length}</p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mt-4">
        <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-green-400 transition-colors cursor-pointer">
                <strong>Inventory Management:</strong> Go to Inventory to Bulk Import products from CSV or adjust stock levels.
             </div>
             <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-green-400 transition-colors cursor-pointer">
                <strong>POS System:</strong> Process sales quickly. Stock is automatically deducted.
             </div>
             <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-green-400 transition-colors cursor-pointer">
                <strong>Customer Ledger:</strong> View detailed purchase history and ledgers in the Customers tab.
             </div>
        </div>
      </div>
    </div>
  );
};
