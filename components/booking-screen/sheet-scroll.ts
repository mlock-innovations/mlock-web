import { createContext, useContext } from 'react';

/** How far the sheet's content has been scrolled, as 0 (top) to 1 (past the collapse distance). */
export const SheetScrollContext = createContext(0);

export function useSheetScrollProgress(): number {
  return useContext(SheetScrollContext);
}
