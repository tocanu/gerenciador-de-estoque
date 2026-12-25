import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Wallet, Receipt, Shirt, Boxes, Truck, Building2, Landmark, Users, CreditCard,
  ChartColumn, Tag, Settings, LogOut, Lock, LockOpen, Moon, Sun,
} from 'lucide-react';
import logo from './assets/hering.png';
import { api } from './api';
import { Field, Loading, useConfirm, useToast } from './components/ui';
import { legacyProducts, markLegacyDone } from './lib/legacy';
import PDV from './pages/PDV';
import Clientes from './pages/Clientes';

// Cada tela só é carregada quando é aberta.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Caixa = lazy(() => import('./pages/Caixa'));
const Vendas = lazy(() => import('./pages/Vendas'));
const Produtos = lazy(() => import('./pages/Produtos'));
const Estoque = lazy(() => import('./pages/Estoque'));
const Compras = lazy(() => import('./pages/Compras'));
const Fornecedores = lazy(() => import('./pages/Fornecedores'));
const Financeiro = lazy(() => import('./pages/Financeiro'));
const ClienteDetalhe = lazy(() => import('./pages/ClienteDetalhe'));
const Crediario = lazy(() => import('./pages/Crediario'));
const Relatorios = lazy(() => import('./pages/Relatorios'));
const Promocoes = lazy(() => import('./pages/Promocoes'));
const Configuracoes = lazy(() => import('./pages/Configuracoes'));

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const NAV = [
  { to: '/painel', label: 'Painel', icon: LayoutDashboard, admin: true },
  { to: '/caixa', label: 'Caixa', icon: Wallet },
  { to: '/vendas', label: 'Vendas e trocas', icon: Receipt },
  { section: 'Mercadorias' },
  { to: '/produtos', label: 'Produtos', icon: Shirt },
  { to: '/estoque', label: 'Estoque', icon: Boxes },
  { to: '/compras', label: 'Compras', icon: Truck, admin: true },
  { to: '/fornecedores', label: 'Fornecedores', icon: Building2, admin: true },
  { to: '/promocoes', label: 'Promoções', icon: Tag },
  { section: 'Clientes' },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/crediario', label: 'Crediário', icon: CreditCard, badge: 'overdue' },
  { section: 'Gestão', admin: true },
  { to: '/financeiro', label: 'Financeiro', icon: Landmark, admin: true },
  { to: '/relatorios', label: 'Relatórios', icon: ChartColumn, admin: true },
  { to: '/configuracoes', label: 'Configurações', icon: Settings, admin: true },
];

function Login({ status, onLogged }) {
  const setup = status.needsSetup;
  const [form, setForm] = useState({ storeName: '', name: '', username: '', password: '', password2: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (setup && form.password !== form.password2) { setError('As senhas não conferem.'); return; }
    setBusy(true);
    try {
      const user = await api(setup ? 'auth.setup' : 'auth.login', form);
      onLogged(user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <div className="entry">
      <div className="entry-brand"><img src={logo} width="230" height="181" alt="" /><b translate="no">Hering</b><span>Gerenciador de Estoque</span></div>
      <form onSubmit={submit}>
        <h1>{setup ? 'Configurar a loja' : status.storeName}</h1>
        <div className="muted" style={{ marginBottom: 20 }}>{setup ? 'Crie o usuário do dono. Ele tem acesso a tudo e cadastra os vendedores.' : 'Entre com seu usuário para continuar.'}</div>
        <div className="col" style={{ gap: 14 }}>
          {setup && <Field label="Nome da loja"><input className="input" name="store" autoComplete="organization" required autoFocus value={form.storeName} onChange={set('storeName')} /></Field>}
          {setup && <Field label="Seu nome"><input className="input" name="name" autoComplete="name" required value={form.name} onChange={set('name')} /></Field>}
          <Field label="Usuário"><input className="input" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus={!setup} value={form.username} onChange={set('username')} /></Field>
          <Field label="Senha"><input className="input" name="password" autoComplete={setup ? 'new-password' : 'current-password'} type="password" required value={form.password} onChange={set('password')} /></Field>
          {setup && <Field label="Repita a senha"><input className="input" name="password2" autoComplete="new-password" type="password" required value={form.password2} onChange={set('password2')} /></Field>}
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{setup ? 'Criar e entrar' : 'Entrar'}</button>
        </div>
      </form>
    </div>
  );
}

function Layout({ children }) {
  const { user, settings, cash, logout, overdueCount } = useApp();
  const loc = useLocation();
  const base = '/' + loc.pathname.split('/')[1];
  const isAdmin = user.role === 'admin';
  const flush = base === '/pdv';
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  function toggleDark() {
    document.documentElement.classList.toggle('dark', !dark);
    localStorage.setItem('darkMode', String(!dark));
    setDark(!dark);
  }
  // No celular o menu desliza: traz o item aberto para a vista.
  useEffect(() => { document.querySelector('.nav-link.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [base]);
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <img src={logo} width="42" height="33" alt="" />
          <div className="brand-text">
          <div className="brand-name" translate="no">Hering</div>
          <div className="brand-store" title={settings.store_name}>{settings.store_name}</div>
          </div>
        </div>
        <NavLink to="/pdv" className="sell-link">Vender</NavLink>
        <NavLink to="/caixa" className="cash-link" title={cash ? 'Caixa aberto' : 'Caixa fechado'}>{cash ? <LockOpen size={15} /> : <Lock size={15} />}<span className="nav-label">{cash ? 'Caixa aberto' : 'Caixa fechado'}</span></NavLink>
        {NAV.filter((n) => isAdmin || !n.admin).map((n, i) => n.section
          ? <div key={i} className="nav-section" />
          : (
            <NavLink key={n.to} to={n.to} title={n.label} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /><span className="nav-label">{n.label}</span>
              {n.badge === 'overdue' && overdueCount > 0 && <span className="nav-badge">{overdueCount}</span>}
            </NavLink>
          ))}
        <div className="sidebar-footer">
          <div className="sidebar-user"><b title={user.name}>{user.name}</b><span>{isAdmin ? 'Administrador' : 'Vendedor'}</span></div>
          <button className="rail-btn" onClick={toggleDark} title={dark ? 'Usar tema claro' : 'Usar tema escuro'} aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="rail-btn" onClick={logout} title="Sair" aria-label="Sair"><LogOut size={18} /></button>
        </div>
      </aside>
      <div className="main">
        <div className={`content ${flush ? 'flush' : ''}`}><Suspense fallback={<Loading />}>{children}</Suspense></div>
      </div>
    </div>
  );
}

export default function App() {
  const [status, setStatus] = useState(null);
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [cash, setCash] = useState(null);
  const [overdueCount, setOverdueCount] = useState(0);
  const [bootError, setBootError] = useState('');
  const confirm = useConfirm();
  const toast = useToast();

  const reloadSettings = useCallback(async () => setSettings(await api('settings.get')), []);
  const reloadCash = useCallback(async () => {
    setCash(await api('cash.current'));
    try {
      const list = await api('installments.list', { status: 'vencida' });
      setOverdueCount(new Set(list.map((i) => i.customer_id)).size);
    } catch (e) { /* ignora */ }
  }, []);

  useEffect(() => {
    api('auth.status').then((s) => { setStatus(s); if (s.user) setUser(s.user); })
      .catch((e) => setBootError(e.message));
  }, []);
  useEffect(() => {
    // Sessão encerrada no servidor (reinício, usuário desativado): volta para a tela de entrada.
    const onExpired = () => { setUser(null); setSettings(null); api('auth.status').then(setStatus).catch(() => {}); };
    window.addEventListener('login-expirado', onExpired);
    return () => window.removeEventListener('login-expirado', onExpired);
  }, []);
  useEffect(() => {
    if (user?.role !== 'admin') return;
    const list = legacyProducts(localStorage);
    if (!list.length) return;
    (async () => {
      const yes = await confirm({ title: 'Produtos da versão antiga', confirmText: 'Trazer produtos', message: `Encontrei ${list.length} produto(s) da versão antiga neste navegador. Quer trazer para o sistema novo?\n\nOs dados antigos continuam guardados.` });
      if (!yes) return;
      try {
        const n = await api('products.importLegacy', { list });
        markLegacyDone(localStorage);
        toast.success(`${n} produto(s) trazidos!`);
        window.location.hash = '#/produtos';
      } catch (e) {
        if (e.message.includes('já tem produtos')) markLegacyDone(localStorage);
        toast.error(e.message);
      }
    })();
  }, [user, confirm, toast]);
  useEffect(() => {
    if (user) { reloadSettings(); reloadCash(); }
  }, [user, reloadSettings, reloadCash]);

  async function logout() {
    await api('auth.logout');
    setUser(null); setSettings(null);
    setStatus(await api('auth.status'));
  }

  if (bootError) return <div className="login-page"><div className="alert alert-danger">Não foi possível iniciar: {bootError}</div></div>;
  if (!status) return null;
  if (!user) return <Login status={status} onLogged={setUser} />;
  if (!settings) return null;

  const isAdmin = user.role === 'admin';
  const home = isAdmin ? '/painel' : '/pdv';
  const adminOnly = (el) => (isAdmin ? el : <Navigate to="/pdv" replace />);

  return (
    <AppCtx.Provider value={{ user, isAdmin, settings, reloadSettings, cash, reloadCash, logout, overdueCount }}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          <Route path="/painel" element={adminOnly(<Dashboard />)} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/caixa" element={<Caixa />} />
          <Route path="/vendas" element={<Vendas />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/estoque" element={<Estoque />} />
          <Route path="/compras" element={adminOnly(<Compras />)} />
          <Route path="/fornecedores" element={adminOnly(<Fornecedores />)} />
          <Route path="/promocoes" element={<Promocoes />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/clientes/:id" element={<ClienteDetalhe />} />
          <Route path="/crediario" element={<Crediario />} />
          <Route path="/financeiro" element={adminOnly(<Financeiro />)} />
          <Route path="/relatorios" element={adminOnly(<Relatorios />)} />
          <Route path="/configuracoes" element={adminOnly(<Configuracoes />)} />
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </Layout>
    </AppCtx.Provider>
  );
}
