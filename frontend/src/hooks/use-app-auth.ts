import { createContext, useContext } from "react";

export interface AppAuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  getToken: () => Promise<string | null>;
}

const DEFAULT_AUTH_STATE: AppAuthState = {
  isLoaded: true,
  isSignedIn: false,
  userId: null,
  getToken: () => Promise.resolve(null),
};

export const AppAuthContext = createContext<AppAuthState>(DEFAULT_AUTH_STATE);

export function useAppAuth(): AppAuthState {
  return useContext(AppAuthContext);
}
