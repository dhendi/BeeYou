import React from 'react';
import { CaregiverMainApp } from './caregiver/CaregiverMainApp';

/**
 * Legacy ParentDashboard wrapper.
 * The old monolithic modal is retired in favor of the dedicated CaregiverMainApp.
 * This forwarding component ensures zero broken imports or test regressions while
 * eliminating legacy code bloat.
 */
export const ParentDashboard: React.FC = () => {
  return <CaregiverMainApp />;
};

export default ParentDashboard;
