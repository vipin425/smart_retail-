
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { CustomerManager } from './components/CustomerManager';
import { BillScanner } from './components/BillScanner';
import { OfferGenerator } from './components/OfferGenerator';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';
import { Inventory } from './components/Inventory';
import { POS } from './components/POS';
import { Reports } from './components/Reports';
import { ReviewManager } from './components/ReviewManager';
import { Customer, ViewState, AppSettings, Product } from './types';
import * as StorageService from './services/storageService';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<AppSettings>(StorageService.getSettings());

  // Initial Load
  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setCustomers(StorageService.getCustomers());
    setProducts(StorageService.getProducts());
    setSettings(StorageService.getSettings());
  };

  const renderContent = () => {
    switch (currentView) {
      case ViewState.DASHBOARD:
        return <Dashboard customers={customers} settings={settings} />;
      case ViewState.CUSTOMERS:
        return <CustomerManager customers={customers} onUpdate={refreshData} settings={settings} />;
      case ViewState.POS:
        return <POS customers={customers} products={products} onUpdate={refreshData} settings={settings} />;
      case ViewState.INVENTORY:
        return <Inventory products={products} onUpdate={refreshData} settings={settings} />;
      case ViewState.SCAN_BILL:
        return <BillScanner customers={customers} onUpdate={refreshData} settings={settings} />;
      case ViewState.OFFER_MAKER:
        return <OfferGenerator customers={customers} settings={settings} />;
      case ViewState.REVIEW_MANAGER:
        return <ReviewManager settings={settings} />;
      case ViewState.REPORTS:
        return <Reports settings={settings} />;
      case ViewState.SETTINGS:
        return <Settings settings={settings} onUpdate={refreshData} />;
      default:
        return <Dashboard customers={customers} settings={settings} />;
    }
  };

  return (
    <Layout currentView={currentView} setView={setCurrentView} settings={settings}>
      {renderContent()}
    </Layout>
  );
}
