import { createContext, useContext } from 'react';

/** Session : verrouiller Capsule depuis n'importe quel écran (fourni par App.tsx). */
export const SessionCtx = createContext<{ signOut: () => void }>({ signOut: () => undefined });
export const useSession = () => useContext(SessionCtx);
