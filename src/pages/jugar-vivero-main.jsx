import { StrictMode, Suspense, lazy, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../games/vivero-carnivoro/vivero.css';
import { AuthProvider, useAuth } from '../context/AuthContext';

const ViveroCarnivoroGame = lazy(() =>
  import('../games/vivero-carnivoro/vivero-embed').then((module) => ({
    default: module.ViveroCarnivoroGame,
  })),
);

function OptionalLoginModal({ gameTitle, returnTo, onClose }) {
  const {
    isStaticPreview,
    enabled,
    providers,
    signInWithProvider,
    signInWithEmail,
    registerWithEmail,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [emailMode, setEmailMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const googleAvailable = !isStaticPreview && enabled && providers.includes('google');
  const facebookAvailable = !isStaticPreview && enabled && providers.includes('facebook');
  const emailAvailable = !isStaticPreview && enabled && providers.includes('email');
  const anyAuthAvailable = googleAvailable || facebookAvailable || emailAvailable;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vivero-guest-login-title"
    >
      <section className="relative w-full max-w-md rounded-2xl border border-lime-400/30 bg-gradient-to-b from-[#0b1c19] to-[#05100e] p-6 text-center text-slate-100 shadow-[0_10px_0_#030807,0_24px_56px_rgba(0,0,0,0.65)] space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana de inicio de sesión"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-lime-400 hover:text-white cursor-pointer"
        >
          ✕
        </button>
        <p className="text-xs font-mono uppercase tracking-widest text-lime-300">Ranking online opcional</p>
        <h2 id="vivero-guest-login-title" className="text-xl font-display font-extrabold text-white">{gameTitle}</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Ya podés jugar en modo invitado con ranking local. Si querés competir en el ranking oficial online, iniciá sesión gratis:
        </p>
        {anyAuthAvailable ? (
          <div className="space-y-3 text-left">
            {googleAvailable && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setAuthError('');
                  setSigningIn(true);
                  signInWithProvider('google', returnTo).catch(() => {
                    setAuthError('No pudimos conectar con Google. Probá nuevamente.');
                    setSigningIn(false);
                  });
                }}
                className="w-full rounded-xl bg-[#b7f43e] px-5 py-3 text-sm font-extrabold text-[#051610] hover:bg-[#c8f451] cursor-pointer disabled:opacity-60"
              >
                {signingIn ? 'Conectando con Google…' : 'Continuar con Google'}
              </button>
            )}
            {facebookAvailable && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setAuthError('');
                  setSigningIn(true);
                  signInWithProvider('facebook', returnTo).catch(() => {
                    setAuthError('No pudimos conectar con Facebook. Probá nuevamente.');
                    setSigningIn(false);
                  });
                }}
                className="w-full rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#166fe5] cursor-pointer disabled:opacity-60"
              >
                Continuar con Facebook
              </button>
            )}
            {emailAvailable && (
              <div className="pt-2 border-t border-slate-700/70 space-y-3">
                <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Acceso con correo">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={emailMode === 'login'}
                    onClick={() => {
                      setEmailMode('login');
                      setAuthError('');
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
                      emailMode === 'login'
                        ? 'bg-lime-300/20 text-lime-200 border border-lime-300/60'
                        : 'bg-slate-900/60 text-slate-300 border border-slate-700'
                    }`}
                  >
                    Ingresar
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={emailMode === 'register'}
                    onClick={() => {
                      setEmailMode('register');
                      setAuthError('');
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
                      emailMode === 'register'
                        ? 'bg-lime-300/20 text-lime-200 border border-lime-300/60'
                        : 'bg-slate-900/60 text-slate-300 border border-slate-700'
                    }`}
                  >
                    Crear cuenta
                  </button>
                </div>
                <form
                  className="space-y-2.5"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    setAuthError('');
                    setSigningIn(true);
                    try {
                      if (emailMode === 'register') {
                        await registerWithEmail({ name, email, password });
                      } else {
                        await signInWithEmail({ email, password });
                      }
                      onClose();
                    } catch (error) {
                      setAuthError(error?.message || 'No pudimos completar el ingreso.');
                      setSigningIn(false);
                    }
                  }}
                >
                  {emailMode === 'register' && (
                    <input
                      type="text"
                      name="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Tu nombre"
                      aria-label="Tu nombre"
                      autoComplete="name"
                      minLength={2}
                      maxLength={80}
                      required
                      disabled={signingIn}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
                    />
                  )}
                  <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="tu@correo.com"
                    aria-label="Correo electrónico"
                    autoComplete="email"
                    maxLength={160}
                    required
                    disabled={signingIn}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
                  />
                  <input
                    type="password"
                    name="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={emailMode === 'register' ? 'Contraseña (mín. 8 caracteres)' : 'Tu contraseña'}
                    aria-label="Contraseña"
                    autoComplete={emailMode === 'register' ? 'new-password' : 'current-password'}
                    minLength={emailMode === 'register' ? 8 : 1}
                    maxLength={200}
                    required
                    disabled={signingIn}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full rounded-xl border border-lime-300/60 bg-slate-900 px-5 py-2.5 text-sm font-bold text-lime-200 hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                  >
                    {emailMode === 'register' ? 'Crear cuenta y guardar récord' : 'Entrar con correo'}
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            El inicio de sesión no está disponible en este momento. Podés seguir jugando en modo invitado.
          </p>
        )}
        {authError && <p className="text-xs font-semibold text-rose-300">{authError}</p>}
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-slate-300 underline hover:text-white cursor-pointer"
        >
          Seguir jugando como invitado
        </button>
      </section>
    </div>
  );
}

function ViveroPlayerWorkspace() {
  const {
    isStaticPreview,
    isLoading,
    isAdminLoading,
    enabled,
    providers,
    user,
    admin,
    hasAdminAccess,
    adminModeEnabled,
    toggleAdminMode,
  } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);

  if (isLoading || isAdminLoading) {
    return (
      <main className="min-h-dvh grid place-items-center bg-[#3a2244] text-slate-100 p-6 text-center">
        <div className="space-y-3 max-w-md">
          <p className="text-sm font-mono uppercase tracking-widest text-lime-300">Carnívoras Tucumán</p>
          <p className="text-lg font-display font-bold">Preparando Vivero Carnívoro…</p>
        </div>
      </main>
    );
  }

  const hasOnlineSession = Boolean(user || hasAdminAccess);
  const isGuest = !hasOnlineSession;
  const effectiveIsAdmin = Boolean(hasAdminAccess && adminModeEnabled);
  const playerName = (effectiveIsAdmin ? admin?.name : user?.name) || user?.name || admin?.name || 'Invitado';
  const anyAuthAvailable = !isStaticPreview && enabled && (providers.includes('google') || providers.includes('facebook') || providers.includes('email'));

  return (
    <div className="relative w-full h-dvh overflow-hidden">
      <div className="vivero-floating-nav fixed top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)] left-3 sm:top-auto sm:bottom-2.5 sm:left-3 z-30 flex flex-wrap items-center gap-1.5">
        <a
          href="/juegos.html"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1a151c] bg-[#241926]/90 px-2.5 py-1 text-[11px] font-bold text-[#fffdf5] shadow-lg backdrop-blur hover:border-lime-400/70 hover:text-lime-200"
        >
          ← Volver a la tienda
        </a>

        {isGuest && anyAuthAvailable && (
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400/60 bg-[#241926]/92 px-2.5 py-1 text-[11px] font-bold text-lime-200 shadow-lg backdrop-blur hover:border-lime-300 hover:text-white cursor-pointer"
          >
            Modo Invitado · Guardar récord
          </button>
        )}

        {hasAdminAccess && (
          <button
            type="button"
            role="switch"
            aria-checked={adminModeEnabled}
            aria-label={adminModeEnabled ? 'Desactivar modo administrador' : 'Activar modo administrador'}
            onClick={toggleAdminMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold shadow-lg backdrop-blur cursor-pointer transition-colors ${
              adminModeEnabled
                ? 'border-lime-400/70 bg-lime-400/20 text-lime-200 hover:bg-lime-400/30'
                : 'border-slate-600/80 bg-[#241926]/90 text-slate-300 hover:border-slate-400 hover:text-white'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${adminModeEnabled ? 'bg-lime-400 shadow-[0_0_8px_#a3e635]' : 'bg-slate-500'}`}
            />
            <span>Modo Admin: {adminModeEnabled ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>

      <Suspense
        fallback={(
          <main className="min-h-dvh grid place-items-center bg-[#3a2244] text-slate-100 p-6 text-center">
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest text-lime-300">Carnívoras Tucumán</p>
              <p className="text-lg font-display font-bold">Cargando Vivero Carnívoro…</p>
            </div>
          </main>
        )}
      >
        <ViveroCarnivoroGame
          playerName={playerName}
          isAdmin={effectiveIsAdmin}
          role={effectiveIsAdmin ? 'admin' : 'player'}
          useOnlineLeaderboard={hasOnlineSession}
          assetBasePath="/"
        />
      </Suspense>

      {showLoginModal && isGuest && (
        <OptionalLoginModal
          gameTitle="Vivero Carnívoro"
          returnTo="/jugar-vivero.html"
          onClose={() => setShowLoginModal(false)}
        />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ViveroPlayerWorkspace />
    </AuthProvider>
  </StrictMode>,
);
