import React, { useEffect, useRef } from 'react';
import { markAppOpenedInSession } from '../utils/appAssetPreloader';

interface AppLoadingScreenProps {
  onLoaded: () => void;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({ onLoaded }) => {
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  useEffect(() => {
    markAppOpenedInSession();
    // Instant launch: complete immediately with zero blocking progress bar (< 200ms)
    const timer = setTimeout(() => {
      onLoadedRef.current();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return null;
};
