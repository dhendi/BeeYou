import React from 'react';
import { SensorySafeModeOverlay } from './SensorySafeModeOverlay';

/**
 * EmergencySensoryModal
 * Renders the sensory emergency feature in full-screen mode.
 * Safety Notice: BeeYou is an assistive aid and does not guarantee delivery or connect to 911. In an emergency, speak directly to an adult or call emergency services.
 */
export const EmergencySensoryModal: React.FC = () => {
  return <SensorySafeModeOverlay />;
};
