import { createContext, useContext } from 'react';
export const FixedRouteContext = createContext(false);
export const useFixedRouteHeader = () => useContext(FixedRouteContext);

export type MainTab = 'home'|'chat'|'tracking'|'community';
const repeatListeners=new Set<(tab:MainTab)=>void>();
export function emitMainTabRepeat(tab:MainTab){for(const listener of repeatListeners)listener(tab)}
export function onMainTabRepeat(listener:(tab:MainTab)=>void){repeatListeners.add(listener);return()=>{repeatListeners.delete(listener)}}
