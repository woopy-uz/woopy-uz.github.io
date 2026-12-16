import { MotionConfig } from 'motion/react';
import { LocaleProvider } from '@/context/LocaleContext';
import { CartProvider } from '@/context/CartContext';
import { ShopperProvider } from '@/context/ShopperContext';
import { StorefrontApp } from '@/components/StorefrontApp';
import { AdminApp } from '@/admin/AdminApp';

/**
 * Admin portal is activated ONLY when the server dynamically injects
 * `<meta name="woopy-portal" content="enabled" />` on the exact secret ADMIN_PATH.
 * Zero admin URLs are ever embedded in client JavaScript bundles.
 */
function isAdminPortalInjected(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    document.querySelector('meta[name="woopy-portal"]')?.getAttribute('content') === 'enabled'
  );
}

export function App() {
  const adminMode = isAdminPortalInjected();

  return (
    <MotionConfig reducedMotion="user">
      <LocaleProvider>
        <ShopperProvider>
          <CartProvider>
            {adminMode ? (
              <AdminApp onBackToStore={() => window.location.assign('/')} />
            ) : (
              <StorefrontApp />
            )}
          </CartProvider>
        </ShopperProvider>
      </LocaleProvider>
    </MotionConfig>
  );
}
