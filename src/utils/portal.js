export const PORTAL_MODE =
  String(import.meta.env.VITE_PORTAL_MODE || 'public').toLowerCase() === 'admin'
    ? 'admin'
    : 'public';

export const IS_ADMIN_PORTAL = PORTAL_MODE === 'admin';

export const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || 'https://aiteammatch.vercel.app';

export const ADMIN_PORTAL_URL =
  import.meta.env.VITE_ADMIN_PORTAL_URL || 'https://aiteammatch-admin.vercel.app';

export const isAdminRole = (role) =>
  role === 'admin' || role === 'super_admin' || role === 'entity_admin';
