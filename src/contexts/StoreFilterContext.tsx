import React, { createContext, useContext, useState } from 'react';

interface StoreFilterContextType {
  selectedStoreId: string;
  setSelectedStoreId: (storeId: string) => void;
}

const StoreFilterContext = createContext<StoreFilterContextType | undefined>(undefined);

export const StoreFilterProvider: React.FC<{
  initialStoreId?: string;
  children: React.ReactNode;
}> = ({ initialStoreId = 'all', children }) => {
  const [selectedStoreId, setSelectedStoreId] = useState<string>(initialStoreId);

  return (
    <StoreFilterContext.Provider value={{ selectedStoreId, setSelectedStoreId }}>
      {children}
    </StoreFilterContext.Provider>
  );
};

export const useStoreFilter = () => {
  const ctx = useContext(StoreFilterContext);
  if (!ctx) {
    throw new Error('useStoreFilter debe usarse dentro de StoreFilterProvider');
  }
  return ctx;
};
