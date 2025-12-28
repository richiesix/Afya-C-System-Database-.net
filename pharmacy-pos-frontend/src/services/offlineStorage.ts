export interface OfflineData {
  id: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  timestamp: Date;
  retryCount: number;
}

export class OfflineStorageService {
  private static dbName = 'PharmacyPOS';
  private static version = 1;

  static async initDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains('offlineData')) {
          const offlineStore = db.createObjectStore('offlineData', { keyPath: 'id' });
          offlineStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains('products')) {
          const productsStore = db.createObjectStore('products', { keyPath: 'id' });
          productsStore.createIndex('barcode', 'barcode', { unique: true });
        }

        if (!db.objectStoreNames.contains('sales')) {
          const salesStore = db.createObjectStore('sales', { keyPath: 'saleID' });
          salesStore.createIndex('date', 'date', { unique: false });
        }

        if (!db.objectStoreNames.contains('customers')) {
          db.createObjectStore('customers', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('suppliers')) {
          db.createObjectStore('suppliers', { keyPath: 'id' });
        }
      };
    });
  }

  static async saveOfflineData(data: Omit<OfflineData, 'id' | 'timestamp'>): Promise<string> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['offlineData'], 'readwrite');
    const store = transaction.objectStore('offlineData');

    const offlineData: OfflineData = {
      ...data,
      id: Math.random().toString(36).substring(2),
      timestamp: new Date(),
      retryCount: 0
    };

    return new Promise((resolve, reject) => {
      const request = store.add(offlineData);
      request.onsuccess = () => resolve(offlineData.id);
      request.onerror = () => reject(request.error);
    });
  }

  static async getOfflineData(): Promise<OfflineData[]> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['offlineData'], 'readonly');
    const store = transaction.objectStore('offlineData');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  static async removeOfflineData(id: string): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['offlineData'], 'readwrite');
    const store = transaction.objectStore('offlineData');

    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async updateRetryCount(id: string): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['offlineData'], 'readwrite');
    const store = transaction.objectStore('offlineData');

    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const data = getRequest.result;
        if (data) {
          data.retryCount += 1;
          const putRequest = store.put(data);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Product storage
  static async saveProducts(products: any[]): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['products'], 'readwrite');
    const store = transaction.objectStore('products');

    return new Promise((resolve, reject) => {
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => {
        let completed = 0;
        products.forEach(product => {
          const addRequest = store.add(product);
          addRequest.onsuccess = () => {
            completed++;
            if (completed === products.length) resolve();
          };
          addRequest.onerror = () => reject(addRequest.error);
        });
      };
      clearRequest.onerror = () => reject(clearRequest.error);
    });
  }

  static async getProducts(): Promise<any[]> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['products'], 'readonly');
    const store = transaction.objectStore('products');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  static async getProductByBarcode(barcode: string): Promise<any> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['products'], 'readonly');
    const store = transaction.objectStore('products');
    const index = store.index('barcode');

    return new Promise((resolve, reject) => {
      const request = index.get(barcode);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Sales storage
  static async saveSale(sale: any): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['sales'], 'readwrite');
    const store = transaction.objectStore('sales');

    return new Promise((resolve, reject) => {
      const request = store.add(sale);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async getSales(): Promise<any[]> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['sales'], 'readonly');
    const store = transaction.objectStore('sales');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Customer storage
  static async saveCustomers(customers: any[]): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['customers'], 'readwrite');
    const store = transaction.objectStore('customers');

    return new Promise((resolve, reject) => {
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => {
        let completed = 0;
        customers.forEach(customer => {
          const addRequest = store.add(customer);
          addRequest.onsuccess = () => {
            completed++;
            if (completed === customers.length) resolve();
          };
          addRequest.onerror = () => reject(addRequest.error);
        });
      };
      clearRequest.onerror = () => reject(clearRequest.error);
    });
  }

  static async getCustomers(): Promise<any[]> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['customers'], 'readonly');
    const store = transaction.objectStore('customers');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Supplier storage
  static async saveSuppliers(suppliers: any[]): Promise<void> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['suppliers'], 'readwrite');
    const store = transaction.objectStore('suppliers');

    return new Promise((resolve, reject) => {
      const clearRequest = store.clear();
      clearRequest.onsuccess = () => {
        let completed = 0;
        suppliers.forEach(supplier => {
          const addRequest = store.add(supplier);
          addRequest.onsuccess = () => {
            completed++;
            if (completed === suppliers.length) resolve();
          };
          addRequest.onerror = () => reject(addRequest.error);
        });
      };
      clearRequest.onerror = () => reject(clearRequest.error);
    });
  }

  static async getSuppliers(): Promise<any[]> {
    const db = await this.initDatabase();
    const transaction = db.transaction(['suppliers'], 'readonly');
    const store = transaction.objectStore('suppliers');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Check if we're online
  static isOnline(): boolean {
    return navigator.onLine;
  }

  // Listen for online/offline events
  static onOnline(callback: () => void): void {
    window.addEventListener('online', callback);
  }

  static onOffline(callback: () => void): void {
    window.addEventListener('offline', callback);
  }
} 