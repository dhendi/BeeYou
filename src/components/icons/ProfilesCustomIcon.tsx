import React from 'react';

interface ProfilesCustomIconProps {
  className?: string;
  size?: number;
}

/**
 * Custom BeeYou Profiles Icon
 * Dual friendly profile silhouettes with soft organic curves and high-contrast styling.
 */
export const ProfilesCustomIcon: React.FC<ProfilesCustomIconProps> = ({
  className = 'w-4 h-4',
  size,
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={size ? { width: size, height: size } : undefined}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Front Primary Profile Silhouette */}
      <circle cx="9" cy="8" r="3.75" />
      <path d="M2.5 19.25C2.5 15.66 5.41 12.75 9 12.75C12.59 12.75 15.5 15.66 15.5 19.25C15.5 19.66 15.16 20 14.75 20H3.25C2.84 20 2.5 19.66 2.5 19.25Z" />

      {/* Secondary Companion Silhouette (Offset Behind) */}
      <circle cx="16.5" cy="8" r="2.75" opacity="0.8" />
      <path
        d="M14.5 13.1C15.3 13.03 16.14 13.15 16.88 13.52C19.23 14.68 20.75 17.11 20.75 19.85C20.75 20.21 20.46 20.5 20.1 20.5H16.65C16.88 19.85 17 19.16 17 18.45C17 16.32 16.03 14.42 14.5 13.1Z"
        opacity="0.8"
      />
    </svg>
  );
};
