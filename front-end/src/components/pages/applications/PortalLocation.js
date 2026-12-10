import React from 'react';
import newellHall from '../../pictures/meadow/newell-hall.webp';

// Keep the map renderer separate so a building/3D view can be added here later.
// Exterior photo: https://newell.ufsa.ufl.edu/ (Newell-Hall-Exterior.jpg).
export default function PortalLocation() {
  return <div className="portal-map">
    <div className="portal-map-destination">
      <p>1700 Stadium Road · Gainesville, FL 32611</p>
    </div>
    <div className="portal-location-media">
    <a className="portal-venue-photo" href="https://newell.ufsa.ufl.edu/" target="_blank" rel="noopener noreferrer" aria-label="Learn more about Newell Hall (opens in a new tab)">
      <img src={newellHall} alt="Newell Hall’s brick exterior and entrance at the University of Florida" width="1440" height="797" loading="lazy" />
      <span className="portal-venue-learn-more" aria-hidden="true">Learn more</span>
    </a>
    <div className="portal-map-viewport">
    <iframe
      id="newell-map"
      tabIndex={0}
      title="Map of Newell Hall and nearby University of Florida campus buildings"
      src="https://maps.google.com/maps?q=Newell%20Hall%2C%20University%20of%20Florida&z=19&t=m&hl=en&output=embed"
      loading="lazy"
      referrerPolicy="no-referrer"
    />
    </div>
    </div>
  </div>;
}
