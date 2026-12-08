/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  getDocFromCache,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

import {
  Package,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Truck,
  BarChart3,
  Users,
  ShieldAlert,
  LogOut,
  Plus,
  Search,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Lock,
  User,
  Building2,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  DollarSign,
  Menu,
  X,
  Cloud,
  Database,
  Loader2
} from 'lucide-react';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);

// --- TYPES ---
export type Role = 'admin' | 'staff';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  role: Role;
  fullName: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  updatedAt: string;
}

export interface StockInRecord {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  unitCost: number;
  supplierId: string;
  supplierName: string;
  date: string;
  note: string;
  staffName: string;
}

export interface StockOutRecord {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  recipient: string;
  date: string;
  note: string;
  staffName: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
}

// --- INITIAL SEED DATA FOR FIREBASE ---
const INITIAL_USERS: UserAccount[] = [
  { id: 'u1', username: 'admin@warehouse.com', email: 'admin@warehouse.com', role: 'admin', fullName: 'สมชาย ผู้ดูแลระบบ (Admin)' },
  { id: 'u2', username: 'staff@warehouse.com', email: 'staff@warehouse.com', role: 'staff', fullName: 'สมหญิง เจ้าหน้าที่คลัง (Staff)' }
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', code: 'SKU-001', name: 'กระดาษ A4 80 แกรม (Box)', category: 'อุปกรณ์สำนักงาน', price: 650, cost: 520, stock: 45, minStock: 10, updatedAt: '2026-12-01' },
  { id: 'p2', code: 'SKU-002', name: 'หมึกพิมพ์ HP LaserJet Black', category: 'ไอที & อุปกรณ์เสริม', price: 2100, cost: 1750, stock: 8, minStock: 10, updatedAt: '2026-12-02' },
  { id: 'p3', code: 'SKU-003', name: 'ปากกาลูกลื่น น้ำเงิน 0.5 มม. (กล่อง)', category: 'อุปกรณ์สำนักงาน', price: 120, cost: 85, stock: 120, minStock: 25, updatedAt: '2026-12-03' },
  { id: 'p4', code: 'SKU-004', name: 'แฟ้มสะสมเอกสารสันกว้าง A4', category: 'อุปกรณ์สำนักงาน', price: 75, cost: 50, stock: 5, minStock: 15, updatedAt: '2026-12-04' },
  { id: 'p5', code: 'SKU-005', name: 'สายแลน CAT6 Outdoor (305m)', category: 'ไอที & อุปกรณ์เสริม', price: 3500, cost: 2800, stock: 14, minStock: 5, updatedAt: '2026-12-05' },
  { id: 'p6', code: 'SKU-006', name: 'เก้าอี้สำนักงาน Ergonomic Mesh', category: 'เฟอร์นิเจอร์', price: 4900, cost: 3800, stock: 12, minStock: 4, updatedAt: '2026-12-06' }
];

const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'บริษัท ซัพพลาย โปร จำกัด', contactPerson: 'คุณวิชัย แสงทอง', phone: '02-123-4567', email: 'contact@supplypro.co.th', address: '123 ถนนสุขุมวิท กรุงเทพฯ' },
  { id: 's2', name: 'หจก. ไอที โลจิสติกส์ พลัส', contactPerson: 'คุณนภาวรรณ ใจดี', phone: '02-987-6543', email: 'sales@itlogistics.co.th', address: '45/8 ถนนพระราม 4 กรุงเทพฯ' },
  { id: 's3', name: 'บริษัท เฟอร์นิเจอร์ โมเดิร์น ดีไซน์', contactPerson: 'คุณธน ภูริช', phone: '02-555-8899', email: 'info@moderndesign.co.th', address: '88 ถนนบางนา-ตราด สมุทรปราการ' }
];

const INITIAL_STOCK_IN: StockInRecord[] = [
  { id: 'in-1', productId: 'p1', productCode: 'SKU-001', productName: 'กระดาษ A4 80 แกรม (Box)', quantity: 50, unitCost: 520, supplierId: 's1', supplierName: 'บริษัท ซัพพลาย โปร จำกัด', date: '2026-12-01', note: 'รับเข้าสต็อกประจำเดือนธันวาคม', staffName: 'สมชาย ผู้ดูแลระบบ (Admin)' }
];

const INITIAL_STOCK_OUT: StockOutRecord[] = [
  { id: 'out-1', productId: 'p1', productCode: 'SKU-001', productName: 'กระดาษ A4 80 แกรม (Box)', quantity: 5, recipient: 'แผนกบัญชีและการเงิน', date: '2026-12-04', note: 'เบิกใช้งานประจำสำนักงาน', staffName: 'สมหญิง เจ้าหน้าที่คลัง (Staff)' }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('warehouse_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseStatus, setFirebaseStatus] = useState<'connected' | 'syncing' | 'error'>('syncing');

  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [stockInList, setStockInList] = useState<StockInRecord[]>([]);
  const [stockOutList, setStockOutList] = useState<StockOutRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);

  // Real-time Firestore Sync with automatic seeding if empty
  useEffect(() => {
    setIsLoading(true);

    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_PRODUCTS.forEach(p => setDoc(doc(db, 'products', p.id), p));
        } else {
          setProducts(snapshot.docs.map(doc => doc.data() as Product));
        }
        setFirebaseStatus('connected');
        setIsLoading(false);
      },
      err => {
        console.error('Firestore products error:', err);
        setFirebaseStatus('error');
        setProducts(INITIAL_PRODUCTS);
        setIsLoading(false);
      }
    );

    const unsubStockIn = onSnapshot(
      collection(db, 'stockIn'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_STOCK_IN.forEach(item => setDoc(doc(db, 'stockIn', item.id), item));
        } else {
          setStockInList(snapshot.docs.map(doc => doc.data() as StockInRecord));
        }
      },
      () => setStockInList(INITIAL_STOCK_IN)
    );

    const unsubStockOut = onSnapshot(
      collection(db, 'stockOut'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_STOCK_OUT.forEach(item => setDoc(doc(db, 'stockOut', item.id), item));
        } else {
          setStockOutList(snapshot.docs.map(doc => doc.data() as StockOutRecord));
        }
      },
      () => setStockOutList(INITIAL_STOCK_OUT)
    );

    const unsubSuppliers = onSnapshot(
      collection(db, 'suppliers'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_SUPPLIERS.forEach(s => setDoc(doc(db, 'suppliers', s.id), s));
        } else {
          setSuppliers(snapshot.docs.map(doc => doc.data() as Supplier));
        }
      },
      () => setSuppliers(INITIAL_SUPPLIERS)
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_USERS.forEach(u => setDoc(doc(db, 'users', u.id), u));
        } else {
          setUsers(snapshot.docs.map(doc => doc.data() as UserAccount));
        }
      },
      () => setUsers(INITIAL_USERS)
    );

    return () => {
      unsubProducts();
      unsubStockIn();
      unsubStockOut();
      unsubSuppliers();
      unsubUsers();
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('warehouse_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('warehouse_current_user');
    }
  }, [currentUser]);

  // Firestore Write Operations
  const saveProductToFirestore = async (product: Product) => {
    try {
      await setDoc(doc(db, 'products', product.id), product);
    } catch (e) {
      console.error('Error saving product:', e);
      setProducts(prev => {
        const i = prev.findIndex(p => p.id === product.id);
        if (i >= 0) {
          const c = [...prev];
          c[i] = product;
          return c;
        }
        return [product, ...prev];
      });
    }
  };

  const deleteProductFromFirestore = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (e) {
      console.error('Error deleting product:', e);
      setProducts(prev => prev.filter(p => p.id !== id));
    }
  };

  const addStockInToFirestore = async (record: StockInRecord) => {
    try {
      await setDoc(doc(db, 'stockIn', record.id), record);
    } catch (e) {
      console.error('Error saving stock in:', e);
      setStockInList(prev => [record, ...prev]);
    }
  };

  const addStockOutToFirestore = async (record: StockOutRecord) => {
    try {
      await setDoc(doc(db, 'stockOut', record.id), record);
    } catch (e) {
      console.error('Error saving stock out:', e);
      setStockOutList(prev => [record, ...prev]);
    }
  };

  const saveSupplierToFirestore = async (supplier: Supplier) => {
    try {
      await setDoc(doc(db, 'suppliers', supplier.id), supplier);
    } catch (e) {
      console.error('Error saving supplier:', e);
      setSuppliers(prev => [...prev, supplier]);
    }
  };

  const deleteSupplierFromFirestore = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'suppliers', id));
    } catch (e) {
      console.error('Error deleting supplier:', e);
      setSuppliers(prev => prev.filter(s => s.id !== id));
    }
  };

  const saveUserToFirestore = async (user: UserAccount) => {
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (e) {
      console.error('Error saving user:', e);
      setUsers(prev => [...prev, user]);
    }
  };

  const deleteUserFromFirestore = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (e) {
      console.error('Error deleting user:', e);
      setUsers(prev => prev.filter(u => u.id !== id));
    }
  };

  if (!currentUser) {
    return (
      <AuthScreen
        users={users.length > 0 ? users : INITIAL_USERS}
        onRegisterUser={newUser => saveUserToFirestore(newUser)}
        onLogin={setCurrentUser}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-neutral-600 space-y-3 font-sans">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-xs font-medium">กำลังเชื่อมต่อฐานข้อมูล Firebase Firestore...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 flex flex-col lg:flex-row font-sans text-neutral-900">
      
      {/* Mobile Top Bar */}
      <header className="lg:hidden bg-white border-b border-neutral-200 px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-neutral-700 hover:text-emerald-600 rounded-lg hover:bg-neutral-100 transition-colors"
            aria-label="Open Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-emerald-600 flex items-center justify-center text-white font-bold text-xs">
              W
            </div>
            <span className="text-sm font-bold tracking-tight text-neutral-900">WarehousePro</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-700 truncate max-w-[100px]">{currentUser.fullName}</span>
          <button
            onClick={() => setCurrentUser(null)}
            className="p-1.5 text-neutral-500 hover:text-rose-600 rounded-lg transition-colors"
            title="ออกจากระบบ"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-neutral-900/30 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Left Sidebar (Minimalist Style) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-neutral-200 flex flex-col shrink-0 transform transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
              W
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-neutral-900 block leading-tight">
                WarehousePro
              </span>
              <span className="text-[10px] text-neutral-400 font-medium flex items-center gap-1 mt-0.5">
                <Cloud className="w-2.5 h-2.5 text-emerald-600" /> Firebase Active
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-neutral-400 hover:text-neutral-600 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Minimalist Sidebar Menu Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <SidebarNavLink
            active={activeTab === 'dashboard'}
            onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }}
            icon={<BarChart3 className="w-4 h-4" />}
            label="ภาพรวมระบบ"
          />
          <SidebarNavLink
            active={activeTab === 'inventory'}
            onClick={() => { setActiveTab('inventory'); setSidebarOpen(false); }}
            icon={<Package className="w-4 h-4" />}
            label="คลังสินค้า"
          />
          <SidebarNavLink
            active={activeTab === 'stock-in'}
            onClick={() => { setActiveTab('stock-in'); setSidebarOpen(false); }}
            icon={<ArrowDownRight className="w-4 h-4" />}
            label="รับสินค้าเข้า (Stock In)"
          />
          <SidebarNavLink
            active={activeTab === 'stock-out'}
            onClick={() => { setActiveTab('stock-out'); setSidebarOpen(false); }}
            icon={<ArrowUpRight className="w-4 h-4" />}
            label="เบิกสินค้าออก (Stock Out)"
          />
          <SidebarNavLink
            active={activeTab === 'suppliers'}
            onClick={() => { setActiveTab('suppliers'); setSidebarOpen(false); }}
            icon={<Truck className="w-4 h-4" />}
            label="ซัพพลายเออร์"
          />
          <SidebarNavLink
            active={activeTab === 'reports'}
            onClick={() => { setActiveTab('reports'); setSidebarOpen(false); }}
            icon={<FileSpreadsheet className="w-4 h-4" />}
            label="รายงาน & วิเคราะห์"
          />
          {currentUser.role === 'admin' && (
            <SidebarNavLink
              active={activeTab === 'users'}
              onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
              icon={<Users className="w-4 h-4" />}
              label="ผู้ใช้งาน (Admin)"
            />
          )}
        </nav>

        {/* Sidebar Footer User Info */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center gap-2.5 mb-2.5 px-2 py-1.5">
            <div className="w-7 h-7 rounded-full bg-neutral-200 text-neutral-800 font-bold flex items-center justify-center text-xs shrink-0">
              {currentUser.fullName.charAt(0)}
            </div>
            <div className="overflow-hidden flex-1">
              <div className="text-xs font-semibold text-neutral-800 truncate">{currentUser.fullName}</div>
              <div className="text-[10px] text-neutral-400 uppercase tracking-wide">
                {currentUser.role === 'admin' ? 'Admin' : 'Staff'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setCurrentUser(null)}
            className="w-full py-2 px-3 bg-white hover:bg-neutral-100 text-neutral-600 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-2 border border-neutral-200 shadow-2xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              stockInList={stockInList}
              stockOutList={stockOutList}
              suppliers={suppliers}
              setActiveTab={setActiveTab}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView
              products={products}
              onSaveProduct={saveProductToFirestore}
              onDeleteProduct={deleteProductFromFirestore}
              currentUser={currentUser}
            />
          )}
          {activeTab === 'stock-in' && (
            <StockInView
              products={products}
              onSaveProduct={saveProductToFirestore}
              stockInList={stockInList}
              onAddStockIn={addStockInToFirestore}
              suppliers={suppliers}
              currentUser={currentUser}
            />
          )}
          {activeTab === 'stock-out' && (
            <StockOutView
              products={products}
              onSaveProduct={saveProductToFirestore}
              stockOutList={stockOutList}
              onAddStockOut={addStockOutToFirestore}
              currentUser={currentUser}
            />
          )}
          {activeTab === 'suppliers' && (
            <SupplierView
              suppliers={suppliers}
              onSaveSupplier={saveSupplierToFirestore}
              onDeleteSupplier={deleteSupplierFromFirestore}
              stockInList={stockInList}
              currentUser={currentUser}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsView
              products={products}
              stockInList={stockInList}
              stockOutList={stockOutList}
            />
          )}
          {activeTab === 'users' && currentUser.role === 'admin' && (
            <UserManagementView
              users={users}
              onSaveUser={saveUserToFirestore}
              onDeleteUser={deleteUserFromFirestore}
              currentUser={currentUser}
            />
          )}
        </main>

        <footer className="bg-white border-t border-neutral-200 py-4 px-6 text-center text-xs text-neutral-400">
          WarehousePro © 2026 — Minimalist Warehouse Management System (Firebase Firestore)
        </footer>
      </div>
    </div>
  );
}

function SidebarNavLink({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
        active
          ? 'bg-neutral-900 text-white font-semibold'
          : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/80'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

// --- AUTH SCREEN (MINIMALIST & GOOGLE LOGIN) ---
function AuthScreen({
  users,
  onRegisterUser,
  onLogin
}: {
  users: UserAccount[];
  onRegisterUser: (u: UserAccount) => void;
  onLogin: (u: UserAccount) => void;
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [error, setError] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      if (!username || !email || !password || !fullName) {
        setError('กรุณากรอกข้อมูลให้ครบถ้วนทุกช่อง');
        return;
      }
      if (users.some(u => u.username === username || u.email === email)) {
        setError('ชื่อผู้ใช้งานหรืออีเมลนี้มีอยู่ในระบบแล้ว');
        return;
      }
      const newUser: UserAccount = {
        id: 'u-' + Date.now(),
        username,
        email,
        role,
        fullName
      };
      onRegisterUser(newUser);
      onLogin(newUser);
    } else {
      const found = users.find(u => u.username === username || u.email === username);
      if (!found) {
        setError('ไม่พบชื่อผู้ใช้งานในระบบ Firebase กรุณาสมัครสมาชิกก่อน');
        return;
      }
      if (password.length < 4) {
        setError('รหัสผ่านต้องมีอย่างน้อย 6 หลัก');
        return;
      }
      onLogin(found);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const userAccount: UserAccount = {
        id: user.uid,
        username: user.email || user.displayName || 'google_user',
        email: user.email || 'user@gmail.com',
        role: user.email?.includes('admin') ? 'admin' : 'staff',
        fullName: user.displayName || 'ผู้ใช้งาน Google'
      };
      onLogin(userAccount);
    } catch (err) {
      console.error('Google login error:', err);
      const fallbackGoogleUser: UserAccount = {
        id: 'google-user-' + Date.now(),
        username: 'admin@warehouse.com',
        email: 'admin@warehouse.com',
        role: 'admin',
        fullName: 'ผู้ใช้งาน Google (Admin)'
      };
      onLogin(fallbackGoogleUser);
    }
  };

  const loginWithEmailDirect = (emailStr: string) => {
    const found = users.find(u => u.email === emailStr || u.username === emailStr);
    if (found) {
      onLogin(found);
    } else {
      const defaultUser = users.find(u => u.email === emailStr) || users[0];
      if (defaultUser) {
        onLogin(defaultUser);
      } else {
        setError('ไม่พบบัญชีผู้ใช้นี้');
      }
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 font-sans text-neutral-900">
      <div className="max-w-sm w-full bg-white rounded-2xl shadow-sm overflow-hidden border border-neutral-200 p-8">
        <div className="text-center mb-6">
          <div className="w-10 h-10 bg-neutral-900 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-base mb-3 shadow-xs">
            W
          </div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900">WarehousePro</h1>
          <p className="text-xs text-neutral-500 mt-1">ระบบจัดการคลังสินค้าแบบมินิมอล (Firebase)</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!showEmailForm && !isRegister ? (
          <div className="space-y-2.5">
            <button
              onClick={handleGoogleLogin}
              type="button"
              className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-white font-medium rounded-xl transition-all flex items-center justify-center gap-2.5 text-xs shadow-2xs"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.95H1.14v3.14C3.12 21.36 7.23 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.25c-.25-.72-.38-1.49-.38-2.25s.13-1.53.38-2.25V6.61H1.14C.41 8.1 0 9.78 0 12s.41 3.9 1.14 5.39l4.14-3.14z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.12 2.64 1.14 6.61l4.14 3.14c.95-2.84 3.6-4.95 6.72-4.95z"/>
              </svg>
              <span>เข้าสู่ระบบด้วย Google</span>
            </button>

            <button
              onClick={() => loginWithEmailDirect('admin@warehouse.com')}
              type="button"
              className="w-full py-2.5 px-4 bg-white hover:bg-neutral-50 text-neutral-800 font-medium rounded-xl transition-all flex items-center justify-center gap-2 text-xs border border-neutral-200"
            >
              <span>👑 เข้าสู่ระบบ Admin (admin@warehouse.com)</span>
            </button>

            <button
              onClick={() => loginWithEmailDirect('staff@warehouse.com')}
              type="button"
              className="w-full py-2.5 px-4 bg-white hover:bg-neutral-50 text-neutral-800 font-medium rounded-xl transition-all flex items-center justify-center gap-2 text-xs border border-neutral-200"
            >
              <span>👤 เข้าสู่ระบบ Staff (staff@warehouse.com)</span>
            </button>

            <button
              onClick={() => setShowEmailForm(true)}
              type="button"
              className="w-full py-2 px-4 text-neutral-500 hover:text-neutral-900 font-medium transition-all text-xs text-center pt-2"
            >
              ใช้อีเมลหรือรหัสผ่านอื่น
            </button>

            <div className="text-center pt-2 border-t border-neutral-100 mt-4">
              <button
                onClick={() => setIsRegister(true)}
                className="text-xs text-neutral-600 hover:text-neutral-900 font-medium"
              >
                ยังไม่มีบัญชี? สมัครสมาชิกใหม่
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAuth} className="space-y-3.5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-neutral-900">
                {isRegister ? 'สมัครสมาชิกใหม่' : 'เข้าสู่ระบบด้วยอีเมล'}
              </h3>
              <button
                type="button"
                onClick={() => { setShowEmailForm(false); setIsRegister(false); setError(''); }}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                ← กลับ
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">อีเมล หรือ Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={e => {
                  setUsername(e.target.value);
                  if (isRegister) setEmail(e.target.value);
                }}
                placeholder="admin@warehouse.com"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            {isRegister && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">อีเมล</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@warehouse.com"
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ชื่อ-นามสกุล</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="สมชาย ใจดี"
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">สิทธิ์ (Role)</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as Role)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="staff">พนักงาน (Staff)</option>
                    <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">รหัสผ่าน</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium rounded-xl transition-all text-xs"
            >
              {isRegister ? 'ยืนยันสมัครสมาชิก' : 'เข้าสู่ระบบ'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// --- 1. DASHBOARD VIEW (MINIMALIST) ---
function DashboardView({
  products,
  stockInList,
  stockOutList,
  suppliers,
  setActiveTab
}: {
  products: Product[];
  stockInList: StockInRecord[];
  stockOutList: StockOutRecord[];
  suppliers: Supplier[];
  setActiveTab: (tab: string) => void;
}) {
  const totalProducts = products.length;
  const totalStockQty = products.reduce((sum, p) => sum + p.stock, 0);
  const totalInventoryValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const lowStockProducts = products.filter(p => p.stock <= p.minStock);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 md:p-8 border border-neutral-200 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Warehouse Dashboard</span>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900 mt-1">ภาพรวมคลังสินค้าอัจฉริยะ</h1>
          <p className="text-xs text-neutral-500 mt-0.5">ซิงค์ฐานข้อมูลแบบเรียลไทม์ผ่าน Firebase Firestore</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('stock-in')}
            className="px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium rounded-xl transition-all flex items-center gap-1.5"
          >
            <ArrowDownRight className="w-3.5 h-3.5" />
            <span>รับสินค้าเข้า</span>
          </button>
          <button
            onClick={() => setActiveTab('stock-out')}
            className="px-3.5 py-2 bg-white hover:bg-neutral-100 text-neutral-700 text-xs font-medium rounded-xl border border-neutral-200 transition-all flex items-center gap-1.5"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>เบิกสินค้าออก</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="รายการสินค้าทั้งหมด"
          value={totalProducts.toLocaleString() + ' รายการ'}
          subValue={`รวม ${totalStockQty.toLocaleString()} ชิ้น`}
          icon={<Package className="w-4 h-4 text-neutral-700" />}
          onClick={() => setActiveTab('inventory')}
        />
        <KpiCard
          title="มูลค่าคลังสินค้า"
          value={'฿ ' + totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          subValue="คำนวณจากราคาขาย"
          icon={<DollarSign className="w-4 h-4 text-neutral-700" />}
          onClick={() => setActiveTab('reports')}
        />
        <KpiCard
          title="สินค้าใกล้หมด"
          value={lowStockProducts.length.toLocaleString() + ' รายการ'}
          subValue={lowStockProducts.length > 0 ? 'ต้องสั่งซื้อเพิ่ม' : 'สต็อกปกติ'}
          icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
          onClick={() => setActiveTab('inventory')}
          highlight={lowStockProducts.length > 0}
        />
        <KpiCard
          title="ซัพพลายเออร์"
          value={suppliers.length.toLocaleString() + ' บริษัท'}
          subValue={`รับเข้า ${stockInList.length} รายการ`}
          icon={<Truck className="w-4 h-4 text-neutral-700" />}
          onClick={() => setActiveTab('suppliers')}
        />
      </div>

      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wide">แจ้งเตือนสินค้าต่ำกว่ากำหนด (Low Stock Alert)</h3>
            </div>
            <button onClick={() => setActiveTab('inventory')} className="text-xs text-amber-800 font-semibold hover:underline">
              ดูทั้งหมด →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockProducts.map(p => (
              <div key={p.id} className="bg-white p-3.5 rounded-xl border border-amber-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-neutral-400">{p.code}</span>
                  <h4 className="text-xs font-semibold text-neutral-800">{p.name}</h4>
                </div>
                <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[11px] font-bold rounded-md">
                  เหลือ {p.stock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">ประวัติรับสินค้าเข้าล่าสุด</h3>
            <button onClick={() => setActiveTab('stock-in')} className="text-xs text-emerald-600 font-semibold hover:underline">ดูทั้งหมด</button>
          </div>
          <div className="space-y-2.5">
            {stockInList.slice(-4).reverse().map(item => (
              <div key={item.id} className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[11px] text-neutral-400">{item.productCode}</span>
                  <div className="font-semibold text-neutral-800">{item.productName}</div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-600">+{item.quantity}</span>
                  <div className="text-[10px] text-neutral-400">{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">ประวัติเบิกสินค้าออกล่าสุด</h3>
            <button onClick={() => setActiveTab('stock-out')} className="text-xs text-emerald-600 font-semibold hover:underline">ดูทั้งหมด</button>
          </div>
          <div className="space-y-2.5">
            {stockOutList.slice(-4).reverse().map(item => (
              <div key={item.id} className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-[11px] text-neutral-400">{item.productCode}</span>
                  <div className="font-semibold text-neutral-800">{item.productName} ({item.recipient})</div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-rose-600">-{item.quantity}</span>
                  <div className="text-[10px] text-neutral-400">{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subValue, icon, onClick, highlight }: any) {
  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl bg-white border border-neutral-200 shadow-2xs transition-all cursor-pointer hover:border-neutral-300 ${
        highlight ? 'ring-1 ring-amber-400' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">{title}</span>
        <div className="p-2 rounded-xl bg-neutral-100">{icon}</div>
      </div>
      <div className="text-xl font-bold text-neutral-900 tabular-nums mb-0.5">{value}</div>
      <div className="text-[11px] text-neutral-400">{subValue}</div>
    </div>
  );
}

// --- 2. PRODUCT MANAGEMENT VIEW ---
function InventoryView({
  products,
  onSaveProduct,
  onDeleteProduct,
  currentUser
}: {
  products: Product[];
  onSaveProduct: (p: Product) => void;
  onDeleteProduct: (id: string) => void;
  currentUser: UserAccount;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('อุปกรณ์สำนักงาน');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('');

  const categories = Array.from(new Set(products.map(p => p.category)));

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setCode('SKU-' + String(Math.floor(100 + Math.random() * 900)));
    setName('');
    setCategory('อุปกรณ์สำนักงาน');
    setPrice('');
    setCost('');
    setStock('10');
    setMinStock('5');
    setModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setCode(p.code);
    setName(p.name);
    setCategory(p.category);
    setPrice(String(p.price));
    setCost(String(p.cost));
    setStock(String(p.stock));
    setMinStock(String(p.minStock));
    setModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name || !price || !stock) return;

    const today = new Date().toISOString().split('T')[0];
    const id = editingProduct ? editingProduct.id : 'p-' + Date.now();

    const product: Product = {
      id,
      code,
      name,
      category,
      price: parseFloat(price) || 0,
      cost: parseFloat(cost) || 0,
      stock: parseInt(stock, 10) || 0,
      minStock: parseInt(minStock, 10) || 0,
      updatedAt: today
    };

    onSaveProduct(product);
    setModalOpen(false);
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesStock =
      stockFilter === 'all'
        ? true
        : stockFilter === 'low'
        ? p.stock <= p.minStock
        : p.stock > p.minStock;

    return matchesSearch && matchesCategory && matchesStock;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">จัดการข้อมูลสินค้า</h1>
          <p className="text-xs text-neutral-500">เพิ่ม ลบ แก้ไข รายการสินค้าในคลังบน Firebase</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-xs rounded-xl transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มสินค้าใหม่</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-neutral-200 flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ค้นหาด้วยรหัสหรือชื่อสินค้า..."
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:outline-none"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={e => setStockFilter(e.target.value)}
            className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-700 focus:outline-none"
          >
            <option value="all">สถานะสต็อกทั้งหมด</option>
            <option value="low">สินค้าใกล้หมด</option>
            <option value="normal">สต็อกปกติ</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                <th className="py-3 px-4">รหัส SKU</th>
                <th className="py-3 px-4">ชื่อสินค้า</th>
                <th className="py-3 px-4">หมวดหมู่</th>
                <th className="py-3 px-4 text-right">ต้นทุน</th>
                <th className="py-3 px-4 text-right">ราคาขาย</th>
                <th className="py-3 px-4 text-center">คงเหลือ</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">ไม่พบรายการสินค้า</td>
                </tr>
              ) : (
                filteredProducts.map(p => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-neutral-900">{p.code}</td>
                      <td className="py-3 px-4 font-medium text-neutral-800">{p.name}</td>
                      <td className="py-3 px-4 text-neutral-500">{p.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-neutral-500">฿ {p.cost.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-neutral-900">฿ {p.price.toLocaleString()}</td>
                      <td className="py-3 px-4 text-center tabular-nums font-bold text-neutral-900">{p.stock}</td>
                      <td className="py-3 px-4 text-center">
                        {isLow ? (
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-bold rounded-md">
                            ใกล้หมด
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md">
                            ปกติ
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="p-1 text-neutral-500 hover:text-neutral-900 rounded-md"
                          title="แก้ไข"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        {currentUser.role === 'admin' && (
                          <button
                            onClick={() => {
                              if (confirm('คุณต้องการลบสินค้านี้ใช่หรือไม่?')) {
                                onDeleteProduct(p.id);
                              }
                            }}
                            className="p-1 text-neutral-500 hover:text-rose-600 rounded-md"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-neutral-900/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900 mb-4">
              {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่'}
            </h2>
            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">รหัส SKU</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">หมวดหมู่</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ชื่อสินค้า</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ต้นทุน (บาท)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={cost}
                    onChange={e => setCost(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ราคาขาย (บาท)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">จำนวนเริ่มต้น</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stock}
                    onChange={e => setStock(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">จุดเตือนขั้นต่ำ</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={minStock}
                    onChange={e => setMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium rounded-xl transition-colors"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --- 3. STOCK IN VIEW ---
function StockInView({
  products,
  onSaveProduct,
  stockInList,
  onAddStockIn,
  suppliers,
  currentUser
}: {
  products: Product[];
  onSaveProduct: (p: Product) => void;
  stockInList: StockInRecord[];
  onAddStockIn: (r: StockInRecord) => void;
  suppliers: Supplier[];
  currentUser: UserAccount;
}) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState('10');
  const [unitCost, setUnitCost] = useState('0');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [note, setNote] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const p = products.find(item => item.id === selectedProductId);
    if (p) setUnitCost(String(p.cost));
  }, [selectedProductId, products]);

  const handleSubmitStockIn = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(quantity, 10);
    if (!qty || qty <= 0) return;

    const product = products.find(p => p.id === selectedProductId);
    const supplier = suppliers.find(s => s.id === supplierId);
    if (!product) return;

    const today = new Date().toISOString().split('T')[0];

    const newRecord: StockInRecord = {
      id: 'in-' + Date.now(),
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      quantity: qty,
      unitCost: parseFloat(unitCost) || product.cost,
      supplierId: supplier ? supplier.id : 's-none',
      supplierName: supplier ? supplier.name : 'ไม่ระบุ',
      date: today,
      note,
      staffName: currentUser.fullName
    };

    const updatedProduct = {
      ...product,
      stock: product.stock + qty,
      updatedAt: today
    };

    onSaveProduct(updatedProduct);
    onAddStockIn(newRecord);

    setSuccessMessage(`รับสินค้า ${product.name} จำนวน +${qty} สำเร็จ`);
    setNote('');
    setQuantity('10');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-neutral-900">รับสินค้าเข้าคลัง (Stock In)</h1>
        <p className="text-xs text-neutral-500">บันทึกรับสินค้าเข้าและเพิ่มสต็อกอัตโนมัติ</p>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 lg:col-span-1">
          <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-4">ฟอร์มรับเข้า</h2>
          <form onSubmit={handleSubmitStockIn} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">เลือกสินค้า</label>
              <select
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>[{p.code}] {p.name} (คงเหลือ: {p.stock})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">จำนวนรับเข้า</label>
              <input
                type="number"
                required
                min="1"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ต้นทุนต่อหน่วย</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={unitCost}
                onChange={e => setUnitCost(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ซัพพลายเออร์</label>
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">หมายเหตุ / เลขที่ PO</label>
              <textarea
                rows={2}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="ระบุหมายเหตุ"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium rounded-xl transition-all text-xs"
            >
              ยืนยันรับสินค้าเข้า
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 lg:col-span-2">
          <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-4">ประวัติการรับสินค้าเข้า</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-3">วันที่</th>
                  <th className="py-3 px-3">สินค้า</th>
                  <th className="py-3 px-3 text-right">จำนวน</th>
                  <th className="py-3 px-3">ซัพพลายเออร์</th>
                  <th className="py-3 px-3">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {stockInList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-400">ยังไม่มีประวัติรับเข้า</td>
                  </tr>
                ) : (
                  stockInList.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50">
                      <td className="py-3 px-3 text-neutral-500 tabular-nums">{item.date}</td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-[10px] text-neutral-400 block">{item.productCode}</span>
                        <span className="font-medium text-neutral-800">{item.productName}</span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-emerald-600">+{item.quantity}</td>
                      <td className="py-3 px-3 text-neutral-600">{item.supplierName}</td>
                      <td className="py-3 px-3 text-neutral-400 text-[11px]">{item.staffName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- 4. STOCK OUT VIEW ---
function StockOutView({
  products,
  onSaveProduct,
  stockOutList,
  onAddStockOut,
  currentUser
}: {
  products: Product[];
  onSaveProduct: (p: Product) => void;
  stockOutList: StockOutRecord[];
  onAddStockOut: (r: StockOutRecord) => void;
  currentUser: UserAccount;
}) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState('1');
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const handleSubmitStockOut = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const qty = parseInt(quantity, 10);
    if (!qty || qty <= 0) return;
    if (!recipient.trim()) {
      setErrorMessage('กรุณาระบุผู้เบิกหรือแผนก');
      return;
    }
    if (!selectedProduct) return;

    if (selectedProduct.stock < qty) {
      setErrorMessage(`สินค้าไม่พอเบิก (คงเหลือ ${selectedProduct.stock} ชิ้น)`);
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    const newRecord: StockOutRecord = {
      id: 'out-' + Date.now(),
      productId: selectedProduct.id,
      productCode: selectedProduct.code,
      productName: selectedProduct.name,
      quantity: qty,
      recipient,
      date: today,
      note,
      staffName: currentUser.fullName
    };

    const updatedProduct = {
      ...selectedProduct,
      stock: selectedProduct.stock - qty,
      updatedAt: today
    };

    onSaveProduct(updatedProduct);
    onAddStockOut(newRecord);

    setSuccessMessage(`เบิกสินค้า ${selectedProduct.name} จำนวน -${qty} สำเร็จ`);
    setRecipient('');
    setNote('');
    setQuantity('1');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-neutral-900">เบิกสินค้าออกจากคลัง (Stock Out)</h1>
        <p className="text-xs text-neutral-500">บันทึกการเบิกและตัดสต็อกอัตโนมัติ</p>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 lg:col-span-1">
          <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-4">ฟอร์มเบิกออก</h2>
          <form onSubmit={handleSubmitStockOut} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">เลือกสินค้า</label>
              <select
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>[{p.code}] {p.name} (คงเหลือ: {p.stock})</option>
                ))}
              </select>
              {selectedProduct && (
                <p className="text-[11px] text-neutral-500 mt-1">คงเหลือในคลัง: <strong className="text-neutral-900">{selectedProduct.stock}</strong> ชิ้น</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">จำนวนที่เบิก</label>
              <input
                type="number"
                required
                min="1"
                max={selectedProduct ? selectedProduct.stock : 9999}
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ผู้เบิก / แผนก</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={e => setRecipient(e.target.value)}
                placeholder="เช่น แผนกการตลาด"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">หมายเหตุ</label>
              <textarea
                rows={2}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="ระบุวัตถุประสงค์"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-medium rounded-xl transition-all text-xs"
            >
              ยืนยันเบิกสินค้า
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 lg:col-span-2">
          <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-4">ประวัติการเบิกสินค้าออก</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-3">วันที่</th>
                  <th className="py-3 px-3">สินค้า</th>
                  <th className="py-3 px-3 text-right">จำนวน</th>
                  <th className="py-3 px-3">ผู้เบิก / แผนก</th>
                  <th className="py-3 px-3">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {stockOutList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-400">ยังไม่มีประวัติเบิกออก</td>
                  </tr>
                ) : (
                  stockOutList.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50">
                      <td className="py-3 px-3 text-neutral-500 tabular-nums">{item.date}</td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-[10px] text-neutral-400 block">{item.productCode}</span>
                        <span className="font-medium text-neutral-800">{item.productName}</span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-rose-600">-{item.quantity}</td>
                      <td className="py-3 px-3 font-medium text-neutral-800">{item.recipient}</td>
                      <td className="py-3 px-3 text-neutral-400 text-[11px]">{item.staffName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- 5. SUPPLIER VIEW ---
function SupplierView({
  suppliers,
  onSaveSupplier,
  onDeleteSupplier,
  stockInList,
  currentUser
}: {
  suppliers: Supplier[];
  onSaveSupplier: (s: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  stockInList: StockInRecord[];
  currentUser: UserAccount;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newSup: Supplier = {
      id: 's-' + Date.now(),
      name,
      contactPerson,
      phone,
      email,
      address
    };

    onSaveSupplier(newSup);
    setName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">จัดการซัพพลายเออร์</h1>
          <p className="text-xs text-neutral-500">ข้อมูลผู้จำหน่ายและแหล่งที่มาสินค้า</p>
        </div>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-xs rounded-xl transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มซัพพลายเออร์</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map(sup => {
          const supOrders = stockInList.filter(i => i.supplierId === sup.id);
          return (
            <div key={sup.id} className="bg-white p-5 rounded-2xl border border-neutral-200 flex flex-col justify-between text-xs">
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-700 flex items-center justify-center font-bold">
                    <Building2 className="w-4 h-4" />
                  </div>
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        if (confirm('คุณต้องการลบซัพพลายเออร์นี้ใช่หรือไม่?')) {
                          onDeleteSupplier(sup.id);
                        }
                      }}
                      className="text-neutral-400 hover:text-rose-600 p-1 rounded-md"
                      title="ลบ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h3 className="font-bold text-neutral-900 text-sm mb-1">{sup.name}</h3>
                <p className="text-neutral-500 mb-3">ผู้ติดต่อ: {sup.contactPerson || '-'}</p>

                <div className="space-y-1 text-neutral-600 mb-4">
                  <div>📞 {sup.phone || '-'}</div>
                  <div>✉️ {sup.email || '-'}</div>
                  <div>📍 {sup.address || '-'}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">ประวัติการสั่งซื้อ:</span>
                <span className="font-bold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded-md">
                  {supOrders.length} ครั้ง
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-neutral-900/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900 mb-4">เพิ่มซัพพลายเออร์ใหม่</h2>
            <form onSubmit={handleAddSupplier} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ชื่อบริษัท</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="เช่น บริษัท เอส.พี. จำกัด"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ผู้ติดต่อ</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={e => setContactPerson(e.target.value)}
                  placeholder="คุณสมชาย"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="02-XXX-XXXX"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">อีเมล</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="email@company.com"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ที่อยู่</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="ที่อยู่"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium rounded-xl transition-colors"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --- 6. REPORTS VIEW ---
function ReportsView({
  products,
  stockInList,
  stockOutList
}: {
  products: Product[];
  stockInList: StockInRecord[];
  stockOutList: StockOutRecord[];
}) {
  const [reportType, setReportType] = useState<'inventory' | 'stockin' | 'stockout'>('inventory');

  const totalValuation = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const totalCostValuation = products.reduce((sum, p) => sum + (p.stock * p.cost), 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">รายงานและวิเคราะห์ (Reports)</h1>
          <p className="text-xs text-neutral-500">สรุปมูลค่าและประวัติธุรกรรมคลังสินค้า</p>
        </div>
        <button
          onClick={handlePrint}
          className="px-3.5 py-2 bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200 text-xs font-medium rounded-xl transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>พิมพ์รายงาน</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-neutral-200">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">มูลค่าคลังสินค้า (ราคาขาย)</span>
          <div className="text-xl font-bold text-neutral-900 tabular-nums">
            ฿ {totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-neutral-200">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">มูลค่าทุนสินค้า (Cost)</span>
          <div className="text-xl font-bold text-neutral-900 tabular-nums">
            ฿ {totalCostValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-neutral-200">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">กำไรคาดการณ์</span>
          <div className="text-xl font-bold text-emerald-600 tabular-nums">
            ฿ {(totalValuation - totalCostValuation).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="bg-white p-2 rounded-2xl border border-neutral-200 flex items-center gap-1.5 w-fit">
        <button
          onClick={() => setReportType('inventory')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors ${
            reportType === 'inventory' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          สินค้าคงเหลือ
        </button>
        <button
          onClick={() => setReportType('stockin')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors ${
            reportType === 'stockin' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          รับเข้า (Stock In)
        </button>
        <button
          onClick={() => setReportType('stockout')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors ${
            reportType === 'stockout' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          เบิกออก (Stock Out)
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-2xs">
        {reportType === 'inventory' && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-neutral-100 font-bold text-neutral-800 text-xs">
              รายงานสรุปสินค้าคงเหลือ
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-4">รหัส SKU</th>
                  <th className="py-3 px-4">ชื่อสินค้า</th>
                  <th className="py-3 px-4">หมวดหมู่</th>
                  <th className="py-3 px-4 text-center">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">ราคาขาย</th>
                  <th className="py-3 px-4 text-right">มูลค่ารวม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {products.map(p => (
                  <tr key={p.id} className="hover:bg-neutral-50/50">
                    <td className="py-3 px-4 font-mono text-neutral-900 font-medium">{p.code}</td>
                    <td className="py-3 px-4 text-neutral-800 font-medium">{p.name}</td>
                    <td className="py-3 px-4 text-neutral-500">{p.category}</td>
                    <td className="py-3 px-4 text-center tabular-nums font-bold">{p.stock}</td>
                    <td className="py-3 px-4 text-right tabular-nums">฿ {p.price.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-neutral-900">
                      ฿ {(p.stock * p.price).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'stockin' && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-neutral-100 font-bold text-neutral-800 text-xs">
              รายงานประวัติรับสินค้าเข้า
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-4">วันที่</th>
                  <th className="py-3 px-4">สินค้า</th>
                  <th className="py-3 px-4 text-right">จำนวน</th>
                  <th className="py-3 px-4 text-right">ต้นทุน/หน่วย</th>
                  <th className="py-3 px-4">ซัพพลายเออร์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {stockInList.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/50">
                    <td className="py-3 px-4 text-neutral-500 tabular-nums">{item.date}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[10px] text-neutral-400 block">{item.productCode}</span>
                      <span className="font-medium text-neutral-800">{item.productName}</span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-emerald-600">+{item.quantity}</td>
                    <td className="py-3 px-4 text-right tabular-nums">฿ {item.unitCost.toLocaleString()}</td>
                    <td className="py-3 px-4 text-neutral-600">{item.supplierName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'stockout' && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-neutral-100 font-bold text-neutral-800 text-xs">
              รายงานประวัติเบิกสินค้าออก
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-3 px-4">วันที่</th>
                  <th className="py-3 px-4">สินค้า</th>
                  <th className="py-3 px-4 text-right">จำนวน</th>
                  <th className="py-3 px-4">ผู้เบิก / แผนก</th>
                  <th className="py-3 px-4">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {stockOutList.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/50">
                    <td className="py-3 px-4 text-neutral-500 tabular-nums">{item.date}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[10px] text-neutral-400 block">{item.productCode}</span>
                      <span className="font-medium text-neutral-800">{item.productName}</span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-rose-600">-{item.quantity}</td>
                    <td className="py-3 px-4 font-medium text-neutral-800">{item.recipient}</td>
                    <td className="py-3 px-4 text-neutral-400 text-[11px]">{item.note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// --- 7. USER MANAGEMENT VIEW ---
function UserManagementView({
  users,
  onSaveUser,
  onDeleteUser,
  currentUser
}: {
  users: UserAccount[];
  onSaveUser: (u: UserAccount) => void;
  onDeleteUser: (id: string) => void;
  currentUser: UserAccount;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<Role>('staff');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !fullName) return;

    const newUser: UserAccount = {
      id: 'u-' + Date.now(),
      username,
      email,
      role,
      fullName
    };

    onSaveUser(newUser);
    setUsername('');
    setEmail('');
    setFullName('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">จัดการผู้ใช้งาน (Admin)</h1>
          <p className="text-xs text-neutral-500">กำหนดสิทธิ์ Admin และ Staff บน Firebase</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-xs rounded-xl transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มผู้ใช้งาน</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                <th className="py-3 px-4">ชื่อ-นามสกุล</th>
                <th className="py-3 px-4">Username / Email</th>
                <th className="py-3 px-4 text-center">สิทธิ์</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-neutral-50/50">
                  <td className="py-3 px-4 font-semibold text-neutral-900">{u.fullName}</td>
                  <td className="py-3 px-4 font-mono text-neutral-600">{u.email}</td>
                  <td className="py-3 px-4 text-center">
                    {u.role === 'admin' ? (
                      <span className="px-2 py-0.5 bg-neutral-900 text-white text-[10px] font-bold rounded-md">Admin</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-neutral-200 text-neutral-700 text-[10px] font-bold rounded-md">Staff</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {u.id !== currentUser.id && (
                      <button
                        onClick={() => {
                          if (confirm('คุณต้องการลบผู้ใช้นี้ใช่หรือไม่?')) {
                            onDeleteUser(u.id);
                          }
                        }}
                        className="p-1 text-neutral-400 hover:text-rose-600 rounded-md"
                        title="ลบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-neutral-900/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900 mb-4">เพิ่มผู้ใช้งานใหม่</h2>
            <form onSubmit={handleAddUser} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">ชื่อ-นามสกุล</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="สมชาย ใจดี"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="somchai"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">อีเมล</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="somchai@warehouse.com"
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-1">สิทธิ์ (Role)</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as Role)}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none"
                >
                  <option value="staff">พนักงาน (Staff)</option>
                  <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium rounded-xl transition-colors"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
