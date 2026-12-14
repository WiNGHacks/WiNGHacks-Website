import React from 'react';
import fullFlower from '../pictures/meadow/loading/flower-4.webp';
import threePetals from '../pictures/meadow/loading/flower-3.webp';
import twoPetals from '../pictures/meadow/loading/flower-2.webp';
import onePetal from '../pictures/meadow/loading/flower-1.webp';
import bareFlower from '../pictures/meadow/loading/flower-0.webp';

const frames = [fullFlower, threePetals, twoPetals, onePetal, bareFlower];

export default function LoadingScreen({ message = 'Loading…', frame = 0 }) {
  return <div className="session-screen" role="status" aria-live="polite">
    <div className="session-loading-flower" aria-hidden="true">
      {frames.map((src, index) => <img
        key={src}
        src={src}
        alt=""
        width="160"
        height="160"
        className="session-flower-frame"
        style={{ opacity: index === frame ? 1 : 0 }}
      />)}
    </div>
    <p>{message}</p>
  </div>;
}
