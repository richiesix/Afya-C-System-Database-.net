import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Warehouse } from '../types';
import { warehouseService } from '../services/warehouseService';

interface WarehouseContextType {
  warehouses: Warehouse[];
  activeWarehouses: Warehouse[];
  loading: boolean;
  error: string | null;
  refreshWarehouses: () => Promise<void>;
  getWarehouseById: (id: string | number) => Warehouse | undefined;
  isInitialized: boolean;
}

const WarehouseContext = createContext<WarehouseContextType | undefined>(undefined);

export const useWarehouses = (): WarehouseContextType => {
  const context = useContext(WarehouseContext);
  if (!context) {
    throw new Error('useWarehouses must be used within a WarehouseProvider');
  }
  return context;
};

interface WarehouseProviderProps {
  children: React.ReactNode;
}

export const WarehouseProvider: React.FC<WarehouseProviderProps> = ({ children }) => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Calculate active warehouses
  const activeWarehouses = warehouses.filter(w => w.status === 'active');

  // Use ref to store the refresh function to avoid circular dependencies
  const refreshWarehousesRef = useRef<() => Promise<void>>();

  const refreshWarehouses = useCallback(async () => {
    console.log('WarehouseContext: Refreshing warehouses...');
    setLoading(true);
    setError(null);

    try {
      // Fetch warehouses from API
      const warehousesData = await warehouseService.getWarehouses();
      console.log('WarehouseContext: Fetched warehouses from API:', warehousesData.length);

      setWarehouses(warehousesData);
      setIsInitialized(true);

      // Dispatch event to notify other components
      window.dispatchEvent(new CustomEvent('warehousesUpdated', {
        detail: { warehouses: warehousesData }
      }));

    } catch (err) {
      console.error('WarehouseContext: Error fetching warehouses from API:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch warehouses from API');

      // Set empty warehouses array - no mock data
      setWarehouses([]);
      console.log('WarehouseContext: No warehouses available - please create warehouses in Administration Panel');
    } finally {
      setLoading(false);
    }
  }, []); // Empty dependency array to prevent recreation

  // Store the refresh function in ref
  refreshWarehousesRef.current = refreshWarehouses;

  const getWarehouseById = useCallback((id: string | number): Warehouse | undefined => {
    return warehouses.find(w => w.id === id || w.id === id.toString());
  }, [warehouses]);

  // Initial load - only run once on mount
  useEffect(() => {
    const loadWarehouses = async () => {
      console.log('WarehouseContext: Initial load - fetching warehouses...');
      setLoading(true);
      setError(null);

      try {
        // Fetch warehouses from API
        const warehousesData = await warehouseService.getWarehouses();
        console.log('WarehouseContext: Initial load - fetched warehouses from API:', warehousesData.length);

        setWarehouses(warehousesData);
        setIsInitialized(true);

        // Dispatch event to notify other components
        window.dispatchEvent(new CustomEvent('warehousesUpdated', {
          detail: { warehouses: warehousesData }
        }));

      } catch (err) {
        console.error('WarehouseContext: Initial load - error fetching warehouses from API:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch warehouses from API');

        // Set empty warehouses array - no mock data
        setWarehouses([]);
        console.log('WarehouseContext: No warehouses available - please create warehouses in Administration Panel');
      } finally {
        setLoading(false);
      }
    };

    loadWarehouses();
  }, []); // Empty dependency array - only run once on mount

  // Listen for custom warehouse events (removed localStorage dependency)
  useEffect(() => {
    // Listen for custom warehouse events
    const handleWarehouseCreated = () => {
      console.log('WarehouseContext: Warehouse created event received, refreshing...');
      if (refreshWarehousesRef.current) {
        refreshWarehousesRef.current();
      }
    };

    window.addEventListener('warehouseCreated', handleWarehouseCreated);
    window.addEventListener('warehouseUpdated', handleWarehouseCreated);
    window.addEventListener('warehouseDeleted', handleWarehouseCreated);

    return () => {
      window.removeEventListener('warehouseCreated', handleWarehouseCreated);
      window.removeEventListener('warehouseUpdated', handleWarehouseCreated);
      window.removeEventListener('warehouseDeleted', handleWarehouseCreated);
    };
  }, []); // Empty dependency array - using ref to avoid circular dependency

  const value: WarehouseContextType = {
    warehouses,
    activeWarehouses,
    loading,
    error,
    refreshWarehouses,
    getWarehouseById,
    isInitialized
  };

  return (
    <WarehouseContext.Provider value={value}>
      {children}
    </WarehouseContext.Provider>
  );
}; 