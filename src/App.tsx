import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FounderDashboard } from './components/FounderDashboard';
import { FounderLogin } from './components/FounderLogin';
import { PublicPortal } from './components/PublicPortal';
import { supabase, verifyAuthorizedFounder } from './lib/supabase';
import type { AdminUser } from './types/portal';

type AppRoute = 'public' | 'founder-login' | 'founder-dashboard';

function getRouteFromPath(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/founder-login') return 'founder-login';
  if (normalized === '/founder/dashboard') return 'founder-dashboard';
  return 'public';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    getRouteFromPath(window.location.pathname)
  );
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(
    () => getRouteFromPath(window.location.pathname) !== 'public'
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetPath =
      nextRoute === 'founder-login'
        ? '/founder-login'
        : nextRoute === 'founder-dashboard'
        ? '/founder/dashboard'
        : '/';

    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Protect admin routes: verify active Supabase session & admin_users authorization
  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      if (route === 'public') {
        setIsCheckingAuth(false);
        return;
      }

      setIsCheckingAuth(true);
      const founder = await verifyAuthorizedFounder();
      if (!active) return;

      setAdminUser(founder);
      setIsCheckingAuth(false);

      if (route === 'founder-dashboard' && !founder) {
        navigate('founder-login');
      } else if (route === 'founder-login' && founder) {
        navigate('founder-dashboard');
      }
    };

    verifySession();

    const subscription = supabase?.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      if (!session) {
        setAdminUser(null);
        if (getRouteFromPath(window.location.pathname) === 'founder-dashboard') {
          navigate('founder-login');
        }
        return;
      }
      const founder = await verifyAuthorizedFounder();
      if (!active) return;
      setAdminUser(founder);
      if (!founder && getRouteFromPath(window.location.pathname) === 'founder-dashboard') {
        navigate('founder-login');
      }
    });

    return () => {
      active = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [route, navigate]);

  if (route === 'public') {
    return (
      <PublicPortal
        onOpenFounderLogin={() => navigate('founder-login')}
      />
    );
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080F1E] text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[#DFC073]" />
          <p className="text-sm text-slate-300">Verifying Founder session...</p>
        </div>
      </div>
    );
  }

  if (route === 'founder-dashboard' && adminUser) {
    return (
      <FounderDashboard
        adminUser={adminUser}
        onSignedOut={() => {
          setAdminUser(null);
          navigate('founder-login');
        }}
        onOpenPublicSite={() => navigate('public')}
      />
    );
  }

  return (
    <FounderLogin
      onSuccess={(admin) => {
        setAdminUser(admin);
        navigate('founder-dashboard');
      }}
      onBackToPublic={() => navigate('public')}
    />
  );
}
