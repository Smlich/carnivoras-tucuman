import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  fetchAdminGallery,
  fetchAdminGames,
  fetchAdminOrders,
  fetchAdminOverview,
  fetchAdminProducts,
  fetchAdminSettings,
  fetchAdminUsers,
  logoutAdmin,
} from '../../services/admin-api';
import { formatPrice } from '../../utils/format-price';
import CatalogImage from '../CatalogImage';
import AdminGalleryTab from './AdminGalleryTab';
import AdminGamesTab from './AdminGamesTab';
import AdminOrdersAccountTab from './AdminOrdersAccountTab';
import AdminProductsTab from './AdminProductsTab';
import AdminSettingsTab from './AdminSettingsTab';

const TABS = [
  { id: 'overview', label: 'Resumen' },
  { id: 'products', label: 'Catálogo' },
  { id: 'settings', label: 'Textos y Sitio' },
  { id: 'gallery', label: 'Álbum' },
  { id: 'games', label: 'Juegos' },
  { id: 'account', label: 'Pedidos y Cuenta' },
];

export default function AdminDashboard() {
  const { admin, user, enabled, providers, adminModeEnabled, toggleAdminMode, refreshAdminSession, signOut } = useAuth();
  const { reloadSiteData } = useSiteContent();
  const [activeTab, setActiveTab] = useState('overview');
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const tabRefs = useRef({});
  const [data, setData] = useState({
    overview: null,
    settings: null,
    products: [],
    gallery: [],
    games: [],
    orders: [],
    users: [],
  });

  const loadAll = useCallback(async ({ syncSite = false } = {}) => {
    try {
      const [overview, settings, products, gallery, games, orders, users] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminSettings(),
        fetchAdminProducts(),
        fetchAdminGallery(),
        fetchAdminGames(),
        fetchAdminOrders(),
        fetchAdminUsers().catch(() => []),
      ]);
      setData({ overview, settings, products, gallery, games, orders, users: Array.isArray(users) ? users : [] });
      if (syncSite) await reloadSiteData();
    } catch (error) {
      setStatus({ type: 'error', text: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [reloadSiteData]);

  const handleRefreshAfterChange = useCallback(() => loadAll({ syncSite: true }), [loadAll]);

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleLogout() {
    try {
      await logoutAdmin();
      if (admin?.method === 'google' || user) {
        await signOut().catch(() => {});
      }
    } finally {
      await refreshAdminSession();
    }
  }

  const googleActive = Boolean(data.overview?.googleOAuthConfigured || (enabled && providers.includes('google')));

  const productList = Array.isArray(data.products) ? data.products : [];
  const stockBreakdown = productList.reduce(
    (acc, item) => {
      if (item.isActive === false) acc.hidden += 1;
      const statusKey = item.stockStatus || 'ask';
      if (statusKey === 'available') acc.available += 1;
      else if (statusKey === 'unavailable') acc.unavailable += 1;
      else acc.ask += 1;
      return acc;
    },
    { available: 0, ask: 0, unavailable: 0, hidden: 0 },
  );

  const orderList = Array.isArray(data.orders) ? data.orders : [];
  const orderPipeline = orderList.reduce(
    (acc, order) => {
      const amount = Number(order.totalARS) || 0;
      const st = order.status || 'nuevo';
      if (st === 'nuevo' || st === 'en-proceso') {
        acc.pendingCount += 1;
        acc.pendingARS += amount;
      } else if (st === 'confirmado' || st === 'entregado') {
        acc.confirmedCount += 1;
        acc.confirmedARS += amount;
      }
      return acc;
    },
    { pendingCount: 0, pendingARS: 0, confirmedCount: 0, confirmedARS: 0 },
  );

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="page-shell admin-topbar__inner">
          <div className="admin-topbar__brand">
            <CatalogImage src="/images/catalog/logo-dark.png" alt="" className="footer-brand__logo" sizes="44px" />
            <div>
              <strong>Carnívoras Tucumán · Admin</strong>
              <small>{admin?.name} ({admin?.email})</small>
            </div>
          </div>
          <div className="admin-topbar__actions">
            <button
              type="button"
              role="switch"
              aria-checked={adminModeEnabled}
              className={'admin-topbar__mode-toggle' + (adminModeEnabled ? ' is-on' : ' is-off')}
              onClick={toggleAdminMode}
            >
              <span className="admin-mode-toggle__dot" aria-hidden="true" />
              <span>Modo Admin: {adminModeEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <a className="admin-topbar__link" href="/">Ver tienda ↗</a>
            <a className="admin-topbar__link" href="/juegos.html">Probar juegos ↗</a>
            <button type="button" className="admin-topbar__logout" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="page-shell admin-main">
        <nav className="admin-tabs" role="tablist" aria-label="Secciones de administración">
          {TABS.map((tab, index) => (
            <button
              key={tab.id}
              ref={(node) => { tabRefs.current[tab.id] = node; }}
              id={`admin-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`admin-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className={'admin-tab' + (activeTab === tab.id ? ' is-active' : '')}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {status && (
          <div className={'admin-alert ' + (status.type === 'error' ? 'admin-alert--error' : 'admin-alert--success')} role="status">
            <span>{status.text}</span>
            <button type="button" onClick={() => setStatus(null)} aria-label="Cerrar mensaje">×</button>
          </div>
        )}

        {isLoading ? (
          <p className="admin-loading">Cargando panel de administración…</p>
        ) : (
          <div role="tabpanel" id={`admin-panel-${activeTab}`} aria-labelledby={`admin-tab-${activeTab}`}>
            {activeTab === 'overview' && (
              <section className="admin-overview" aria-labelledby="overview-title">
                <h1 id="overview-title" className="visually-hidden">Resumen general del sitio</h1>
                <div className="admin-kpi-grid">
                  <article className="admin-kpi">
                    <span>Visitas reales</span>
                    <strong>{new Intl.NumberFormat('es-AR').format(data.overview?.visitsCount ?? 0)}</strong>
                    <small>
                      Hoy: {new Intl.NumberFormat('es-AR').format(data.overview?.visitsToday ?? 0)} · 7 días: {new Intl.NumberFormat('es-AR').format(data.overview?.visitsLast7Days ?? 0)}
                    </small>
                  </article>
                  <article className="admin-kpi">
                    <span>Productos en catálogo</span>
                    <strong>{data.overview?.activeProducts ?? 0} / {data.overview?.productsTotal ?? 0}</strong>
                    <small>
                      {stockBreakdown.available} disp. · {stockBreakdown.ask} cons. · {stockBreakdown.unavailable} s/stock
                    </small>
                  </article>
                  <article className="admin-kpi">
                    <span>Consultas de pedidos</span>
                    <strong>{orderPipeline.pendingCount} pendientes</strong>
                    <small>
                      {formatPrice(orderPipeline.pendingARS)} pend. · {formatPrice(orderPipeline.confirmedARS)} conf.
                    </small>
                  </article>
                  <article className="admin-kpi">
                    <span>Álbum y Juegos</span>
                    <strong>{data.overview?.galleryTotal ?? 0} fotos · {data.overview?.gamesTotal ?? 0} juegos</strong>
                    <small>Almacenamiento: {data.overview?.storageMode || 'activo'}</small>
                  </article>
                  <article className="admin-kpi">
                    <span>Clientes registrados</span>
                    <strong>{data.overview?.usersTotal ?? data.users.length}</strong>
                    <small>
                      {providers.length > 0
                        ? `Activos: ${providers.map((p) => (p === 'google' ? 'Google' : p === 'facebook' ? 'Facebook' : 'Correo')).join(', ')}`
                        : 'Falta configurar acceso de clientes'}
                    </small>
                  </article>
                </div>

                {Array.isArray(data.overview?.visitsDaily) && data.overview.visitsDaily.length > 0 && (() => {
                  const maxDaily = Math.max(1, ...data.overview.visitsDaily.map((item) => item.count || 0));
                  return (
                    <div className="admin-panel admin-visits-panel">
                      <div className="admin-panel__head">
                        <div>
                          <h2>Visitas reales (últimos 7 días)</h2>
                          <p>Sesiones únicas en hora de Tucumán (sin bots, prerenders ni cuentas de administrador).</p>
                        </div>
                        <span className="admin-tag">
                          Total 7 días: {new Intl.NumberFormat('es-AR').format(data.overview.visitsLast7Days ?? 0)}
                        </span>
                      </div>
                      <div className="admin-visits-chart" role="list" aria-label="Visitas por día en los últimos 7 días">
                        {data.overview.visitsDaily.map((day) => {
                          const heightPct = day.count > 0 ? Math.max(12, Math.round((day.count / maxDaily) * 100)) : 4;
                          return (
                            <div className="admin-visits-bar" role="listitem" key={day.date}>
                              <strong className="admin-visits-bar__count">
                                {new Intl.NumberFormat('es-AR').format(day.count)}
                              </strong>
                              <div className="admin-visits-bar__track" aria-hidden="true">
                                <span
                                  className={'admin-visits-bar__fill' + (day.label === 'Hoy' ? ' is-today' : '')}
                                  style={{ height: `${heightPct}%` }}
                                />
                              </div>
                              <span className="admin-visits-bar__label">{day.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="admin-panel admin-oauth-status">
                  <h2>Acceso y registro de clientes</h2>
                  {googleActive ? (
                    <p>
                      El inicio de sesión con <strong>Google</strong> y el registro con <strong>correo electrónico</strong> están activos.
                      {providers.includes('facebook')
                        ? ' También tenés activo el ingreso con Facebook.'
                        : ' Si sumás FACEBOOK_CLIENT_ID y FACEBOOK_CLIENT_SECRET en Netlify, también se habilita Facebook.'}
                    </p>
                  ) : (
                    <p>
                      Todavía faltan las variables <code>GOOGLE_CLIENT_ID</code> y <code>GOOGLE_CLIENT_SECRET</code> en Netlify (y autorizar el URI <code>{`${window.location.origin}/api/auth/callback/google`}</code> en Google Cloud Console). El registro gratuito con correo funciona automáticamente con <code>USER_SESSION_SECRET</code>.
                    </p>
                  )}
                </div>

                <div className="admin-panel admin-overview__shortcuts">
                  <h2>Accesos rápidos</h2>
                  <div className="admin-head-buttons">
                    <button type="button" className="button button--dark" onClick={() => setActiveTab('products')}>
                      Administrar catálogo
                    </button>
                    <button type="button" className="admin-btn-secondary" onClick={() => setActiveTab('account')}>
                      {orderPipeline.pendingCount > 0
                        ? `Atender ${orderPipeline.pendingCount} ${orderPipeline.pendingCount === 1 ? 'pedido pendiente' : 'pedidos pendientes'}`
                        : 'Ver pedidos y cuenta'}
                    </button>
                    <button type="button" className="admin-btn-secondary" onClick={() => setActiveTab('games')}>
                      Configurar juego / Modo Admin
                    </button>
                    <button type="button" className="admin-btn-secondary" onClick={() => setActiveTab('settings')}>
                      Editar textos y contador
                    </button>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'products' && (
              <AdminProductsTab
                products={data.products}
                featuredIds={data.settings?.featuredProductIds || []}
                onChanged={handleRefreshAfterChange}
                onStatus={setStatus}
              />
            )}

            {activeTab === 'settings' && data.settings && (
              <AdminSettingsTab settings={data.settings} products={data.products} gallery={data.gallery} onChanged={handleRefreshAfterChange} onStatus={setStatus} />
            )}

            {activeTab === 'gallery' && (
              <AdminGalleryTab gallery={data.gallery} onChanged={handleRefreshAfterChange} onStatus={setStatus} />
            )}

            {activeTab === 'games' && (
              <AdminGamesTab games={data.games} onChanged={handleRefreshAfterChange} onStatus={setStatus} />
            )}

            {activeTab === 'account' && (
              <AdminOrdersAccountTab
                adminUser={admin}
                orders={data.orders}
                users={data.users}
                onChanged={handleRefreshAfterChange}
                onAccountChanged={refreshAdminSession}
                onStatus={setStatus}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
