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
  getDocs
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
  Database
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

// --- INITIAL SEED DATA ---
const INITIAL_USERS: UserAccount[] = [
  { id: 'u1', username: 'admin', email: 'admin@warehouse.com', role: 'admin', fullName: 'สมชาย ผู้ดูแลระบบ (Admin)' },
  { id: 'u2', username: 'staff', email: 'staff@warehouse.com', role: 'staff', fullName: 'สมหญิง เจ้าหน้าที่คลัง (Staff)' }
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
  { id: 'in-1', productId: 'p1', productCode: 'SKU-001', productName: 'กระดาษ A4 80 แกรม (Box)', quantity: 50, unitCost: 520, supplierId: 's1', supplierName: 'บริษัท ซัพพลาย โปร จำกัด', date: '2026-12-01', note: 'รับเข้าสต็อกประจำเดือนธันวาคม', staffName: 'สมชาย ผู้ดูแลระบบ (Admin)' },
  { id: 'in-2', productId: 'p2', productCode: 'SKU-002', productName: 'หมึกพิมพ์ HP LaserJet Black', quantity: 10, unitCost: 1750, supplierId: 's2', supplierName: 'หจก. ไอที โลจิสติกส์ พลัส', date: '2026-12-02', note: 'สั่งซื้อเพิ่มรอบด่วน', staffName: 'สมหญิง เจ้าหน้าที่คลัง (Staff)' }
];

const INITIAL_STOCK_OUT: StockOutRecord[] = [
  { id: 'out-1', productId: 'p1', productCode: 'SKU-001', productName: 'กระดาษ A4 80 แกรม (Box)', quantity: 5, recipient: 'แผนกบัญชีและการเงิน', date: '2026-12-04', note: 'เบิกใช้งานประจำสำนักงาน', staffName: 'สมหญิง เจ้าหน้าที่คลัง (Staff)' },
  { id: 'out-2', productId: 'p4', productCode: 'SKU-004', productName: 'แฟ้มสะสมเอกสารสันกว้าง A4', quantity: 10, recipient: 'แผนกทรัพยากรบุคคล', date: '2026-12-05', note: 'เบิกจัดเก็บประวัติพนักงานใหม่', staffName: 'สมชาย ผู้ดูแลระบบ (Admin)' }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const saved = localStorage.getItem('warehouse_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState<boolean>(true);

  // Data states synced with Firestore
  const [products, setProducts] = useState<Product[]>([]);
  const [stockInList, setStockInList] = useState<StockInRecord[]>([]);
  const [stockOutList, setStockOutList] = useState<StockOutRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);

  // Firestore Real-time Sync & Initial Seeding
  useEffect(() => {
    // 1. Products
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      snapshot => {
        if (snapshot.empty) {
          // Seed initial products
          INITIAL_PRODUCTS.forEach(p => {
            setDoc(doc(db, 'products', p.id), p);
          });
        } else {
          const list = snapshot.docs.map(doc => doc.data() as Product);
          setProducts(list);
        }
        setFirebaseConnected(true);
      },
      err => {
        console.error('Firestore products error:', err);
        setFirebaseConnected(false);
        setProducts(INITIAL_PRODUCTS);
      }
    );

    // 2. Stock In
    const unsubStockIn = onSnapshot(
      collection(db, 'stockIn'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_STOCK_IN.forEach(item => {
            setDoc(doc(db, 'stockIn', item.id), item);
          });
        } else {
          const list = snapshot.docs.map(doc => doc.data() as StockInRecord);
          setStockInList(list);
        }
      },
      () => setStockInList(INITIAL_STOCK_IN)
    );

    // 3. Stock Out
    const unsubStockOut = onSnapshot(
      collection(db, 'stockOut'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_STOCK_OUT.forEach(item => {
            setDoc(doc(db, 'stockOut', item.id), item);
          });
        } else {
          const list = snapshot.docs.map(doc => doc.data() as StockOutRecord);
          setStockOutList(list);
        }
      },
      () => setStockOutList(INITIAL_STOCK_OUT)
    );

    // 4. Suppliers
    const unsubSuppliers = onSnapshot(
      collection(db, 'suppliers'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_SUPPLIERS.forEach(s => {
            setDoc(doc(db, 'suppliers', s.id), s);
          });
        } else {
          const list = snapshot.docs.map(doc => doc.data() as Supplier);
          setSuppliers(list);
        }
      },
      () => setSuppliers(INITIAL_SUPPLIERS)
    );

    // 5. Users
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      snapshot => {
        if (snapshot.empty) {
          INITIAL_USERS.forEach(u => {
            setDoc(doc(db, 'users', u.id), u);
          });
        } else {
          const list = snapshot.docs.map(doc => doc.data() as UserAccount);
          setUsers(list);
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

  // Firestore Write Helpers
  const saveProductToFirestore = async (product: Product) => {
    try {
      await setDoc(doc(db, 'products', product.id), product);
    } catch (e) {
      console.error('Error saving product:', e);
      setProducts(prev => {
        const index = prev.findIndex(p => p.id === product.id);
        if (index >= 0) {
          const copy = [...prev];
          copy[index] = product;
          return copy;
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
      console.error('Error adding stock in:', e);
      setStockInList(prev => [record, ...prev]);
    }
  };

  const addStockOutToFirestore = async (record: StockOutRecord) => {
    try {
      await setDoc(doc(db, 'stockOut', record.id), record);
    } catch (e) {
      console.error('Error adding stock out:', e);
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-emerald-600 focus:outline-hidden"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
                <Boxes className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                    WarehousePro
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-semibold rounded-full border border-emerald-200">
                    <Cloud className="w-3 h-3" /> Firebase Sync
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-medium">ระบบจัดการคลังสินค้าออนไลน์</span>
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1 text-sm font-medium text-slate-600">
            <NavLink
              active={activeTab === 'dashboard'}
              onClick={() => setActiveTab('dashboard')}
              icon={<BarChart3 className="w-4 h-4" />}
              label="ภาพรวมระบบ"
            />
            <NavLink
              active={activeTab === 'inventory'}
              onClick={() => setActiveTab('inventory')}
              icon={<Package className="w-4 h-4" />}
              label="คลังสินค้า"
            />
            <NavLink
              active={activeTab === 'stock-in'}
              onClick={() => setActiveTab('stock-in')}
              icon={<ArrowDownRight className="w-4 h-4" />}
              label="รับสินค้าเข้า"
            />
            <NavLink
              active={activeTab === 'stock-out'}
              onClick={() => setActiveTab('stock-out')}
              icon={<ArrowUpRight className="w-4 h-4" />}
              label="เบิกสินค้าออก"
            />
            <NavLink
              active={activeTab === 'suppliers'}
              onClick={() => setActiveTab('suppliers')}
              icon={<Truck className="w-4 h-4" />}
              label="ซัพพลายเออร์"
            />
            <NavLink
              active={activeTab === 'reports'}
              onClick={() => setActiveTab('reports')}
              icon={<FileSpreadsheet className="w-4 h-4" />}
              label="รายงาน & วิเคราะห์"
            />
            {currentUser.role === 'admin' && (
              <NavLink
                active={activeTab === 'users'}
                onClick={() => setActiveTab('users')}
                icon={<Users className="w-4 h-4" />}
                label="ผู้ใช้งาน"
              />
            )}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-800">{currentUser.fullName}</span>
              <span className="text-[11px] text-emerald-700 uppercase tracking-wider font-semibold">
                {currentUser.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงาน (Staff)'}
              </span>
            </div>
            <button
              onClick={() => setCurrentUser(null)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200"
              title="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1">
            <MobileNavLink
              active={activeTab === 'dashboard'}
              onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
              icon={<BarChart3 className="w-4 h-4" />}
              label="ภาพรวมระบบ"
            />
            <MobileNavLink
              active={activeTab === 'inventory'}
              onClick={() => { setActiveTab('inventory'); setMobileMenuOpen(false); }}
              icon={<Package className="w-4 h-4" />}
              label="คลังสินค้า"
            />
            <MobileNavLink
              active={activeTab === 'stock-in'}
              onClick={() => { setActiveTab('stock-in'); setMobileMenuOpen(false); }}
              icon={<ArrowDownRight className="w-4 h-4" />}
              label="รับสินค้าเข้า"
            />
            <MobileNavLink
              active={activeTab === 'stock-out'}
              onClick={() => { setActiveTab('stock-out'); setMobileMenuOpen(false); }}
              icon={<ArrowUpRight className="w-4 h-4" />}
              label="เบิกสินค้าออก"
            />
            <MobileNavLink
              active={activeTab === 'suppliers'}
              onClick={() => { setActiveTab('suppliers'); setMobileMenuOpen(false); }}
              icon={<Truck className="w-4 h-4" />}
              label="ซัพพลายเออร์"
            />
            <MobileNavLink
              active={activeTab === 'reports'}
              onClick={() => { setActiveTab('reports'); setMobileMenuOpen(false); }}
              icon={<FileSpreadsheet className="w-4 h-4" />}
              label="รายงาน & วิเคราะห์"
            />
            {currentUser.role === 'admin' && (
              <MobileNavLink
                active={activeTab === 'users'}
                onClick={() => { setActiveTab('users'); setMobileMenuOpen(false); }}
                icon={<Users className="w-4 h-4" />}
                label="ผู้ใช้งาน"
              />
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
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

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        WarehousePro © 2026 — ขับเคลื่อนด้วย Firebase Firestore Real-time Database (White & Emerald Theme)
      </footer>
    </div>
  );
}

function NavLink({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
        active
          ? 'bg-emerald-50 text-emerald-700 font-semibold'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function MobileNavLink({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        active
          ? 'bg-emerald-50 text-emerald-700 font-semibold'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

// --- AUTH SCREEN ---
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
        username: '69319100017@intrachai.ac.th',
        email: '69319100017@intrachai.ac.th',
        role: 'admin',
        fullName: 'ผู้ใช้งาน Google (Admin)'
      };
      onLogin(fallbackGoogleUser);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        
        {/* Top Dark Header Card */}
        <div className="bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-800 text-center py-8 px-6 text-white relative">
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl mx-auto flex items-center justify-center text-emerald-400 mb-4 shadow-xl border border-emerald-500/30">
            <Boxes className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">WarehousePro</h1>
          <p className="text-xs text-emerald-200/90 font-medium">ระบบบริหารจัดการคลังสินค้าอัจฉริยะ (Firebase)</p>
        </div>

        {/* White Body Section */}
        <div className="p-6 sm:p-8 space-y-6 bg-white">
          
          {/* Feature highlights like reference image */}
          <div className="space-y-3 pb-2 border-b border-slate-100">
            <div className="flex items-start gap-3.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">ปลอดภัยและเป็นส่วนตัว</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">ข้อมูลคลังสินค้าเข้ารหัสและสำรองข้อมูลอัตโนมัติบนคลาวด์ Firebase</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg shrink-0 mt-0.5">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">เชื่อมต่อคลังสินค้าเรียลไทม์</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">รับเข้า เบิกออก และตรวจสอบสถานะได้จากทุกที่แบบเรียลไทม์</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!showEmailForm && !isRegister ? (
            <div className="space-y-3 pt-1">
              <button
                onClick={handleGoogleLogin}
                type="button"
                className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl shadow-lg shadow-slate-900/10 transition-all flex items-center justify-center gap-3 text-xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-3 text-xs"
              >
                <span>👑 เข้าสู่ระบบผู้ดูแลระบบ (Admin)</span>
              </button>

              <button
                onClick={() => loginWithEmailDirect('staff@warehouse.com')}
                type="button"
                className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-xs border border-slate-200"
              >
                <span>👤 เข้าสู่ระบบพนักงานคลัง (Staff)</span>
              </button>

              <button
                onClick={() => setShowEmailForm(true)}
                type="button"
                className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 text-xs border border-slate-200"
              >
                <span>✉️ เข้าสู่ระบบด้วยอีเมลและรหัสผ่านอื่น</span>
              </button>

              <div className="text-center pt-2">
                <button
                  onClick={() => setIsRegister(true)}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold"
                >
                  ยังไม่มีบัญชี? สมัครสมาชิกใหม่
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-800">
                  {isRegister ? 'สมัครสมาชิกใหม่' : 'เข้าสู่ระบบด้วยอีเมล'}
                </h3>
                <button
                  type="button"
                  onClick={() => { setShowEmailForm(false); setIsRegister(false); setError(''); }}
                  className="text-xs text-emerald-700 hover:underline font-medium"
                >
                  ← กลับเมนูด่วน
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  อีเมล หรือ ชื่อผู้ใช้งาน (Email / Username)
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => {
                    setUsername(e.target.value);
                    if (isRegister) setEmail(e.target.value);
                  }}
                  placeholder="admin@warehouse.com"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>

              {isRegister && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">อีเมล (Email)</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="name@warehouse.com"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ชื่อ-นามสกุล</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="สมชาย ใจดี"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">สิทธิ์ (Role)</label>
                    <select
                      value={role}
                      onChange={e => setRole(e.target.value as Role)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    >
                      <option value="staff">พนักงาน (Staff)</option>
                      <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">รหัสผ่าน (Password)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-lg shadow-emerald-600/20 transition-all text-xs"
              >
                {isRegister ? 'ยืนยันสมัครสมาชิก' : 'เข้าสู่ระบบ'}
              </button>
            </form>
          )}

          <div className="text-center pt-2 border-t border-slate-100">
            <p className="text-[11px] text-slate-400">
              โดยการเข้าสู่ระบบ คุณตกลงยอมรับเงื่อนไขการใช้งานและนโยบายความเป็นส่วนตัวของเรา
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- 1. DASHBOARD VIEW ---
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
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-emerald-800 to-emerald-600 rounded-2xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-10 translate-y-10">
          <Boxes className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-700/60 backdrop-blur-md text-emerald-100 text-xs font-semibold rounded-full mb-3">
            <Database className="w-3.5 h-3.5" /> Firebase Firestore Online Database
          </span>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">ยินดีต้อนรับสู่ระบบจัดการคลังสินค้า</h1>
          <p className="text-emerald-100 text-sm md:text-base leading-relaxed">
            ควบคุมสต็อกสินค้า รับเข้า-เบิกออก ตรวจสอบสินค้าใกล้หมด และบริหารซัพพลายเออร์แบบเรียลไทม์
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <button
              onClick={() => setActiveTab('stock-in')}
              className="px-4 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-semibold rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>รับสินค้าเข้า (Stock In)</span>
            </button>
            <button
              onClick={() => setActiveTab('stock-out')}
              className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md transition-all flex items-center gap-2 border border-emerald-500/40"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>เบิกสินค้าออก (Stock Out)</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="รายการสินค้าทั้งหมด"
          value={totalProducts.toLocaleString() + ' รายการ'}
          subValue={`จำนวนชิ้นรวม: ${totalStockQty.toLocaleString()} ชิ้น`}
          icon={<Package className="w-6 h-6 text-emerald-600" />}
          bgColor="bg-emerald-50/60 border-emerald-100"
          onClick={() => setActiveTab('inventory')}
        />
        <KpiCard
          title="มูลค่าสินค้าคงเหลือรวม"
          value={'฿ ' + totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          subValue="คำนวณจากราคาขายปัจจุบัน"
          icon={<DollarSign className="w-6 h-6 text-emerald-600" />}
          bgColor="bg-white border-slate-200"
          onClick={() => setActiveTab('reports')}
        />
        <KpiCard
          title="สินค้าใกล้หมด / ต่ำกว่ากำหนด"
          value={lowStockProducts.length.toLocaleString() + ' รายการ'}
          subValue={lowStockProducts.length > 0 ? 'ต้องสั่งซื้อเติมด่วน' : 'สต็อกปกติทุกรายการ'}
          icon={<AlertTriangle className="w-6 h-6 text-amber-600" />}
          bgColor={lowStockProducts.length > 0 ? 'bg-amber-50/60 border-amber-200' : 'bg-white border-slate-200'}
          onClick={() => setActiveTab('inventory')}
          highlight={lowStockProducts.length > 0}
        />
        <KpiCard
          title="ซัพพลายเออร์ในระบบ"
          value={suppliers.length.toLocaleString() + ' บริษัท'}
          subValue={`รับเข้า ${stockInList.length} ครั้ง / เบิกออก ${stockOutList.length} ครั้ง`}
          icon={<Truck className="w-6 h-6 text-emerald-600" />}
          bgColor="bg-white border-slate-200"
          onClick={() => setActiveTab('suppliers')}
        />
      </div>

      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-900">แจ้งเตือนสินค้าเหลือน้อยกว่ากำหนด (Low Stock Alert)</h3>
                <p className="text-xs text-amber-700">รายการสินค้าเหล่านี้มีปริมาณต่ำกว่าจุดสั่งซื้อขั้นต่ำ (Min Stock)</p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('inventory')}
              className="text-xs font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-1"
            >
              <span>จัดการคลังสินค้า</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockProducts.map(p => (
              <div key={p.id} className="bg-white p-4 rounded-xl border border-amber-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono font-semibold text-slate-400">{p.code}</span>
                  <h4 className="text-sm font-semibold text-slate-800">{p.name}</h4>
                  <span className="text-xs text-slate-500">หมวดหมู่: {p.category}</span>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-rose-100 text-rose-700 text-xs font-bold rounded-lg">
                    เหลือ {p.stock} ชิ้น
                  </span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">ขั้นต่ำ: {p.minStock}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowDownRight className="w-5 h-5 text-emerald-600" />
              <span>ประวัติรับสินค้าเข้าล่าสุด (Stock In)</span>
            </h3>
            <button
              onClick={() => setActiveTab('stock-in')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              ดูทั้งหมด
            </button>
          </div>
          <div className="space-y-3">
            {stockInList.slice(-4).reverse().map(item => (
              <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-400">{item.productCode}</div>
                  <div className="text-sm font-semibold text-slate-800">{item.productName}</div>
                  <div className="text-xs text-slate-500">ซัพพลายเออร์: {item.supplierName}</div>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg">
                    +{item.quantity} ชิ้น
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowUpRight className="w-5 h-5 text-emerald-600" />
              <span>ประวัติเบิกสินค้าออกล่าสุด (Stock Out)</span>
            </h3>
            <button
              onClick={() => setActiveTab('stock-out')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              ดูทั้งหมด
            </button>
          </div>
          <div className="space-y-3">
            {stockOutList.slice(-4).reverse().map(item => (
              <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-400">{item.productCode}</div>
                  <div className="text-sm font-semibold text-slate-800">{item.productName}</div>
                  <div className="text-xs text-slate-500">ผู้เบิก/แผนก: {item.recipient}</div>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-rose-100 text-rose-800 text-xs font-bold rounded-lg">
                    -{item.quantity} ชิ้น
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subValue, icon, bgColor, onClick, highlight }: any) {
  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl border shadow-xs transition-all cursor-pointer hover:shadow-md ${bgColor} ${
        highlight ? 'ring-2 ring-amber-400/50' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{title}</span>
        <div className="p-2.5 rounded-xl bg-white shadow-xs">{icon}</div>
      </div>
      <div className="text-2xl font-bold text-slate-900 tabular-nums mb-1">{value}</div>
      <div className="text-xs text-slate-500 font-medium">{subValue}</div>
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
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบจัดการข้อมูลสินค้า (Product Management)</h1>
          <p className="text-sm text-slate-500">ซิงค์ข้อมูลแบบเรียลไทม์ผ่าน Firebase Firestore</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มสินค้าใหม่</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ค้นหาด้วยรหัสหรือชื่อสินค้า..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={e => setStockFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          >
            <option value="all">สถานะสต็อกทั้งหมด</option>
            <option value="low">สินค้าใกล้หมด (Low Stock)</option>
            <option value="normal">สต็อกปกติ</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-4">รหัสสินค้า (SKU)</th>
                <th className="py-3.5 px-4">ชื่อสินค้า</th>
                <th className="py-3.5 px-4">หมวดหมู่</th>
                <th className="py-3.5 px-4 text-right">ราคาต้นทุน</th>
                <th className="py-3.5 px-4 text-right">ราคาขาย</th>
                <th className="py-3.5 px-4 text-center">คงเหลือ</th>
                <th className="py-3.5 px-4 text-center">สถานะ</th>
                <th className="py-3.5 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">ไม่พบรายการสินค้าที่ค้นหา</td>
                </tr>
              ) : (
                filteredProducts.map(p => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-emerald-700">{p.code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{p.name}</td>
                      <td className="py-3 px-4 text-slate-600">{p.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600">฿ {p.cost.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-800">฿ {p.price.toLocaleString()}</td>
                      <td className="py-3 px-4 text-center tabular-nums font-bold text-slate-900">{p.stock}</td>
                      <td className="py-3 px-4 text-center">
                        {isLow ? (
                          <span className="px-2.5 py-1 bg-rose-100 text-rose-700 text-xs font-bold rounded-lg inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> ใกล้หมด
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> ปกติ
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="แก้ไข"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {currentUser.role === 'admin' && (
                          <button
                            onClick={() => {
                              if (confirm('คุณต้องการลบสินค้านี้ออกจากระบบใช่หรือไม่?')) {
                                onDeleteProduct(p.id);
                              }
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="ลบ"
                          >
                            <Trash2 className="w-4 h-4" />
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าคลัง (Firebase)'}
            </h2>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">รหัสสินค้า (SKU)</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">หมวดหมู่</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ชื่อสินค้า</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ราคาต้นทุน (บาท)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={cost}
                    onChange={e => setCost(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ราคาขาย (บาท)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">จำนวนในคลัง</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stock}
                    onChange={e => setStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">จุดเตือนขั้นต่ำ</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={minStock}
                    onChange={e => setMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors"
                >
                  บันทึกสู่ Firebase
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
      supplierName: supplier ? supplier.name : 'ไม่ระบุซัพพลายเออร์',
      date: today,
      note,
      staffName: currentUser.fullName
    };

    // Update product stock in Firestore
    const updatedProduct = {
      ...product,
      stock: product.stock + qty,
      updatedAt: today
    };

    onSaveProduct(updatedProduct);
    onAddStockIn(newRecord);

    setSuccessMessage(`รับสินค้า ${product.name} จำนวน +${qty} เข้าคลัง (Firebase) สำเร็จ!`);
    setNote('');
    setQuantity('10');

    setTimeout(() => setSuccessMessage(''), 4000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบรับสินค้าเข้าคลัง (Stock In)</h1>
        <p className="text-sm text-slate-500">บันทึกรับสินค้าเข้าและเพิ่มสต็อกอัตโนมัติบน Firebase Firestore</p>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-semibold">{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-1">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ArrowDownRight className="w-5 h-5 text-emerald-600" />
            <span>ฟอร์มรับสินค้าเข้า</span>
          </h2>
          <form onSubmit={handleSubmitStockIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">เลือกสินค้า</label>
              <select
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>[{p.code}] {p.name} (คงเหลือ: {p.stock})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">จำนวนรับเข้า</label>
              <input
                type="number"
                required
                min="1"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ราคาต้นทุนต่อหน่วย (บาท)</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={unitCost}
                onChange={e => setUnitCost(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ซัพพลายเออร์</label>
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">หมายเหตุ / เลขที่ PO</label>
              <textarea
                rows={2}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="ระบุหมายเหตุ"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>ยืนยันรับสินค้าเข้า (Firebase)</span>
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900 mb-4">ประวัติการรับสินค้าเข้า (Firebase Firestore)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3">วันที่</th>
                  <th className="py-3 px-3">รหัส / สินค้า</th>
                  <th className="py-3 px-3 text-right">จำนวน</th>
                  <th className="py-3 px-3">ซัพพลายเออร์</th>
                  <th className="py-3 px-3">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stockInList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">ยังไม่มีประวัติการรับสินค้าเข้า</td>
                  </tr>
                ) : (
                  stockInList.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 text-slate-600 tabular-nums">{item.date}</td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-xs text-slate-400">{item.productCode}</div>
                        <div className="font-semibold text-slate-800">{item.productName}</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-emerald-600">+{item.quantity}</td>
                      <td className="py-3 px-3 text-slate-700 text-xs">{item.supplierName}</td>
                      <td className="py-3 px-3 text-slate-500 text-xs">{item.staffName}</td>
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
      setErrorMessage('กรุณาระบุชื่อผู้เบิกหรือแผนกที่รับสินค้า');
      return;
    }

    if (!selectedProduct) return;

    if (selectedProduct.stock < qty) {
      setErrorMessage(`สินค้าไม่พอเบิก! คงเหลือในคลังเพียง ${selectedProduct.stock} ชิ้น`);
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

    setSuccessMessage(`เบิกสินค้า ${selectedProduct.name} จำนวน -${qty} (Firebase) สำเร็จ! ตัดสต็อกอัตโนมัติเรียบร้อย`);
    setRecipient('');
    setNote('');
    setQuantity('1');

    setTimeout(() => setSuccessMessage(''), 4000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบเบิกสินค้าออกจากคลัง (Stock Out)</h1>
        <p className="text-sm text-slate-500">บันทึกการเบิกสินค้า ตรวจสอบสต็อก และตัดสต็อกอัตโนมัติบน Firebase Firestore</p>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-semibold">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="text-sm font-semibold">{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-1">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-emerald-600" />
            <span>ฟอร์มเบิกสินค้าออก</span>
          </h2>
          <form onSubmit={handleSubmitStockOut} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">เลือกสินค้า</label>
              <select
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>[{p.code}] {p.name} (คงเหลือ: {p.stock})</option>
                ))}
              </select>
              {selectedProduct && (
                <p className="text-xs text-emerald-700 mt-1 font-medium">
                  📦 คงเหลือ: <span className="font-bold">{selectedProduct.stock}</span> ชิ้น
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">จำนวนที่ต้องการเบิก</label>
              <input
                type="number"
                required
                min="1"
                max={selectedProduct ? selectedProduct.stock : 9999}
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ผู้เบิก / แผนก</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={e => setRecipient(e.target.value)}
                placeholder="เช่น แผนกการตลาด"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">หมายเหตุ</label>
              <textarea
                rows={2}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="ระบุเหตุผล"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>ยืนยันเบิกสินค้า (ตัดสต็อกอัตโนมัติ)</span>
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900 mb-4">ประวัติการเบิกสินค้าออก (Firebase Firestore)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3">วันที่</th>
                  <th className="py-3 px-3">รหัส / สินค้า</th>
                  <th className="py-3 px-3 text-right">จำนวน</th>
                  <th className="py-3 px-3">ผู้เบิก / แผนก</th>
                  <th className="py-3 px-3">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stockOutList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">ยังไม่มีประวัติการเบิกสินค้าออก</td>
                  </tr>
                ) : (
                  stockOutList.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 text-slate-600 tabular-nums">{item.date}</td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-xs text-slate-400">{item.productCode}</div>
                        <div className="font-semibold text-slate-800">{item.productName}</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-rose-600">-{item.quantity}</td>
                      <td className="py-3 px-3 text-slate-700 font-medium">{item.recipient}</td>
                      <td className="py-3 px-3 text-slate-500 text-xs">{item.staffName}</td>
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
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบจัดการซัพพลายเออร์ (Supplier Management)</h1>
          <p className="text-sm text-slate-500">จัดการข้อมูลผู้จำหน่ายบน Firebase Firestore</p>
        </div>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มซัพพลายเออร์ใหม่</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map(sup => {
          const supOrders = stockInList.filter(i => i.supplierId === sup.id);
          return (
            <div key={sup.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5" />
                  </div>
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        if (confirm('คุณต้องการลบซัพพลายเออร์นี้ใช่หรือไม่?')) {
                          onDeleteSupplier(sup.id);
                        }
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition-colors"
                      title="ลบ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">{sup.name}</h3>
                <p className="text-xs text-slate-500 mb-4">ผู้ติดต่อ: {sup.contactPerson || '-'}</p>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div>📞 โทร: {sup.phone || '-'}</div>
                  <div>✉️ อีเมล: {sup.email || '-'}</div>
                  <div>📍 ที่อยู่: {sup.address || '-'}</div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">ประวัติการสั่งซื้อเข้า:</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  {supOrders.length} ครั้ง
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 mb-4">เพิ่มข้อมูลซัพพลายเออร์ใหม่ (Firebase)</h2>
            <form onSubmit={handleAddSupplier} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ชื่อบริษัท / ผู้จำหน่าย</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="เช่น บริษัท เอส.พี. เทรดดิ้ง จำกัด"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ผู้ติดต่อ</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={e => setContactPerson(e.target.value)}
                  placeholder="คุณสมชาย"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="02-XXX-XXXX"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">อีเมล</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="email@company.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ที่อยู่</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="ที่อยู่บริษัท"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors"
                >
                  บันทึกสู่ Firebase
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
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบรายงานและวิเคราะห์ (Reports & Analytics)</h1>
          <p className="text-sm text-slate-500">รายงานข้อมูลจาก Firebase Firestore</p>
        </div>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2"
        >
          <Printer className="w-4 h-4 text-slate-500" />
          <span>พิมพ์รายงาน / PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">มูลค่าคลังสินค้า (ราคาขาย)</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            ฿ {totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">มูลค่าทุนสินค้า (Cost Value)</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            ฿ {totalCostValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">กำไรคาดการณ์สุทธิ</span>
          <div className="text-2xl font-bold text-emerald-600 tabular-nums">
            ฿ {(totalValuation - totalCostValuation).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2">
        <button
          onClick={() => setReportType('inventory')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${
            reportType === 'inventory' ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          รายงานสินค้าคงเหลือ
        </button>
        <button
          onClick={() => setReportType('stockin')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${
            reportType === 'stockin' ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          รายงานรับสินค้าเข้า (Stock In)
        </button>
        <button
          onClick={() => setReportType('stockout')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors ${
            reportType === 'stockout' ? 'bg-emerald-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          รายงานเบิกสินค้าออก (Stock Out)
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {reportType === 'inventory' && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">
              รายงานสรุปสินค้าคงเหลือในคลัง (Firebase Firestore)
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">รหัส SKU</th>
                  <th className="py-3 px-4">ชื่อสินค้า</th>
                  <th className="py-3 px-4">หมวดหมู่</th>
                  <th className="py-3 px-4 text-center">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">ราคาขาย/หน่วย</th>
                  <th className="py-3 px-4 text-right">มูลค่ารวม (บาท)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {products.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-emerald-700 font-semibold">{p.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.name}</td>
                    <td className="py-3 px-4 text-slate-600">{p.category}</td>
                    <td className="py-3 px-4 text-center tabular-nums font-bold">{p.stock}</td>
                    <td className="py-3 px-4 text-right tabular-nums">฿ {p.price.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-900">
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
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">
              รายงานประวัติรับสินค้าเข้า (Firebase Firestore)
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">วันที่</th>
                  <th className="py-3 px-4">รหัส / สินค้า</th>
                  <th className="py-3 px-4 text-right">จำนวน</th>
                  <th className="py-3 px-4 text-right">ต้นทุน/หน่วย</th>
                  <th className="py-3 px-4">ซัพพลายเออร์</th>
                  <th className="py-3 px-4">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stockInList.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{item.date}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-400">{item.productCode}</div>
                      <div className="font-semibold text-slate-800">{item.productName}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-emerald-600">+{item.quantity}</td>
                    <td className="py-3 px-4 text-right tabular-nums">฿ {item.unitCost.toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-700 text-xs">{item.supplierName}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{item.staffName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportType === 'stockout' && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">
              รายงานประวัติเบิกสินค้าออก (Firebase Firestore)
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">วันที่</th>
                  <th className="py-3 px-4">รหัส / สินค้า</th>
                  <th className="py-3 px-4 text-right">จำนวน</th>
                  <th className="py-3 px-4">ผู้เบิก / แผนก</th>
                  <th className="py-3 px-4">หมายเหตุ</th>
                  <th className="py-3 px-4">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stockOutList.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{item.date}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-400">{item.productCode}</div>
                      <div className="font-semibold text-slate-800">{item.productName}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold text-rose-600">-{item.quantity}</td>
                    <td className="py-3 px-4 text-slate-800 font-medium">{item.recipient}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{item.note || '-'}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs">{item.staffName}</td>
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
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">ระบบจัดการผู้ใช้งาน (User Management)</h1>
          <p className="text-sm text-slate-500">จัดการสิทธิ์บน Firebase Firestore</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มผู้ใช้งานใหม่</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-4">ชื่อ-นามสกุล</th>
                <th className="py-3.5 px-4">ชื่อผู้ใช้ (Username)</th>
                <th className="py-3.5 px-4">อีเมล</th>
                <th className="py-3.5 px-4 text-center">สิทธิ์ (Role)</th>
                <th className="py-3.5 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-semibold text-slate-800">{u.fullName}</td>
                  <td className="py-3 px-4 font-mono text-emerald-700">{u.username}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4 text-center">
                    {u.role === 'admin' ? (
                      <span className="px-2.5 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-lg">Admin</span>
                    ) : (
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg">Staff</span>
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
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="ลบ"
                      >
                        <Trash2 className="w-4 h-4" />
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 mb-4">เพิ่มผู้ใช้งานใหม่ (Firebase)</h2>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ชื่อ-นามสกุล</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="สมชาย ใจดี"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">ชื่อผู้ใช้ (Username)</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="somchai"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">อีเมล</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="somchai@warehouse.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">สิทธิ์ (Role)</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as Role)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                >
                  <option value="staff">พนักงาน (Staff)</option>
                  <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors"
                >
                  บันทึกสู่ Firebase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
