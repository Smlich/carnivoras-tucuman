import { useEffect, useMemo, useState } from 'react';
import {
  deleteAdminOrder,
  updateAdminAccount,
  updateAdminOrder,
} from '../../services/admin-api';
import { formatPrice } from '../../utils/format-price';
import { normalizeSearchText } from '../../utils/normalize-text';

const ORDER_STATUSES = [
  { id: 'nuevo', label: 'Nuevo' },
  { id: 'en-proceso', label: 'En proceso' },
  { id: 'confirmado', label: 'Confirmado' },
  { id: 'entregado', label: 'Entregado' },
  { id: 'cancelado', label: 'Cancelado' },
];

function legacyCopyText(text) {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true });
    }
  }
}

function buildOrderReplyText(order) {
  const customer = order.customerName ? ` ${order.customerName}` : '';
  const itemsList = (order.items || [])
    .map((item) => `• ${item.name} × ${item.quantity} (${formatPrice(item.price * item.quantity)})`)
    .join('\n');
  return [
    `Hola${customer}, te escribimos de Carnívoras Tucumán por tu consulta ${order.id}:`,
    ...(itemsList ? [itemsList] : []),
    `Total de referencia: ${formatPrice(order.totalARS)}`,
    ...(order.deliveryMethod ? [`Modalidad solicitada: ${order.deliveryMethod}`] : []),
    'Te confirmamos disponibilidad real y coordinamos la entrega.',
  ].join('\n');
}

function OrderRow({ order, onChanged, onStatus }) {
  const [status, setStatus] = useState(order.status || 'nuevo');
  const [adminNotes, setAdminNotes] = useState(order.adminNotes || '');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStatus(order.status || 'nuevo');
    setAdminNotes(order.adminNotes || '');
  }, [order.adminNotes, order.status]);

  const replyText = useMemo(() => buildOrderReplyText(order), [order]);
  const whatsappPickerHref = 'https://wa.me/?text=' + encodeURIComponent(replyText);

  async function handleCopySummary() {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(replyText);
        ok = true;
      } else {
        ok = legacyCopyText(replyText);
      }
    } catch {
      ok = legacyCopyText(replyText);
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      onStatus({ type: 'error', text: 'No pudimos copiar automáticamente. Podés usar el botón de WhatsApp.' });
    }
  }

  async function savePatch() {
    setBusy(true);
    try {
      await updateAdminOrder(order.id, { status, adminNotes });
      onStatus({ type: 'success', text: `Consulta ${order.id} actualizada.` });
      await onChanged();
    } catch (error) {
      onStatus({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function removeOrder() {
    if (!window.confirm(`¿Eliminar el registro ${order.id}?`)) return;
    setBusy(true);
    try {
      await deleteAdminOrder(order.id);
      onStatus({ type: 'success', text: `Registro ${order.id} eliminado.` });
      await onChanged();
    } catch (error) {
      onStatus({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="admin-order-card">
      <div className="admin-order-card__top">
        <div className="admin-order-card__meta">
          <strong>{order.id}</strong>
          <span>{order.customerName ? ` · ${order.customerName}` : ''}</span>
          <small> · {new Date(order.createdAt).toLocaleString('es-AR')}</small>
          <span className={'admin-tag ' + ((order.googleRegistered || order.accountRegistered) ? 'admin-tag--google' : 'admin-tag--muted')}>
            {order.authProvider === 'facebook'
              ? `Registrado con Facebook${order.customerEmail ? ` (${order.customerEmail})` : ''}`
              : order.authProvider === 'email'
                ? `Cuenta con correo${order.customerEmail ? ` (${order.customerEmail})` : ''}`
                : order.googleRegistered
                  ? `Registrado con Google${order.customerEmail ? ` (${order.customerEmail})` : ''}`
                  : order.accountRegistered
                    ? `Cuenta activa${order.customerEmail ? ` (${order.customerEmail})` : ''}`
                    : 'Sin cuenta iniciada'}
          </span>
          {order.deliveryMethod && (
            <span className="admin-tag admin-tag--delivery">Entrega: {order.deliveryMethod}</span>
          )}
        </div>
        <strong>{formatPrice(order.totalARS)}</strong>
      </div>
      <ul className="admin-order-card__items">
        {(order.items || []).map((item) => (
          <li key={item.id}>{item.name} × {item.quantity} ({formatPrice(item.price * item.quantity)})</li>
        ))}
      </ul>
      {order.notes && <p className="admin-order-card__notes">Nota del cliente: {order.notes}</p>}
      <div className="admin-order-card__actions">
        <button type="button" className="admin-btn-secondary admin-copy-btn" onClick={handleCopySummary}>
          {copied ? '✓ Copiado' : 'Copiar resumen'}
        </button>
        <a
          className="admin-whatsapp-btn"
          href={whatsappPickerHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          Responder por WhatsApp ↗
        </a>
      </div>
      <div className="admin-order-card__controls">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={'Estado de ' + order.id}>
          {ORDER_STATUSES.map((opt) => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Notas internas (ej. coordina entrega jueves)"
        />
        <button type="button" className="admin-btn-secondary" onClick={savePatch} disabled={busy}>Guardar</button>
        <button type="button" className="admin-btn-danger" onClick={removeOrder} disabled={busy}>Borrar</button>
      </div>
    </article>
  );
}

export default function AdminOrdersAccountTab({ adminUser, orders, users = [], onChanged, onAccountChanged, onStatus }) {
  const [statusFilter, setStatusFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [email, setEmail] = useState(adminUser?.email || '');
  const [name, setName] = useState(adminUser?.name || 'Administrador');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    setEmail(adminUser?.email || '');
    setName(adminUser?.name || 'Administrador');
  }, [adminUser?.email, adminUser?.name]);

  const pipeline = useMemo(() => orders.reduce(
    (acc, order) => {
      const total = Number(order.totalARS) || 0;
      const st = order.status || 'nuevo';
      if (st === 'nuevo' || st === 'en-proceso') {
        acc.pendingCount += 1;
        acc.pendingARS += total;
      } else if (st === 'confirmado' || st === 'entregado') {
        acc.confirmedCount += 1;
        acc.confirmedARS += total;
      }
      return acc;
    },
    { pendingCount: 0, pendingARS: 0, confirmedCount: 0, confirmedARS: 0 },
  ), [orders]);

  const filteredOrders = useMemo(() => {
    const query = normalizeSearchText(searchTerm);
    return orders.filter((order) => {
      if (statusFilter !== 'todos' && (order.status || 'nuevo') !== statusFilter) return false;
      if (!query) return true;
      const itemNames = (order.items || []).map((item) => item.name).join(' ');
      const haystack = normalizeSearchText(
        [order.id, order.customerName, order.customerEmail, order.deliveryMethod, order.notes, order.adminNotes, itemNames].join(' '),
      );
      return haystack.includes(query);
    });
  }, [orders, statusFilter, searchTerm]);

  async function handleAccountSubmit(event) {
    event.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      onStatus({ type: 'error', text: 'La nueva contraseña y su confirmación no coinciden.' });
      return;
    }

    setSavingAccount(true);
    try {
      await updateAdminAccount({
        email,
        name,
        currentPassword,
        newPassword: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onStatus({ type: 'success', text: 'Datos y seguridad de la cuenta de administrador actualizados.' });
      await onAccountChanged();
    } catch (error) {
      onStatus({ type: 'error', text: error.message });
    } finally {
      setSavingAccount(false);
    }
  }

  return (
    <div className="admin-split">
      <div className="admin-settings-stack">
        <section className="admin-panel">
          <h2>Consultas y pedidos recibidos ({orders.length})</h2>
          <p>Cada consulta enviada desde «Mi pedido → WhatsApp» queda registrada acá con nombre y estado de cuenta.</p>

          {orders.length > 0 && (
            <>
              <div className="admin-pipeline-bar" aria-label="Resumen comercial de consultas">
                <div className="admin-pipeline-stat">
                  <span>Consultas totales</span>
                  <strong>{orders.length}</strong>
                </div>
                <div className="admin-pipeline-stat">
                  <span>Pendientes ({pipeline.pendingCount})</span>
                  <strong>{formatPrice(pipeline.pendingARS)}</strong>
                </div>
                <div className="admin-pipeline-stat">
                  <span>Confirmados / Entregados ({pipeline.confirmedCount})</span>
                  <strong>{formatPrice(pipeline.confirmedARS)}</strong>
                </div>
              </div>

              <div className="admin-search-box">
                <label className="visually-hidden" htmlFor="admin-orders-search">Buscar consultas y pedidos</label>
                <input
                  id="admin-orders-search"
                  type="search"
                  className="admin-search-input"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por PED-, nombre, email, entrega o notas…"
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="admin-search-clear"
                    onClick={() => setSearchTerm('')}
                    aria-label="Limpiar búsqueda de pedidos"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="admin-order-filters" role="group" aria-label="Filtrar consultas por estado">
                <button
                  type="button"
                  className={'admin-filter-chip' + (statusFilter === 'todos' ? ' is-active' : '')}
                  aria-pressed={statusFilter === 'todos'}
                  onClick={() => setStatusFilter('todos')}
                >
                  Todos ({orders.length})
                </button>
                {ORDER_STATUSES.map((opt) => {
                  const count = orders.filter((order) => (order.status || 'nuevo') === opt.id).length;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={'admin-filter-chip' + (statusFilter === opt.id ? ' is-active' : '')}
                      aria-pressed={statusFilter === opt.id}
                      onClick={() => setStatusFilter(opt.id)}
                    >
                      {opt.label} ({count})
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {orders.length === 0 ? (
            <p className="admin-empty">Todavía no hay consultas registradas.</p>
          ) : filteredOrders.length === 0 ? (
            <p className="admin-empty">No hay consultas que coincidan con ese filtro o búsqueda.</p>
          ) : (
            <div className="admin-orders-list">
              {filteredOrders.map((order) => (
                <OrderRow key={order.id} order={order} onChanged={onChanged} onStatus={onStatus} />
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel">
          <h2>Clientes registrados ({users.length})</h2>
          <p>Personas que ingresaron con Google, Facebook o correo en el sitio o desde la zona de juegos.</p>

          {users.length === 0 ? (
            <p className="admin-empty">Todavía no hay clientes registrados.</p>
          ) : (
            <div className="admin-list">
              {users.map((customer) => {
                const providerLabel = customer.provider === 'facebook'
                  ? 'Facebook'
                  : customer.provider === 'email'
                    ? 'Correo'
                    : 'Google';
                return (
                  <article className="admin-item-row" key={customer.id || customer.email}>
                    <div className="admin-item-row__info">
                      <div className="admin-item-row__title">
                        <strong>{customer.name || 'Cliente'}</strong>
                        <span className="admin-tag admin-tag--google">{providerLabel}</span>
                      </div>
                      <small>{customer.email}</small>
                      {customer.lastLoginAt && (
                        <small>Último acceso: {new Date(customer.lastLoginAt).toLocaleString('es-AR')}</small>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="admin-panel">
        <h2>Cuenta y Seguridad</h2>
        <p>Cambiá el correo de administrador, el nombre visible o tu contraseña cuando quieras.</p>

        <form className="admin-form" onSubmit={handleAccountSubmit}>
          <label className="admin-field">
            <span>Correo de administrador</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="admin-field">
            <span>Nombre visible</span>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="admin-field">
            <span>
              {adminUser?.method === 'google'
                ? 'Contraseña actual (si ya tenías clave local)'
                : 'Contraseña actual (para confirmar)'}
            </span>
            <input
              type="password"
              required={adminUser?.method !== 'google'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Nueva contraseña (opcional, mínimo 8 caracteres)</span>
            <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Dejá vacío para mantener la actual" />
          </label>
          <label className="admin-field">
            <span>Confirmar nueva contraseña</span>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </label>

          <button type="submit" className="button button--dark" disabled={savingAccount}>
            {savingAccount ? 'Actualizando…' : 'Actualizar cuenta de administrador'}
          </button>
        </form>
      </section>
    </div>
  );
}
