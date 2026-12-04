import React, { createContext, useContext, useState, useEffect } from 'react';

export type CurrencyType = 'INR';

interface CurrencyContextProps {
  currency: CurrencyType;
  setCurrency: (currency: CurrencyType) => void;
  formatCurrency: (amount: number, hideDecimal?: boolean) => string;
  currencySymbol: string;
}

const CurrencyContext = createContext<CurrencyContextProps | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Always lock to INR
  const currency: CurrencyType = 'INR';

  const setCurrency = (cur: CurrencyType) => {
    // No-op to support previous calls
  };

  const formatCurrency = (amount: number, hideDecimal = false): string => {
    const locale = 'en-IN';
    const symbol = '₹';
    
    // Check if amount is negative
    const isNegative = amount < 0;
    const absAmount = Math.abs(amount);

    const formattedNum = new Intl.NumberFormat(locale, {
      minimumFractionDigits: hideDecimal ? 0 : 2,
      maximumFractionDigits: hideDecimal ? 0 : 2,
    }).format(absAmount);

    return `${isNegative ? '-' : ''}${symbol}${formattedNum}`;
  };

  return (
    <CurrencyContext.Provider value={{
      currency,
      setCurrency,
      formatCurrency,
      currencySymbol: '₹'
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
