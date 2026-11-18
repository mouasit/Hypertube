import { createContext, useState } from 'react';

export const SearchContext = createContext<{
  searchValue: string;
  setSearchValue: React.Dispatch<React.SetStateAction<string>>;
}>({
  searchValue: '',
  setSearchValue: () => {},
});

export function SearchContextProvider({ children }: { children: React.ReactNode }) {
  const [searchValue, setSearchValue] = useState<string>('');
  return (
    <SearchContext.Provider value={{ searchValue, setSearchValue }}>
      {children}
    </SearchContext.Provider>
  );
}
