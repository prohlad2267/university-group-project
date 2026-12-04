import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api.js';
import { CurrencyItem, StoreSettings } from '../../server/db/types.js';

export interface CurrencyContextType {
  currencySymbol: string;
  currencyCode: string;
  currencyPosition: 'before' | 'after';
  currencies: CurrencyItem[];
  formatPrice: (amount: number | null | undefined) => string;
  setActiveCurrency: (code: string) => Promise<void>;
  addCurrency: (currency: CurrencyItem) => Promise<void>;
  updateCurrency: (code: string, updated: Partial<CurrencyItem>) => Promise<void>;
  deleteCurrency: (code: string) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const defaultCurrencies: CurrencyItem[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', position: 'before', isDefault: true },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', position: 'before', isDefault: false },
  { code: 'EUR', symbol: '€', name: 'Euro', position: 'before', isDefault: false },
  { code: 'GBP', symbol: '£', name: 'British Pound', position: 'before', isDefault: false },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', position: 'before', isDefault: false },
];

const CurrencyContext = createContext<CurrencyContextType>({
  currencySymbol: '$',
  currencyCode: 'USD',
  currencyPosition: 'before',
  currencies: defaultCurrencies,
  formatPrice: (amount) => `$${(amount || 0).toFixed(2)}`,
  setActiveCurrency: async () => {},
  addCurrency: async () => {},
  updateCurrency: async () => {},
  deleteCurrency: async () => {},
  refreshSettings: async () => {},
});

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [currencyPosition, setCurrencyPosition] = useState<'before' | 'after'>('before');
  const [currencies, setCurrencies] = useState<CurrencyItem[]>(defaultCurrencies);

  const applySettings = (settings?: Partial<StoreSettings>) => {
    if (!settings) return;
    const curList = settings.currencies && settings.currencies.length > 0 ? settings.currencies : defaultCurrencies;
    setCurrencies(curList);

    const activeCode = settings.currencyCode || 'USD';
    const found = curList.find(c => c.code.toUpperCase() === activeCode.toUpperCase()) || curList[0];

    setCurrencyCode(found?.code || activeCode);
    setCurrencySymbol(settings.currencySymbol || found?.symbol || '$');
    setCurrencyPosition(found?.position || 'before');
  };

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.homepage.getSettings();
      if (res?.settings) {
        applySettings(res.settings);
      }
    } catch {
      // Fallback to defaults
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const formatPrice = useCallback((amount: number | null | undefined): string => {
    const val = typeof amount === 'number' ? amount : 0;
    const formattedNum = val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (currencyPosition === 'after') {
      return `${formattedNum} ${currencySymbol}`;
    }
    return `${currencySymbol}${formattedNum}`;
  }, [currencySymbol, currencyPosition]);

  const setActiveCurrency = async (code: string) => {
    const target = currencies.find(c => c.code.toUpperCase() === code.toUpperCase());
    if (!target) return;

    const updatedList = currencies.map(c => ({
      ...c,
      isDefault: c.code.toUpperCase() === code.toUpperCase(),
    }));

    setCurrencies(updatedList);
    setCurrencyCode(target.code);
    setCurrencySymbol(target.symbol);
    setCurrencyPosition(target.position || 'before');

    try {
      await api.admin.settings.update({
        currencyCode: target.code,
        currencySymbol: target.symbol,
        currencies: updatedList,
      });
    } catch (err) {
      console.error('Failed to sync active currency to server:', err);
    }
  };

  const addCurrency = async (newCur: CurrencyItem) => {
    const existing = currencies.filter(c => c.code.toUpperCase() !== newCur.code.toUpperCase());
    const nextList = [...existing, newCur];
    setCurrencies(nextList);

    try {
      await api.admin.settings.update({ currencies: nextList });
    } catch (err) {
      console.error('Failed to save currency:', err);
    }
  };

  const updateCurrency = async (code: string, updated: Partial<CurrencyItem>) => {
    const nextList = currencies.map(c => {
      if (c.code.toUpperCase() === code.toUpperCase()) {
        return { ...c, ...updated };
      }
      return c;
    });
    setCurrencies(nextList);

    const active = nextList.find(c => c.code.toUpperCase() === currencyCode.toUpperCase());
    if (active) {
      setCurrencySymbol(active.symbol);
      setCurrencyPosition(active.position);
    }

    try {
      await api.admin.settings.update({
        currencies: nextList,
        ...(active ? { currencyCode: active.code, currencySymbol: active.symbol } : {}),
      });
    } catch (err) {
      console.error('Failed to update currency:', err);
    }
  };

  const deleteCurrency = async (code: string) => {
    if (currencies.length <= 1) {
      throw new Error('At least one price sign / currency must be retained for the store.');
    }
    const nextList = currencies.filter(c => c.code.toUpperCase() !== code.toUpperCase());
    let nextActive = nextList.find(c => c.isDefault) || nextList[0];

    setCurrencies(nextList);
    if (currencyCode.toUpperCase() === code.toUpperCase()) {
      setCurrencyCode(nextActive.code);
      setCurrencySymbol(nextActive.symbol);
      setCurrencyPosition(nextActive.position);
    }

    try {
      await api.admin.settings.update({
        currencies: nextList,
        currencyCode: nextActive.code,
        currencySymbol: nextActive.symbol,
      });
    } catch (err) {
      console.error('Failed to delete currency:', err);
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currencySymbol,
        currencyCode,
        currencyPosition,
        currencies,
        formatPrice,
        setActiveCurrency,
        addCurrency,
        updateCurrency,
        deleteCurrency,
        refreshSettings,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
