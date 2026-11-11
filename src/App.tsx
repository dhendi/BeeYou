/**
 * BeeYou: Master Application Entry & Router
 * Strictly isolates Caregiver Controller and Child/User Tablet environments.
 */

import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { isAllAssetsPreloaded, isAppOpenedInSession, markAppOpenedInSession } from './utils/appAssetPreloader';
import { subscribeToLanguage } from './services/translator';

import { CaregiverApp } from './components/CaregiverApp';
import { ChildApp } from './components/ChildApp';
import { ResetPasswordModal } from './components/auth/ResetPasswordModal';
const UniversalWristView = lazy(() => import('./components/watch/UniversalWristView'));

function getActiveRole(): 'caregiver' | 'child' | 'watch' {
  if (typeof window === 'undefined') return 'child';

  // 0. Dedicated Smartwatch Companion view (Wear OS, Apple Watch, wrist browser)
  if (
    window.location.hash.startsWith('#/wrist') ||
    window.location.hash.startsWith('#/watch') ||
    window.location.pathname.startsWith('/wrist') ||
    window.location.pathname.startsWith('/watch')
  ) {
    return 'watch';
  }

  // 1. Port 3001 is dedicated Caregiver Controller Hub
  if (window.location.port === '3001') return 'caregiver';

  // 2. Explicit route /caregiver is dedicated Caregiver Controller
  if (window.location.pathname.startsWith('/caregiver')) return 'caregiver';

  // 3. Explicit URL parameter ?role=caregiver or ?role=child or ?role=watch
  const params = new URLSearchParams(window.location.search);
  const roleParam = params.get('role') || params.get('mode') || params.get('view') || (params.get('caregiver') === 'true' ? 'caregiver' : null);
  if (roleParam === 'watch' || roleParam === 'wrist') return 'watch';
  if (roleParam === 'caregiver') return 'caregiver';
  if (roleParam === 'child') return 'child';

  // 4. Storage checks (if user logged in or switched role)
  const sessionView = sessionStorage.getItem('beeyou_active_device_view') || sessionStorage.getItem('beeyou_user_role');
  if (sessionView === 'watch' || sessionView === 'wrist') return 'watch';
  if (sessionView === 'caregiver') return 'caregiver';
  if (sessionView === 'child' || sessionView === 'child_dependent') return 'child';

  const localView = localStorage.getItem('beeyou_active_device_view') || localStorage.getItem('beeyou_user_role');
  if (localView === 'watch' || localView === 'wrist') return 'watch';
  if (localView === 'caregiver') return 'caregiver';
  if (localView === 'child' || localView === 'child_dependent') return 'child';

  return 'child';
}

export default function App() {
  const [role, setRole] = useState<'caregiver' | 'child' | 'watch'>(getActiveRole);
  // Mobile instant startup: open the app immediately without blocking on network assets
  const [isReady, setIsReady] = useState<boolean>(true);

  // Dedicated in-app Password Reset Handler when launched via email security link
  const [resetCode, setResetCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const p = new URLSearchParams(window.location.search);
    const mode = p.get('mode');
    const oob = p.get('oobCode');
    return (mode === 'resetPassword' || Boolean(oob)) ? (oob || '') : null;
  });

  const handleLoaded = useCallback(() => {
    markAppOpenedInSession();
    setIsReady(true);
  }, []);

  useEffect(() => {
    const handleRoleUpdate = (e?: any) => {
      if (e?.detail?.role) {
        setRole(e.detail.role);
      } else {
        setRole(getActiveRole());
      }
    };

    window.addEventListener('popstate', handleRoleUpdate);
    window.addEventListener('hashchange', handleRoleUpdate);
    window.addEventListener('beeyou_role_change' as any, handleRoleUpdate);
    return () => {
      window.removeEventListener('popstate', handleRoleUpdate);
      window.removeEventListener('hashchange', handleRoleUpdate);
      window.removeEventListener('beeyou_role_change' as any, handleRoleUpdate);
    };
  }, []);

  // Synchronize entire React tree whenever language dictionary updates
  const [langVersion, setLangVersion] = useState<number>(0);
  useEffect(() => {
    return subscribeToLanguage(() => {
      setLangVersion((v) => v + 1);
    });
  }, []);

  // Eagerly prefetch secondary heavy modals after initial mount
  useEffect(() => {
    if (isReady && typeof window !== 'undefined') {
      const timer = setTimeout(() => {
        import('./components/caregiver/CaregiverMainApp').catch(() => {});
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isReady]);

  return (
    <div className="visible animate-fade-in h-full w-full">
      <Suspense fallback={<div className="fixed inset-0 bg-[#FAF7EE] dark:bg-slate-900" />}>
        {role === 'watch' ? (
          <UniversalWristView />
        ) : role === 'caregiver' ? (
          <CaregiverApp key="caregiver-root-app" />
        ) : (
          <ChildApp key="child-root-app" />
        )}
      </Suspense>

      {/* Dedicated Custom Password Reset Interface */}
      {resetCode !== null && (
        <ResetPasswordModal
          isOpen={true}
          oobCode={resetCode}
          onClose={() => setResetCode(null)}
          onSuccessLogin={(email) => {
            setResetCode(null);
            window.dispatchEvent(new CustomEvent('beeyou_open_login', { detail: { email } }));
          }}
          onRequestNewLink={() => {
            setResetCode(null);
            window.dispatchEvent(new CustomEvent('beeyou_open_forgot_password'));
          }}
        />
      )}
    </div>
  );
}
