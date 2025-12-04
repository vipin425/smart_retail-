
import { Customer, Purchase, AppSettings, Product, StockMovement } from '../types';

const STORAGE_KEY = 'smart_retail_data_v1';
const SETTINGS_KEY = 'smart_retail_settings_v1';
const PRODUCTS_KEY = 'smart_retail_products_v1';
const STOCK_LOG_KEY = 'smart_retail_stock_log_v1';

// --- Customers ---

export const getCustomers = (): Customer[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveCustomers = (customers: Customer[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
};

export const addCustomer = (customer: Customer) => {
  const customers = getCustomers();
  if (customer.loyaltyPoints === undefined) {
    customer.loyaltyPoints = 0;
  }
  // Set joined date if not present
  if (!customer.joinedDate) {
    customer.joinedDate = new Date().toISOString();
  }
  customers.push(customer);
  saveCustomers(customers);
};

export const addCustomersBulk = (newCustomers: Customer[]) => {
  const customers = getCustomers();
  const timestamp = new Date().toISOString();
  const readyToSave = newCustomers.map(c => ({
    ...c,
    joinedDate: c.joinedDate || timestamp,
    loyaltyPoints: c.loyaltyPoints || 0
  }));
  const combined = [...customers, ...readyToSave];
  saveCustomers(combined);
};

export const updateCustomer = (updatedCustomer: Customer) => {
  const customers = getCustomers();
  const index = customers.findIndex(c => c.id === updatedCustomer.id);
  if (index > -1) {
    // Preserve fields that might not be in the form
    const existing = customers[index];
    updatedCustomer.loyaltyPoints = updatedCustomer.loyaltyPoints ?? existing.loyaltyPoints;
    updatedCustomer.joinedDate = updatedCustomer.joinedDate ?? existing.joinedDate;
    updatedCustomer.purchases = existing.purchases; // Usually we don't update purchases via edit customer
    
    customers[index] = updatedCustomer;
    saveCustomers(customers);
  }
};

export const updateLoyaltyPoints = (customerId: string, newPoints: number) => {
  const customers = getCustomers();
  const index = customers.findIndex(c => c.id === customerId);
  if (index > -1) {
    customers[index].loyaltyPoints = newPoints;
    saveCustomers(customers);
  }
};

export const deleteCustomer = (id: string) => {
  const customers = getCustomers().filter(c => c.id !== id);
  saveCustomers(customers);
};

export const addPurchaseToCustomer = (customerId: string, purchase: Purchase) => {
  const customers = getCustomers();
  const customerIndex = customers.findIndex(c => c.id === customerId);
  if (customerIndex > -1) {
    customers[customerIndex].purchases.push(purchase);
    saveCustomers(customers);
  }
};

// --- Products / Inventory ---

export const getProducts = (): Product[] => {
  const data = localStorage.getItem(PRODUCTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveProducts = (products: Product[]) => {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
};

export const addProduct = (product: Product) => {
  const products = getProducts();
  products.push(product);
  saveProducts(products);
  logStockMovement({
    id: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    quantityChange: product.stock,
    reason: 'import',
    date: new Date().toISOString(),
    note: 'Initial Add'
  });
};

export const addProductsBulk = (newProducts: Product[]) => {
  const products = getProducts();
  const combined = [...products, ...newProducts];
  saveProducts(combined);
  // Log entries
  newProducts.forEach(p => {
    logStockMovement({
        id: crypto.randomUUID(),
        productId: p.id,
        productName: p.name,
        quantityChange: p.stock,
        reason: 'import',
        date: new Date().toISOString(),
        note: 'Bulk Import'
    });
  });
};

export const updateProduct = (updatedProduct: Product) => {
  const products = getProducts();
  const index = products.findIndex(p => p.id === updatedProduct.id);
  if (index > -1) {
    products[index] = updatedProduct;
    saveProducts(products);
  }
};

export const deleteProduct = (id: string) => {
  const products = getProducts().filter(p => p.id !== id);
  saveProducts(products);
};

export const updateStock = (productId: string, quantityChange: number, reason: StockMovement['reason'] = 'sale', note?: string) => {
  const products = getProducts();
  const index = products.findIndex(p => p.id === productId);
  if (index > -1) {
    const oldStock = products[index].stock;
    const newStock = Math.max(0, oldStock + quantityChange);
    products[index].stock = newStock;
    saveProducts(products);

    logStockMovement({
      id: crypto.randomUUID(),
      productId,
      productName: products[index].name,
      quantityChange,
      reason,
      date: new Date().toISOString(),
      note
    });
  }
};

// --- Stock Logs ---

export const getStockMovements = (): StockMovement[] => {
  const data = localStorage.getItem(STOCK_LOG_KEY);
  return data ? JSON.parse(data) : [];
};

const logStockMovement = (movement: StockMovement) => {
  const logs = getStockMovements();
  logs.push(movement);
  // Keep only last 1000 logs to prevent bloat
  if (logs.length > 1000) logs.shift(); 
  localStorage.setItem(STOCK_LOG_KEY, JSON.stringify(logs));
};

// --- Reports ---

export const getDailySalesSummary = () => {
  const customers = getCustomers();
  const today = new Date().toISOString().split('T')[0];
  
  let totalSales = 0;
  let revenue = 0;
  let itemsSold = 0;

  customers.forEach(c => {
    c.purchases.forEach(p => {
      if (p.date.startsWith(today)) {
        totalSales++;
        revenue += p.totalAmount;
        itemsSold += p.items.reduce((sum, item) => sum + item.quantity, 0);
      }
    });
  });

  return { totalSales, revenue, itemsSold };
};

export const getInventorySummary = () => {
    const products = getProducts();
    const totalItems = products.length;
    const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
    const lowStockCount = products.filter(p => p.stock <= (p.lowStockThreshold || 5)).length;
    return { totalItems, totalValue, lowStockCount };
};

// --- Report Data Generators (Arrays for CSV) ---

export const getDailyStockReport = () => {
  const products = getProducts();
  return products.map(p => ({
    Name: p.name,
    SKU: p.sku,
    Category: p.category,
    Price: p.price,
    Stock: p.stock,
    Value: p.price * p.stock
  }));
};

export const getLowStockReport = () => {
  const products = getProducts();
  return products
    .filter(p => p.stock <= (p.lowStockThreshold || 5))
    .map(p => ({
      Name: p.name,
      SKU: p.sku,
      CurrentStock: p.stock,
      Threshold: p.lowStockThreshold || 5
    }));
};

export const getNewCustomersReport = () => {
  const customers = getCustomers();
  const today = new Date().toISOString().split('T')[0];
  // Filter joined today OR created today (if we have joinedDate)
  return customers
    .filter(c => c.joinedDate && c.joinedDate.startsWith(today))
    .map(c => ({
      Name: c.name,
      Phone: c.phoneNumber,
      Joined: c.joinedDate,
      Points: c.loyaltyPoints || 0
    }));
};

export const getAllCustomersReport = () => {
  const customers = getCustomers();
  return customers.map(c => ({
    Name: c.name,
    Phone: c.phoneNumber,
    Joined: c.joinedDate || 'Unknown',
    TotalPurchases: c.purchases.length,
    TotalSpent: c.purchases.reduce((acc, p) => acc + p.totalAmount, 0),
    Points: c.loyaltyPoints || 0
  }));
};

export const getDailySalesDetailReport = () => {
  const customers = getCustomers();
  const today = new Date().toISOString().split('T')[0];
  const rows: any[] = [];

  customers.forEach(c => {
    c.purchases.forEach(p => {
      if (p.date.startsWith(today)) {
        // One row per item in the purchase
        p.items.forEach(item => {
          rows.push({
            Time: new Date(p.date).toLocaleTimeString(),
            PurchaseID: p.id,
            Customer: c.name,
            ItemName: item.name,
            ItemPrice: item.price,
            Quantity: item.quantity,
            RowTotal: item.price * item.quantity,
            DiscountApplied: p.discount ? `YES (${p.discountType})` : 'NO'
          });
        });
      }
    });
  });
  return rows;
};

export const getDailySalesSummaryReport = () => {
  const customers = getCustomers();
  const today = new Date().toISOString().split('T')[0];
  const summary = customers.flatMap(c => 
    c.purchases.filter(p => p.date.startsWith(today)).map(p => ({
      Time: new Date(p.date).toLocaleTimeString(),
      Customer: c.name,
      Subtotal: p.subtotal || p.totalAmount, // Fallback for old records
      Discount: p.discount || 0,
      TotalPaid: p.totalAmount,
      ItemsCount: p.items.reduce((s, i) => s + i.quantity, 0)
    }))
  );
  return summary;
};

// --- Settings ---

const DEFAULT_SETTINGS: AppSettings = {
  shopName: 'My Smart Shop',
  currencySymbol: '₹',
  apiKey: ''
};

export const getSettings = (): AppSettings => {
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? JSON.parse(data) : DEFAULT_SETTINGS;
};

export const saveSettings = (settings: AppSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

// --- Backup & Restore (For Local/Extension Use) ---

export const getFullBackup = () => {
    return {
        customers: getCustomers(),
        products: getProducts(),
        settings: getSettings(),
        stockLogs: getStockMovements(),
        timestamp: new Date().toISOString(),
        version: '1.0'
    };
};

export const restoreBackup = (data: any) => {
    if (!data) return false;
    try {
        if (data.customers) saveCustomers(data.customers);
        if (data.products) saveProducts(data.products);
        if (data.settings) saveSettings(data.settings);
        // We could restore logs too if needed
        return true;
    } catch (e) {
        console.error("Restore failed", e);
        return false;
    }
};
