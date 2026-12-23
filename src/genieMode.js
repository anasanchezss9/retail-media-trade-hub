import { createContext, useContext } from 'react';

export const GenieModeContext = createContext({ available: false, mode: 'offline', setMode: () => {}, spaceId: null });
export const useGenieMode = () => useContext(GenieModeContext);
