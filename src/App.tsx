/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  WashingMachine, 
  LayoutDashboard, 
  History, 
  Dumbbell, 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Package, 
  AlertCircle, 
  PlusCircle, 
  Trash2, 
  X, 
  LogOut,
  User as UserIcon,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User,
  doc,
  collection,
  setDoc,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  getDoc
} from './firebase';

// --- Types ---

interface Inventory {
  cleanStock: number;
  cleanGym: number;
  dirty: number;
  atLaundry: number;
  total: number;
}

interface Transaction {
  id?: string;
  type: 'move_to_gym' | 'use' | 'send' | 'receive' | 'add_new' | 'remove_old';
  amount: number;
  date: string;
  note: string;
  userEmail: string;
  userName?: string;
}

type ModalType = 'move_to_gym' | 'use' | 'send' | 'receive' | 'add_new' | 'remove_old' | null;

// --- Components ---

const ActionButton = ({ 
  icon: Icon, 
  label, 
  onClick, 
  variant = 'default' 
}: { 
  icon: any, 
  label: string, 
  onClick: () => void,
  variant?: 'default' | 'outline' | 'purple' | 'orange' | 'emerald' | 'red' | 'teal'
}) => {
  const variants = {
    default: "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200",
    outline: "bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-700 shadow-slate-100",
    purple: "bg-white border-2 border-purple-200 hover:border-purple-400 text-purple-700 shadow-purple-50",
    orange: "bg-white border-2 border-orange-200 hover:border-orange-400 text-orange-700 shadow-orange-50",
    emerald: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200",
    red: "bg-white border-2 border-slate-200 hover:border-red-400 text-red-700 shadow-red-50",
    teal: "bg-white border-2 border-slate-200 hover:border-teal-400 text-teal-700 shadow-teal-50",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl shadow-sm transition-all font-semibold text-sm ${variants[variant]}`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </motion.button>
  );
};

const StatCard = ({ 
  icon: Icon, 
  label, 
  value, 
  colorClass,
  isDark = false
}: { 
  icon: any, 
  label: string, 
  value: number, 
  colorClass: string,
  isDark?: boolean
}) => (
  <article className={`${isDark ? 'bg-slate-900 text-white border-slate-800' : 'bg-white border-slate-100'} p-5 rounded-2xl shadow-sm border flex flex-col transition-all hover:shadow-md`}>
    <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'} font-medium text-xs mb-1.5 flex items-center gap-1.5 uppercase tracking-wider`}>
      <Icon className={`w-4 h-4 ${colorClass}`} />
      {label}
    </span>
    <strong className="text-3xl font-bold tabular-nums">{value}</strong>
  </article>
);

const TransactionItem: React.FC<{ tx: Transaction }> = ({ tx }) => {
  const config = {
    move_to_gym: { label: 'Enviado p/ Academia', icon: Dumbbell, bg: 'bg-purple-100', iconColor: 'text-purple-600', color: 'text-purple-600', prefix: '' },
    use: { label: 'Toalhas Utilizadas', icon: AlertCircle, bg: 'bg-orange-100', iconColor: 'text-orange-600', color: 'text-orange-600', prefix: '-' },
    send: { label: 'Enviado p/ Lavandaria', icon: ArrowUpRight, bg: 'bg-blue-100', iconColor: 'text-blue-600', color: 'text-blue-600', prefix: '' },
    receive: { label: 'Recebido da Lavandaria', icon: ArrowDownLeft, bg: 'bg-emerald-100', iconColor: 'text-emerald-600', color: 'text-emerald-600', prefix: '+' },
    add_new: { label: 'Novas Adicionadas', icon: PlusCircle, bg: 'bg-teal-100', iconColor: 'text-teal-600', color: 'text-teal-600', prefix: '+' },
    remove_old: { label: 'Toalhas Descartadas', icon: Trash2, bg: 'bg-red-100', iconColor: 'text-red-600', color: 'text-red-600', prefix: '-' },
  }[tx.type] || { label: 'Movimentação', icon: History, bg: 'bg-slate-100', iconColor: 'text-slate-600', color: 'text-slate-600', prefix: '' };

  const date = new Date(tx.date);
  const formattedDate = new Intl.DateTimeFormat('pt-PT', { 
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' 
  }).format(date);

  return (
    <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${config.bg}`}>
          <config.icon className={`w-5 h-5 ${config.iconColor}`} />
        </div>
        <div>
          <p className="font-semibold text-slate-800 text-sm">{config.label}</p>
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
            <span>{formattedDate}</span>
            <span>•</span>
            <span className="truncate max-w-[120px] sm:max-w-none">{tx.note}</span>
          </div>
        </div>
      </div>
      <div className={`font-bold text-lg tabular-nums ${config.color}`}>
        {config.prefix}{tx.amount}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');
  const [inventory, setInventory] = useState<Inventory>({
    cleanStock: 0,
    cleanGym: 0,
    dirty: 0,
    atLaundry: 0,
    total: 0
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [amount, setAmount] = useState('');
  const [responsible, setResponsible] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Data listeners
  useEffect(() => {
    if (!user) return;

    // Inventory listener
    const invUnsubscribe = onSnapshot(doc(db, 'inventory', 'current'), (snapshot) => {
      if (snapshot.exists()) {
        setInventory(snapshot.data() as Inventory);
      } else {
        // Initial state if document doesn't exist
        const initialInv: Inventory = { cleanStock: 20, cleanGym: 0, dirty: 0, atLaundry: 0, total: 20 };
        setDoc(doc(db, 'inventory', 'current'), initialInv);
      }
    });

    // Transactions listener
    const txQuery = query(collection(db, 'transactions'), orderBy('date', 'desc'), limit(50));
    const txUnsubscribe = onSnapshot(txQuery, (snapshot) => {
      const txs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Transaction));
      setTransactions(txs);
    });

    return () => {
      invUnsubscribe();
      txUnsubscribe();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const handleLogout = () => signOut(auth);

  const openModal = (type: ModalType) => {
    setModalType(type);
    setAmount('');
    setResponsible('');
    setError(null);
  };

  const closeModal = () => {
    setModalType(null);
    setError(null);
  };

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !modalType) return;

    const qty = parseInt(amount);
    if (isNaN(qty) || qty <= 0) {
      setError('Insira uma quantidade válida.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const newInv = { ...inventory };
      let note = '';

      switch (modalType) {
        case 'move_to_gym':
          if (qty > newInv.cleanStock) throw new Error(`Estoque insuficiente (${newInv.cleanStock}).`);
          newInv.cleanStock -= qty;
          newInv.cleanGym += qty;
          note = 'Enviado para Academia';
          break;
        case 'use':
          if (qty > newInv.cleanGym) throw new Error(`Toalhas insuficientes na academia (${newInv.cleanGym}).`);
          newInv.cleanGym -= qty;
          newInv.dirty += qty;
          note = 'Uso na Academia';
          break;
        case 'send':
          if (qty > newInv.dirty) throw new Error(`Toalhas sujas insuficientes (${newInv.dirty}).`);
          newInv.dirty -= qty;
          newInv.atLaundry += qty;
          note = `Enviado para Lavandaria${responsible ? ` (Resp: ${responsible})` : ''}`;
          break;
        case 'receive':
          if (qty > newInv.atLaundry) throw new Error(`Toalhas insuficientes na lavandaria (${newInv.atLaundry}).`);
          newInv.atLaundry -= qty;
          newInv.cleanStock += qty;
          note = `Recebido da Lavandaria${responsible ? ` (Resp: ${responsible})` : ''}`;
          break;
        case 'add_new':
          newInv.cleanStock += qty;
          newInv.total += qty;
          note = 'Compra de novas toalhas';
          break;
        case 'remove_old':
          if (qty > newInv.cleanStock) throw new Error(`Estoque insuficiente para descarte (${newInv.cleanStock}).`);
          newInv.cleanStock -= qty;
          newInv.total -= qty;
          note = 'Descarte de toalhas velhas/danificadas';
          break;
      }

      // Update Firestore
      await setDoc(doc(db, 'inventory', 'current'), newInv);
      await addDoc(collection(db, 'transactions'), {
        type: modalType,
        amount: qty,
        date: new Date().toISOString(),
        note,
        userEmail: user.email,
        userName: user.displayName
      });

      closeModal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalConfig = useMemo(() => {
    if (!modalType) return null;
    const configs = {
      move_to_gym: { title: 'Enviar para Academia', hint: `Disponível: ${inventory.cleanStock} no estoque`, btnClass: 'bg-purple-600 hover:bg-purple-700', needsName: false },
      use: { title: 'Registar Uso (Academia)', hint: `Disponível: ${inventory.cleanGym} na academia`, btnClass: 'bg-orange-600 hover:bg-orange-700', needsName: false },
      send: { title: 'Enviar para Lavandaria', hint: `Disponível: ${inventory.dirty} sujas`, btnClass: 'bg-blue-600 hover:bg-blue-700', needsName: true },
      receive: { title: 'Receber da Lavandaria', hint: `Disponível: ${inventory.atLaundry} na lavandaria`, btnClass: 'bg-emerald-600 hover:bg-emerald-700', needsName: true },
      add_new: { title: 'Registar Compra', hint: 'As toalhas serão adicionadas ao estoque limpo.', btnClass: 'bg-teal-600 hover:bg-teal-700', needsName: false },
      remove_old: { title: 'Descartar Toalhas', hint: `Serão retiradas do estoque (Tem ${inventory.cleanStock}).`, btnClass: 'bg-red-600 hover:bg-red-700', needsName: false },
    };
    return configs[modalType];
  }, [modalType, inventory]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-slate-50 p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
            <WashingMachine className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">CondoToalhas</h1>
          <p className="text-slate-500 mb-8">Gestão inteligente de estoque de toalhas para o seu condomínio.</p>
          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-slate-200 py-4 rounded-2xl font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            Entrar com Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-600">
            <WashingMachine className="w-6 h-6" />
            <h1 className="text-xl font-bold tracking-tight text-slate-800">
              Condo<span className="text-blue-600">Toalhas</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex gap-1 bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${activeTab === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <LayoutDashboard className="w-4 h-4" /> Visão Geral
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${activeTab === 'history' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <History className="w-4 h-4" /> Histórico
              </button>
            </div>
            
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-900 leading-none">{user.displayName}</p>
                <button onClick={handleLogout} className="text-[10px] text-slate-500 hover:text-red-600 transition-colors">Sair</button>
              </div>
              {user.photoURL ? (
                <img src={user.photoURL} className="w-9 h-9 rounded-full border border-slate-200" alt="User" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center">
                  <UserIcon className="w-5 h-5 text-slate-500" />
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.section 
              key="dashboard"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-8"
            >
              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <ActionButton icon={Dumbbell} label="Enviar p/ Academia" variant="purple" onClick={() => openModal('move_to_gym')} />
                <ActionButton icon={Plus} label="Registar Uso" variant="orange" onClick={() => openModal('use')} />
                <ActionButton icon={ArrowUpRight} label="Enviar p/ Lavandaria" onClick={() => openModal('send')} />
                <ActionButton icon={ArrowDownLeft} label="Receber Limpas" variant="emerald" onClick={() => openModal('receive')} />
              </div>

              {/* Inventory Stats */}
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-slate-400" /> 
                  Estoque Atual
                </h2>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <StatCard icon={Package} label="Limpas (Estoque)" value={inventory.cleanStock} colorClass="text-emerald-500" />
                  <StatCard icon={Dumbbell} label="Limpas (Academia)" value={inventory.cleanGym} colorClass="text-purple-500" />
                  <StatCard icon={AlertCircle} label="Sujas" value={inventory.dirty} colorClass="text-orange-500" />
                  <StatCard icon={WashingMachine} label="Na Lavandaria" value={inventory.atLaundry} colorClass="text-blue-500" />
                  <StatCard icon={Package} label="Total Património" value={inventory.total} colorClass="text-white" isDark />
                </div>
              </div>

              {/* Asset Management */}
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5 text-slate-400" /> 
                  Gestão de Património
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ActionButton icon={PlusCircle} label="Registar Compra (Novas)" variant="teal" onClick={() => openModal('add_new')} />
                  <ActionButton icon={Trash2} label="Descartar Toalhas" variant="red" onClick={() => openModal('remove_old')} />
                </div>
              </div>

              {/* Recent Activity */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <History className="w-5 h-5 text-slate-400" /> 
                    Atividade Recente
                  </h2>
                  <button 
                    onClick={() => setActiveTab('history')}
                    className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    Ver tudo <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                  {transactions.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {transactions.slice(0, 5).map(tx => (
                        <TransactionItem key={tx.id} tx={tx} />
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 text-center text-slate-400">
                      Nenhuma atividade registada ainda.
                    </div>
                  )}
                </div>
              </div>
            </motion.section>
          ) : (
            <motion.section 
              key="history"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
            >
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <History className="w-7 h-7 text-slate-400" /> 
                Histórico Completo
              </h2>
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                {transactions.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {transactions.map(tx => (
                      <TransactionItem key={tx.id} tx={tx} />
                    ))}
                  </div>
                ) : (
                  <div className="p-20 text-center text-slate-400">
                    O histórico está vazio.
                  </div>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-slate-200 flex justify-around items-center h-16 px-4 z-40 pb-safe">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'dashboard' ? 'text-blue-600' : 'text-slate-400'}`}
        >
          <LayoutDashboard className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Dashboard</span>
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'history' ? 'text-blue-600' : 'text-slate-400'}`}
        >
          <History className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-tighter">Histórico</span>
        </button>
      </nav>

      {/* Transaction Modal */}
      <AnimatePresence>
        {modalType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative z-10"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-900">{modalConfig?.title}</h3>
                <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-full transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleTransaction} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Quantidade de Toalhas</label>
                    <input 
                      type="number" 
                      min="1" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-4 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all text-xl font-bold tabular-nums" 
                      placeholder="Ex: 10" 
                      required 
                      autoFocus
                    />
                    <p className="text-xs font-medium text-slate-500 mt-2.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {modalConfig?.hint}
                    </p>
                  </div>
                  
                  {modalConfig?.needsName && (
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Responsável (Opcional)</label>
                      <input 
                        type="text" 
                        value={responsible}
                        onChange={(e) => setResponsible(e.target.value)}
                        className="w-full px-4 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all text-lg" 
                        placeholder="Nome do funcionário" 
                      />
                    </div>
                  )}

                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 bg-red-50 text-red-700 text-sm font-semibold rounded-2xl flex items-start gap-3"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <p>{error}</p>
                    </motion.div>
                  )}
                </div>

                <div className="flex gap-3 mt-8">
                  <button 
                    type="button" 
                    onClick={closeModal}
                    className="flex-1 px-4 py-4 bg-slate-100 text-slate-700 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className={`flex-1 px-4 py-4 font-bold rounded-2xl text-white transition-all flex items-center justify-center gap-2 ${modalConfig?.btnClass} ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      'Confirmar'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
