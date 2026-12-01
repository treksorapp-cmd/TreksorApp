import { createContext, useContext, useEffect } from 'react';
export const FixedRouteContext = createContext(false);
export const useFixedRouteHeader = () => useContext(FixedRouteContext);
export type BackAction = (() => void) | undefined;
export const BackActionContext = createContext<(action: BackAction) => void>(() => undefined);
export const useRegisterGlobalBackAction = (action?: () => void) => {
  const register=useContext(BackActionContext);
  useEffect(()=>{register(action);return()=>register(undefined)},[action,register]);
};
