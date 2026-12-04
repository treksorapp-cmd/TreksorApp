import { createContext, useContext } from 'react';
export const FixedRouteContext = createContext(false);
export const useFixedRouteHeader = () => useContext(FixedRouteContext);

// Explicit re-selection of a destination already on screen.
const scrollTopListeners = new Set<(path:string)=>void>();
export function requestRouteScrollTop(path:string){for(const listener of scrollTopListeners)listener(path)}
export function onRouteScrollTop(listener:(path:string)=>void){scrollTopListeners.add(listener);return()=>{scrollTopListeners.delete(listener)}}
