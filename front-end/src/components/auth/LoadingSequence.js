import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from 'react';
import LoadingScreen from './LoadingScreen';

const LoadingContext = createContext(null);

// Keep the visual mounted after a request finishes so its remaining petals can
// disappear quickly. Request completion is independent of animation completion.
export function LoadingSequence({ children }) {
  const [requests, setRequests] = useState(0);
  const [visible, setVisible] = useState(false);
  const [frame, setFrame] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false);
  const register = useCallback(() => {
    setRequests(count => count + 1);
    setVisible(true);
    return () => setRequests(count => Math.max(0, count - 1));
  }, []);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const change = () => setReducedMotion(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      setFrame(0);
      if (!requests) setVisible(false);
      return;
    }
    const timer = setTimeout(() => {
      if (!requests && frame === 4) {
        setVisible(false);
        setFrame(0);
      } else {
        setFrame(value => (value + 1) % 5);
      }
    }, requests ? 800 : 80);
    return () => clearTimeout(timer);
  }, [requests, visible, frame, reducedMotion]);

  return <LoadingContext.Provider value={register}>
    <div hidden={visible}>{children}</div>
    {visible && <LoadingScreen frame={frame} />}
  </LoadingContext.Provider>;
}

export function LoadingSignal() {
  const register = useContext(LoadingContext);
  useLayoutEffect(() => register?.(), [register]);
  return register ? null : <LoadingScreen />;
}
