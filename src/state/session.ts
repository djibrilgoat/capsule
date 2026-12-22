import { createContext, useContext } from 'react';

/**
 * Session (fournie par App.tsx).
 * signOut : « Verrouiller ». Sans mot de passe, propose d'abord d'en choisir un.
 * fermer : referme tout de suite la capsule (après une suppression de compte, par exemple).
 */
export const SessionCtx = createContext<{ signOut: () => void; fermer: () => void }>({ signOut: () => undefined, fermer: () => undefined });
export const useSession = () => useContext(SessionCtx);
