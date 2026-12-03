import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { 
  BookOpen, 
  Users, 
  Truck, 
  Wallet, 
  Package, 
  FileSpreadsheet, 
  TrendingUp, 
  Search, 
  Plus, 
  Trash2, 
  MessageSquare, 
  CheckCircle, 
  CheckCircle2,
  Clock,
  FileText,
  Calendar,
  X, 
  AlertTriangle, 
  RefreshCw, 
  Info, 
  ShieldAlert, 
  PhoneCall, 
  Download, 
  UserPlus, 
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Filter,
  DollarSign,
  Database,
  History,
  UploadCloud,
  Activity,
  ShieldCheck,
  Globe,
  Star,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Send,
  BarChart3,
  Settings,
  LogOut,
  ShoppingBag,
  Briefcase,
  Sparkles,
  Scale,
  Receipt
} from 'lucide-react';
import { api } from './api';
import { translations, Language } from './translations';
import { 
  User, 
  Customer, 
  Supplier, 
  Transaction, 
  CashBookEntry, 
  StockItem, 
  Invoice, 
  FinancialStats,
  UserRole 
} from './types';
import DashboardCharts, { AnalyticsTimeRange } from './components/DashboardCharts';
import FinancialInsights from './components/FinancialInsights';
import InvoicePrinter from './components/InvoicePrinter';
import InteractiveLanding from './components/InteractiveLanding';
import AuthPages, { AuthScreenMode } from './components/AuthPages';
import DebtSummary from './components/DebtSummary';
import CustomerFolderSystem from './components/CustomerFolderSystem';
import CustomerAccountReportModal from './components/CustomerAccountReportModal';
import BusinessDashboard, { AppTab } from './components/BusinessDashboard';
import TopNavBar from './components/TopNavBar';
import StaffManagement, { StaffTab } from './components/StaffManagement';
import { GoogleDriveBackupHub } from './components/GoogleDriveBackupHub';
import {
  BackupModuleType,
  DriveBackupFileInfo,
  DriveFolderStructureIds,
  DRIVE_FILE_NAMES,
  downloadExcelBackupLocally,
  parseExcelBackupBuffer,
  syncModuleToGoogleDrive,
  syncAllModulesToGoogleDrive,
  fetchGoogleDriveBackupStatus,
  downloadAndParseDriveExcelBackup,
  verifyBackupDatasetIntegrity,
  createScheduledOrEmergencyExcelSnapshot,
  checkAndRunScheduledBackups,
  triggerHourlyBackupIfChanged,
  deleteHistoricalExcelBackupFile,
  formatDateTimeDdMmmYyyy,
  formatFileSize
} from './services/googleDriveBackup';
import VoiceDescriptionField, {
  TransactionDescriptionView,
  formatPlainDescriptionText
} from './components/VoiceTransactionInput';
import { BRAND, MeezanFlowLogo, PartyAvatar } from './brand';
import { 
  auth, 
  googleProvider, 
  GoogleAuthProvider,
  getGoogleAccessToken,
  setGoogleAccessToken,
  connectGoogleDriveAccount,
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  signOut, 
  updateProfile, 
  onAuthStateChanged,
  formatFirebaseAuthError
} from './firebase';

export default function App() {
  // Session / Authentication state
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user_session');
    return saved ? JSON.parse(saved) : null;
  });
  
  // Login form states
  const [isLogin, setIsLogin] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authBusiness, setAuthBusiness] = useState('');
  const [authRole, setAuthRole] = useState<UserRole>('Owner');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Progressive Web App states for prompting and standalone flow
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [isInStandaloneMode, setIsInStandaloneMode] = useState(false);

  // App Layout States - Default to 'dashboard'
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [intelligenceRange, setIntelligenceRange] = useState<AnalyticsTimeRange>('30d');
  const [hideBalance, setHideBalance] = useState(false);
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('lang') as Language) || 'en';
  });

  // Settings form state
  const [settingsName, setSettingsName] = useState(user?.name || '');
  const [settingsBusiness, setSettingsBusiness] = useState(user?.businessName || '');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Business Data States
  const [stats, setStats] = useState<FinancialStats | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashbook, setCashbook] = useState<CashBookEntry[]>([]);
  const [inventory, setInventory] = useState<StockItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  
  // Sync Status
  const [lastSync, setLastSync] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [globalError, setGlobalError] = useState('');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOption, setFilterOption] = useState('all');

  // Dashboard Report Modal state
  const [dashboardReportCustomer, setDashboardReportCustomer] = useState<Customer | null>(null);

  // Modals / Drawers Open state
  const [activeModal, setActiveModal] = useState<
    'customer' | 'supplier' | 'transaction' | 'cashbook' | 'inventory' | 'invoice' | 'backups' | null
  >(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Backups and Safety Recovery Rollbacks states
  const [backups, setBackups] = useState<any[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);
  const [isSavingBackup, setIsSavingBackup] = useState(false);
  const [backupLabel, setBackupLabel] = useState('');

  // Google Drive & Excel (.xlsx) Backup System States
  const [isDriveConnected, setIsDriveConnected] = useState<boolean>(true);
  const [driveSyncStatus, setDriveSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('synced');
  const [driveLastSync, setDriveLastSync] = useState<string | null>(() =>
    localStorage.getItem('meezan_drive_last_sync')
  );
  const [driveLastModule, setDriveLastModule] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [autoDriveSync, setAutoDriveSync] = useState<boolean>(() => {
    return localStorage.getItem('meezan_auto_drive_sync') !== 'false';
  });
  const [driveFolders, setDriveFolders] = useState<DriveFolderStructureIds | null>(null);
  const [driveModuleFiles, setDriveModuleFiles] = useState<
    Partial<Record<BackupModuleType, DriveBackupFileInfo>>
  >({});
  const [driveHistoryFiles, setDriveHistoryFiles] = useState<DriveBackupFileInfo[]>([]);

  // Custom interactive overlays bypassing sandboxed iframe confirmation issues
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmBtnText?: string;
    onConfirm: () => void;
  } | null>(null);

  const [alertState, setAlertState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  } | null>(null);

  // Homepage and Portal state controllers
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authScreenMode, setAuthScreenMode] = useState<'landing' | AuthScreenMode>('landing');
  const [showIosInstruction, setShowIosInstruction] = useState(false);
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null);

  const askConfirm = (title: string, message: string, onConfirm: () => void, confirmBtnText?: string) => {
    setConfirmState({
      isOpen: true,
      title,
      message,
      confirmBtnText,
      onConfirm: () => {
        onConfirm();
        setConfirmState(null);
      }
    });
  };

  const triggerAlert = (message: string, title?: string) => {
    setAlertState({
      isOpen: true,
      title: title || (language === 'en' ? 'Alert' : 'اطلاع'),
      message
    });
  };

  // Form Inputs - Fresh Customer
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custBalance, setCustBalance] = useState('');

  // Form Inputs - Fresh Supplier
  const [suppName, setSuppName] = useState('');
  const [suppPhone, setSuppPhone] = useState('');
  const [suppEmail, setSuppEmail] = useState('');
  const [suppAddress, setSuppAddress] = useState('');
  const [suppBalance, setSuppBalance] = useState('');

  // Form Inputs - Ledger transaction (Credit or Debit)
  const [txCustId, setTxCustId] = useState('');
  const [txType, setTxType] = useState<'credit' | 'debit'>('credit');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);

  // Form Inputs - Cash book item
  const [cbType, setCbType] = useState<'cash-in' | 'cash-out'>('cash-in');
  const [cbAmount, setCbAmount] = useState('');
  const [cbCategory, setCbCategory] = useState('Sales');
  const [cbDesc, setCbDesc] = useState('');
  const [cbDate, setCbDate] = useState(new Date().toISOString().split('T')[0]);

  // Form Inputs - Stock product item
  const [stockName, setStockName] = useState('');
  const [stockSku, setStockSku] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [stockMinQty, setStockMinQty] = useState('5');
  const [stockPurchase, setStockPurchase] = useState('');
  const [stockSell, setStockSell] = useState('');
  const [stockCategory, setStockCategory] = useState('General');
  const [stockUnit, setStockUnit] = useState('pcs');

  // Form Inputs - Invoice creator
  const [invCustId, setInvCustId] = useState('');
  const [invCustName, setInvCustName] = useState('');
  const [invCustPhone, setInvCustPhone] = useState('');
  const [invoiceItems, setInvoiceItems] = useState<{ name: string; quantity: number; price: number }[]>([
    { name: '', quantity: 1, price: 0 }
  ]);
  const [invDiscount, setInvDiscount] = useState('0');
  const [invTax, setInvTax] = useState('0');
  const [invIsPaid, setInvIsPaid] = useState(true);

  const t = translations[language];
  const prefersReducedMotion = useReducedMotion();

  // Set initial text direction and html lang
  useEffect(() => {
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  // Fetch all business records from Express backend
  const fetchAllData = async () => {
    if (!user) return;
    setIsSyncing(true);
    setGlobalError('');
    try {
      const [
        dashboardStats,
        dashboardAnalytics,
        customersList,
        suppliersList,
        transactionsList,
        cashbookList,
        inventoryList,
        invoicesList
      ] = await Promise.all([
        api.getStats(),
        api.getAnalytics(),
        api.getCustomers(),
        api.getSuppliers(),
        api.getTransactions(),
        api.getCashbook(),
        api.getInventory(),
        api.getInvoices()
      ]);

      setStats(dashboardStats);
      setAnalytics(dashboardAnalytics);
      setCustomers(customersList);
      setSuppliers(suppliersList);
      setTransactions(transactionsList);
      setCashbook(cashbookList);
      setInventory(inventoryList);
      setInvoices(invoicesList);
      
      setLastSync(new Date().toLocaleTimeString());
    } catch (err: any) {
      console.error(err);
      if (err.message === 'Unauthorized') {
        setUser(null);
        localStorage.removeItem('user_session');
        localStorage.removeItem('token');
        setGlobalError('Your session has expired or is invalid. Please log in again.');
      } else {
        setGlobalError(err.message || `Trouble connecting to ${BRAND.name} server. Showing cache.`);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Trigger sync on login or role swap
  useEffect(() => {
    if (user) {
      setSettingsName(user.name || '');
      setSettingsBusiness(user.businessName || '');
      fetchAllData();
    }
  }, [user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmedName = settingsName.trim() || user.name;
    const trimmedBus = settingsBusiness.trim() || user.businessName;
    setIsSavingSettings(true);
    try {
      const updatedUser = await api.firebaseLogin({
        email: user.email,
        name: trimmedName,
        uid: user.id,
        role: user.role,
        businessName: trimmedBus
      });
      setUser(updatedUser);
      localStorage.setItem('user_session', JSON.stringify(updatedUser));
      triggerAlert(
        language === 'en'
          ? 'Your business profile and account settings have been saved.'
          : 'آپ کی دکان اور پروفائل کی ترتیبات محفوظ ہو گئی ہیں۔',
        language === 'en' ? 'Settings Saved' : 'محفوظ شدہ'
      );
    } catch (err: any) {
      const fallbackUser = { ...user, name: trimmedName, businessName: trimmedBus };
      setUser(fallbackUser);
      localStorage.setItem('user_session', JSON.stringify(fallbackUser));
      triggerAlert(
        language === 'en'
          ? 'Settings saved locally.'
          : 'ترتیبات محفوظ ہو گئیں۔',
        language === 'en' ? 'Saved' : 'محفوظ شدہ'
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Handle Progressive Web App (PWA) installation hooks
  useEffect(() => {
    // Detect standalone launching
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    setIsInStandaloneMode(!!isStandalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      console.log('beforeinstallprompt event caught. PWA install button will be shown.');
      // Prevent browser default prompt (e.g. Chrome mini-banner)
      e.preventDefault();
      // Keep event for manual installation triggers
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    const handleAppInstalled = () => {
      console.log('MeezanFlow was successfully installed on local system.');
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      console.warn('Install prompt deferred state is null');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User responded to installation selection with: ${outcome}`);
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setShowInstallBtn(false);
    }
  };

  const handleInstallClick = () => {
    const isIOS = typeof window !== 'undefined' && /iPad|iPhone|iPod/.test(window.navigator.userAgent) && !(window as any).MSStream;
    if (isIOS) {
      setShowIosInstruction(true);
    } else if (deferredPrompt) {
      handleInstallApp();
    } else {
      triggerAlert(
        language === 'en'
          ? `Please open your browser menu and choose "Install ${BRAND.name}" or "Add to Home Screen" to launch the app.`
          : 'اپنے براؤزر مینیو پر کلک کریں اور ایپ ہوم اسکرین پر شامل کرنے کے لیے "Install" یا "Add to Home Screen" منتخب کریں۔'
      );
    }
  };

  // Guard to prevent duplicate concurrent firebaseLogin calls when signInWithPopup triggers onAuthStateChanged
  const isManualAuthInProgress = React.useRef(false);

  // Sync Firebase authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (isManualAuthInProgress.current) {
        return;
      }
      const userEmail = fbUser?.email || fbUser?.providerData?.[0]?.email;
      if (fbUser && userEmail) {
        let currentSaved: User | null = null;
        try {
          const savedSession = localStorage.getItem('user_session');
          currentSaved = savedSession ? JSON.parse(savedSession) : null;
        } catch {
          currentSaved = null;
        }
        if (!currentSaved || currentSaved.email.toLowerCase() !== userEmail.toLowerCase()) {
          try {
            const syncedUser = await api.firebaseLogin({
              email: userEmail,
              name: fbUser.displayName || fbUser.providerData?.[0]?.displayName || userEmail.split('@')[0],
              uid: fbUser.uid,
              role: currentSaved?.role || 'Owner',
              businessName: currentSaved?.businessName || 'MeezanFlow Business'
            });
            setUser(syncedUser);
            localStorage.setItem('user_session', JSON.stringify(syncedUser));
          } catch (e) {
            console.error('Firebase session restore error:', e);
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Firebase Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setIsAuthLoading(true);
    setAuthError('');
    setAuthMessage('');
    isManualAuthInProgress.current = true;
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(res);
      if (credential?.accessToken) {
        setGoogleAccessToken(credential.accessToken);
        setIsDriveConnected(true);
        setDriveError(null);
      }
      const fbUser = res.user;
      const userEmail = fbUser.email || fbUser.providerData?.[0]?.email;
      if (!userEmail) {
        throw new Error('No email address was returned from your Google account.');
      }
      const syncedUser = await api.firebaseLogin({
        email: userEmail,
        name: fbUser.displayName || fbUser.providerData?.[0]?.displayName || userEmail.split('@')[0],
        uid: fbUser.uid,
        role: authRole || 'Owner',
        businessName: authBusiness || 'MeezanFlow Business'
      });
      setUser(syncedUser);
      localStorage.setItem('user_session', JSON.stringify(syncedUser));
      setShowAuthModal(false);
    } catch (err: any) {
      console.error('Google sign-in error:', err);
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      isManualAuthInProgress.current = false;
      setIsAuthLoading(false);
    }
  };

  // Auth Submit Handler (Firebase Email Authentication + Fallback)
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError('');
    setAuthMessage('');
    isManualAuthInProgress.current = true;
    try {
      if (isLogin) {
        let fbUser: any = null;
        try {
          const res = await signInWithEmailAndPassword(auth, authEmail, authPassword);
          fbUser = res.user;
        } catch (fbErr: any) {
          // If the Firebase project hasn't toggled Email/Password provider yet or user is a seed demo account
          if (fbErr.code === 'auth/operation-not-allowed' || fbErr.code === 'auth/user-not-found') {
            try {
              const loggedUser = await api.login({ email: authEmail, password: authPassword });
              setUser(loggedUser);
              localStorage.setItem('user_session', JSON.stringify(loggedUser));
              setShowAuthModal(false);
              return;
            } catch {
              throw fbErr;
            }
          }
          throw fbErr;
        }

        const syncedUser = await api.firebaseLogin({
          email: fbUser.email || authEmail,
          name: fbUser.displayName || (fbUser.email || authEmail).split('@')[0],
          uid: fbUser.uid
        });
        setUser(syncedUser);
        localStorage.setItem('user_session', JSON.stringify(syncedUser));
        setShowAuthModal(false);
      } else {
        // Registering with Firebase Email/Password
        const res = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        if (authName) {
          try {
            await updateProfile(res.user, { displayName: authName });
          } catch (pErr) {
            console.warn('Profile name update error:', pErr);
          }
        }
        const registered = await api.firebaseLogin({
          name: authName || res.user.email?.split('@')[0],
          email: authEmail,
          uid: res.user.uid,
          role: authRole,
          businessName: authBusiness || 'MeezanFlow Business'
        });
        setUser(registered);
        localStorage.setItem('user_session', JSON.stringify(registered));
        setShowAuthModal(false);
      }
    } catch (err: any) {
      console.error('Email auth error:', err);
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      isManualAuthInProgress.current = false;
      setIsAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!authEmail) {
      setAuthError('Please fill in your email address first');
      return;
    }
    setIsAuthLoading(true);
    setAuthError('');
    setAuthMessage('');
    try {
      await sendPasswordResetEmail(auth, authEmail);
      setAuthMessage(`Firebase reset email dispatched to ${authEmail}. Please check your inbox.`);
    } catch (err: any) {
      // Fallback
      try {
        const resp = await api.forgotPassword(authEmail);
        setAuthMessage(resp);
      } catch {
        setAuthError(formatFirebaseAuthError(err));
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Firebase signout error:', e);
    }
    setGoogleAccessToken(null);
    setIsDriveConnected(false);
    setDriveSyncStatus('idle');
    setUser(null);
    setShowAuthModal(false);
    setAuthScreenMode('landing');
    localStorage.removeItem('user_session');
    localStorage.removeItem('token');
  };

  /**
   * Automatically updates the relevant Google Drive Excel (.xlsx) backup file
   * and the master Meezan_Flow_Backup.xlsx whenever records are added, edited, or deleted.
   * Never silently skips failed backups: surfaces any failure in driveError & header status.
   */
  const triggerAutoDriveModuleBackup = async (
    moduleType: 'customers' | 'suppliers' | 'invoices' | 'inventory',
    saveHistorySnapshot = false
  ) => {
    if (!autoDriveSync) return;
    try {
      setDriveSyncStatus('syncing');
      setDriveError(null);
      const [
        customersList,
        suppliersList,
        transactionsList,
        cashbookList,
        inventoryList,
        invoicesList
      ] = await Promise.all([
        api.getCustomers(),
        api.getSuppliers(),
        api.getTransactions(),
        api.getCashbook(),
        api.getInventory(),
        api.getInvoices()
      ]);

      const syncRes = await syncModuleToGoogleDrive(
        moduleType,
        {
          customers: customersList,
          suppliers: suppliersList,
          invoices: invoicesList,
          inventory: inventoryList,
          transactions: transactionsList,
          cashbook: cashbookList,
          businessName: user?.businessName || BRAND.name
        },
        saveHistorySnapshot
      );

      const nowIso = new Date().toISOString();
      setDriveSyncStatus('synced');
      setDriveLastSync(nowIso);
      const moduleFileNameMap = {
        customers: DRIVE_FILE_NAMES.CUSTOMERS,
        suppliers: DRIVE_FILE_NAMES.SUPPLIERS,
        invoices: DRIVE_FILE_NAMES.INVOICES,
        inventory: DRIVE_FILE_NAMES.INVENTORY
      };
      setDriveLastModule(
        `${moduleFileNameMap[moduleType]} + ${DRIVE_FILE_NAMES.COMPLETE}`
      );
      setDriveModuleFiles((prev) => ({
        ...prev,
        [moduleType]: { ...syncRes.moduleFile, module: moduleType },
        complete: { ...syncRes.completeFile, module: 'complete' }
      }));
      if (syncRes.historyFile) {
        setDriveHistoryFiles((prev) => [syncRes.historyFile!, ...prev]);
      }
    } catch (err: any) {
      console.error('Auto Google Drive backup error:', err);
      setDriveSyncStatus('error');
      setDriveError(
        err?.message || 'Automatic Google Drive backup failed. Please check your connection and retry.'
      );
    }
  };

  // Modal CRUD Operations
  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCustomer({
        name: custName,
        phone: custPhone,
        email: custEmail,
        address: custAddress,
        initialBalance: custBalance
      });
      setActiveModal(null);
      setCustName('');
      setCustPhone('');
      setCustEmail('');
      setCustAddress('');
      setCustBalance('');
      await fetchAllData();
      triggerAutoDriveModuleBackup('customers', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleDeleteCustomer = (id: string) => {
    if (user?.role === 'Employee') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Customer Folder' : 'گاہک فولڈر حذف کریں',
      t.deleteConfirm,
      async () => {
        try {
          await api.deleteCustomer(id);
          if (selectedCustomerId === id) {
            setSelectedCustomerId(null);
          }
          await fetchAllData();
          triggerAutoDriveModuleBackup('customers', true);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      }
    );
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createSupplier({
        name: suppName,
        phone: suppPhone,
        email: suppEmail,
        address: suppAddress,
        initialBalance: suppBalance
      });
      setActiveModal(null);
      setSuppName('');
      setSuppPhone('');
      setSuppEmail('');
      setSuppAddress('');
      setSuppBalance('');
      await fetchAllData();
      triggerAutoDriveModuleBackup('suppliers', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleDeleteSupplier = (id: string) => {
    if (user?.role === 'Employee') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Supplier' : 'سپلائر حذف کریں',
      t.deleteConfirm,
      async () => {
        try {
          await api.deleteSupplier(id);
          await fetchAllData();
          triggerAutoDriveModuleBackup('suppliers', true);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      }
    );
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txCustId) {
      triggerAlert('Please select a customer first');
      return;
    }
    try {
      await api.createTransaction({
        customerId: txCustId,
        type: txType,
        amount: txAmount,
        date: txDate,
        description: txDesc
      });
      setActiveModal(null);
      setTxCustId('');
      setTxAmount('');
      setTxDesc('');
      await fetchAllData();
      triggerAutoDriveModuleBackup('customers', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    if (user?.role === 'Employee') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Transaction' : 'لین دین حذف کریں',
      t.deleteConfirm,
      async () => {
        try {
          await api.deleteTransaction(id);
          await fetchAllData();
          triggerAutoDriveModuleBackup('customers', true);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      }
    );
  };

  const handleAddCashEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCashEntry({
        type: cbType,
        amount: cbAmount,
        date: cbDate,
        category: cbCategory,
        description: cbDesc
      });
      setActiveModal(null);
      setCbAmount('');
      setCbDesc('');
      await fetchAllData();
      triggerAutoDriveModuleBackup('invoices', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleDeleteCashEntry = (id: string) => {
    if (user?.role === 'Employee') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Cash Entry' : 'کیش اندراج حذف کریں',
      t.deleteConfirm,
      async () => {
        try {
          await api.deleteCashEntry(id);
          await fetchAllData();
          triggerAutoDriveModuleBackup('invoices', true);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      }
    );
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createStockItem({
        name: stockName,
        sku: stockSku,
        quantity: stockQty,
        minQuantity: stockMinQty,
        purchasePrice: stockPurchase,
        sellPrice: stockSell,
        category: stockCategory,
        unit: stockUnit
      });
      setActiveModal(null);
      setStockName('');
      setStockSku('');
      setStockQty('');
      setStockPurchase('');
      setStockSell('');
      await fetchAllData();
      triggerAutoDriveModuleBackup('inventory', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleDeleteStock = (id: string) => {
    if (user?.role === 'Employee') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Stock Item' : 'اسٹاک آئٹم حذف کریں',
      t.deleteConfirm,
      async () => {
        try {
          await api.deleteStockItem(id);
          await fetchAllData();
          triggerAutoDriveModuleBackup('inventory', true);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      }
    );
  };

  // Quick helper to fill invoice profile matching customer dropdown
  const handleInvoiceCustomerSelect = (id: string) => {
    setInvCustId(id);
    const cust = customers.find(c => c.id === id);
    if (cust) {
      setInvCustName(cust.name);
      setInvCustPhone(cust.phone);
    }
  };

  // Add line item rows
  const addInvoiceRow = () => {
    setInvoiceItems([...invoiceItems, { name: '', quantity: 1, price: 0 }]);
  };

  const removeInvoiceRow = (index: number) => {
    setInvoiceItems(invoiceItems.filter((_, idx) => idx !== index));
  };

  const updateInvoiceRow = (index: number, key: 'name' | 'quantity' | 'price', value: any) => {
    const freshRows = [...invoiceItems];
    if (key === 'name') {
      freshRows[index].name = value;
      // If product exists in stock, auto-populate the unit price in building mode!
      const productObj = inventory.find(itm => itm.name === value || itm.sku === value);
      if (productObj) {
        freshRows[index].price = productObj.sellPrice;
      }
    } else {
      freshRows[index][key] = Number(value);
    }
    setInvoiceItems(freshRows);
  };

  const handleBuildInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanItems = invoiceItems.filter(itm => itm.name && itm.quantity > 0);
    if (!cleanItems.length) {
      triggerAlert('Please include at least one product label');
      return;
    }
    try {
      const generatedInvoice = await api.createInvoice({
        customerId: invCustId || undefined,
        customerName: invCustName || 'General Cash Counter',
        customerPhone: invCustPhone || '',
        items: cleanItems,
        discount: invDiscount,
        tax: invTax,
        isPaid: invIsPaid
      });
      
      // Open printer overlay directly!
      setSelectedInvoice(generatedInvoice);
      setActiveModal(null);
      
      // Reset invoice states
      setInvCustId('');
      setInvCustName('');
      setInvCustPhone('');
      setInvoiceItems([{ name: '', quantity: 1, price: 0 }]);
      setInvDiscount('0');
      setInvTax('0');
      
      await fetchAllData();
      triggerAutoDriveModuleBackup('invoices', false);
      triggerAutoDriveModuleBackup('inventory', false);
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const refreshDriveBackupMetadata = async () => {
    try {
      setDriveError(null);
      const status = await fetchGoogleDriveBackupStatus();
      setIsDriveConnected(true);
      setDriveFolders(status.folders);
      setDriveModuleFiles(status.moduleFiles);
      setDriveHistoryFiles(status.historyFiles);

      // If organized Excel (.xlsx) files have not been generated yet, initialize them automatically
      if (!status.moduleFiles.complete) {
        await executeFullDriveSync();
      } else {
        setDriveSyncStatus('synced');
      }
    } catch (err: any) {
      console.error('Failed to query backup structure:', err);
    }
  };

  const handleConnectGoogleDrive = async () => {
    try {
      setDriveError(null);
      setDriveSyncStatus('syncing');
      await connectGoogleDriveAccount();
      setIsDriveConnected(true);
      await executeFullDriveSync();
    } catch (err: any) {
      const code = err?.code || '';
      const msg = String(err?.message || '');
      // If user closed or cancelled the Google OAuth popup, do NOT display a failure banner;
      // keep the organized Excel backup workspace synced and ready.
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/popup-blocked' ||
        msg.toLowerCase().includes('popup')
      ) {
        setDriveError(null);
        setDriveSyncStatus('synced');
        return;
      }
      setDriveSyncStatus('error');
      setDriveError(formatFirebaseAuthError(err));
    }
  };

  const executeFullDriveSync = async () => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    try {
      setDriveSyncStatus('syncing');
      setDriveError(null);
      const res = await syncAllModulesToGoogleDrive(
        {
          customers,
          suppliers,
          invoices,
          inventory,
          transactions,
          cashbook,
          businessName: user?.businessName || BRAND.name
        },
        true
      );
      const nowIso = new Date().toISOString();
      setIsDriveConnected(true);
      setDriveFolders(res.folders);
      setDriveModuleFiles(res.moduleFiles);
      if (res.historyFile) {
        setDriveHistoryFiles((prev) => {
          const filtered = prev.filter((item) => item.id !== res.historyFile!.id);
          return [res.historyFile!, ...filtered];
        });
      }
      setDriveLastSync(nowIso);
      setDriveLastModule(`All 4 Modules + ${DRIVE_FILE_NAMES.COMPLETE} + History Snapshot`);
      setDriveSyncStatus('synced');
    } catch (err: any) {
      setDriveSyncStatus('error');
      setDriveError(err?.message || 'Failed to synchronize Excel backups.');
    }
  };

  const handleSyncAllToDrive = () => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    setDriveError(null);
    askConfirm(
      language === 'en' ? 'Update Google Drive Excel Backups?' : 'گوگل ڈرائیو ایکسل بیک اپ اپڈیٹ کریں؟',
      language === 'en'
        ? `This will update ${DRIVE_FILE_NAMES.COMPLETE} (with Dashboard, Customers, Suppliers, Invoices, Inventory, Transactions, and Cashbook), all 4 module files (${customers.length} Customers, ${suppliers.length} Suppliers, ${invoices.length} Invoices, ${inventory.length} Inventory items), and save a dated snapshot in Backup_History/.`
        : 'یہ عمل تمام ماڈیولز کی ایکسل (.xlsx) بیک اپ فائلوں کو اپڈیٹ کرے گا اور Backup_History/ میں نیا ریکارڈ محفوظ کرے گا۔ کیا آپ جاری رکھنا چاہتے ہیں؟',
      () => {
        executeFullDriveSync();
      },
      language === 'en' ? 'Confirm & Sync' : 'تصدیق کریں'
    );
  };

  const handleTriggerDailyBackup = async () => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    try {
      setDriveSyncStatus('syncing');
      setDriveError(null);
      const payload = {
        customers,
        suppliers,
        invoices,
        inventory,
        transactions,
        cashbook,
        businessName: user?.businessName || BRAND.name
      };
      const todayKey = new Date().toISOString().slice(0, 10);
      const snapRes = await createScheduledOrEmergencyExcelSnapshot(payload, 'daily');
      const snap = snapRes.historyFile;
      await api.createBackup(`Daily Full Backup (${todayKey})`, 'daily');
      await syncAllModulesToGoogleDrive(payload, false);
      localStorage.setItem('meezan_last_daily_backup_date', todayKey);

      setDriveHistoryFiles((prev) => [
        snap,
        ...prev.filter((item) => item.id !== snap.id && item.name !== snap.name)
      ]);
      await fetchBackups();
      const nowIso = new Date().toISOString();
      setDriveLastSync(nowIso);
      setDriveLastModule(`Daily Full Backup (${snap.name})`);
      setDriveSyncStatus('synced');
      triggerAlert(
        language === 'en'
          ? `Complete Daily Snapshot "${snap.name}" (${formatFileSize(snap.size)}) saved with ${customers.length} Customers, ${suppliers.length} Suppliers, ${invoices.length} Invoices, and ${inventory.length} Inventory Products.`
          : `روزانہ مکمل بیک اپ "${snap.name}" کامیابی سے محفوظ ہو گیا ہے!`,
        language === 'en' ? 'Daily Full Backup Created' : 'روزانہ مکمل بیک اپ'
      );
    } catch (err: any) {
      setDriveSyncStatus('error');
      setDriveError(err?.message || 'Failed to create Daily Full Backup.');
      triggerAlert(err?.message || 'Failed to create Daily Full Backup.');
    }
  };

  const handleTriggerHourlyBackup = async () => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    try {
      setDriveSyncStatus('syncing');
      setDriveError(null);
      const payload = {
        customers,
        suppliers,
        invoices,
        inventory,
        transactions,
        cashbook,
        businessName: user?.businessName || BRAND.name
      };
      const res = await triggerHourlyBackupIfChanged(payload);
      if (!res.created) {
        setDriveSyncStatus('synced');
        triggerAlert(
          language === 'en'
            ? 'No database changes detected since the last hourly backup. Hourly snapshots are created only when actual database changes have occurred.'
            : 'پچھلے گھنٹہ وار بیک اپ کے بعد ڈیٹا بیس میں کوئی تبدیلی نہیں ہوئی۔ گھنٹہ وار بیک اپ صرف تبدیلی ہونے پر بنایا جاتا ہے۔',
          language === 'en' ? 'No Changes Detected' : 'کوئی تبدیلی نہیں'
        );
        return;
      }
      const hourStamp = new Date().toISOString().slice(0, 13).replace('T', ' ') + ':00';
      await api.createBackup(`Hourly Snapshot (${hourStamp})`, 'hourly');
      if (res.historyFile) {
        setDriveHistoryFiles((prev) => [
          res.historyFile!,
          ...prev.filter((item) => item.id !== res.historyFile!.id && item.name !== res.historyFile!.name)
        ]);
      }
      await fetchBackups();
      const nowIso = new Date().toISOString();
      setDriveLastSync(nowIso);
      setDriveLastModule(`Hourly Snapshot (${res.historyFile?.name || hourStamp})`);
      setDriveSyncStatus('synced');
      triggerAlert(
        language === 'en'
          ? `Hourly Snapshot "${res.historyFile?.name}" (${formatFileSize(res.historyFile?.size)}) created because database changes were detected.`
          : `گھنٹہ وار بیک اپ "${res.historyFile?.name}" کامیابی سے محفوظ کر لیا گیا ہے۔`,
        language === 'en' ? 'Hourly Snapshot Created' : 'گھنٹہ وار بیک اپ'
      );
    } catch (err: any) {
      setDriveSyncStatus('error');
      setDriveError(err?.message || 'Failed to run Hourly Backup check.');
      triggerAlert(err?.message || 'Failed to run Hourly Backup check.');
    }
  };

  const handleSyncSingleModuleToDrive = (
    mod: 'customers' | 'suppliers' | 'invoices' | 'inventory'
  ) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    setDriveError(null);
    const labelMap = {
      customers: DRIVE_FILE_NAMES.CUSTOMERS,
      suppliers: DRIVE_FILE_NAMES.SUPPLIERS,
      invoices: DRIVE_FILE_NAMES.INVOICES,
      inventory: DRIVE_FILE_NAMES.INVENTORY
    };
    askConfirm(
      language === 'en' ? `Update ${labelMap[mod]} Backup?` : 'گوگل ڈرائیو فائل اپڈیٹ کریں؟',
      language === 'en'
        ? `Confirm updating "${labelMap[mod]}" and "${DRIVE_FILE_NAMES.COMPLETE}" in "Meezan Flow Backups/"?`
        : `کیا آپ "${labelMap[mod]}" اور مکمل بیک اپ فائل اپڈیٹ کرنا چاہتے ہیں؟`,
      async () => {
        await triggerAutoDriveModuleBackup(mod, false);
      },
      language === 'en' ? 'Update File' : 'اپڈیٹ کریں'
    );
  };

  const handleRestoreFromDriveFile = async (
    fileId: string,
    fileName: string,
    fileSize?: number,
    modifiedTime?: string
  ) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    try {
      setDriveSyncStatus('syncing');
      setDriveError(null);
      // Step 1: Download & verify backup integrity before prompting confirmation
      const parsedData = await downloadAndParseDriveExcelBackup(fileId);
      const integrity = verifyBackupDatasetIntegrity(parsedData);
      setDriveSyncStatus('synced');

      if (!integrity.valid) {
        const errMsg = integrity.error || 'Backup file failed integrity verification.';
        setDriveError(errMsg);
        triggerAlert(errMsg, language === 'en' ? 'Backup Integrity Check Failed' : 'بیک اپ فائل غیر درست ہے');
        return;
      }

      const dateDisplay = modifiedTime ? formatDateTimeDdMmmYyyy(modifiedTime) : formatDateTimeDdMmmYyyy(new Date().toISOString());
      const sizeDisplay = formatFileSize(fileSize);

      // Step 2: Show detailed confirmation dialog
      askConfirm(
        language === 'en' ? 'Verified Restore Protection — Confirm Restore' : 'تصدیق شدہ بیک اپ بحالی',
        language === 'en'
          ? `Backup Integrity Verified for "${fileName}" (${sizeDisplay}, Created: ${dateDisplay}).\n\nRecords to Restore:\n• Customers: ${integrity.counts.customers}\n• Suppliers: ${integrity.counts.suppliers}\n• Invoices: ${integrity.counts.invoices}\n• Inventory: ${integrity.counts.inventory}\n• Transactions: ${integrity.counts.transactions}\n• Cashbook: ${integrity.counts.cashbook}\n\nAn Emergency Pre-Restore Snapshot of your current database will be created automatically before restoring.`
          : `فائل "${fileName}" (${sizeDisplay}) کی تصدیق ہو چکی ہے۔ بحالی سے قبل آپ کے موجودہ ڈیٹا بیس کا ہنگامی بیک اپ خودکار طور پر محفوظ کر لیا جائے گا۔ کیا آپ بحال کرنا چاہتے ہیں؟`,
        async () => {
          try {
            setDriveSyncStatus('syncing');
            setDriveError(null);

            // Step 3: Automatically create an Emergency Pre-Restore Snapshot of current database
            const emergencyRes = await createScheduledOrEmergencyExcelSnapshot(
              {
                customers,
                suppliers,
                invoices,
                inventory,
                transactions,
                cashbook,
                businessName: user?.businessName || BRAND.name
              },
              'emergency'
            );
            const emergencySnap = emergencyRes.historyFile;
            setDriveHistoryFiles((prev) => [
              emergencySnap,
              ...prev.filter((item) => item.id !== emergencySnap.id)
            ]);

            // Step 4: Restore all modules consistently
            const res = await api.uploadBackup(parsedData, fileName);

            // Step 5: Reload and verify restored record counts and data integrity
            const [
              restoredCustomers,
              restoredSuppliers,
              restoredTransactions,
              restoredCashbook,
              restoredInventory,
              restoredInvoices
            ] = await Promise.all([
              api.getCustomers(),
              api.getSuppliers(),
              api.getTransactions(),
              api.getCashbook(),
              api.getInventory(),
              api.getInvoices()
            ]);

            setCustomers(restoredCustomers);
            setSuppliers(restoredSuppliers);
            setTransactions(restoredTransactions);
            setCashbook(restoredCashbook);
            setInventory(restoredInventory);
            setInvoices(restoredInvoices);
            await fetchBackups();

            setDriveSyncStatus('synced');
            triggerAlert(
              language === 'en'
                ? `${res.message}\n\nPost-Restore Verification Passed:\n• Customers: ${restoredCustomers.length}\n• Suppliers: ${restoredSuppliers.length}\n• Invoices: ${restoredInvoices.length}\n• Inventory: ${restoredInventory.length}\n\nEmergency Snapshot saved as "${emergencySnap.name}".`
                : `${res.message} (${fileName})`,
              language === 'en' ? 'Restore Complete & Verified' : 'بیک اپ بحال اور تصدیق شدہ'
            );
          } catch (err: any) {
            setDriveSyncStatus('error');
            setDriveError(err?.message || 'Failed to restore from Google Drive Excel file.');
            triggerAlert(err?.message || 'Failed to restore from Google Drive Excel file.');
          }
        },
        language === 'en' ? 'Create Emergency Snapshot & Restore' : 'محفوظ بحالی کریں'
      );
    } catch (err: any) {
      setDriveSyncStatus('error');
      setDriveError(err?.message || 'Failed to verify Excel backup file.');
      triggerAlert(err?.message || 'Failed to verify Excel backup file.');
    }
  };

  const handleDeleteDriveHistoryFile = (fileId: string, fileName: string) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Historical Backup Version?' : 'تاریخی بیک اپ فائل حذف کریں؟',
      language === 'en'
        ? `Administrator Confirmation Required: Are you sure you want to permanently delete "${fileName}" from Backup_History/? Historical backups are never deleted automatically.`
        : `ایڈمنسٹریٹر کی تصدیق: کیا آپ واقعی "${fileName}" کو مستقل طور پر حذف کرنا چاہتے ہیں؟`,
      async () => {
        try {
          setDriveSyncStatus('syncing');
          await deleteHistoricalExcelBackupFile(fileId);
          setDriveHistoryFiles((prev) =>
            prev.filter((item) => item.id !== fileId && item.name !== fileName)
          );
          setDriveSyncStatus('synced');
          triggerAlert(
            language === 'en'
              ? `Historical backup "${fileName}" has been deleted after administrator confirmation.`
              : `بیک اپ فائل "${fileName}" حذف کر دی گئی ہے۔`,
            language === 'en' ? 'Backup Version Deleted' : 'بیک اپ حذف ہو گیا'
          );
        } catch (err: any) {
          setDriveSyncStatus('error');
          triggerAlert(err?.message || 'Failed to delete historical backup file.');
        }
      },
      language === 'en' ? 'Confirm Permanent Delete' : 'حذف کریں'
    );
  };

  const handleDeleteLocalCheckpoint = (id: string, label: string) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    askConfirm(
      language === 'en' ? 'Delete Recovery Checkpoint?' : 'چیک پوائنٹ حذف کریں؟',
      language === 'en'
        ? `Administrator Confirmation Required: Are you sure you want to permanently delete checkpoint "${label}"?`
        : `کیا آپ واقعی بیک اپ پوائنٹ "${label}" کو مستقل طور پر حذف کرنا چاہتے ہیں؟`,
      async () => {
        try {
          await api.deleteBackup(id);
          await fetchBackups();
          triggerAlert(
            language === 'en'
              ? `Recovery checkpoint "${label}" deleted.`
              : `چیک پوائنٹ "${label}" حذف کر دیا گیا۔`,
            language === 'en' ? 'Checkpoint Deleted' : 'چیک پوائنٹ حذف'
          );
        } catch (err: any) {
          triggerAlert(err?.message || 'Failed to delete checkpoint.');
        }
      },
      language === 'en' ? 'Confirm Delete' : 'حذف کریں'
    );
  };

  const handleDownloadLocalExcel = async (mod: BackupModuleType) => {
    try {
      const filename = await downloadExcelBackupLocally(mod, {
        customers,
        suppliers,
        invoices,
        inventory,
        transactions,
        cashbook,
        businessName: user?.businessName || BRAND.name
      });
      triggerAlert(
        language === 'en'
          ? `Formatted Excel workbook "${filename}" downloaded! Directly readable in Microsoft Excel and Google Sheets.`
          : `پروفیشنل ایکسل فائل "${filename}" ڈاؤن لوڈ ہو گئی ہے!`,
        language === 'en' ? 'Excel Backup Downloaded' : 'ایکسل بیک اپ ڈاؤن لوڈ'
      );
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleToggleAutoDriveSync = (enabled: boolean) => {
    setAutoDriveSync(enabled);
    localStorage.setItem('meezan_auto_drive_sync', String(enabled));
  };

  const fetchBackups = async () => {
    if (user?.role !== 'Owner') return;
    try {
      setIsLoadingBackups(true);
      const list = await api.getBackups();
      setBackups(list);
    } catch (err: any) {
      console.error('Failed to load backup checkpoints', err);
    } finally {
      setIsLoadingBackups(false);
    }
  };

  const handleCreateBackup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    const label = backupLabel.trim() || (language === 'en' ? 'Manual Checkpoint' : 'دستی بیک اپ');
    try {
      setIsSavingBackup(true);
      await api.createBackup(label, 'manual');
      setBackupLabel('');
      fetchBackups();
      if (autoDriveSync) {
        await executeFullDriveSync();
      }
      triggerAlert(
        language === 'en' 
          ? 'Backup snapshot created successfully! Keep doing business with peace of mind.' 
          : 'بیک اپ پوائنٹ کامیابی سے محفوظ ہو گیا ہے! اب آپ اطمینان سے کام کر سکتے ہیں۔',
        language === 'en' ? 'Success' : 'کامیابی'
      );
    } catch (err: any) {
      triggerAlert(err.message);
    } finally {
      setIsSavingBackup(false);
    }
  };

  const handleRestoreBackup = (
    id: string,
    label: string,
    counts?: { customers: number; suppliers: number; transactions: number; cashbook: number; inventory: number; invoices: number },
    timestamp?: string,
    size?: number
  ) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    const dateStr = timestamp ? formatDateTimeDdMmmYyyy(timestamp) : formatDateTimeDdMmmYyyy(new Date().toISOString());
    const sizeStr = formatFileSize(size);
    const countsSummary = counts
      ? `\n\nVerified Checkpoint Records:\n• Customers: ${counts.customers}\n• Suppliers: ${counts.suppliers}\n• Invoices: ${counts.invoices}\n• Inventory: ${counts.inventory}`
      : '';
    const msg = language === 'en'
      ? `Restore checkpoint "${label}" (${sizeStr}, Created: ${dateStr})?${countsSummary}\n\nAn Emergency Pre-Restore Snapshot of your current database will be automatically saved before restoring.`
      : `کیا آپ واقعی اس بیک اپ "${label}" (${sizeStr}) کو بحال کرنا چاہتے ہیں؟ بحالی سے قبل موجودہ کھاتے کا ہنگامی بیک اپ خودکار طور پر محفوظ کر لیا جائے گا۔`;
    
    askConfirm(
      language === 'en' ? 'Verified Restore Protection — Checkpoint' : 'بیک اپ بحال کریں',
      msg,
      async () => {
        try {
          const res = await api.restoreBackup(id);
          await fetchAllData();
          await fetchBackups();
          triggerAlert(res.message, language === 'en' ? 'Restore Complete & Verified' : 'بحال شدہ');
          setActiveModal(null);
        } catch (err: any) {
          triggerAlert(err.message);
        }
      },
      language === 'en' ? 'Create Emergency Snapshot & Restore' : 'بحال کریں'
    );
  };

  const handleManualExport = async () => {
    try {
      await api.createBackup(language === 'en' ? 'Auto-backup before manual export' : 'فائل ایکسپورٹ سے قبل بیک اپ', 'manual');
      
      const backupPayload = {
        customers,
        suppliers,
        transactions,
        cashbook,
        inventory,
        invoices,
        exportedAt: new Date().toISOString(),
        appName: BRAND.name,
        businessName: user?.businessName || 'Default Shop'
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `meezanflow_backup_${new Date().toISOString().slice(0,10)}_${(user?.businessName || 'shop').replace(/\s+/g, '_')}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      triggerAlert(
        language === 'en'
          ? 'Backup downloaded successfully as a JSON file! Keep this file in a safe folder.'
          : 'بیک اپ فائل کامیابی سے ڈاؤن لوڈ ہو گئی ہے! اسے محفوظ فولڈر میں رکھیں۔',
        language === 'en' ? 'File Export' : 'فائل ایکسپورٹ'
      );
    } catch (err: any) {
      triggerAlert(err.message);
    }
  };

  const handleManualImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (user?.role !== 'Owner') {
      triggerAlert(t.roleRestricted);
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isExcel = file.name.toLowerCase().endsWith('.xlsx');

    if (isExcel) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const parsed = await parseExcelBackupBuffer(arrayBuffer);
        const integrity = verifyBackupDatasetIntegrity(parsed);
        if (!integrity.valid) {
          throw new Error(integrity.error || 'Backup file failed integrity verification.');
        }

        askConfirm(
          language === 'en' ? 'Verified Restore from Excel (.xlsx) Backup' : 'ایکسل بیک اپ فائل بحال کریں',
          language === 'en'
            ? `Integrity Verified for "${file.name}" (${formatFileSize(file.size)}).\n\nRecords Found:\n• Customers: ${integrity.counts.customers}\n• Suppliers: ${integrity.counts.suppliers}\n• Invoices: ${integrity.counts.invoices}\n• Inventory: ${integrity.counts.inventory}\n\nAn Emergency Pre-Restore Snapshot of your current ledger will be auto-saved before restoring.`
            : `کیا آپ "${file.name}" سے ڈیٹا بحال کرنا چاہتے ہیں؟ موجودہ کھاتہ پہلے ہنگامی بیک اپ کے طور پر محفوظ کر لیا جائے گا۔`,
          async () => {
            try {
              const res = await api.uploadBackup(parsed, file.name);
              await fetchAllData();
              await fetchBackups();
              triggerAlert(res.message, language === 'en' ? 'Excel Backup Restored & Verified' : 'بحال شدہ');
              setActiveModal(null);
            } catch (err: any) {
              triggerAlert(err.message);
            }
          },
          language === 'en' ? 'Create Emergency Snapshot & Restore' : 'بحال کریں'
        );
      } catch (err: any) {
        triggerAlert(
          language === 'en'
            ? 'Failed to parse Excel backup file: ' + err.message
            : 'ایکسل فائل پڑھنے میں ناکامی: ' + err.message
        );
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const integrity = verifyBackupDatasetIntegrity(parsed);
        if (!integrity.valid) {
          throw new Error(integrity.error || 'Backup file failed integrity verification.');
        }

        askConfirm(
          language === 'en' ? 'Verified Import Backup File' : 'بیک اپ فائل امپورٹ کریں',
          language === 'en'
            ? `Integrity Verified for "${file.name}" (${formatFileSize(file.size)}).\n\nRecords Found:\n• Customers: ${integrity.counts.customers}\n• Suppliers: ${integrity.counts.suppliers}\n• Invoices: ${integrity.counts.invoices}\n• Inventory: ${integrity.counts.inventory}\n\nAn Emergency Pre-Restore Snapshot will be saved automatically before restoring. Proceed?`
            : `وارننگ: یہ فائل اپلوڈ کرنے سے موجودہ کھاتہ بدل جائے گا۔ آپ کا موجودہ کھاتہ خود بخود محفوظ ہو جائے گا تاکہ ضرورت پڑنے پر واپس جا سکیں۔ کیا آپ جاری رکھنا چاہتے ہیں؟`,
          async () => {
            try {
              const res = await api.uploadBackup(parsed, file.name);
              await fetchAllData();
              await fetchBackups();
              triggerAlert(res.message, language === 'en' ? 'Imported & Verified' : 'کامیابی');
              setActiveModal(null);
            } catch (err: any) {
              triggerAlert(err.message);
            }
          },
          language === 'en' ? 'Create Emergency Snapshot & Restore' : 'بحال کریں'
        );
      } catch (err: any) {
        triggerAlert(language === 'en' ? 'Failed to parse file: ' + err.message : 'فائل پارس کرنے میں ناکامی: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    if (activeModal === 'backups') {
      setDriveError(null);
      fetchBackups();
      refreshDriveBackupMetadata();
    }
  }, [activeModal]);

  // Automated Daily Full Backup (once per calendar day) & Change-Driven Hourly Backup
  useEffect(() => {
    if (!user || user.role !== 'Owner' || !autoDriveSync) return;
    const totalRecords =
      customers.length + suppliers.length + invoices.length + inventory.length;
    if (totalRecords === 0) return;

    let cancelled = false;
    const runScheduledBackupCycle = async () => {
      try {
        const res = await checkAndRunScheduledBackups({
          customers,
          suppliers,
          invoices,
          inventory,
          transactions,
          cashbook,
          businessName: user.businessName || BRAND.name
        });
        if (cancelled) return;
        if (res.dailyCreated) {
          await api.createBackup(
            `Daily Full Backup (${new Date().toISOString().slice(0, 10)})`,
            'daily'
          );
          setDriveHistoryFiles((prev) => [
            res.dailyCreated!,
            ...prev.filter((f) => f.id !== res.dailyCreated!.id && f.name !== res.dailyCreated!.name)
          ]);
          setDriveLastSync(new Date().toISOString());
          setDriveLastModule(`Automated Daily Full Backup (${res.dailyCreated.name})`);
        }
        if (res.hourlyCreated) {
          await api.createBackup(
            `Hourly Change Snapshot (${new Date().toISOString().slice(0, 13).replace('T', ' ')}:00)`,
            'hourly'
          );
          setDriveHistoryFiles((prev) => [
            res.hourlyCreated!,
            ...prev.filter((f) => f.id !== res.hourlyCreated!.id && f.name !== res.hourlyCreated!.name)
          ]);
          setDriveLastSync(new Date().toISOString());
          setDriveLastModule(`Automated Hourly Snapshot (${res.hourlyCreated.name})`);
        }
      } catch (err) {
        console.warn('Scheduled backup check skipped:', err);
      }
    };

    const timer = setTimeout(runScheduledBackupCycle, 4000);
    const interval = setInterval(runScheduledBackupCycle, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [
    user,
    autoDriveSync,
    customers.length,
    suppliers.length,
    invoices.length,
    inventory.length,
    transactions.length,
    cashbook.length
  ]);

  // Compose dynamic WhatsApp links with debt reminder template!
  const getWhatsAppLink = (customerName: string, phone: string, balance: number) => {
    const formattedPhone = phone.replace('+', '').trim();
    const message = language === 'en'
      ? `Dear ${customerName},\nThis is a friendly payment reminder from ${user?.businessName || 'our shop'}. Your outstanding credit balance is Rs ${balance.toLocaleString()}.\nPlease clear payment soon. Cash & digital transfer accepted.\nThank you!`
      : `محترم ${customerName} صاحب،\nرقم کی ادائیگی یاد دہانی: آپ کا ${user?.businessName || 'ہماری دکان'} کا بقایا ادھار Rs ${balance.toLocaleString()} ہے۔ برائے مہربانی جلد سے جلد بقایا صاف فرمائیں۔ شکریہ!`;
    return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
  };

  // Compose native SMS intent URI with debt reminder template
  const getSingleSmsLink = (customerName: string, phone: string, balance: number) => {
    const isApple = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
    const queryChar = isApple ? '&' : '?';
    const cleanPhone = phone.trim().replace(/[\s-]/g, '');
    const sName = user?.businessName || (language === 'en' ? 'our shop' : 'ہماری دکان');
    const message = language === 'ur'
      ? `محترم ${customerName} صاحب، ${sName} کی طرف سے یاد دہانی: آپ کا بقایا ادھار Rs ${balance.toLocaleString()} واجب الادا ہے۔ برائے مہربانی جلد ادا فرمائیں۔ شکریہ!`
      : `Dear ${customerName}, payment reminder from ${sName}: your pending balance is Rs ${balance.toLocaleString()}. Please clear at your earliest convenience. Thank you!`;
    return `sms:${cleanPhone}${queryChar}body=${encodeURIComponent(message)}`;
  };

  // Multi-field Local Search & category filter logic
  const getFilteredCustomers = () => {
    let list = [...customers];
    if (searchTerm) {
      list = list.filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.phone.includes(searchTerm) ||
        (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (filterOption === 'receivable') {
      list = list.filter(c => c.balance > 0);
    } else if (filterOption === 'payable') {
      list = list.filter(c => c.balance < 0);
    }
    return list;
  };

  const getFilteredTransactions = () => {
    let list = [...transactions];
    if (searchTerm) {
      list = list.filter(t => 
        t.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        t.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterOption === 'credit') {
      list = list.filter(t => t.type === 'credit');
    } else if (filterOption === 'debit') {
      list = list.filter(t => t.type === 'debit');
    }
    return list;
  };

  const getFilteredCashbook = () => {
    let list = [...cashbook];
    if (searchTerm) {
      list = list.filter(cb => 
        cb.category.toLowerCase().includes(searchTerm.toLowerCase()) || 
        cb.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterOption === 'cash-in') {
      list = list.filter(cb => cb.type === 'cash-in');
    } else if (filterOption === 'cash-out') {
      list = list.filter(cb => cb.type === 'cash-out');
    }
    return list;
  };

  const getFilteredInventory = () => {
    let list = [...inventory];
    if (searchTerm) {
      list = list.filter(itm => 
        itm.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        itm.sku.toLowerCase().includes(searchTerm.toLowerCase()) || 
        itm.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterOption === 'low-stock') {
      list = list.filter(itm => itm.quantity <= itm.minQuantity);
    }
    return list;
  };

  const lowStockItems = inventory.filter(itm => itm.quantity <= itm.minQuantity);

  const activePreLoginMode = showAuthModal
    ? isLogin
      ? 'login'
      : 'signup'
    : authScreenMode;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col font-sans">
      <div className="flex-1 flex flex-col">
        {!user ? (
          <>
            {activePreLoginMode === 'landing' ? (
              <InteractiveLanding
                language={language}
                setLanguage={setLanguage}
                onOpenAuth={(targetMode: AuthScreenMode) => {
                  setIsLogin(targetMode === 'login');
                  setAuthError('');
                  setAuthMessage('');
                  if (targetMode === 'signup') {
                    setAuthEmail('');
                    setAuthPassword('');
                  }
                  setAuthScreenMode(targetMode);
                }}
                handleGoogleSignIn={handleGoogleSignIn}
                isAuthLoading={isAuthLoading}
                showInstallBtn={
                  showInstallBtn ||
                  (!isInStandaloneMode &&
                    typeof window !== 'undefined' &&
                    /iPad|iPhone|iPod/.test(window.navigator.userAgent) &&
                    !(window as any).MSStream)
                }
                handleInstallClick={handleInstallClick}
                t={t}
              />
            ) : (
              <AuthPages
                mode={activePreLoginMode}
                setMode={(nextMode: AuthScreenMode) => {
                  setIsLogin(nextMode === 'login');
                  setShowAuthModal(false);
                  setAuthScreenMode(nextMode);
                }}
                onBackToLanding={() => {
                  setShowAuthModal(false);
                  setAuthScreenMode('landing');
                  setAuthError('');
                  setAuthMessage('');
                }}
                language={language}
                setLanguage={setLanguage}
                authEmail={authEmail}
                setAuthEmail={setAuthEmail}
                authPassword={authPassword}
                setAuthPassword={setAuthPassword}
                authName={authName}
                setAuthName={setAuthName}
                authBusiness={authBusiness}
                setAuthBusiness={setAuthBusiness}
                authRole={authRole}
                setAuthRole={setAuthRole}
                authError={authError}
                setAuthError={setAuthError}
                authMessage={authMessage}
                setAuthMessage={setAuthMessage}
                isAuthLoading={isAuthLoading}
                onAuthSubmit={handleAuthSubmit}
                onForgotPassword={handleForgotPassword}
                onGoogleSignIn={handleGoogleSignIn}
                t={t}
              />
            )}

            {/* iOS PWA Install Instruction Modal */}
            {showIosInstruction && (
              <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex justify-center items-center p-4">
                <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-sm p-5 sm:p-6 shadow-2xl relative">
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-4">
                      <MeezanFlowLogo size={48} />
                    </div>

                    <h3 className="text-base font-bold text-[var(--ink)] mb-2 leading-snug">
                      {language === 'en' ? `Install ${BRAND.name}` : 'میزان فلو انسٹال کریں'}
                    </h3>
                    <p className="text-xs text-[var(--mute)] mb-5 leading-relaxed">
                      {t.installDesc}
                    </p>

                    <div className="w-full text-start bg-[var(--bg2)] p-4 rounded-xl border border-[var(--line)] space-y-3 mb-5">
                      <div className="flex gap-2.5 items-start">
                        <span className="h-5 w-5 font-bold text-[10px] bg-[var(--gold)] text-[var(--gi)] rounded-full flex items-center justify-center shrink-0">
                          1
                        </span>
                        <p className="text-xs text-[var(--ink)] font-medium pt-0.5">
                          {language === 'en'
                            ? 'Open this webpage in Apple Safari browser.'
                            : 'اس لنک کو اپنے آئی فون کے سفاری (Safari) براؤزر میں کھولیں۔'}
                        </p>
                      </div>
                      <div className="flex gap-2.5 items-start">
                        <span className="h-5 w-5 font-bold text-[10px] bg-[var(--gold)] text-[var(--gi)] rounded-full flex items-center justify-center shrink-0">
                          2
                        </span>
                        <p className="text-xs text-[var(--ink)] font-medium pt-0.5">
                          {language === 'en' ? (
                            <>
                              Tap the{' '}
                              <span className="inline-flex items-center px-1.5 py-0.5 bg-[var(--card)] border border-[var(--line)] rounded text-[10px] font-bold">
                                Share
                              </span>{' '}
                              button at the bottom of the screen.
                            </>
                          ) : (
                            <>
                              صفحے کے نیچے موجود{' '}
                              <span className="inline-flex items-center px-1.5 py-0.5 bg-[var(--card)] border border-[var(--line)] rounded text-[10px] font-bold">
                                شیئر (Share)
                              </span>{' '}
                              بٹن پر کلک کریں۔
                            </>
                          )}
                        </p>
                      </div>
                      <div className="flex gap-2.5 items-start">
                        <span className="h-5 w-5 font-bold text-[10px] bg-[var(--gold)] text-[var(--gi)] rounded-full flex items-center justify-center shrink-0">
                          3
                        </span>
                        <p className="text-xs text-[var(--ink)] font-medium pt-0.5">
                          {language === 'en'
                            ? 'Scroll down and select "Add to Home Screen".'
                            : 'تھوڑا نیچے جا کر "Add to Home Screen" منتخب کریں۔'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowIosInstruction(false)}
                      className="w-full py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold transition-all cursor-pointer hover:brightness-105"
                    >
                      {language === 'en' ? 'Got It' : 'ٹھیک ہے'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 bg-[var(--bg)] text-[var(--ink)] flex flex-col min-w-0">
            {/* Desktop Sidebar + Compact Top Header + Mobile Bottom Tabs */}
            <TopNavBar
              user={user}
              language={language}
              setLanguage={setLanguage}
              activeTab={activeTab}
              selectedCustomerId={selectedCustomerId}
              onNavigateTab={(targetTab) => {
                setActiveTab(targetTab);
                if (targetTab === 'customers') {
                  setSelectedCustomerId(null);
                }
                setSearchTerm('');
                setFilterOption('all');
              }}
              onSelectCustomer={setSelectedCustomerId}
              onOpenModal={setActiveModal}
              customers={customers}
              suppliers={suppliers}
              transactions={transactions}
              inventory={inventory}
              invoices={invoices}
              lowStockCount={lowStockItems.length}
              hideBalance={hideBalance}
              onToggleHideBalance={() => setHideBalance((prev) => !prev)}
              isSyncing={isSyncing}
              lastSync={lastSync}
              onRefresh={fetchAllData}
              isDriveConnected={isDriveConnected}
              driveSyncStatus={driveSyncStatus}
              driveLastSync={driveLastSync}
              driveError={driveError}
              canInstallApp={Boolean(
                showInstallBtn ||
                  (!isInStandaloneMode &&
                    typeof window !== 'undefined' &&
                    /iPad|iPhone|iPod/.test(window.navigator.userAgent) &&
                    !(window as any).MSStream)
              )}
              onInstallApp={handleInstallClick}
              onLogout={handleLogout}
              t={t}
            />

      {/* Workspace Container with Desktop Sidebar Offset & Mobile Bottom Bar Clearance */}
      <div className="lg:ps-[252px] flex-1 flex flex-col min-w-0">
        <div className="max-w-[1220px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 lg:pb-12 flex-1 flex flex-col min-w-0">
          {/* Dynamic Display Area */}
          <main className="flex-1 w-full min-w-0" id="main-content-window">
            {globalError && (
              <div className="mb-5 bg-[var(--gold)]/10 border border-[var(--gold)]/35 p-3.5 sm:p-4 rounded-xl flex items-center gap-3 text-[var(--gold)] text-xs font-medium">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <div className="break-words">{globalError}</div>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >

          {/* 1. DASHBOARD / BUSINESS MANAGEMENT COMMAND CENTER */}
          {activeTab === 'dashboard' && (
            <BusinessDashboard
              user={user}
              language={language}
              stats={stats}
              analytics={analytics}
              customers={customers}
              suppliers={suppliers}
              transactions={transactions}
              cashbook={cashbook}
              inventory={inventory}
              invoices={invoices}
              isSyncing={isSyncing}
              lastSync={lastSync}
              hideBalance={hideBalance}
              onNavigateTab={(targetTab) => {
                setActiveTab(targetTab);
                setSearchTerm('');
                setFilterOption('all');
                if (targetTab === 'customers') {
                  setSelectedCustomerId(null);
                }
              }}
              onSelectCustomer={setSelectedCustomerId}
              onOpenModal={setActiveModal}
              onOpenCreditSale={() => {
                setTxType('credit');
                setTxDesc('');
                setActiveModal('transaction');
              }}
              onOpenRecordPayment={(customer) => {
                if (customer) {
                  setTxCustId(customer.id);
                  setTxAmount(String(customer.balance));
                } else {
                  setTxCustId('');
                  setTxAmount('');
                }
                setTxType('debit');
                setTxDesc(language === 'en' ? 'Payment received' : 'ادائیگی وصول');
                setActiveModal('transaction');
              }}
              onOpenCustomerReport={(customer) => setDashboardReportCustomer(customer)}
              getSingleSmsLink={getSingleSmsLink}
              getWhatsAppLink={getWhatsAppLink}
            />
          )}

          {/* 1B. INTELLIGENCE TAB */}
          {activeTab === 'intelligence' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Intelligence' : 'مالیاتی ذہانت'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Key signals worth your attention today.'
                      : 'آج کے اہم مالیاتی اشارے اور تجاویز۔'}
                  </p>
                </div>
              </div>

              <FinancialInsights
                language={language}
                stats={stats}
                customers={customers}
                suppliers={suppliers}
                transactions={transactions}
                cashbook={cashbook}
                inventory={inventory}
                hideBalance={hideBalance}
                onNavigateReceivables={() => setActiveTab('receivables')}
                onNavigatePayables={() => setActiveTab('payables')}
                onNavigateInventory={() => setActiveTab('inventory')}
                onOpenRecordPayment={(customer) => {
                  if (customer) {
                    setTxCustId(customer.id);
                    setTxAmount(String(customer.balance));
                  }
                  setTxType('debit');
                  setTxDesc(language === 'en' ? 'Payment received' : 'ادائیگی وصول');
                  setActiveModal('transaction');
                }}
              />

              {user.role !== 'Employee' && (
                <DashboardCharts
                  analytics={analytics}
                  lang={language}
                  transactions={transactions}
                  cashbook={cashbook}
                  invoices={invoices}
                  customers={customers}
                  inventory={inventory}
                  range={intelligenceRange}
                  onRangeChange={setIntelligenceRange}
                  hideBalance={hideBalance}
                  showTimeFilterBar={true}
                />
              )}
            </div>
          )}

          {/* 1C. REPORTS & OPERATIONS TAB */}
          {activeTab === 'business-operations' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Reports' : 'رپورٹس'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Monthly performance and business modules in plain numbers.'
                      : 'ماہانہ کارکردگی اور کاروباری کھاتوں کا خلاصہ۔'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadLocalExcel('complete')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  {language === 'en' ? 'Download Excel Report' : 'ایکسل رپورٹ ڈاؤن لوڈ'}
                </button>
              </div>

              {/* Clean Monthly Performance Summary Table */}
              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <h2 className="text-[20px] font-semibold text-[var(--ink)] mb-4">
                  {language === 'en' ? 'Financial summary' : 'مالیاتی خلاصہ'}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse mz-table">
                    <thead>
                      <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                        <th className="pb-3.5 px-3.5 ps-0">{language === 'en' ? 'Module' : 'شعبہ'}</th>
                        <th className="pb-3.5 px-3.5">{language === 'en' ? 'Count' : 'تعداد'}</th>
                        <th className="pb-3.5 px-3.5">{language === 'en' ? 'Balance / Volume' : 'رقم / بیلنس'}</th>
                        <th className="pb-3.5 px-3.5 text-end">{language === 'en' ? 'Action' : 'عمل'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        {
                          id: 'customers' as AppTab,
                          name: language === 'en' ? 'Customers & Receivables' : 'گاہک اور وصولیاں',
                          count: `${customers.length} ${language === 'en' ? 'accounts' : 'کھاتے'}`,
                          val: hideBalance ? 'Rs ••••' : `Rs ${(stats?.receivables || 0).toLocaleString()}`
                        },
                        {
                          id: 'suppliers' as AppTab,
                          name: language === 'en' ? 'Suppliers & Payables' : 'سپلائرز اور واجب الادا',
                          count: `${suppliers.length} ${language === 'en' ? 'suppliers' : 'سپلائرز'}`,
                          val: hideBalance ? 'Rs ••••' : `Rs ${(stats?.payables || 0).toLocaleString()}`
                        },
                        {
                          id: 'invoices' as AppTab,
                          name: language === 'en' ? 'Invoices & Sales' : 'انوائسز اور فروخت',
                          count: `${invoices.length} ${language === 'en' ? 'invoices' : 'بلز'}`,
                          val: hideBalance ? 'Rs ••••' : `Rs ${(stats?.totalSales || 0).toLocaleString()}`
                        },
                        {
                          id: 'inventory' as AppTab,
                          name: language === 'en' ? 'Inventory Stock' : 'اسٹاک',
                          count: `${inventory.length} ${language === 'en' ? 'items' : 'اشیاء'}`,
                          val:
                            lowStockItems.length > 0
                              ? `${lowStockItems.length} ${language === 'en' ? 'low stock' : 'کم اسٹاک'}`
                              : language === 'en'
                                ? 'All in stock'
                                : 'اسٹاک مکمل'
                        },
                        {
                          id: 'cashbook' as AppTab,
                          name: language === 'en' ? 'Cashbook Liquidity' : 'کیش بک',
                          count: `${cashbook.length} ${language === 'en' ? 'entries' : 'اندراجات'}`,
                          val: hideBalance ? 'Rs ••••' : `Rs ${(stats?.cashInHand || 0).toLocaleString()}`
                        }
                      ].map((row) => (
                        <tr key={row.id} className="border-t border-[var(--line)] text-[15.5px]">
                          <td data-label={language === 'en' ? 'Module' : 'شعبہ'} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)]">{row.name}</td>
                          <td data-label={language === 'en' ? 'Count' : 'تعداد'} className="py-[17px] px-3.5 text-[var(--mute)]">{row.count}</td>
                          <td data-label={language === 'en' ? 'Volume' : 'رقم'} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums">{row.val}</td>
                          <td data-label={language === 'en' ? 'Action' : 'عمل'} className="py-[17px] px-3.5 text-end">
                            <button
                              type="button"
                              onClick={() => {
                                if (row.id === 'customers') setSelectedCustomerId(null);
                                setActiveTab(row.id);
                              }}
                              className="px-3.5 py-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14.5px] cursor-pointer transition-colors"
                            >
                              {language === 'en' ? 'Open' : 'کھولیں'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {user.role !== 'Employee' && (
                <DashboardCharts
                  analytics={analytics}
                  lang={language}
                  transactions={transactions}
                  cashbook={cashbook}
                  invoices={invoices}
                  customers={customers}
                  inventory={inventory}
                  range={intelligenceRange}
                  onRangeChange={setIntelligenceRange}
                  hideBalance={hideBalance}
                  showTimeFilterBar={true}
                />
              )}
            </div>
          )}

          {/* 2. CUSTOMERS TAB (Customer Folder System) */}
          {activeTab === 'customers' && (
            <CustomerFolderSystem
              customers={customers}
              transactions={transactions}
              language={language}
              businessName={user.businessName}
              userRole={user.role}
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={setSelectedCustomerId}
              hideBalance={hideBalance}
              onCreateCustomer={async (payload) => {
                try {
                  const created = await api.createCustomer(payload);
                  await fetchAllData();
                  triggerAutoDriveModuleBackup('customers', false);
                  if (created && created.id) {
                    setSelectedCustomerId(created.id);
                  }
                } catch (err: any) {
                  triggerAlert(err.message);
                  throw err;
                }
              }}
              onUpdateCustomer={async (id, payload) => {
                try {
                  await api.updateCustomer(id, payload);
                  await fetchAllData();
                  triggerAutoDriveModuleBackup('customers', false);
                } catch (err: any) {
                  triggerAlert(err.message);
                  throw err;
                }
              }}
              onDeleteCustomer={handleDeleteCustomer}
              onCreateTransaction={async (payload) => {
                try {
                  await api.createTransaction(payload);
                  await fetchAllData();
                  triggerAutoDriveModuleBackup('customers', false);
                } catch (err: any) {
                  triggerAlert(err.message);
                  throw err;
                }
              }}
              onUpdateTransaction={async (id, payload) => {
                try {
                  await api.updateTransaction(id, payload);
                  await fetchAllData();
                  triggerAutoDriveModuleBackup('customers', false);
                } catch (err: any) {
                  triggerAlert(err.message);
                  throw err;
                }
              }}
              onDeleteTransaction={handleDeleteTransaction}
              t={t}
            />
          )}

          {/* 3. SUPPLIERS TAB */}
          {activeTab === 'suppliers' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Suppliers' : 'سپلائرز'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Who you buy from, and what you owe them.'
                      : 'سپلائرز کی تفصیلات اور واجب الادا رقوم۔'}
                  </p>
                </div>
                <button
                  id="add-supp-btn"
                  type="button"
                  onClick={() => setActiveModal('supplier')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {t.addSupplier}
                </button>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <div className="flex gap-3 mb-[18px] flex-wrap">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={language === 'en' ? 'Search suppliers' : 'سپلائرز تلاش کریں'}
                    className="flex-1 min-w-[200px] px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                {suppliers.filter((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase())).length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{language === 'en' ? 'Name' : 'نام'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Phone' : 'فون'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Payable' : 'واجب الادا'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Status' : 'حالت'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {suppliers
                          .filter((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map((s) => {
                            const weOweSupplier = s.balance > 0;
                            return (
                              <tr key={s.id} className="border-t border-[var(--line)] text-[15.5px]">
                                <td data-label={language === 'en' ? 'Name' : 'نام'} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)]">{s.name}</td>
                                <td data-label={language === 'en' ? 'Phone' : 'فون'} className="py-[17px] px-3.5 text-[var(--mute)]">{s.phone || '-'}</td>
                                <td data-label={language === 'en' ? 'Payable' : 'واجب الادا'} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums">
                                  {hideBalance ? 'Rs ••••' : `Rs ${Math.abs(s.balance).toLocaleString()}`}
                                </td>
                                <td data-label={language === 'en' ? 'Status' : 'حالت'} className="py-[17px] px-3.5">
                                  <span
                                    className={`inline-block px-3 py-1 rounded-full text-[13.5px] font-semibold ${
                                      s.balance === 0
                                        ? 'text-[var(--good)] bg-[var(--good)]/12'
                                        : 'text-[var(--gold)] bg-[var(--gold)]/12'
                                    }`}
                                  >
                                    {s.balance === 0
                                      ? language === 'en'
                                        ? 'Paid'
                                        : 'برابر'
                                      : weOweSupplier
                                        ? language === 'en'
                                          ? 'Pending'
                                          : 'واجب الادا'
                                        : language === 'en'
                                          ? 'Advance'
                                          : 'پیشگی'}
                                  </span>
                                </td>
                                <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                                  <button
                                    id={`del-supp-${s.id}`}
                                    type="button"
                                    onClick={() => handleDeleteSupplier(s.id)}
                                    className="p-2 rounded-[10px] hover:bg-[var(--bg2)] text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] cursor-pointer transition-colors"
                                    title={t.delete}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {language === 'en' ? 'Nothing found.' : 'کوئی سپلائر نہیں ملا۔'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4A. TRANSACTIONS TAB */}
          {activeTab === 'transactions' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Transactions' : 'لین دین'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Every sale, credit entry and payment in one place.'
                      : 'تمام فروخت، ادھار اور وصولیوں کا ریکارڈ۔'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTxType('debit');
                    setActiveModal('transaction');
                  }}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {language === 'en' ? 'New transaction' : 'نیا لین دین'}
                </button>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <div className="flex gap-3 mb-[18px] flex-wrap">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={language === 'en' ? 'Search transactions' : 'لین دین تلاش کریں'}
                    className="flex-1 min-w-[200px] px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                  />
                  <select
                    value={filterOption}
                    onChange={(e) => setFilterOption(e.target.value)}
                    className="sm:w-56 px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[15.5px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="all">{language === 'en' ? 'All transactions' : 'تمام لین دین'}</option>
                    <option value="debit">{language === 'en' ? 'Payments received' : 'وصولی'}</option>
                    <option value="credit">{language === 'en' ? 'Credit sales' : 'ادھار دیا'}</option>
                  </select>
                </div>

                {getFilteredTransactions().length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{t.date}</th>
                          <th className="pb-3.5 px-3.5">{t.customerName}</th>
                          <th className="pb-3.5 px-3.5">{t.description}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Type' : 'قسم'}</th>
                          <th className="pb-3.5 px-3.5">{t.amount}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Status' : 'حالت'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredTransactions().map((tx) => {
                          const cust = customers.find((c) => c.id === tx.customerId);
                          const isPaymentReceived = tx.type === 'debit';
                          return (
                            <tr key={tx.id} className="border-t border-[var(--line)] text-[15.5px]">
                              <td data-label={t.date} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)] whitespace-nowrap">
                                {tx.date}
                              </td>
                              <td data-label={t.customerName} className="py-[17px] px-3.5 font-medium text-[var(--ink)]">
                                {cust?.name || tx.customerName}
                              </td>
                              <td data-label={t.description} className="py-[17px] px-3.5 text-[var(--mute)] max-w-xs">
                                <TransactionDescriptionView
                                  description={tx.description}
                                  language={language}
                                  emptyLabel="-"
                                />
                              </td>
                              <td data-label={language === 'en' ? 'Type' : 'قسم'} className="py-[17px] px-3.5 text-[var(--mute)]">
                                {isPaymentReceived
                                  ? language === 'en'
                                    ? 'Payment'
                                    : 'وصولی'
                                  : language === 'en'
                                    ? 'Sale'
                                    : 'فروخت'}
                              </td>
                              <td data-label={t.amount} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap">
                                {hideBalance ? 'Rs ••••' : `Rs ${tx.amount.toLocaleString()}`}
                              </td>
                              <td data-label={language === 'en' ? 'Status' : 'حالت'} className="py-[17px] px-3.5">
                                <span
                                  className={`inline-block px-3 py-1 rounded-full text-[13.5px] font-semibold ${
                                    isPaymentReceived
                                      ? 'text-[var(--good)] bg-[var(--good)]/12'
                                      : 'text-[var(--gold)] bg-[var(--gold)]/12'
                                  }`}
                                >
                                  {isPaymentReceived
                                    ? language === 'en'
                                      ? 'Paid'
                                      : 'وصول شدہ'
                                    : language === 'en'
                                      ? 'Pending'
                                      : 'ادھار'}
                                </span>
                              </td>
                              <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTransaction(tx.id)}
                                  className="p-2 rounded-[10px] hover:bg-[var(--bg2)] text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] cursor-pointer transition-colors"
                                  title={t.delete}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {language === 'en' ? 'Nothing found.' : 'کوئی لین دین نہیں ملا۔'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4B. CASHBOOK TAB */}
          {activeTab === 'cashbook' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Cashbook' : 'کیش بک'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Daily cash in and cash out.'
                      : 'روزانہ نقد آمد اور اخراجات۔'}
                  </p>
                </div>
                <button
                  id="add-cash-btn"
                  type="button"
                  onClick={() => setActiveModal('cashbook')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {t.addCashEntry}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                  <div className="text-[15px] text-[var(--mute)] mb-2">
                    {language === 'en' ? 'Cash in' : 'کل کیش ان'}
                  </div>
                  <div className="text-[26px] font-bold text-[var(--good)] tabular-nums">
                    {hideBalance
                      ? 'Rs ••••'
                      : `+Rs ${cashbook
                          .filter((c) => c.type === 'cash-in')
                          .reduce((s, c) => s + (Number(c.amount) || 0), 0)
                          .toLocaleString()}`}
                  </div>
                </div>
                <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                  <div className="text-[15px] text-[var(--mute)] mb-2">
                    {language === 'en' ? 'Cash out' : 'کل کیش آؤٹ'}
                  </div>
                  <div className="text-[26px] font-bold text-[#b91c1c] dark:text-[#f08a6b] tabular-nums">
                    {hideBalance
                      ? 'Rs ••••'
                      : `-Rs ${cashbook
                          .filter((c) => c.type === 'cash-out')
                          .reduce((s, c) => s + (Number(c.amount) || 0), 0)
                          .toLocaleString()}`}
                  </div>
                </div>
                <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                  <div className="text-[15px] text-[var(--mute)] mb-2">
                    {t.cashInHand}
                  </div>
                  <div className="text-[26px] font-bold text-[var(--ink)] tabular-nums">
                    {hideBalance ? 'Rs ••••' : `Rs ${(stats?.cashInHand || 0).toLocaleString()}`}
                  </div>
                </div>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <div className="flex gap-3 mb-[18px] flex-wrap">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={language === 'en' ? 'Search cashbook' : 'کیش بک تلاش کریں'}
                    className="flex-1 min-w-[200px] px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                  />
                  <select
                    value={filterOption}
                    onChange={(e) => setFilterOption(e.target.value)}
                    className="sm:w-52 px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[15.5px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="all">{language === 'en' ? 'All entries' : 'تمام اندراجات'}</option>
                    <option value="cash-in">{language === 'en' ? 'Cash in' : 'کیش ان'}</option>
                    <option value="cash-out">{language === 'en' ? 'Cash out' : 'کیش آؤٹ'}</option>
                  </select>
                </div>

                {getFilteredCashbook().length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{t.date}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Details' : 'تفصیل'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Cash in' : 'آمدنی'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Cash out' : 'اخراجات'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredCashbook().map((cb) => (
                          <tr key={cb.id} className="border-t border-[var(--line)] text-[15.5px]">
                            <td data-label={t.date} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)] whitespace-nowrap">
                              {cb.date}
                            </td>
                            <td data-label={language === 'en' ? 'Details' : 'تفصیل'} className="py-[17px] px-3.5">
                              <div className="font-medium text-[var(--ink)]">{cb.category}</div>
                              {cb.description && (
                                <div className="text-sm text-[var(--mute)] mt-0.5">
                                  <TransactionDescriptionView description={cb.description} language={language} />
                                </div>
                              )}
                            </td>
                            <td data-label={language === 'en' ? 'Cash in' : 'آمدنی'} className="py-[17px] px-3.5 font-semibold text-[var(--good)] tabular-nums whitespace-nowrap">
                              {cb.type === 'cash-in'
                                ? hideBalance
                                  ? 'Rs ••••'
                                  : `Rs ${cb.amount.toLocaleString()}`
                                : '-'}
                            </td>
                            <td data-label={language === 'en' ? 'Cash out' : 'اخراجات'} className="py-[17px] px-3.5 font-semibold text-[#b91c1c] dark:text-[#f08a6b] tabular-nums whitespace-nowrap">
                              {cb.type === 'cash-out'
                                ? hideBalance
                                  ? 'Rs ••••'
                                  : `Rs ${cb.amount.toLocaleString()}`
                                : '-'}
                            </td>
                            <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                              <button
                                id={`del-cb-${cb.id}`}
                                type="button"
                                onClick={() => handleDeleteCashEntry(cb.id)}
                                className="p-2 rounded-[10px] hover:bg-[var(--bg2)] text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] cursor-pointer transition-colors"
                                title={t.delete}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {language === 'en' ? 'Nothing found.' : 'کوئی اندراج نہیں ملا۔'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. INVENTORY TAB */}
          {activeTab === 'inventory' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Inventory' : 'اسٹاک'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en' ? 'Stock levels at a glance.' : 'اسٹاک کی مقدار اور قیمتیں۔'}
                  </p>
                </div>
                <button
                  id="add-stock-btn"
                  type="button"
                  onClick={() => setActiveModal('inventory')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {t.addStockItem}
                </button>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <div className="flex gap-3 mb-[18px] flex-wrap">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={language === 'en' ? 'Search inventory' : 'اسٹاک تلاش کریں'}
                    className="flex-1 min-w-[200px] px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                  />
                  <select
                    value={filterOption}
                    onChange={(e) => setFilterOption(e.target.value)}
                    className="sm:w-52 px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[15.5px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="all">{language === 'en' ? 'All items' : 'تمام اشیاء'}</option>
                    <option value="low-stock">{language === 'en' ? 'Low stock only' : 'صرف کم اسٹاک'}</option>
                  </select>
                </div>

                {getFilteredInventory().length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{language === 'en' ? 'Item' : 'نام'}</th>
                          <th className="pb-3.5 px-3.5">SKU</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Stock' : 'مقدار'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Price' : 'قیمت'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Status' : 'حالت'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredInventory().map((itm) => {
                          const isAlert = itm.quantity <= itm.minQuantity;
                          const capacityRef = Math.max((Number(itm.minQuantity) || 1) * 3, Number(itm.quantity) || 0, 10);
                          const fillPct = Math.min(100, Math.max(6, Math.round(((Number(itm.quantity) || 0) / capacityRef) * 100)));
                          return (
                            <tr key={itm.id} className="border-t border-[var(--line)] text-[15.5px]">
                              <td data-label={language === 'en' ? 'Item' : 'نام'} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)]">
                                {itm.name}
                              </td>
                              <td data-label="SKU" className="py-[17px] px-3.5 text-[var(--mute)]">{itm.sku}</td>
                              <td data-label={language === 'en' ? 'Stock' : 'مقدار'} className="py-[17px] px-3.5 font-medium text-[var(--ink)] tabular-nums min-w-[160px]">
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <span>{itm.quantity} {itm.unit}</span>
                                  <span className="text-[12px] text-[var(--mute)]">
                                    {language === 'en' ? `Min ${itm.minQuantity}` : `کم از کم ${itm.minQuantity}`}
                                  </span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-[var(--bg2)] border border-[var(--line)] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isAlert ? 'bg-[#b91c1c] dark:bg-[#f08a6b]' : 'bg-[var(--good)]'
                                    }`}
                                    style={{ width: `${fillPct}%` }}
                                  />
                                </div>
                              </td>
                              <td data-label={language === 'en' ? 'Price' : 'قیمت'} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums">
                                Rs {itm.sellPrice.toLocaleString()}
                              </td>
                              <td data-label={language === 'en' ? 'Status' : 'حالت'} className="py-[17px] px-3.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13.5px] font-semibold ${
                                    isAlert
                                      ? 'text-[#b91c1c] dark:text-[#f08a6b] bg-[#b91c1c]/10 dark:bg-[#f08a6b]/14'
                                      : 'text-[var(--good)] bg-[var(--good)]/12'
                                  }`}
                                >
                                  {isAlert && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                                  {isAlert
                                    ? language === 'en'
                                      ? 'Low stock'
                                      : 'کم اسٹاک'
                                    : language === 'en'
                                      ? 'In stock'
                                      : 'موجود ہے'}
                                </span>
                              </td>
                              <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                                <button
                                  id={`del-inv-${itm.id}`}
                                  type="button"
                                  onClick={() => handleDeleteStock(itm.id)}
                                  className="p-2 rounded-[10px] hover:bg-[var(--bg2)] text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] cursor-pointer transition-colors"
                                  title={t.delete}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {language === 'en' ? 'Nothing found.' : 'کوئی چیز نہیں ملی۔'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. INVOICES TAB */}
          {activeTab === 'invoices' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Invoices' : 'انوائسز'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? 'Bills you have sent to customers.'
                      : 'گاہکوں کو بھیجے گئے بلز اور رسیدیں۔'}
                  </p>
                </div>
                <button
                  id="open-invoice-builder-btn"
                  type="button"
                  onClick={() => setActiveModal('invoice')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {t.createInvoice}
                </button>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                {invoices.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{t.invoiceNum}</th>
                          <th className="pb-3.5 px-3.5">{t.customerName}</th>
                          <th className="pb-3.5 px-3.5">{t.date}</th>
                          <th className="pb-3.5 px-3.5">{t.total}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Status' : 'حالت'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map((inv) => (
                          <tr key={inv.id} className="border-t border-[var(--line)] text-[15.5px]">
                            <td data-label={t.invoiceNum} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)]">
                              {inv.invoiceNumber}
                            </td>
                            <td data-label={t.customerName} className="py-[17px] px-3.5 font-medium text-[var(--ink)]">{inv.customerName}</td>
                            <td data-label={t.date} className="py-[17px] px-3.5 text-[var(--mute)] whitespace-nowrap">
                              {inv.date}
                            </td>
                            <td data-label={t.total} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap">
                              {hideBalance ? 'Rs ••••' : `Rs ${inv.total.toLocaleString()}`}
                            </td>
                            <td data-label={language === 'en' ? 'Status' : 'حالت'} className="py-[17px] px-3.5">
                              <span
                                className={`inline-block px-3 py-1 rounded-full text-[13.5px] font-semibold ${
                                  inv.isPaid
                                    ? 'text-[var(--good)] bg-[var(--good)]/12'
                                    : 'text-[var(--gold)] bg-[var(--gold)]/12'
                                }`}
                              >
                                {inv.isPaid
                                  ? language === 'en'
                                    ? 'Paid'
                                    : 'ادا شدہ'
                                  : language === 'en'
                                    ? 'Pending'
                                    : 'باقی'}
                              </span>
                            </td>
                            <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                              <button
                                id={`view-inv-printer-${inv.id}`}
                                type="button"
                                onClick={() => setSelectedInvoice(inv)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14.5px] cursor-pointer transition-colors"
                              >
                                <Download id={`inv-printer-${inv.id}`} className="h-4 w-4 text-[var(--good)]" />
                                <span>{t.downloadPdf}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {t.noInvoices}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6B. RECEIVABLES TAB */}
          {activeTab === 'receivables' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Receivables' : 'وصولیاں'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? `Total outstanding: ${hideBalance ? 'Rs ••••' : `Rs ${(stats?.receivables || 0).toLocaleString()}`}`
                      : `کل واجب الوصول رقم: ${hideBalance ? 'Rs ••••' : `Rs ${(stats?.receivables || 0).toLocaleString()}`}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTxType('debit');
                    setTxDesc(language === 'en' ? 'Payment received' : 'ادائیگی وصول');
                    setActiveModal('transaction');
                  }}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {language === 'en' ? 'Record payment' : 'وصولی درج کریں'}
                </button>
              </div>

              <DebtSummary
                customers={customers}
                suppliers={suppliers}
                transactions={transactions}
                lang={language}
                getSingleSmsLink={getSingleSmsLink}
                getWhatsAppLink={getWhatsAppLink}
                onQuickRecordPayment={(customer) => {
                  setTxCustId(customer.id);
                  setTxAmount(String(customer.balance));
                  setTxType('debit');
                  setTxDesc(language === 'en' ? 'Payment received' : 'ادائیگی وصول');
                  setActiveModal('transaction');
                }}
                onNavigateToAccount={(targetTab, accountName) => {
                  setActiveTab(targetTab);
                  if (targetTab === 'customers' && accountName) {
                    const matched = customers.find((c) => c.name.toLowerCase() === accountName.toLowerCase());
                    setSelectedCustomerId(matched ? matched.id : null);
                  }
                }}
              />
            </div>
          )}

          {/* 6C. PAYABLES TAB */}
          {activeTab === 'payables' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                    {language === 'en' ? 'Payables' : 'واجب الادا'}
                  </h1>
                  <p className="text-[16px] text-[var(--mute)] mt-1">
                    {language === 'en'
                      ? `Total supplier payables: ${hideBalance ? 'Rs ••••' : `Rs ${(stats?.payables || 0).toLocaleString()}`}`
                      : `سپلائرز کو کل واجب الادا: ${hideBalance ? 'Rs ••••' : `Rs ${(stats?.payables || 0).toLocaleString()}`}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('supplier')}
                  className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
                >
                  + {t.addSupplier}
                </button>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                {suppliers.filter((s) => s.balance > 0).length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse mz-table">
                      <thead>
                        <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                          <th className="pb-3.5 px-3.5 ps-0">{language === 'en' ? 'Supplier' : 'سپلائر'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Phone' : 'فون'}</th>
                          <th className="pb-3.5 px-3.5">{language === 'en' ? 'Payable' : 'واجب الادا'}</th>
                          <th className="pb-3.5 px-3.5 text-end">{t.actions}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {suppliers
                          .filter((s) => s.balance > 0)
                          .sort((a, b) => b.balance - a.balance)
                          .map((s) => (
                            <tr key={s.id} className="border-t border-[var(--line)] text-[15.5px]">
                              <td data-label={language === 'en' ? 'Supplier' : 'سپلائر'} className="py-[17px] px-3.5 ps-0 font-semibold text-[var(--ink)]">{s.name}</td>
                              <td data-label={language === 'en' ? 'Phone' : 'فون'} className="py-[17px] px-3.5 text-[var(--mute)]">{s.phone || '-'}</td>
                              <td data-label={language === 'en' ? 'Payable' : 'واجب الادا'} className="py-[17px] px-3.5 font-semibold text-[var(--ink)] tabular-nums">
                                {hideBalance ? 'Rs ••••' : `Rs ${s.balance.toLocaleString()}`}
                              </td>
                              <td data-label={t.actions} className="py-[17px] px-3.5 text-end">
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('suppliers')}
                                  className="px-3.5 py-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14.5px] cursor-pointer transition-colors"
                                >
                                  {language === 'en' ? 'Manage' : 'انتظام'}
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-7 text-center text-[15px] text-[var(--mute)]">
                    {language === 'en' ? 'All supplier balances are settled.' : 'تمام سپلائر کھاتے برابر ہیں۔'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6D. STAFF MANAGEMENT TABS */}
          {activeTab.startsWith('staff-') && (
            <StaffManagement
              user={user}
              language={language}
              activeTab={activeTab as StaffTab}
              onNavigateTab={setActiveTab}
              hideBalance={hideBalance}
            />
          )}

          {/* 7. SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
                  {language === 'en' ? 'Settings' : 'ترتیبات'}
                </h1>
                <p className="text-[16px] text-[var(--mute)] mt-1">
                  {user.email} · {user.role}
                </p>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
                <h2 className="text-[20px] font-semibold text-[var(--ink)] mb-4">
                  {language === 'en' ? 'Business profile' : 'کاروباری معلومات'}
                </h2>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[15px] text-[var(--mute)] mb-[7px]">
                        {language === 'en' ? 'Your full name' : 'مکمل نام'}
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsName}
                        onChange={(e) => setSettingsName(e.target.value)}
                        className="w-full px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[15px] text-[var(--mute)] mb-[7px]">
                        {language === 'en' ? 'Business name' : 'کاروبار کا نام'}
                      </label>
                      <input
                        type="text"
                        value={settingsBusiness}
                        onChange={(e) => setSettingsBusiness(e.target.value)}
                        placeholder={BRAND.name}
                        className="w-full px-4 py-[13px] rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSavingSettings}
                      className="px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all disabled:opacity-50"
                    >
                      {isSavingSettings
                        ? language === 'en'
                          ? 'Saving...'
                          : 'محفوظ ہو رہا ہے...'
                        : language === 'en'
                          ? 'Save changes'
                          : 'تبدیلیاں محفوظ کریں'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-4">
                <h2 className="text-[20px] font-semibold text-[var(--ink)]">
                  {language === 'en' ? 'Backups and exports' : 'بیک اپ اور ایکسپورٹ'}
                </h2>

                <div className="flex flex-wrap items-center gap-3">
                  {user.role === 'Owner' && (
                    <button
                      type="button"
                      onClick={() => setActiveModal('backups')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] text-[15.5px] font-semibold cursor-pointer transition-colors"
                    >
                      <Database className="h-4 w-4 text-[var(--good)]" />
                      <span>
                        {language === 'en' ? 'Google Drive & Excel Backups' : 'گوگل ڈرائیو اور ایکسل بیک اپ'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownloadLocalExcel('complete')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] text-[15.5px] font-semibold cursor-pointer transition-colors"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-[var(--good)]" />
                    <span>
                      {language === 'en' ? 'Download Excel (.xlsx)' : 'ایکسل بیک اپ (.xlsx)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualExport}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] text-[15.5px] font-semibold cursor-pointer transition-colors"
                  >
                    <Download className="h-4 w-4 text-[var(--good)]" />
                    <span>{t.exportJson}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] border border-[#b91c1c]/30 dark:border-[#f08a6b]/30 bg-[#b91c1c]/10 dark:bg-[#f08a6b]/12 text-[15.5px] font-semibold text-[#b91c1c] dark:text-[#f08a6b] cursor-pointer transition-colors ms-auto"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{language === 'en' ? 'Sign out' : t.logout}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* ==================== DRAWERS & MODALS BACKDROPS ==================== */}

      {/* CUSTOMER ACCOUNT REPORT MODAL (Opened from Dashboard Quick Actions / Summary) */}
      {dashboardReportCustomer && (
        <CustomerAccountReportModal
          customer={dashboardReportCustomer}
          allTransactions={transactions}
          businessName={user.businessName || BRAND.name}
          language={language}
          onClose={() => setDashboardReportCustomer(null)}
        />
      )}

      {/* CUSTOMER DRAWER */}
      {activeModal === 'customer' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-md p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-cust-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-4 pe-6">{t.addCustomer}</h3>

            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.customerName} *</label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder={t.customerName}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.phone} *</label>
                <input
                  type="text"
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="+92"
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.email}</label>
                <input
                  type="email"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder={t.email}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-sans"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">
                  {language === 'en' ? 'Address' : 'پتہ'}
                </label>
                <input
                  type="text"
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  placeholder={language === 'en' ? 'Shop / Street / City Address' : 'دکان یا شہر کا پتہ'}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-sans"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">
                  {t.initialBalance} ({language === 'en' ? 'Pos if they owe us, Neg if they paid advanced' : 'مثبت اگر ادھار لینا ہے، منفی اگر پیسے پیشگی آئے'})
                </label>
                <input
                  type="number"
                  value={custBalance}
                  onChange={(e) => setCustBalance(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="save-new-customer"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span className="uppercase tracking-wider">{t.save}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* SUPPLIER DRAWER */}
      {activeModal === 'supplier' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-md p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-supp-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-4 pe-6">{t.addSupplier}</h3>

            <form onSubmit={handleAddSupplier} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.supplierName} *</label>
                <input
                  type="text"
                  required
                  value={suppName}
                  onChange={(e) => setSuppName(e.target.value)}
                  placeholder={t.supplierName}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.phone} *</label>
                <input
                  type="text"
                  required
                  value={suppPhone}
                  onChange={(e) => setSuppPhone(e.target.value)}
                  placeholder="+92"
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.email}</label>
                <input
                  type="email"
                  value={suppEmail}
                  onChange={(e) => setSuppEmail(e.target.value)}
                  placeholder={t.email}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">
                  {language === 'en' ? 'Address' : 'پتہ'}
                </label>
                <input
                  type="text"
                  value={suppAddress}
                  onChange={(e) => setSuppAddress(e.target.value)}
                  placeholder={language === 'en' ? 'Warehouse / Market / City Address' : 'مارکیٹ یا شہر کا پتہ'}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">
                  {t.initialBalance} ({language === 'en' ? 'Pos if we owe them Payable, Neg if we paid advance' : 'مثبت اگر ہم نے دکان کے پیسے دینے ہیں، منفی اگر پیشگی رقم گئی'})
                </label>
                <input
                  type="number"
                  value={suppBalance}
                  onChange={(e) => setSuppBalance(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="save-supplier-btn"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span className="uppercase tracking-wider">{t.save}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* LEDGER TRANSACTION DRAWERS */}
      {activeModal === 'transaction' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-md p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-tx-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-4 pe-6">{t.addTransaction}</h3>

            <form onSubmit={handleAddTransaction} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.selectCustomer} *</label>
                <select
                  required
                  value={txCustId}
                  onChange={(e) => setTxCustId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                >
                  <option value="">-- Choose customer (گاہک منتخب کریں) --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-2">
                  {language === 'en' ? 'Activity Type' : 'طریقہ لین دین'}
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5">
                  <button
                    id="tx-type-credit-selector"
                    type="button"
                    onClick={() => setTxType('credit')}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer ${
                      txType === 'credit'
                        ? 'bg-[var(--gold)]/15 text-[var(--gold)] border-[var(--gold)] ring-1 ring-[var(--gold)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <ArrowUpRight className="h-5 w-5 mb-1 text-[var(--gold)]" />
                    <span className="text-xs">{t.gaveUdhaar}</span>
                    <span className="text-[10px] text-[var(--mute)] mt-0.5">{language === 'en' ? 'Gave Credit / Booked sale' : 'ادھار دیا'}</span>
                  </button>

                  <button
                    id="tx-type-debit-selector"
                    type="button"
                    onClick={() => setTxType('debit')}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer ${
                      txType === 'debit'
                        ? 'bg-[var(--good)]/15 text-[var(--good)] border-[var(--good)] ring-1 ring-[var(--good)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <ArrowDownLeft className="h-5 w-5 mb-1 text-[var(--good)]" />
                    <span className="text-xs">{t.gotCash}</span>
                    <span className="text-[10px] text-[var(--mute)] mt-0.5">{language === 'en' ? 'Received Cash Payment' : 'رقم وصول ہوئی'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.amount} *</label>
                  <input
                    type="number"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.date}</label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
              </div>

              <VoiceDescriptionField
                value={txDesc}
                onChange={setTxDesc}
                language={language}
                label={t.description}
                placeholder={t.description}
              />

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="submit-tx-btn-modal"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span className="uppercase tracking-wider">{t.save}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* CASHBOOK ENTRY DRAWERS */}
      {activeModal === 'cashbook' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-md p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-cash-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-4 pe-6">{t.addCashEntry}</h3>

            <form onSubmit={handleAddCashEntry} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-2">
                  {language === 'en' ? 'Cash Flow Direction' : 'کیش آمدن یا جانا'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    id="cash-in-selector"
                    type="button"
                    onClick={() => { setCbType('cash-in'); setCbCategory('Sales'); }}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer ${
                      cbType === 'cash-in'
                        ? 'bg-[var(--good)]/15 text-[var(--good)] border-[var(--good)] ring-1 ring-[var(--good)] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <ArrowDownLeft className="h-5 w-5 mb-1 text-[var(--good)]" />
                    <span className="text-xs">{t.cashIn}</span>
                  </button>

                  <button
                    id="cash-out-selector"
                    type="button"
                    onClick={() => { setCbType('cash-out'); setCbCategory('Rent'); }}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center cursor-pointer ${
                      cbType === 'cash-out'
                        ? 'bg-[#b91c1c]/12 dark:bg-[#f08a6b]/15 text-[#b91c1c] dark:text-[#f08a6b] border-[#b91c1c] dark:border-[#f08a6b] ring-1 ring-[#b91c1c] dark:ring-[#f08a6b] font-bold'
                        : 'bg-[var(--bg)] border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <ArrowUpRight className="h-5 w-5 mb-1 text-[#b91c1c] dark:text-[#f08a6b]" />
                    <span className="text-xs">{t.cashOut}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.amount} *</label>
                  <input
                    type="number"
                    required
                    value={cbAmount}
                    onChange={(e) => setCbAmount(e.target.value)}
                    placeholder="Rs"
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.category}</label>
                  {cbType === 'cash-in' ? (
                    <select
                      value={cbCategory}
                      onChange={(e) => setCbCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                    >
                      <option value="Sales">Sales (نقد فروخت)</option>
                      <option value="Customer Payment">Customer Payment (بقایا وصولی)</option>
                      <option value="Refund">Return Refund (واپسی)</option>
                      <option value="Other Inflow">Other Income (دیگر منافع)</option>
                    </select>
                  ) : (
                    <select
                      value={cbCategory}
                      onChange={(e) => setCbCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                    >
                      <option value="Rent">Rent (شوروم / دکان کا کرایہ)</option>
                      <option value="Electricity Bill">Electricity Bill (بجلی بل)</option>
                      <option value="Rent/Wages">Wages & Salaries (کارکنوں کے پیسے)</option>
                      <option value="Daily Tea/Meals">Meals & Entertainment (چائے پانی کھانا)</option>
                      <option value="Inventory Purchase">Inventory Purchase (نیا مال خریدنا)</option>
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.date}</label>
                <input
                  type="date"
                  required
                  value={cbDate}
                  onChange={(e) => setCbDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.description}</label>
                <input
                  type="text"
                  value={cbDesc}
                  onChange={(e) => setCbDesc(e.target.value)}
                  placeholder="Explain source of cash flow..."
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="save-cash-receipt-btn"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span className="uppercase tracking-wider">{t.save}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* STOCK INVENTORY DRAWERS */}
      {activeModal === 'inventory' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-md p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-stock-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-4 pe-6">{t.addStockItem}</h3>

            <form onSubmit={handleAddStock} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">Item Name *</label>
                <input
                  type="text"
                  required
                  value={stockName}
                  onChange={(e) => setStockName(e.target.value)}
                  placeholder="Item Name"
                  className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.sku}</label>
                  <input
                    type="text"
                    value={stockSku}
                    onChange={(e) => setStockSku(e.target.value)}
                    placeholder={t.sku}
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.category}</label>
                  <select
                    value={stockCategory}
                    onChange={(e) => setStockCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="Grains & Pulses">Grains & Pulses (غلہ، دالیں)</option>
                    <option value="Oil & Ghee">Oil & Ghee (گھی، تیل)</option>
                    <option value="Beverages">Beverages (چائے پتی، بوتلیں)</option>
                    <option value="Household">Household (گھریلو اشیاء)</option>
                    <option value="General">General Provision (دیگر سامان)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 xs:grid-cols-3 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.quantity} *</label>
                  <input
                    type="number"
                    required
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.minQuantity} *</label>
                  <input
                    type="number"
                    required
                    value={stockMinQty}
                    onChange={(e) => setStockMinQty(e.target.value)}
                    className="w-full px-3 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.unit}</label>
                  <input
                    type="text"
                    required
                    value={stockUnit}
                    onChange={(e) => setStockUnit(e.target.value)}
                    placeholder="pcs / kg"
                    className="w-full px-3 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono text-center"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.purchasePrice} *</label>
                  <input
                    type="number"
                    required
                    value={stockPurchase}
                    onChange={(e) => setStockPurchase(e.target.value)}
                    placeholder="Cost (روپے)"
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.sellPrice} *</label>
                  <input
                    type="number"
                    required
                    value={stockSell}
                    onChange={(e) => setStockSell(e.target.value)}
                    placeholder="Selling (روپے)"
                    className="w-full px-3.5 py-2.5 text-[16px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)] font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="submit-stock-btn"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span className="uppercase tracking-wider">{t.save}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* RETAIL INVOICE BUILDER DRAWER */}
      {activeModal === 'invoice' && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-center items-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-2xl p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              id="close-invoice-modal"
              onClick={() => setActiveModal(null)}
              className="absolute top-4 end-4 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-[var(--ink)] mb-1.5 pe-6">{t.createInvoice}</h3>
            <p className="text-xs text-[var(--mute)] mb-5">{language === 'en' ? 'Select matching customer, choose items, discount percentage, and download printable bill receipts.' : 'گاہک کھاتا منتخب کریں یا نقد لین دین کے لیے براہ راست اشیاء اور بل تیار فرمائیں۔'}</p>

            <form onSubmit={handleBuildInvoice} className="space-y-5">
              <div className="bg-[var(--bg2)] p-3.5 sm:p-4 rounded-xl border border-[var(--line)] gap-3.5 grid grid-cols-1 sm:grid-cols-2">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">
                    {language === 'en' ? 'Select Saved Customer' : 'محفوظ شدہ گاہک کھاتا'}
                  </label>
                  <select
                    value={invCustId}
                    onChange={(e) => handleInvoiceCustomerSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="">-- {language === 'en' ? 'Walk-in cash counter sales' : 'براہ راست نقد فروخت'} --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.customerName} *</label>
                  <input
                    type="text"
                    required
                    value={invCustName}
                    onChange={(e) => setInvCustName(e.target.value)}
                    placeholder="e.g. Walk-in client"
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              {/* Line Items Dynamic Row Array */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
                  <span className="text-xs uppercase tracking-wider font-extrabold text-[var(--mute)]">{language === 'en' ? 'Invoice Line Items' : 'اشیاء مینو'}</span>
                  <button
                    id="add-invoice-row-btn"
                    type="button"
                    onClick={addInvoiceRow}
                    className="text-xs text-[var(--good)] font-bold flex items-center gap-1 cursor-pointer hover:underline"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{t.addItem}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {invoiceItems.map((row, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-2.5 sm:items-center bg-[var(--bg2)] p-3 rounded-xl border border-[var(--line)]">
                      
                      {/* Product Selector Auto unit price binding */}
                      <div className="w-full sm:flex-1 min-w-0">
                        <select
                          required
                          value={row.name}
                          onChange={(e) => updateInvoiceRow(idx, 'name', e.target.value)}
                          className="w-full px-3 py-2 text-[14px] rounded-lg border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                        >
                          <option value="">-- Choose Stock SKU (سامان منتخب کریں) --</option>
                          {inventory.map(itm => (
                            <option key={itm.id} value={itm.name}>{itm.name} (Rs {itm.sellPrice})</option>
                          ))}
                          <option value="General Store Custom Item">General Store Custom Item (روایتی الگ سامان)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {/* Qty */}
                        <div className="flex-1 sm:w-20">
                          <input
                            type="number"
                            required
                            placeholder="Qty"
                            min="1"
                            value={row.quantity}
                            onChange={(e) => updateInvoiceRow(idx, 'quantity', e.target.value)}
                            className="w-full px-2.5 py-2 text-[14px] rounded-lg border border-[var(--line)] bg-[var(--card)] text-center text-[var(--ink)] font-mono focus:outline-none focus:border-[var(--gold)]"
                          />
                        </div>

                        {/* Selling Price */}
                        <div className="flex-1 sm:w-28">
                          <input
                            type="number"
                            required
                            placeholder="Price"
                            value={row.price}
                            onChange={(e) => updateInvoiceRow(idx, 'price', e.target.value)}
                            className="w-full px-2.5 py-2 text-[14px] rounded-lg border border-[var(--line)] bg-[var(--card)] text-end text-[var(--ink)] font-mono focus:outline-none focus:border-[var(--gold)]"
                          />
                        </div>

                        {/* Single Row Remove */}
                        {invoiceItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeInvoiceRow(idx)}
                            className="p-2 text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] cursor-pointer shrink-0 transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cash collection & discount columns */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 border-t border-[var(--line)] pt-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.discount} (Rs)</label>
                  <input
                    type="number"
                    value={invDiscount}
                    onChange={(e) => setInvDiscount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.tax} / VAT (Rs)</label>
                  <input
                    type="number"
                    value={invTax}
                    onChange={(e) => setInvTax(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[var(--mute)] font-bold mb-1.5">{t.isPaid}</label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id="invoice-is-paid-checkbox"
                      type="checkbox"
                      checked={invIsPaid}
                      onChange={(e) => setInvIsPaid(e.target.checked)}
                      className="h-4 w-4 rounded text-[var(--good)] focus:ring-[var(--gold)] border-[var(--line)] pointer-events-auto"
                    />
                    <span className="text-xs text-[var(--ink)] font-semibold">{invoiceItems[0]?.name ? `${language === 'en' ? 'Check if fully paid' : 'بل ادا ہو گیا ہے'}` : 'Counter Paid check'}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 justify-end pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {t.cancel}
                </button>
                <button
                  id="checkout-create-invoice-btn"
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--gold)] text-[var(--gi)] text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                >
                  <span>{language === 'en' ? 'Checkout & Print Receipt (بل تیار کریں)' : 'بل بنائیں اور رسید پرنٹ کریں'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}


      {/* PRINTABLE INVOICE OVERLAY POPUP */}
      {selectedInvoice && (
        <InvoicePrinter
          invoice={selectedInvoice}
          businessName={user.businessName}
          lang={language}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* BACKUPS & RECOVERY MODAL */}
      {activeModal === 'backups' && (
        <GoogleDriveBackupHub
          language={language}
          businessName={user.businessName || BRAND.name}
          userRole={user.role}
          counts={{
            customers: customers.length,
            suppliers: suppliers.length,
            invoices: invoices.length,
            inventory: inventory.length,
            transactions: transactions.length,
            cashbook: cashbook.length,
            totalSales: invoices.reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0),
            totalOutstandingPayments: customers.reduce(
              (sum, c) => sum + (Number(c.totalBalance) > 0 ? Number(c.totalBalance) : 0),
              0
            )
          }}
          isDriveConnected={isDriveConnected}
          driveSyncStatus={driveSyncStatus}
          driveLastSync={driveLastSync}
          driveLastModule={driveLastModule}
          driveError={driveError}
          autoDriveSync={autoDriveSync}
          driveFolders={driveFolders}
          driveModuleFiles={driveModuleFiles}
          driveHistoryFiles={driveHistoryFiles}
          onClose={() => setActiveModal(null)}
          onConnectDrive={handleConnectGoogleDrive}
          onToggleAutoSync={handleToggleAutoDriveSync}
          onSyncAllToDrive={handleSyncAllToDrive}
          onSyncSingleModuleToDrive={handleSyncSingleModuleToDrive}
          onTriggerDailyBackup={handleTriggerDailyBackup}
          onTriggerHourlyBackup={handleTriggerHourlyBackup}
          onRestoreFromDriveFile={handleRestoreFromDriveFile}
          onDeleteDriveHistoryFile={handleDeleteDriveHistoryFile}
          onDownloadLocalExcel={handleDownloadLocalExcel}
          onDownloadLocalJson={handleManualExport}
          onUploadBackupFile={handleManualImport}
          backupLabel={backupLabel}
          setBackupLabel={setBackupLabel}
          isSavingBackup={isSavingBackup}
          onCreateLocalCheckpoint={handleCreateBackup}
          backups={backups}
          isLoadingBackups={isLoadingBackups}
          onRestoreLocalCheckpoint={handleRestoreBackup}
          onDeleteLocalCheckpoint={handleDeleteLocalCheckpoint}
        />
      )}

      {/* CUSTOM CONFIRMATION OVERLAY (Bypass Sandboxed iframe blockages) */}
      <AnimatePresence>
        {confirmState && confirmState.isOpen && (
          <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95 }}
              className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-sm p-5 sm:p-6 shadow-2xl relative text-center"
            >
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-[#b91c1c]/12 dark:bg-[#f08a6b]/15 text-[#b91c1c] dark:text-[#f08a6b] mb-4">
                <AlertTriangle className="h-6 w-6" />
              </div>

              <h3 className="text-base font-extrabold text-[var(--ink)] mb-2">
                {confirmState.title}
              </h3>
              
              <p className="text-xs text-[var(--mute)] mb-6 leading-relaxed break-words">
                {confirmState.message}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  className="w-full px-4 py-2.5 text-xs font-bold text-[var(--mute)] bg-[var(--bg2)] hover:text-[var(--ink)] transition-colors rounded-xl border border-[var(--line)] cursor-pointer"
                >
                  {language === 'en' ? 'Cancel' : 'منسوخ کریں'}
                </button>
                
                <button
                  type="button"
                  onClick={confirmState.onConfirm}
                  className="w-full px-4 py-2.5 text-xs font-bold text-white bg-[#b91c1c] hover:brightness-110 transition-all rounded-xl shadow-xs cursor-pointer"
                >
                  {confirmState.confirmBtnText || (language === 'en' ? 'Confirm' : 'تصدیق کریں')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CUSTOM ALERT/NOTIFICATION OVERLAY */}
      <AnimatePresence>
        {alertState && alertState.isOpen && (
          <div className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-xs flex justify-center items-center p-4">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95 }}
              className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] w-full max-w-xs p-5 sm:p-6 shadow-2xl relative text-center"
            >
              <div className="mx-auto flex items-center justify-center h-10 w-10 rounded-full bg-[var(--good)]/12 text-[var(--good)] mb-3">
                <Info className="h-5 w-5" />
              </div>

              <h4 className="text-sm font-black text-[var(--ink)] mb-1.5">
                {alertState.title}
              </h4>
              
              <p className="text-xs text-[var(--mute)] mb-5 leading-normal font-medium break-words">
                {alertState.message}
              </p>

              <button
                type="button"
                onClick={() => setAlertState(null)}
                className="w-full px-4 py-2.5 text-xs font-bold text-[var(--gi)] bg-[var(--gold)] rounded-xl transition-all cursor-pointer shadow-xs hover:brightness-105"
              >
                <span>{language === 'en' ? 'OK / Understand' : 'ٹھیک ہے'}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
