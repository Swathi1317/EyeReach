import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LayoutDashboard,
  Glasses,
  PlusCircle,
  UploadCloud,
  Wand2,
  ShoppingBag,
  Users,
  BarChart3,
  Store,
  Settings,
  LogOut,
  Search,
  Filter,
  Trash2,
  Edit,
  DollarSign,
  Package,
  AlertTriangle,
  CheckCircle,
  FileSpreadsheet,
  Download,
  Sparkles,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Eye,
  Info,
  ShieldCheck,
  Stethoscope,
  CheckCircle2,
  X,
  MapPin,
  Calendar,
  Clock,
  FileText,
  Truck,
  Check,
  Heart,
  ShoppingCart,
  Printer,
  Menu
} from 'lucide-react';

const getAuthHeaders = () => {
  const token = localStorage.getItem('smartframe_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function ShopDashboard({ shopUser, onLogout }) {
  const isOptometrist = shopUser?.role === 'optometrist';
  const [activeTab, setActiveTab] = useState(isOptometrist ? 'vision_tests' : 'dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [shapeFilter, setShapeFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [authError, setAuthError] = useState(null);
  const [visibleOrdersCount, setVisibleOrdersCount] = useState(25);
  const [visibleTrialsCount, setVisibleTrialsCount] = useState(25);
  const [visibleVisionTestsCount, setVisibleVisionTestsCount] = useState(25);

  // In-Shop Optometrist Staff Management State
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [newDoctorForm, setNewDoctorForm] = useState({
    name: '',
    email: '',
    mobile: '',
    profile_photo: '',
    specialization: 'Optometrist & Ophthalmic Dispenser',
    qualification: 'M.Optom, FAAO',
    registration_number: '',
    password: '',
    available_days: 'Mon,Tue,Wed,Thu,Fri,Sat',
    available_hours: '09:00 AM - 06:00 PM',
    is_available: true,
    is_active: true
  });
  const [doctorSubmitMsg, setDoctorSubmitMsg] = useState(null);

  // Edit Frame State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editSubmitMsg, setEditSubmitMsg] = useState(null);

  // Real Spectacles Gallery Picker State
  const [realGallery, setRealGallery] = useState([]);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);
  const [galleryTarget, setGalleryTarget] = useState('add'); // 'add' | 'edit'

  // Owner Password Change State
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Shop Receipts & Cash Collection State (Part 1, 2, 4)
  const [shopReceiptsTab, setShopReceiptsTab] = useState('appointments'); // 'appointments' | 'payments'
  const [shopApptReceipts, setShopApptReceipts] = useState([]);
  const [shopPayReceipts, setShopPayReceipts] = useState([]);
  const [loadingShopReceipts, setLoadingShopReceipts] = useState(false);
  const [shopReceiptSearch, setShopReceiptSearch] = useState('');
  const [shopReceiptFilter, setShopReceiptFilter] = useState('All'); // 'All' | 'Paid' | 'Pending' | 'Confirmed'
  const [cashConfirmModal, setCashConfirmModal] = useState(null); // { item, type: 'order' | 'appointment' }
  const [cashForm, setCashForm] = useState({
    amount: '',
    collector_name: '',
    notes: '',
    transaction_id: ''
  });
  const [cashSubmitting, setCashSubmitting] = useState(false);
  const [cashSuccessMsg, setCashSuccessMsg] = useState(null);
  const [selectedShopReceiptForView, setSelectedShopReceiptForView] = useState(null); // { receipt, type: 'appointment' | 'payment' }
  const [downloadingShopReceiptId, setDownloadingShopReceiptId] = useState(null);

  // Customer Frame Preferences State
  const [preferencesData, setPreferencesData] = useState(null);
  const [loadingPreferences, setLoadingPreferences] = useState(false);
  const [homeAppointments, setHomeAppointments] = useState([]);

  // Single Frame Form State
  const [singleForm, setSingleForm] = useState({
    product_id: '',
    brand: '',
    name: '',
    shape: 'Round',
    material: 'Acetate',
    color: 'Black',
    frame_type: 'Full Rim',
    size: '50-18-140',
    lens_width_mm: 50,
    bridge_width_mm: 18,
    temple_length_mm: 140,
    price: 1800,
    cost_price: 1050,
    category: 'Unisex',
    stock_quantity: 10,
    gender_category: 'Unisex',
    description: '',
    front_image: '/frames/kaggle/0_mt6960_0.png',
    side_image: '/frames/kaggle/0_mt6960_0.png',
    angled_image: '/frames/kaggle/0_mt6960_0.png'
  });
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [singleSubmitMsg, setSingleSubmitMsg] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Bulk Upload State
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkReport, setBulkReport] = useState(null);
  const [bulkPreview, setBulkPreview] = useState(null);

  // AI Generator State
  const [aiPrompt, setAiPrompt] = useState('Generate a classic rectangular spectacle frame in deep matte black, full rim, crafted from premium Italian acetate with modern minimalist appeal.');
  const [aiShape, setAiShape] = useState('Rectangle');
  const [aiColor, setAiColor] = useState('Black');
  const [aiMaterial, setAiMaterial] = useState('Acetate');
  const [aiFrameType, setAiFrameType] = useState('Full Rim');
  const [aiGender, setAiGender] = useState('Unisex');
  const [aiStyle, setAiStyle] = useState('Modern');
  const [aiSize, setAiSize] = useState('Medium');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState(null);
  const [approveMsg, setApproveMsg] = useState(null);

  // Profile Form State (Multi-Shop Profile)
  const [profileForm, setProfileForm] = useState({
    owner_name: shopUser?.owner_name || '',
    shop_name: shopUser?.shop_name || '',
    email: shopUser?.email || '',
    mobile_number: shopUser?.mobile_number || '',
    shop_address: shopUser?.shop_address || '',
    operating_hours: '09:00 AM - 08:00 PM, Mon-Sat',
    home_visit_available: true,
    shop_info: shopUser?.shop_info || ''
  });
  const [profileMsg, setProfileMsg] = useState(null);

  // Home Frame Selection (Trials) State
  const [homeTrials, setHomeTrials] = useState([]);
  const [loadingHomeTrials, setLoadingHomeTrials] = useState(false);
  const [finalFrameModal, setFinalFrameModal] = useState(null);
  const [selectedFinalFrameId, setSelectedFinalFrameId] = useState('');
  const [finalFrameSubmitMsg, setFinalFrameSubmitMsg] = useState(null);
  const [trialRejectionModal, setTrialRejectionModal] = useState(null);
  const [trialRejectionReason, setTrialRejectionReason] = useState('');

  // Customer Preferences Inspection Modal (Trial + Wishlist + Cart)
  const [customerPreferencesModal, setCustomerPreferencesModal] = useState(null);
  const [customerPreferencesLoading, setCustomerPreferencesLoading] = useState(false);

  // Vision Tests & Confirmed Optometrist Prescriptions State
  const [visionTests, setVisionTests] = useState([]);
  const [loadingVisionTests, setLoadingVisionTests] = useState(false);
  const [visionTestRejectionModal, setVisionTestRejectionModal] = useState(null);
  const [visionTestRejectionReason, setVisionTestRejectionReason] = useState('');
  const [assignDoctorModal, setAssignDoctorModal] = useState(null);
  const [selectedDoctorIdToAssign, setSelectedDoctorIdToAssign] = useState('');
  const [recordRxModal, setRecordRxModal] = useState(null);
  const [optometryDoctorFilter, setOptometryDoctorFilter] = useState('all');
  const [optometryServiceFilter, setOptometryServiceFilter] = useState('all');
  const [rxForm, setRxForm] = useState({
    sph_od: -1.25,
    cyl_od: -0.50,
    axis_od: 90,
    add_od: 0.0,
    sph_os: -1.00,
    cyl_os: -0.25,
    axis_os: 85,
    add_os: 0.0,
    ipd_mm: 63.0,
    notes: 'Standard subjective refraction complete. Visual acuity corrected to 6/6 OU.',
    optometrist_name: ''
  });
  const [rxSubmitMsg, setRxSubmitMsg] = useState(null);
  const [viewRxModal, setViewRxModal] = useState(null);

  // Optometrist Availability & Staff Editing State
  const [editOptometristModal, setEditOptometristModal] = useState(null);
  const [editOptometristForm, setEditOptometristForm] = useState({
    id: null,
    name: '',
    email: '',
    mobile: '',
    profile_photo: '',
    password: '',
    available_days: 'Mon,Tue,Wed,Thu,Fri,Sat',
    available_hours: '09:00 AM - 06:00 PM',
    is_available: true,
    is_active: true,
    specialization: '',
    qualification: ''
  });

  // Order Rejection & Prescription View Modal State
  const [orderRejectionModal, setOrderRejectionModal] = useState(null);
  const [orderRejectionReason, setOrderRejectionReason] = useState('');
  const [viewOrderPrescription, setViewOrderPrescription] = useState(null);

  // Fetch Dashboard Stats
  const fetchStats = async (silent = false) => {
    if (!silent && !stats) setLoadingStats(true);
    try {
      const res = await axios.get('/api/shop/dashboard/stats', { headers: getAuthHeaders() });
      setStats(res.data);
      setAuthError(null);
    } catch (err) {
      console.error('Error fetching stats:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setAuthError(err.response?.data?.detail || 'Authentication required or session expired. Please log in again to access your optical shop.');
      }
    } finally {
      if (!silent) setLoadingStats(false);
    }
  };

  // Fetch Products
  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await axios.get('/api/shop/products', {
        headers: getAuthHeaders(),
        params: {
          search: searchQuery || undefined,
          shape: shapeFilter !== 'All' ? shapeFilter : undefined,
          gender: genderFilter !== 'All' ? genderFilter : undefined,
          include_inactive: true
        }
      });
      setProducts(res.data.products || []);
      setAuthError(null);
    } catch (err) {
      console.error('Error fetching products:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setAuthError(err.response?.data?.detail || 'Authentication required or session expired. Please log in again to access your optical shop.');
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  // Fetch Orders
  const fetchOrders = async () => {
    try {
      const res = await axios.get('/api/shop/orders', { headers: getAuthHeaders() });
      setOrders(res.data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  };

  // Fetch Shop Receipts (Appointment Confirmation Receipts & Payment Receipts)
  const fetchShopReceipts = async () => {
    setLoadingShopReceipts(true);
    try {
      const [apptRes, payRes] = await Promise.all([
        axios.get('/api/shop/receipts/appointments', { headers: getAuthHeaders() }).catch(() => ({ data: [] })),
        axios.get('/api/shop/receipts/payments', { headers: getAuthHeaders() }).catch(() => ({ data: [] }))
      ]);

      if (Array.isArray(apptRes.data)) {
        setShopApptReceipts(apptRes.data);
      }
      if (Array.isArray(payRes.data)) {
        setShopPayReceipts(payRes.data);
      }
    } catch (err) {
      console.warn('Error fetching shop receipts:', err);
    } finally {
      setLoadingShopReceipts(false);
    }
  };

  const handleOpenCashConfirm = (item, type) => {
    const defaultAmount = type === 'order'
      ? (item.total_amount || item.amount || 0)
      : (item.consultation_fee || item.amount || 250);
    setCashForm({
      amount: defaultAmount,
      collector_name: stats?.owner_name || shopUser?.owner_name || shopUser?.name || 'Store Manager',
      notes: type === 'order' ? 'Cash collected upon delivery/in-store pickup' : 'Cash collected during doorstep eye examination',
      transaction_id: `CASH-${Date.now().toString().slice(-6)}`
    });
    setCashSuccessMsg(null);
    setCashConfirmModal({ item, type });
  };

  const handleSubmitCashConfirm = async (e) => {
    e.preventDefault();
    if (!cashConfirmModal) return;
    setCashSubmitting(true);
    setCashSuccessMsg(null);
    try {
      const { item, type } = cashConfirmModal;
      const targetId = type === 'order' ? (item.order_id || item.id) : (item.appointment_id || item.id);
      const endpoint = type === 'order'
        ? `/api/shop/receipts/orders/${targetId}/confirm-cash`
        : `/api/shop/receipts/appointments/${targetId}/confirm-cash`;

      const res = await axios.post(endpoint, cashForm, { headers: getAuthHeaders() });
      setCashSuccessMsg(res.data?.message || 'Cash collection confirmed! Official paid receipt generated.');
      fetchShopReceipts();
      fetchOrders();
      fetchStats();
      if (typeof fetchHomeTrials === 'function') fetchHomeTrials();
      if (typeof fetchVisionTests === 'function') fetchVisionTests();
      setTimeout(() => {
        setCashConfirmModal(null);
        setCashSuccessMsg(null);
      }, 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to confirm cash collection.');
    } finally {
      setCashSubmitting(false);
    }
  };

  const handleDownloadShopReceiptPdf = async (receipt, type) => {
    try {
      setDownloadingShopReceiptId(receipt.id);
      const endpoint = type === 'appointment' ? 'appointments' : 'payments';
      const url = `/api/shop/receipts/${endpoint}/${receipt.id}/download`;

      const response = await axios.get(url, {
        headers: getAuthHeaders(),
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute(
        'download',
        `Store_${type === 'appointment' ? 'Appointment_Confirmation' : 'Payment_Receipt'}_${receipt.receipt_number}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      alert('Failed to download PDF receipt. Please check permissions.');
      console.error(err);
    } finally {
      setDownloadingShopReceiptId(null);
    }
  };

  const handlePrintShopReceipt = (receipt, type) => {
    const isAppt = type === 'appointment';
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      alert('Please allow popups to print the receipt.');
      return;
    }
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${receipt.receipt_number} - Store Copy</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; color: #1e293b; }
            .header { border-bottom: 2px solid #0f2a56; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; }
            .logo { font-size: 24px; font-weight: 800; color: #0f2a56; }
            .tagline { font-size: 11px; color: #64748b; }
            .badge { background: #f0fdf4; border: 1px solid #86efac; color: #166534; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 13px; text-transform: uppercase; }
            .badge-pending { background: #fef3c7; border: 1px solid #fde68a; color: #b45309; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; }
            .card h4 { margin: 0 0 10px 0; font-size: 12px; text-transform: uppercase; color: #475569; letter-spacing: 0.5px; }
            .card p { margin: 4px 0; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 20px; }
            th, td { border: 1px solid #e2e8f0; padding: 10px; font-size: 13px; text-align: left; }
            th { background: #f1f5f9; font-weight: 700; color: #334155; }
            .total-row { background: #f8fafc; font-weight: bold; font-size: 14px; }
            .footer { margin-top: 30px; padding-top: 15px; border-top: 1px dashed #cbd5e1; font-size: 11px; color: #64748b; text-align: center; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">EyeReach</div>
              <div class="tagline">Dispensary Record & Audit Copy</div>
              <p style="margin: 5px 0 0 0; font-size: 12px; color: #475569;">
                Dispensary: <strong>${receipt.shop_name || 'EyeReach Partner Store'}</strong>
              </p>
            </div>
            <div style="text-align: right;">
              <span class="badge ${!isAppt && receipt.payment_status !== 'Paid' ? 'badge-pending' : ''}">
                ${isAppt ? (receipt.appointment_status || 'CONFIRMED') : (receipt.payment_status || 'PAID')}
              </span>
              <p style="margin: 8px 0 0 0; font-size: 12px; font-family: monospace; font-weight: bold;">
                ${receipt.receipt_number}
              </p>
              <p style="margin: 3px 0 0 0; font-size: 11px; color: #64748b;">
                ${receipt.confirmation_date || (receipt.created_at ? new Date(receipt.created_at).toLocaleDateString() : new Date().toLocaleDateString())}
              </p>
            </div>
          </div>

          <h3 style="margin-top: 0; color: #0f172a;">
            ${isAppt ? 'Store Appointment Confirmation Record' : 'Official Payment & Tax Invoice Receipt'}
          </h3>

          <div class="grid">
            <div class="card">
              <h4>Customer Information</h4>
              <p><strong>Name:</strong> ${receipt.customer_name || 'Customer'}</p>
              <p><strong>Phone:</strong> ${receipt.customer_phone || 'N/A'}</p>
              ${receipt.customer_email ? `<p><strong>Email:</strong> ${receipt.customer_email}</p>` : ''}
              ${receipt.appointment_location ? `<p><strong>Address:</strong> ${receipt.appointment_location}</p>` : ''}
            </div>
            <div class="card">
              <h4>Dispensary & Attendant</h4>
              <p><strong>Store:</strong> ${receipt.shop_name || 'EyeReach Partner Store'}</p>
              ${receipt.shop_phone ? `<p><strong>Phone:</strong> ${receipt.shop_phone}</p>` : ''}
              ${receipt.shop_address ? `<p><strong>Address:</strong> ${receipt.shop_address}</p>` : ''}
              ${isAppt && receipt.doctor_name ? `<p><strong>Optometrist:</strong> ${receipt.doctor_name}</p>` : ''}
            </div>
          </div>

          ${isAppt ? `
            <table>
              <thead>
                <tr>
                  <th>Service Type</th>
                  <th>Appointment Ref</th>
                  <th>Scheduled Date</th>
                  <th>Scheduled Time</th>
                  <th>Document Version</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>${receipt.service_type === 'frame_trial' ? 'Doorstep Frame Trial' : receipt.service_type === 'vision_test' ? 'Home Vision Refraction Test' : 'Comprehensive Doorstep Service'}</strong></td>
                  <td>${receipt.appointment_code || receipt.appointment_id}</td>
                  <td>${receipt.appointment_date}</td>
                  <td>${receipt.appointment_time}</td>
                  <td>v${receipt.version || 1}</td>
                </tr>
              </tbody>
            </table>
            ${receipt.reschedule_history ? `<div style="font-size: 12px; color: #0284c7; background: #f0f9ff; padding: 10px; border-radius: 6px; margin-bottom: 15px;"><strong>Reschedule Audit Log:</strong> ${receipt.reschedule_history}</div>` : ''}
          ` : `
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Reference</th>
                  <th>Payment Method</th>
                  <th>Transaction ID</th>
                  <th style="text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>${receipt.description || 'Optical Products / Consultation Service'}</td>
                  <td>${receipt.order_number || receipt.appointment_code || 'N/A'}</td>
                  <td>${receipt.payment_method || 'Cash'}</td>
                  <td>${receipt.transaction_id || 'N/A'}</td>
                  <td style="text-align: right; font-weight: bold; font-size: 15px;">₹${(receipt.amount || 0).toFixed(2)}</td>
                </tr>
                <tr class="total-row">
                  <td colspan="4" style="text-align: right;">Total Amount:</td>
                  <td style="text-align: right; color: #0f2a56;">₹${(receipt.amount || 0).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
            ${receipt.cash_collected_by ? `<div style="font-size: 12px; color: #166534; background: #f0fdf4; padding: 10px; border-radius: 6px; margin-bottom: 15px;"><strong>Physical Cash Collection Confirmed:</strong> Verified and settled by <strong>${receipt.cash_collected_by}</strong>.</div>` : ''}
          `}

          <div class="footer">
            <p>EyeReach Official Shop Dispensary Record • Internal Audit Copy</p>
          </div>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  // Fetch Customers
  const fetchCustomers = async () => {
    try {
      const res = await axios.get('/api/shop/customers', { headers: getAuthHeaders() });
      setCustomers(res.data || []);
    } catch (err) {
      console.error('Error fetching customers:', err);
    }
  };

  // Fetch Customer Frame Preferences (Aggregate Demand & Home Appointments)
  const fetchCustomerPreferences = async () => {
    setLoadingPreferences(true);
    try {
      const [prefRes, apptRes] = await Promise.all([
        axios.get('/api/shop/customer-frame-preferences', { headers: getAuthHeaders() }),
        axios.get('/api/shop/home-appointments', { headers: getAuthHeaders() })
      ]);
      setPreferencesData(prefRes.data);
      setHomeAppointments(Array.isArray(apptRes.data) ? apptRes.data : (apptRes.data?.appointments || []));
    } catch (err) {
      console.error('Error fetching customer preferences:', err);
    } finally {
      setLoadingPreferences(false);
    }
  };

  const fetchDoctors = async () => {
    setLoadingDoctors(true);
    try {
      const res = await axios.get('/api/shop/doctors', { headers: getAuthHeaders() });
      setDoctors(res.data.doctors || []);
    } catch (err) {
      console.error('Error fetching doctors:', err);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchRealGallery = async () => {
    try {
      const res = await axios.get('/api/shop/real-frames-gallery');
      setRealGallery(res.data.images || []);
    } catch (err) {
      console.error('Error fetching real frames gallery:', err);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await axios.get('/api/shop/profile', { headers: getAuthHeaders() });
      if (res.data) {
        setProfileForm({
          owner_name: res.data.owner_name || '',
          shop_name: res.data.shop_name || '',
          email: res.data.email || '',
          mobile_number: res.data.mobile_number || '',
          shop_address: res.data.shop_address || '',
          operating_hours: res.data.operating_hours || '09:00 AM - 08:00 PM, Mon-Sat',
          home_visit_available: res.data.home_visit_available !== false,
          shop_info: res.data.shop_info || ''
        });
      }
    } catch (err) {
      console.error('Error fetching shop profile:', err);
    }
  };

  const fetchAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const res = await axios.get('/api/shop/analytics', { headers: getAuthHeaders() });
      setAnalyticsData(res.data);
    } catch (err) {
      console.error('Error fetching store analytics:', err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleToggleProductStatus = async (p) => {
    try {
      const nextActive = !p.is_active;
      await axios.patch(`/api/shop/products/${p.id}/status`, { is_active: nextActive }, { headers: getAuthHeaders() });
      fetchProducts();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update product availability.');
    }
  };

  const fetchHomeTrials = async (silent = false) => {
    if (!silent && homeTrials.length === 0) setLoadingHomeTrials(true);
    try {
      const res = await axios.get('/api/shop/home-trials', { headers: getAuthHeaders() });
      setHomeTrials(res.data || []);
    } catch (err) {
      console.error('Error fetching home trials:', err);
    } finally {
      setLoadingHomeTrials(false);
    }
  };

  const fetchVisionTests = async (silent = false) => {
    if (!silent && visionTests.length === 0) setLoadingVisionTests(true);
    try {
      const res = await axios.get('/api/shop/vision-tests', { headers: getAuthHeaders() });
      setVisionTests(res.data || []);
    } catch (err) {
      console.error('Error fetching vision tests:', err);
    } finally {
      setLoadingVisionTests(false);
    }
  };

  useEffect(() => {
    if (isOptometrist) {
      fetchVisionTests();
      fetchHomeTrials();
      fetchProfile();
    } else {
      fetchStats();
      fetchProducts();
      fetchOrders();
      fetchCustomers();
      fetchCustomerPreferences();
      fetchDoctors();
      fetchRealGallery();
      fetchHomeTrials();
      fetchVisionTests();
      fetchProfile();
      fetchShopReceipts();
      fetchAnalytics();
    }
  }, [isOptometrist, shopUser?.id]);

  useEffect(() => {
    if (isOptometrist) {
      if (activeTab === 'home_trials') fetchHomeTrials(true);
      else if (activeTab === 'vision_tests') fetchVisionTests(true);
      else if (activeTab === 'completed_services') { fetchVisionTests(true); fetchHomeTrials(true); }
      else if (activeTab === 'receipts') fetchShopReceipts();
      return;
    }
    if (activeTab === 'inventory') {
      fetchProducts();
    } else if (activeTab === 'dashboard') {
      fetchStats(true);
      fetchAnalytics();
    } else if (activeTab === 'analytics') {
      fetchStats(true);
      fetchAnalytics();
    } else if (['orders', 'new_orders', 'direct_purchases'].includes(activeTab)) {
      fetchOrders();
    } else if (activeTab === 'home_trials') {
      fetchHomeTrials(true);
      fetchDoctors();
    } else if (['vision_tests', 'home_eye_tests'].includes(activeTab)) {
      fetchVisionTests(true);
      fetchDoctors();
    } else if (activeTab === 'completed_services') {
      fetchOrders();
      fetchVisionTests(true);
      fetchHomeTrials(true);
    } else if (activeTab === 'receipts') {
      fetchShopReceipts();
    } else if (activeTab === 'customers') {
      fetchCustomers();
    } else if (activeTab === 'preferences') {
      fetchCustomerPreferences();
    } else if (activeTab === 'profile') {
      fetchProfile();
    }
  }, [activeTab, shapeFilter, genderFilter, isOptometrist]);

  // Real-time silent bidirectional sync polling every 15s + tab focus refresh
  useEffect(() => {
    if (!shopUser?.id) return;
    const syncStoreData = () => {
      if (document.hidden) return;
      if (isOptometrist) {
        fetchVisionTests(true);
        fetchHomeTrials(true);
      } else {
        fetchStats(true);
        fetchOrders();
        fetchVisionTests(true);
        fetchHomeTrials(true);
      }
    };
    const timer = setInterval(syncStoreData, 15000);
    window.addEventListener('focus', syncStoreData);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', syncStoreData);
    };
  }, [shopUser?.id, isOptometrist]);

  // Handle AI Description Generation
  const handleGenerateDescription = async () => {
    setAiDescLoading(true);
    try {
      const res = await axios.post('/api/shop/ai/generate-description', {
        brand: singleForm.brand || 'EyeReach Studio',
        shape: singleForm.shape,
        material: singleForm.material,
        color: singleForm.color,
        frame_type: singleForm.frame_type,
        size: singleForm.size,
        gender: singleForm.gender_category
      }, { headers: getAuthHeaders() });
      setSingleForm((prev) => ({
        ...prev,
        description: res.data.description
      }));
    } catch (err) {
      alert('Failed to generate AI description.');
    } finally {
      setAiDescLoading(false);
    }
  };

  // Handle Single Frame Submit (Requirement 1 - Real spectacle frames only)
  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    setSingleSubmitMsg(null);
    try {
      const res = await axios.post('/api/shop/products', singleForm, { headers: getAuthHeaders() });
      setSingleSubmitMsg({ type: 'success', text: res.data.message || 'Frame added successfully to store inventory!' });
      fetchProducts();
      fetchStats();
      // Reset form with real optical photo default
      setSingleForm({
        product_id: '',
        brand: '',
        name: '',
        shape: 'Round',
        material: 'Acetate',
        color: 'Black',
        frame_type: 'Full Rim',
        size: '50-18-140',
        lens_width_mm: 50,
        bridge_width_mm: 18,
        temple_length_mm: 140,
        price: 1800,
        cost_price: 1050,
        category: 'Unisex',
        stock_quantity: 10,
        gender_category: 'Unisex',
        description: '',
        front_image: '/frames/kaggle/0_mt6960_0.png',
        side_image: '/frames/kaggle/0_mt6960_0.png',
        angled_image: '/frames/kaggle/0_mt6960_0.png'
      });
    } catch (err) {
      setSingleSubmitMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to add frame.'
      });
    }
  };

  // Edit Product Submit
  const handleOpenEditModal = (p) => {
    setEditingProduct({
      id: p.id,
      product_id: p.product_id,
      name: p.name,
      brand: p.brand,
      shape: p.shape,
      material: p.material,
      color: p.color,
      frame_type: p.frame_type || 'Full Rim',
      price: p.price,
      stock_quantity: p.stock_quantity != null ? p.stock_quantity : 10,
      lens_width_mm: p.lens_width_mm || 50,
      bridge_width_mm: p.bridge_width_mm || 18,
      temple_length_mm: p.temple_length_mm || 140,
      front_image: p.front_image,
      description: p.description || ''
    });
    setEditSubmitMsg(null);
    setEditModalOpen(true);
  };

  const handleEditProductSubmit = async (e) => {
    e.preventDefault();
    setEditSubmitMsg(null);
    try {
      await axios.put(`/api/shop/products/${editingProduct.id}`, editingProduct, { headers: getAuthHeaders() });
      setEditSubmitMsg({ type: 'success', text: 'Frame details updated successfully!' });
      fetchProducts();
      fetchStats();
      setTimeout(() => {
        setEditModalOpen(false);
        setEditSubmitMsg(null);
      }, 1200);
    } catch (err) {
      setEditSubmitMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to update frame.' });
    }
  };

  // Preview CSV/Excel before committing
  const handleBulkPreview = async () => {
    if (!bulkFile) return;
    setBulkUploading(true);
    setBulkPreview(null);
    setBulkReport(null);
    const formData = new FormData();
    formData.append('file', bulkFile);
    try {
      const res = await axios.post('/api/shop/products/bulk-upload?dry_run=true', formData, { headers: getAuthHeaders() });
      setBulkPreview(res.data);
    } catch (err) {
      setBulkPreview({ status: 'error', message: err.response?.data?.detail || 'CSV preview validation failed.', errors: [] });
    } finally {
      setBulkUploading(false);
    }
  };

  // Handle Bulk Upload
  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkFile) return;

    setBulkUploading(true);
    setBulkReport(null);

    const formData = new FormData();
    formData.append('file', bulkFile);

    try {
      const res = await axios.post('/api/shop/products/bulk-upload', formData, { headers: getAuthHeaders() });
      setBulkReport(res.data);
      setBulkPreview(null);
      fetchProducts();
      fetchStats();
    } catch (err) {
      setBulkReport({
        status: 'error',
        imported_count: 0,
        message: err.response?.data?.detail || 'Upload failed.'
      });
    } finally {
      setBulkUploading(false);
    }
  };

  // Handle AI Frame Image Generation
  const handleGenerateFrame = async (e) => {
    e.preventDefault();
    setAiGenerating(true);
    setApproveMsg(null);
    try {
      const res = await axios.post('/api/shop/ai/generate-frame-image', {
        prompt: aiPrompt,
        shape: aiShape,
        color: aiColor,
        material: aiMaterial,
        frame_type: aiFrameType,
        gender: aiGender,
        design_style: aiStyle,
        size: aiSize
      }, { headers: getAuthHeaders() });
      setGeneratedResult(res.data);
    } catch (err) {
      alert('Failed to generate frame image.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Approve & Save AI Frame
  const handleApproveSave = async () => {
    if (!generatedResult) return;
    setApproveMsg(null);
    try {
      const pId = `AI-${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await axios.post('/api/shop/ai/approve-and-save', {
        product_id: pId,
        brand: 'EyeReach Studio',
        name: `${generatedResult.specs?.color || ''} ${generatedResult.specs?.shape || 'Eyewear'}`,
        shape: generatedResult.specs?.shape || 'Rectangle',
        material: generatedResult.specs?.material || 'Acetate',
        color: generatedResult.specs?.color || 'Black',
        frame_type: generatedResult.specs?.frame_type || 'Full Rim',
        size: '52-18-140',
        price: 2499,
        stock_quantity: 8,
        gender_category: 'Unisex',
        description: `AI-Synthesized spectacle frame. ${generatedResult.prompt_interpreted}`,
        image_url: generatedResult.image_url
      }, { headers: getAuthHeaders() });

      setApproveMsg({ type: 'success', text: res.data.message });
      fetchProducts();
      fetchStats();
    } catch (err) {
      setApproveMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to save product.' });
    }
  };

  // Delete product (Requirement 1 - Fix deleting frames safely)
  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete frame "${name}" (ID: ${id}) from store catalog?`)) return;
    try {
      const res = await axios.delete(`/api/shop/products/${id}`, { headers: getAuthHeaders() });
      alert(res.data?.message || `Frame "${name}" was deleted successfully.`);
      fetchProducts();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete product.');
    }
  };

  // Add & Link In-Shop Optometrist (Requirement 4)
  const handleAddDoctorSubmit = async (e) => {
    e.preventDefault();
    setDoctorSubmitMsg(null);
    try {
      await axios.post('/api/shop/doctors', newDoctorForm, { headers: getAuthHeaders() });
      setDoctorSubmitMsg({ type: 'success', text: 'In-Shop Optometrist linked with login account successfully!' });
      fetchDoctors();
      setNewDoctorForm({
        name: '',
        email: '',
        mobile: '',
        profile_photo: '',
        specialization: 'Optometrist & Ophthalmic Dispenser',
        qualification: 'M.Optom, FAAO',
        registration_number: '',
        password: '',
        available_days: 'Mon,Tue,Wed,Thu,Fri,Sat',
        available_hours: '09:00 AM - 06:00 PM',
        is_available: true,
        is_active: true
      });
      setTimeout(() => {
        setShowAddDoctorModal(false);
        setDoctorSubmitMsg(null);
      }, 1500);
    } catch (err) {
      setDoctorSubmitMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to link optometrist.' });
    }
  };

  // Toggle Optometrist Active / Deactivated Status
  const handleToggleOptometristActive = async (doctor) => {
    try {
      const nextActive = doctor.is_active === false ? true : false;
      await axios.put(`/api/shop/optometrists/${doctor.id}`, {
        is_active: nextActive
      }, { headers: getAuthHeaders() });
      fetchDoctors();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to toggle optometrist account status.');
    }
  };

  // Assign Optometrist to Home Trial (Requirement 7)
  const handleAssignHomeTrialDoctor = async (homeTrialId, doctorId) => {
    try {
      await axios.put(`/api/shop/home-trials/${homeTrialId}/assign`, {
        doctor_id: parseInt(doctorId)
      }, { headers: getAuthHeaders() });
      fetchHomeTrials();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to assign optometrist to home trial.');
    }
  };

  // Open Full Customer Preferences Modal (Requirement 6)
  const handleOpenCustomerPreferences = async (trial) => {
    setCustomerPreferencesLoading(true);
    setCustomerPreferencesModal({
      ...trial,
      wishlist_frames: trial.wishlist_frames || [],
      cart_frames: trial.cart_frames || []
    });
    try {
      const res = await axios.get(`/api/shop/home-trials/${trial.id}/preferences`, { headers: getAuthHeaders() });
      if (res.data) {
        setCustomerPreferencesModal(res.data);
      }
    } catch (err) {
      console.error('Error fetching preferences:', err);
    } finally {
      setCustomerPreferencesLoading(false);
    }
  };

  // Assign Doctor to Appointment (Requirement 3)
  const handleAssignDoctor = async (appointmentId, doctorId) => {
    try {
      await axios.put(
        `/api/shop/appointments/${appointmentId}/assign`,
        { doctor_id: doctorId },
        { headers: getAuthHeaders() }
      );
      fetchCustomerPreferences();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to assign doctor.');
    }
  };

  // Owner Change Password (Requirement 8)
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (!passwordForm.current_password || !passwordForm.new_password) {
      setPasswordMsg({ type: 'error', text: 'Please fill in all password fields.' });
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPasswordLoading(true);
    try {
      await axios.put(
        '/api/shop/password',
        {
          current_password: passwordForm.current_password,
          new_password: passwordForm.new_password
        },
        { headers: getAuthHeaders() }
      );
      setPasswordMsg({ type: 'success', text: 'Owner password updated successfully!' });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to change password.' });
    } finally {
      setPasswordLoading(false);
    }
  };

  // Update order status with rejection support
  const handleUpdateOrderStatus = async (orderId, newStatus, rejectionReason = null) => {
    try {
      await axios.patch(`/api/shop/orders/${orderId}/status`, {
        status: newStatus,
        rejection_reason: rejectionReason || undefined
      }, { headers: getAuthHeaders() });
      fetchOrders();
      fetchStats();
      if (orderRejectionModal) {
        setOrderRejectionModal(null);
        setOrderRejectionReason('');
      }
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update order status.');
    }
  };

  // Update home trial status
  const handleUpdateHomeTrialStatus = async (trialId, newStatus, rejectionReason = null) => {
    try {
      await axios.put(`/api/shop/home-trials/${trialId}/status`, {
        status: newStatus,
        rejection_reason: rejectionReason || undefined
      }, { headers: getAuthHeaders() });
      fetchHomeTrials();
      if (trialRejectionModal) {
        setTrialRejectionModal(null);
        setTrialRejectionReason('');
      }
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update home trial status.');
    }
  };

  // Record customer's final frame selection from home trial
  const handleRecordFinalFrame = async (e) => {
    e.preventDefault();
    if (!finalFrameModal || !selectedFinalFrameId) return;
    setFinalFrameSubmitMsg(null);
    try {
      const selectedFrameObj = (finalFrameModal.selected_frames || []).find(
        (f) => String(f.id || f.product_id) === String(selectedFinalFrameId)
      );
      const frameName = selectedFrameObj ? `${selectedFrameObj.brand || ''} ${selectedFrameObj.name || ''}`.trim() : selectedFinalFrameId;

      await axios.put(`/api/shop/home-trials/${finalFrameModal.id}/final-frame`, {
        final_selected_frame_id: String(selectedFinalFrameId),
        frame_name: frameName
      }, { headers: getAuthHeaders() });

      setFinalFrameSubmitMsg({ type: 'success', text: `Final frame '${frameName}' confirmed successfully!` });
      fetchHomeTrials();
      setTimeout(() => {
        setFinalFrameModal(null);
        setSelectedFinalFrameId('');
        setFinalFrameSubmitMsg(null);
      }, 1200);
    } catch (err) {
      setFinalFrameSubmitMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to record final frame.' });
    }
  };

  // Assign in-shop optometrist to vision test / optometry appointment
  const handleAssignVisionTestOptometrist = async (e) => {
    e.preventDefault();
    if (!assignDoctorModal || !selectedDoctorIdToAssign) return;
    try {
      await axios.put(`/api/shop/vision-tests/${assignDoctorModal.id}/assign`, {
        doctor_id: parseInt(selectedDoctorIdToAssign)
      }, { headers: getAuthHeaders() });
      fetchVisionTests();
      fetchHomeTrials();
      setAssignDoctorModal(null);
      setSelectedDoctorIdToAssign('');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to assign optometrist.');
    }
  };

  const handleUpdateVisionTestStatus = async (apptId, newStatus, rejectionReason = null) => {
    try {
      await axios.put(`/api/shop/vision-tests/${apptId}/status`, {
        status: newStatus,
        rejection_reason: rejectionReason || undefined
      }, { headers: getAuthHeaders() });
      fetchVisionTests();
      fetchHomeTrials();
      if (visionTestRejectionModal) {
        setVisionTestRejectionModal(null);
        setVisionTestRejectionReason('');
      }
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update vision test status.');
    }
  };

  // Record confirmed clinical exam prescription & findings
  const handleRecordPrescription = async (e) => {
    e.preventDefault();
    if (!recordRxModal) return;
    setRxSubmitMsg(null);
    try {
      await axios.post(`/api/shop/vision-tests/${recordRxModal.id}/record-prescription`, {
        sph_od: parseFloat(rxForm.sph_od) || 0.0,
        cyl_od: parseFloat(rxForm.cyl_od) || 0.0,
        axis_od: parseInt(rxForm.axis_od) || 0,
        add_od: rxForm.add_od ? parseFloat(rxForm.add_od) : null,
        sph_os: parseFloat(rxForm.sph_os) || 0.0,
        cyl_os: parseFloat(rxForm.cyl_os) || 0.0,
        axis_os: parseInt(rxForm.axis_os) || 0,
        add_os: rxForm.add_os ? parseFloat(rxForm.add_os) : null,
        ipd_mm: rxForm.ipd_mm ? parseFloat(rxForm.ipd_mm) : null,
        notes: rxForm.notes,
        optometrist_name: rxForm.optometrist_name || undefined
      }, { headers: getAuthHeaders() });

      setRxSubmitMsg({ type: 'success', text: 'Examination completed and findings saved to database!' });
      fetchVisionTests();
      fetchHomeTrials();
      setTimeout(() => {
        setRecordRxModal(null);
        setRxSubmitMsg(null);
      }, 1400);
    } catch (err) {
      setRxSubmitMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to record prescription.' });
    }
  };

  // Update in-shop optometrist details, credentials, and schedule (Requirement 4)
  const handleUpdateOptometrist = async (e) => {
    e.preventDefault();
    if (!editOptometristModal) return;
    try {
      const payload = {
        name: editOptometristForm.name,
        email: editOptometristForm.email,
        mobile: editOptometristForm.mobile,
        profile_photo: editOptometristForm.profile_photo || undefined,
        password: editOptometristForm.password ? editOptometristForm.password : undefined,
        available_days: editOptometristForm.available_days,
        available_hours: editOptometristForm.available_hours,
        is_available: editOptometristForm.is_available,
        is_active: editOptometristForm.is_active,
        specialization: editOptometristForm.specialization,
        qualification: editOptometristForm.qualification
      };
      await axios.put(`/api/shop/optometrists/${editOptometristModal.id}`, payload, { headers: getAuthHeaders() });
      fetchDoctors();
      setEditOptometristModal(null);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update optometrist details.');
    }
  };

  // Update Profile (Requirement 8)
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await axios.put('/api/shop/profile', profileForm, { headers: getAuthHeaders() });
      setProfileMsg({ type: 'success', text: res.data?.message || 'Store profile saved successfully!' });
      fetchStats();
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to update store profile.' });
    }
  };

  const menuItems = isOptometrist ? [
    { id: 'vision_tests', label: 'Optometry Assignments', icon: Stethoscope, group: 'Clinical Schedule', desc: 'Review assigned Service A & B appointments, examine patient biometrics, approve visits, and save exam findings.' },
    { id: 'home_trials', label: 'Home Frame Trial Requests', icon: Glasses, group: 'Clinical Schedule', desc: 'Prepare and manage spectacle frames requested for doorstep customer try-on.' },
    { id: 'completed_services', label: 'Completed Services', icon: CheckCircle2, group: 'Records', desc: 'Review completed eye examinations and recorded clinical findings.' },
    { id: 'receipts', label: 'Appointment Receipts', icon: FileText, group: 'Records', desc: 'View appointment confirmation receipts and billing status.' }
  ] : [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Overview', desc: 'Monitor inventory health, stock levels, and recent optical store activity.' },
    { id: 'analytics', label: 'Store Analytics', icon: BarChart3, group: 'Overview', desc: 'Review sales trends, top performing frames, and store metrics.' },
    { id: 'new_orders', label: 'New Customer Orders', icon: ShoppingBag, group: 'Orders & Home Care', desc: 'Incoming orders awaiting approval. Accept, reject, or move orders to frame preparation.' },
    { id: 'direct_purchases', label: 'Direct Frame Purchases', icon: ShoppingBag, group: 'Orders & Home Care', desc: 'Option A direct spectacle purchases placed without requiring an eye test.' },
    { id: 'orders', label: 'All Store Orders', icon: Truck, group: 'Orders & Home Care', desc: 'Manage all customer orders, frame preparation, dispatch, and delivery tracking.' },
    { id: 'home_eye_tests', label: 'Home Eye Test Appointments', icon: Calendar, group: 'Orders & Home Care', desc: 'Doorstep eye test appointments awaiting optometrist assignment, approval, and exam completion.' },
    { id: 'home_trials', label: 'Home Frame Trial Requests', icon: Glasses, group: 'Orders & Home Care', desc: 'Review doorstep frame trial bookings, assign optometrists, and dispatch trials.' },
    { id: 'vision_tests', label: 'Optometry Assignments', icon: Stethoscope, group: 'Optometry & Clinical', desc: 'Manage in-shop optometrists, assign Service A & B visits, review & approve exams, and record clinical findings.' },
    { id: 'completed_services', label: 'Completed Services', icon: CheckCircle2, group: 'Orders & Home Care', desc: 'Archive of delivered orders, completed home eye examinations, and finished frame trials.' },
    { id: 'receipts', label: 'Receipts & Billing', icon: FileText, group: 'Orders & Home Care', desc: 'Track online payments, cash collections, and appointment receipts.' },
    { id: 'inventory', label: 'Frame Inventory', icon: Glasses, group: 'Catalog & Customers', desc: 'Browse, search, edit, and manage stock for all spectacle frames.' },
    { id: 'add_frame', label: 'Add New Frame', icon: PlusCircle, group: 'Catalog & Customers', desc: 'Add an individual optical frame with boxing dimensions and photos.' },
    { id: 'bulk_upload', label: 'Bulk CSV Upload', icon: UploadCloud, group: 'Catalog & Customers', desc: 'Import multiple spectacle frames at once using a CSV spreadsheet.' },
    { id: 'preferences', label: 'Customer Preferences', icon: TrendingUp, group: 'Catalog & Customers', desc: 'Inspect customer eyewear questionnaire preferences and prescription uploads.' },
    { id: 'customers', label: 'Customer Directory', icon: Users, group: 'Catalog & Customers', desc: 'View registered customers, contact numbers, and residential addresses.' },
    { id: 'profile', label: 'Shop Profile', icon: Store, group: 'Store & Account', desc: 'Update your optical store name, address, and branch details.' },
    { id: 'settings', label: 'Owner Settings', icon: Settings, group: 'Store & Account', desc: 'Manage owner profile details and account password security.' }
  ];

  const activeMenuItem = menuItems.find((m) => m.id === activeTab) || menuItems[0];
  const menuGroups = Array.from(new Set(menuItems.map((m) => m.group)));

  return (
    <div className="er-shop-shell">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`er-shop-backdrop ${mobileSidebarOpen ? 'open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
      />

      {/* SIDEBAR NAVIGATION */}
      <aside className={`er-shop-sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        {/* Brand Header */}
        <div style={{
          padding: '1.25rem 1.25rem',
          borderBottom: '1px solid rgba(191, 219, 254, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Glasses size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em', color: '#ffffff' }}>
                EyeReach
              </div>
              <div style={{ fontSize: '0.70rem', color: '#bfdbfe', fontWeight: 600, textTransform: 'uppercase' }}>
                Optical Store Portal
              </div>
            </div>
          </div>

          <button
            type="button"
            className="er-shop-hamburger"
            style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', color: '#ffffff', width: '32px', height: '32px' }}
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Current Store Badge */}
        <div style={{
          padding: '0.8rem 1rem',
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          margin: '0.75rem',
          borderRadius: '12px',
          border: '1px solid rgba(191, 219, 254, 0.2)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', color: '#bfdbfe', textTransform: 'uppercase', fontWeight: 700 }}>
              {isOptometrist ? 'Optometrist Console' : 'Active Optical Store'}
            </span>
            <span style={{ fontSize: '0.68rem', backgroundColor: '#2563eb', color: '#ffffff', padding: '1px 6px', borderRadius: '999px', fontWeight: 700 }}>
              #{stats?.shop_id || shopUser?.id || shopUser?.shop_id || '—'}
            </span>
          </div>
          <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#ffffff', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isOptometrist ? (shopUser?.name || 'Licensed Optometrist') : (stats?.shop_name || shopUser?.shop_name || 'VisionCraft Optics')}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#93c5fd', marginTop: '2px', fontWeight: 600 }}>
            {isOptometrist ? `Branch: ${shopUser?.shop?.shop_name || stats?.shop_name || 'Partner Optical Store'}` : `Plan: ${shopUser?.subscription_plan || 'Pro Store'}`}
          </div>
        </div>

        {/* Grouped Nav Items List */}
        <nav style={{ flex: 1, padding: '0.25rem 0.75rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
          {menuGroups.map((grp) => (
            <div key={grp}>
              <div style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#93c5fd',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '0 0.75rem 0.35rem'
              }}>
                {grp}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {menuItems.filter((m) => m.group === grp).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        width: '100%',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '10px',
                        border: 'none',
                        background: isActive ? '#2563eb' : 'transparent',
                        color: isActive ? '#ffffff' : '#dbeafe',
                        fontWeight: isActive ? 700 : 500,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.15s ease, color 0.15s ease'
                      }}
                      onMouseOver={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                      }}
                      onMouseOut={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Actions: Logout */}
        <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(191, 219, 254, 0.16)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button
            onClick={onLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '0.65rem',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#fecaca',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main style={{
        flex: 1,
        minWidth: 0,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        overflowX: 'hidden'
      }}>
        
        {/* Top Navbar */}
        <header style={{
          minHeight: '64px',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1.5rem',
          gap: '12px',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <button
              type="button"
              className="er-shop-hamburger"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#0f2a56', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeMenuItem?.label}
              </h1>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                {stats?.shop_name || shopUser?.shop_name || 'VisionCraft Opticians'} (Shop #{stats?.shop_id || shopUser?.id || shopUser?.shop_id || '—'})
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: '#0f2a56',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.90rem'
              }}>
                {((isOptometrist ? shopUser?.name : shopUser?.owner_name) || 'S')[0]}
              </div>
              <div className="er-hide-mobile" style={{ fontSize: '0.84rem' }}>
                <div style={{ fontWeight: 700, color: '#0f2a56' }}>{(isOptometrist ? shopUser?.name : shopUser?.owner_name) || 'Rajesh Sharma'}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{isOptometrist ? 'Optometrist' : 'Store Owner'}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Tab Content Body */}
        <div style={{ padding: '1.5rem', flex: 1 }}>
          {/* Page Purpose Header Banner */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderLeft: '4px solid #2563eb',
            borderRadius: '12px',
            padding: '0.85rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <div style={{ fontSize: '0.86rem', color: '#334155', fontWeight: 500 }}>
              <strong style={{ color: '#0f2a56', marginRight: '6px' }}>{activeMenuItem?.label}:</strong>
              {activeMenuItem?.desc}
            </div>
          </div>

          {authError && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #f87171',
              borderRadius: '8px',
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#991b1b'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AlertTriangle size={20} color="#dc2626" />
                <div>
                  <strong>Optical Shop Context Error: </strong>
                  <span>{authError}</span>
                </div>
              </div>
              <button
                onClick={onLogout}
                style={{
                  padding: '6px 14px',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                Sign In Again
              </button>
            </div>
          )}

          {/* TAB 1: MODULE 2 - DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div>
              {!loadingStats && (stats?.total_products || 0) === 0 && (
                <div style={{
                  marginBottom: '1.25rem',
                  padding: '1rem 1.25rem',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f2a56' }}>
                      Store Catalog Empty — Add Frames to Receive Customer Orders
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#1e3a8a', marginTop: '2px' }}>
                      Customers can only browse, try on, and purchase frames listed in your store inventory. Add your first frame or import an Excel/CSV sheet to activate sales &amp; revenue tracking.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setActiveTab('add_frame')}
                      style={{ padding: '0.5rem 0.9rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.80rem', cursor: 'pointer' }}
                    >
                      + Add Frame
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bulk_upload')}
                      style={{ padding: '0.5rem 0.9rem', background: '#ffffff', color: '#0f2a56', border: '1px solid #bfdbfe', borderRadius: '8px', fontWeight: 700, fontSize: '0.80rem', cursor: 'pointer' }}
                    >
                      Bulk Upload CSV
                    </button>
                  </div>
                </div>
              )}

              {/* KPI Cards Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
                marginBottom: '2rem'
              }}>
                <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Total Products</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
                    {stats?.total_products || 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#0f2a56', fontWeight: 600 }}>
                    {stats?.total_frames || 0} frames in stock • {stats?.out_of_stock_products || 0} out of stock
                  </div>
                </div>

                <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Store Orders</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0284c7', margin: '4px 0' }}>
                    {stats?.total_orders || 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>
                    Pending Confirm: {stats?.pending_orders_count || 0} • Active/Fulfilled: {stats?.fulfilled_orders_count || 0}
                  </div>
                </div>

                <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Total Sales Revenue</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f2a56', margin: '4px 0' }}>
                    ₹{(stats?.sales_overview?.total_revenue || 0).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#15803d', fontWeight: 700 }}>
                    Collected: ₹{(stats?.sales_overview?.collected_revenue || 0).toLocaleString()} • Pending: ₹{(stats?.sales_overview?.pending_revenue || 0).toLocaleString()}
                  </div>
                </div>

                <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Sales Rate &amp; Profit</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#059669', margin: '4px 0' }}>
                    ₹{(stats?.sales_overview?.estimated_profit || 0).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#047857', fontWeight: 700 }}>
                    Sales Rate: {stats?.sales_overview?.sales_rate_pct ?? 0}% • Margin: {stats?.sales_overview?.profit_margin_pct ?? 0}% ({stats?.sales_overview?.units_sold || 0} sold)
                  </div>
                </div>

                <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Home Visits &amp; Frame Trials</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#2563eb', margin: '4px 0' }}>
                    {stats?.home_visits_count ?? stats?.active_appointments_count ?? homeAppointments.length}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#1e3a8a', fontWeight: 600 }}>
                    Frame Trials: {stats?.frame_trials_count ?? homeTrials.length} ({stats?.completed_trials_count ?? 0} done) • Test Rev: ₹{(stats?.sales_overview?.home_test_revenue || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Actionable Incoming Orders & Appointments Inbox */}
              {(() => {
                const pendingOrdList = orders.filter((o) => ['Order Placed', 'Placed', 'Pending', 'Waiting for Store Approval'].includes(o.status));
                const pendingApptList = visionTests.filter((v) => ['Pending', 'Requested', 'Pending Store Review', 'Pending Shop Confirmation', 'Shop Accepted'].includes(v.visit_status || v.status));
                return (pendingOrdList.length > 0 || pendingApptList.length > 0) ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
                    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #bfdbfe', padding: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f2a56' }}>
                          New Customer Orders Awaiting Approval ({pendingOrdList.length})
                        </h3>
                        <button type="button" onClick={() => setActiveTab('new_orders')} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', borderRadius: '6px', padding: '4px 10px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                          Open New Orders →
                        </button>
                      </div>
                      {pendingOrdList.length === 0 ? (
                        <div style={{ fontSize: '0.80rem', color: '#64748b' }}>No pending orders right now.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {pendingOrdList.slice(0, 4).map((o) => (
                            <div key={`ov-ord-${o.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', background: '#f8fafc', borderRadius: '8px', gap: '8px', flexWrap: 'wrap' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>
                                  #{o.product_id} {o.product_name}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                                  Customer #{o.customer_id || '—'} ({o.customer_name}) • {o.order_number}
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <button type="button" onClick={() => handleUpdateOrderStatus(o.id, 'Order Accepted')} style={{ padding: '4px 9px', background: '#0f2a56', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                  ✓ Accept
                                </button>
                                <button type="button" onClick={() => setOrderRejectionModal(o)} style={{ padding: '4px 8px', background: '#fff', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #bae6fd', padding: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f2a56' }}>
                          Home Eye-Test &amp; Trial Bookings ({pendingApptList.length})
                        </h3>
                        <button type="button" onClick={() => setActiveTab('home_eye_tests')} style={{ background: '#f0f9ff', border: '1px solid #bae6fd', color: '#0369a1', borderRadius: '6px', padding: '4px 10px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                          Manage Bookings →
                        </button>
                      </div>
                      {pendingApptList.length === 0 ? (
                        <div style={{ fontSize: '0.80rem', color: '#64748b' }}>No pending doorstep bookings right now.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {pendingApptList.slice(0, 4).map((v) => (
                            <div key={`ov-vt-${v.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', background: '#f8fafc', borderRadius: '8px', gap: '8px', flexWrap: 'wrap' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>
                                  #{v.appointment_id} • {v.service_type === 'frame_trial' ? 'Frame Trial' : v.service_type === 'both' ? 'Eye Test + Frame Trial' : 'Home Eye Test'}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                                  Customer #{v.customer_id || '—'} ({v.customer_name}) • {v.appointment_date} {v.appointment_time}
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                {['Pending', 'Requested', 'Pending Store Review', 'Pending Shop Confirmation'].includes(v.visit_status || v.status) && (
                                  <button type="button" onClick={() => handleUpdateVisionTestStatus(v.id, 'Shop Accepted')} style={{ padding: '4px 9px', background: '#0f2a56', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                    ✓ Accept
                                  </button>
                                )}
                                <button type="button" onClick={() => { setAssignDoctorModal(v); setSelectedDoctorIdToAssign(doctors[0]?.id ? String(doctors[0].id) : ''); }} style={{ padding: '4px 9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                  Assign Optometrist
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Middle Section: Recent Orders & Product Categories */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                {/* Recent Orders Card */}
                <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Recent Customer Orders</h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      style={{ background: 'none', border: 'none', color: '#0f2a56', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                    >
                      View All →
                    </button>
                  </div>

                  {(!stats?.recent_orders || stats.recent_orders.length === 0) ? (
                    <div style={{ color: '#64748b', fontSize: '0.88rem', padding: '1rem 0' }}>No customer orders placed yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {stats.recent_orders.map((o) => (
                        <div key={o.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f8fafc', borderRadius: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>{o.product_name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>By {o.customer_name} • {o.order_number}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 800, fontSize: '0.90rem', color: '#0f172a' }}>₹{o.total_amount}</div>
                            <span style={{
                              fontSize: '0.70rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: o.status === 'Completed' ? '#dcfce7' : '#e0f2fe',
                              color: o.status === 'Completed' ? '#15803d' : '#0369a1'
                            }}>
                              {o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Categories Breakdown */}
                <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
                  <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                    Frame Shapes Distribution
                  </h3>
                  {stats?.product_categories && Object.keys(stats.product_categories).length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {Object.entries(stats.product_categories).map(([cat, count]) => {
                        const total = stats.total_products || 1;
                        const pct = Math.round((count / total) * 100);
                        return (
                          <div key={cat}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                              <strong style={{ color: '#0f172a' }}>{cat}</strong>
                              <span style={{ color: '#64748b' }}>{count} items ({pct}%)</span>
                            </div>
                            <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: '#0f2a56', borderRadius: '4px' }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ color: '#64748b', fontSize: '0.88rem' }}>No inventory categories available.</div>
                  )}
                </div>
              </div>

              {/* Quick Action Shortcuts Banner */}
              <div style={{
                background: 'linear-gradient(135deg, #0f2a56, #1e3a8a)',
                borderRadius: '12px',
                padding: '1.5rem 2rem',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Expand Your Store Inventory</h4>
                  <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.85rem', color: '#dbeafe' }}>
                    Upload individual frames, bulk import via Excel spreadsheet, or synthesize new eyewear models using AI.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => setActiveTab('add_frame')}
                    style={{ padding: '0.65rem 1rem', background: '#ffffff', color: '#0f2a56', border: 'none', borderRadius: '8px', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}
                  >
                    + Add New Frame
                  </button>
                  <button
                    onClick={() => setActiveTab('ai_generator')}
                    style={{ padding: '0.65rem 1rem', background: 'rgba(255,255,255,0.2)', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}
                  >
                    ✨ AI Generator
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CUSTOMER FRAME PREFERENCES (DEMAND ANALYTICS & PRIVACY-PROTECTED LIKES) */}
          {activeTab === 'preferences' && (
            <div>
              {/* Customer Privacy Protection Notice */}
              <div style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '16px',
                padding: '1.25rem 1.5rem',
                marginBottom: '1.75rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
                boxShadow: '0 4px 14px rgba(13, 148, 136, 0.05)'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <ShieldCheck size={24} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1e3a8a' }}>
                      Customer Privacy Protection Protocol Active
                    </span>
                    <span style={{
                      backgroundColor: '#dbeafe',
                      color: '#1e3a8a',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}>
                      Aggregate Statistics Only
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#475569', lineHeight: 1.45 }}>
                    This section displays aggregated customer demand data derived from real customer selections saved in "EyeReach Collection". Zero private customer identifiers (such as customer names, phone numbers, or private home addresses) are exposed to shopkeepers without customer consent.
                  </p>
                </div>
              </div>

              {loadingPreferences ? (
                <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
                  Loading customer frame preferences and aggregate demand data...
                </div>
              ) : (
                <>
                  {/* Top Aggregate KPI Metrics */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '1rem',
                    marginBottom: '2rem'
                  }}>
                    <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Total Frame Views</span>
                        <Eye size={18} color="#0284c7" />
                      </div>
                      <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0284c7', margin: '4px 0' }}>
                        {preferencesData?.total_views || 0}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Catalogue & 3D Try-On views</div>
                    </div>

                    <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Total Frame Selections</span>
                        <Glasses size={18} color="#059669" />
                      </div>
                      <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#059669', margin: '4px 0' }}>
                        {preferencesData?.total_selections || 0}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Collection picks & home trials</div>
                    </div>

                    <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Top Trending Shape</span>
                        <Glasses size={18} color="#2563eb" />
                      </div>
                      <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#2563eb', margin: '4px 0' }}>
                        {preferencesData?.popular_shapes?.[0]?.shape || 'Round'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#1e3a8a', fontWeight: 600 }}>
                        {preferencesData?.popular_shapes?.[0]?.likes || 0} customer preferences
                      </div>
                    </div>

                    <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.80rem', fontWeight: 600, color: '#64748b' }}>Top Trending Colour</span>
                        <Sparkles size={18} color="#f59e0b" />
                      </div>
                      <div style={{ fontSize: '1.9rem', fontWeight: 900, color: '#b45309', margin: '4px 0' }}>
                        {preferencesData?.popular_colors?.[0]?.color || 'Black'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: 600 }}>
                        {preferencesData?.popular_colors?.[0]?.likes || 0} customer preferences
                      </div>
                    </div>
                  </div>

                  {/* Combination of Popular Shapes and Colours */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                          Combination of Popular Shapes & Colours
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Combined customer demand rankings showing preferred shape + colour pairs.
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#f1f5f9',
                        color: '#475569',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        Real Database Statistics
                      </span>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '1rem'
                    }}>
                      {(preferencesData?.top_combinations || []).map((combo, idx) => {
                        const colors = ['#2563eb', '#0284c7', '#d97706', '#7c3aed', '#dc2626'];
                        const colorHex = colors[idx % colors.length];
                        return (
                          <div
                            key={idx}
                            style={{
                              padding: '1.15rem',
                              borderRadius: '14px',
                              border: '1px solid #e2e8f0',
                              backgroundColor: '#f8fafc',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                              <span style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                backgroundColor: colorHex,
                                color: '#ffffff',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyCenter: 'center'
                              }}>
                                #{idx + 1}
                              </span>
                              <span style={{
                                backgroundColor: '#eff6ff',
                                color: '#1e3a8a',
                                border: '1px solid #dbeafe',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '0.74rem',
                                fontWeight: 800
                              }}>
                                {combo.likes} saves
                              </span>
                            </div>

                            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a', marginBottom: '4px' }}>
                              {combo.label}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '10px' }}>
                              {combo.shape} shape in {combo.color} frame
                            </div>

                            <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${combo.percentage}%`,
                                height: '100%',
                                backgroundColor: colorHex,
                                borderRadius: '999px'
                              }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '0.72rem', color: '#64748b' }}>
                              <span>Demand share</span>
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{combo.percentage}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* TABLE 1: MOST VIEWED FRAMES (Requirement 7) */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0284c7', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Eye size={20} />
                          <span>Most Viewed Frames</span>
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Individual catalogue items receiving the highest customer view counts and 3D Virtual Try-On impressions.
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#eff6ff',
                        color: '#1d4ed8',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        Exact Database Views
                      </span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            <th style={{ padding: '0.75rem 1rem' }}>Frame Model</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Shape</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Colour</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Price</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Total Views</th>
                            <th style={{ padding: '0.75rem 1rem' }}>View Share</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(preferencesData?.most_viewed_frames || []).map((model, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.15s' }}>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {model.front_image && (
                                    <img
                                      src={model.front_image}
                                      alt={model.name}
                                      style={{ width: '44px', height: '30px', objectFit: 'contain', backgroundColor: '#f8fafc', borderRadius: '6px' }}
                                      onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                                    />
                                  )}
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{model.name}</div>
                                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{model.brand}</div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <span style={{
                                  backgroundColor: '#e0f2fe',
                                  color: '#0369a1',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700
                                }}>
                                  {model.shape}
                                </span>
                              </td>
                              <td style={{ padding: '0.85rem 1rem', color: '#475569', fontWeight: 600 }}>
                                {model.color}
                              </td>
                              <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#0f172a' }}>
                                ₹{model.price}
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <span style={{
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe',
                                  padding: '3px 10px',
                                  borderRadius: '999px',
                                  fontWeight: 800,
                                  fontSize: '0.82rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}>
                                  <Eye size={13} color="#2563eb" />
                                  {model.view_count || 0} views
                                </span>
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ width: '60px', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${model.view_share || 0}%`, height: '100%', backgroundColor: '#2563eb' }} />
                                  </div>
                                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1d4ed8' }}>{model.view_share || 0}%</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* TABLE 2: MOST SELECTED FRAMES (Requirement 7) */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#059669', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Glasses size={20} />
                          <span>Most Selected Frames</span>
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Frames explicitly selected by customers in their EyeReach Collection and booked for doorstep home visit trials.
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#dcfce7',
                        color: '#15803d',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        Exact Database Selections
                      </span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            <th style={{ padding: '0.75rem 1rem' }}>Frame Model</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Shape</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Colour</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Price</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Total Selections</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Selection Share</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(preferencesData?.most_selected_frames || []).map((model, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.15s' }}>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {model.front_image && (
                                    <img
                                      src={model.front_image}
                                      alt={model.name}
                                      style={{ width: '44px', height: '30px', objectFit: 'contain', backgroundColor: '#f8fafc', borderRadius: '6px' }}
                                      onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                                    />
                                  )}
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{model.name}</div>
                                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{model.brand}</div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <span style={{
                                  backgroundColor: '#dcfce7',
                                  color: '#15803d',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700
                                }}>
                                  {model.shape}
                                </span>
                              </td>
                              <td style={{ padding: '0.85rem 1rem', color: '#475569', fontWeight: 600 }}>
                                {model.color}
                              </td>
                              <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#0f172a' }}>
                                ₹{model.price}
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <span style={{
                                  backgroundColor: '#dcfce7',
                                  color: '#15803d',
                                  border: '1px solid #bbf7d0',
                                  padding: '3px 10px',
                                  borderRadius: '999px',
                                  fontWeight: 800,
                                  fontSize: '0.82rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}>
                                  <Glasses size={13} color="#059669" />
                                  {model.selection_count || 0} selections
                                </span>
                              </td>
                              <td style={{ padding: '0.85rem 1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ width: '60px', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${model.selection_share || 0}%`, height: '100%', backgroundColor: '#059669' }} />
                                  </div>
                                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#059669' }}>{model.selection_share || 0}%</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Popular Frame Shapes & Colours Breakdown (Two Columns) */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                    gap: '1.5rem',
                    marginBottom: '2rem'
                  }}>
                    {/* Shapes Breakdown */}
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      padding: '1.5rem',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                    }}>
                      <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        Popular Frame Shapes
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {(preferencesData?.popular_shapes || []).map((s, idx) => (
                          <div key={idx}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                              <span style={{ fontWeight: 700, color: '#1e293b' }}>{s.shape}</span>
                              <span style={{ color: '#64748b' }}>
                                <strong>{s.likes} likes</strong> ({s.percentage}%)
                              </span>
                            </div>
                            <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${s.percentage}%`,
                                height: '100%',
                                backgroundColor: idx === 0 ? '#2563eb' : '#0284c7',
                                borderRadius: '999px'
                              }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Colours Breakdown */}
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      padding: '1.5rem',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                    }}>
                      <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        Popular Frame Colours
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {(preferencesData?.popular_colors || []).map((c, idx) => (
                          <div key={idx}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                              <span style={{ fontWeight: 700, color: '#1e293b' }}>{c.color}</span>
                              <span style={{ color: '#64748b' }}>
                                <strong>{c.likes} likes</strong> ({c.percentage}%)
                              </span>
                            </div>
                            <div style={{ width: '100%', height: '8px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${c.percentage}%`,
                                height: '100%',
                                backgroundColor: idx === 0 ? '#1e3a8a' : '#f59e0b',
                                borderRadius: '999px'
                              }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Smart Inventory Recommendation Callout */}
                  {preferencesData?.smart_recommendation && (
                    <div style={{
                      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                      color: '#ffffff',
                      borderRadius: '16px',
                      padding: '1.5rem 1.75rem',
                      marginBottom: '2rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, #0f2a56 0%, #2563eb 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Sparkles size={22} color="#ffffff" />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#bfdbfe', fontWeight: 800 }}>
                            AI Smart Restock Insight
                          </div>
                          <div style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: '2px', maxWidth: '650px' }}>
                            {preferencesData.smart_recommendation}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('inventory')}
                        style={{
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          padding: '0.65rem 1.25rem',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer'
                        }}
                      >
                        Check Inventory Levels →
                      </button>
                    </div>
                  )}

                  {/* Home Visit Appointments with Selected Frames */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                          Home Visit Appointments • Requested Frame Trials
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Doorstep eye examination bookings with frames selected by customers for home trial.
                        </p>
                      </div>
                      <span style={{
                        backgroundColor: '#dbeafe',
                        color: '#1e3a8a',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        {homeAppointments.length} Active Home Bookings
                      </span>
                    </div>

                    {homeAppointments.length === 0 ? (
                      <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
                        No home testing appointments scheduled yet.
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                              <th style={{ padding: '0.75rem 1rem' }}>Appointment ID</th>
                              <th style={{ padding: '0.75rem 1rem' }}>Date & Time</th>
                              <th style={{ padding: '0.75rem 1rem' }}>Selected Frames for Doorstep Trial</th>
                              <th style={{ padding: '0.75rem 1rem' }}>Assigned In-Shop Optometrist</th>
                              <th style={{ padding: '0.75rem 1rem' }}>Purpose</th>
                              <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {homeAppointments.map((appt) => (
                              <tr key={appt.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                                <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0284c7' }}>
                                  #{appt.id}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                                  <div>{appt.appointment_date}</div>
                                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{appt.appointment_time}</div>
                                </td>
                                <td style={{ padding: '0.85rem 1rem' }}>
                                  {(appt.selected_frames && appt.selected_frames.length > 0) ? (
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                      {appt.selected_frames.map((f, fIdx) => (
                                        <div key={fIdx} style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          backgroundColor: '#eff6ff',
                                          border: '1px solid #dbeafe',
                                          padding: '2px 8px',
                                          borderRadius: '8px',
                                          fontSize: '0.76rem',
                                          fontWeight: 600,
                                          color: '#1e3a8a'
                                        }}>
                                          {f.front_image && (
                                            <img src={f.front_image} alt={f.name} style={{ width: '24px', height: '16px', objectFit: 'contain' }} />
                                          )}
                                          <span>{f.name} ({f.shape})</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                                      Standard optician kit
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: '0.85rem 1rem' }}>
                                  <select
                                    value={appt.doctor_id || ''}
                                    onChange={(e) => handleAssignDoctor(appt.id, e.target.value)}
                                    style={{
                                      padding: '0.4rem 0.6rem',
                                      borderRadius: '6px',
                                      border: '1px solid #cbd5e1',
                                      fontSize: '0.80rem',
                                      backgroundColor: appt.doctor_id ? '#f0fdf4' : '#ffffff',
                                      color: appt.doctor_id ? '#166534' : '#475569',
                                      fontWeight: 600,
                                      outline: 'none',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <option value="">Unassigned</option>
                                    {doctors.map((d) => (
                                      <option key={d.id} value={d.id}>
                                        {d.name} ({d.qualification || 'Optometrist'})
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td style={{ padding: '0.85rem 1rem', color: '#475569', fontSize: '0.82rem' }}>
                                  {appt.purpose}
                                </td>
                                <td style={{ padding: '0.85rem 1rem' }}>
                                  <span style={{
                                    backgroundColor: appt.status === 'Confirmed' ? '#dcfce7' : appt.status === 'Rejected' ? '#fee2e2' : '#fef9c3',
                                    color: appt.status === 'Confirmed' ? '#15803d' : appt.status === 'Rejected' ? '#b91c1c' : '#854d0e',
                                    padding: '2px 8px',
                                    borderRadius: '999px',
                                    fontWeight: 700,
                                    fontSize: '0.75rem'
                                  }}>
                                    {appt.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: MODULE 3 - FRAME INVENTORY MANAGEMENT (CRUD) */}
          {activeTab === 'inventory' && (
            <div>
              {/* Filter & Search Bar */}
              <div style={{
                background: '#ffffff',
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
                  <Search size={18} color="#64748b" />
                  <input
                    type="text"
                    placeholder="Search by brand, name, product ID or color..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') fetchProducts(); }}
                    style={{
                      border: 'none',
                      outline: 'none',
                      fontSize: '0.90rem',
                      width: '100%',
                      background: 'transparent'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    value={shapeFilter}
                    onChange={(e) => setShapeFilter(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    <option value="All">All Shapes</option>
                    <option value="Round">Round</option>
                    <option value="Rectangle">Rectangle</option>
                    <option value="Square">Square</option>
                    <option value="Aviator">Aviator</option>
                    <option value="Cat-Eye">Cat-Eye</option>
                    <option value="Geometric">Geometric</option>
                    <option value="Oval">Oval</option>
                  </select>

                  <select
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    <option value="All">All Genders</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Unisex">Unisex</option>
                  </select>

                  <button
                    onClick={() => setActiveTab('bulk_upload')}
                    style={{
                      padding: '0.5rem 1rem',
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <UploadCloud size={16} />
                    <span>Bulk CSV Upload</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('add_frame')}
                    style={{
                      padding: '0.5rem 1rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>Add Frame</span>
                  </button>
                </div>
              </div>

              {/* Products Table */}
              <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                      <th style={{ padding: '0.85rem 1rem' }}>Product</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Code</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Shape</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Material</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Size (A-DBL-T)</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Price</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Stock</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                          No frames found in your inventory. Add your first product or upload in bulk!
                        </td>
                      </tr>
                    ) : (
                      products.map((p) => (
                        <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={p.front_image}
                              alt={p.name}
                              style={{ width: '48px', height: '32px', objectFit: 'contain', background: '#f8fafc', borderRadius: '4px', border: '1px solid #e2e8f0' }}
                              onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{p.name}</span>
                                {p.is_sample_demo && (
                                  <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: '4px', background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', fontWeight: 800 }}>DEMO</span>
                                )}
                                {p.is_active === false && (
                                  <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: '4px', background: '#f1f5f9', color: '#64748b', border: '1px solid #cbd5e1', fontWeight: 800 }}>DISABLED</span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.brand} • {p.color} • {p.category || p.gender_category}</div>
                            </div>
                          </td>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0284c7' }}>{p.product_id}</td>
                          <td style={{ padding: '0.85rem 1rem' }}>{p.shape}</td>
                          <td style={{ padding: '0.85rem 1rem' }}>{p.material}</td>
                          <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>
                            {p.size || `${p.lens_width_mm || 50}-${p.bridge_width_mm || 18}-${p.temple_length_mm || 140}`}
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ fontWeight: 800, color: '#0f172a' }}>₹{p.price}</div>
                            <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Cost: ₹{p.cost_price ?? Math.round((p.price || 0) * 0.58)}</div>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '10px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background: p.stock_quantity > 0 ? '#dcfce7' : '#fee2e2',
                              color: p.stock_quantity > 0 ? '#15803d' : '#b91c1c'
                            }}>
                              {p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : 'Out of stock'}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              onClick={() => handleToggleProductStatus(p)}
                              style={{
                                background: p.is_active === false ? '#dcfce7' : '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                borderRadius: '6px',
                                padding: '0.4rem 0.6rem',
                                color: p.is_active === false ? '#15803d' : '#475569',
                                cursor: 'pointer',
                                marginRight: '6px',
                                fontSize: '0.74rem',
                                fontWeight: 700
                              }}
                              title={p.is_active === false ? 'Enable product' : 'Disable unavailable product'}
                            >
                              {p.is_active === false ? 'Enable' : 'Disable'}
                            </button>
                            <button
                              onClick={() => handleOpenEditModal(p)}
                              style={{
                                background: '#e0f2fe',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '0.4rem 0.65rem',
                                color: '#0369a1',
                                cursor: 'pointer',
                                marginRight: '6px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.78rem',
                                fontWeight: 700
                              }}
                              title="Edit Frame"
                            >
                              <Edit size={14} />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              style={{
                                background: '#fee2e2',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '0.4rem 0.65rem',
                                color: '#b91c1c',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.78rem',
                                fontWeight: 700
                              }}
                              title="Delete Frame"
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: MODULE 4A & 5 - ADD NEW FRAME + AI DESCRIPTION */}
          {activeTab === 'add_frame' && (
            <div style={{ maxWidth: '820px', background: '#ffffff', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                Add New Spectacle Frame to Store Inventory
              </h2>
              <p style={{ margin: '0 0 1.5rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                Fill in the product details and physical dimensions. Use the AI Assistant to generate a compelling product description automatically.
              </p>

              {singleSubmitMsg && (
                <div style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  marginBottom: '1.25rem',
                  fontSize: '0.88rem',
                  background: singleSubmitMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                  color: singleSubmitMsg.type === 'success' ? '#15803d' : '#b91c1c'
                }}>
                  {singleSubmitMsg.text}
                </div>
              )}

              <form onSubmit={handleSingleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Product ID *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. FR009"
                      value={singleForm.product_id}
                      onChange={(e) => setSingleForm({ ...singleForm, product_id: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Brand Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ray-Ban, Vogue, Fastrack"
                      value={singleForm.brand}
                      onChange={(e) => setSingleForm({ ...singleForm, brand: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Frame Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Classic Wayfarer Noir"
                      value={singleForm.name}
                      onChange={(e) => setSingleForm({ ...singleForm, name: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Shape *</label>
                    <select
                      value={singleForm.shape}
                      onChange={(e) => setSingleForm({ ...singleForm, shape: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    >
                      <option value="Round">Round</option>
                      <option value="Rectangle">Rectangle</option>
                      <option value="Square">Square</option>
                      <option value="Aviator">Aviator</option>
                      <option value="Cat-Eye">Cat-Eye</option>
                      <option value="Geometric">Geometric</option>
                      <option value="Oval">Oval</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Material *</label>
                    <select
                      value={singleForm.material}
                      onChange={(e) => setSingleForm({ ...singleForm, material: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    >
                      <option value="Acetate">Acetate</option>
                      <option value="Titanium">Titanium</option>
                      <option value="Metal">Metal</option>
                      <option value="TR90">TR90 Polymer</option>
                      <option value="Wood">Wood</option>
                      <option value="Mixed">Mixed Metal/Acetate</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Colour *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tortoise, Gold, Matte Black"
                      value={singleForm.color}
                      onChange={(e) => setSingleForm({ ...singleForm, color: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Frame Type *</label>
                    <select
                      value={singleForm.frame_type}
                      onChange={(e) => setSingleForm({ ...singleForm, frame_type: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    >
                      <option value="Full Rim">Full Rim</option>
                      <option value="Semi-Rimless">Semi-Rimless</option>
                      <option value="Rimless">Rimless</option>
                    </select>
                  </div>
                </div>

                {/* Dimensions (Boxing system mm) */}
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                    Physical Dimensions (Boxing System Specifications in mm)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Lens Width (A)</label>
                      <input
                        type="number"
                        value={singleForm.lens_width_mm}
                        onChange={(e) => setSingleForm({ ...singleForm, lens_width_mm: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Bridge (DBL)</label>
                      <input
                        type="number"
                        value={singleForm.bridge_width_mm}
                        onChange={(e) => setSingleForm({ ...singleForm, bridge_width_mm: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Temple Length</label>
                      <input
                        type="number"
                        value={singleForm.temple_length_mm}
                        onChange={(e) => setSingleForm({ ...singleForm, temple_length_mm: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Selling Price (₹) *</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={singleForm.price}
                        onChange={(e) => setSingleForm({ ...singleForm, price: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Cost Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={singleForm.cost_price}
                        onChange={(e) => setSingleForm({ ...singleForm, cost_price: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Category</label>
                      <select
                        value={singleForm.category || 'Unisex'}
                        onChange={(e) => setSingleForm({ ...singleForm, category: e.target.value })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      >
                        <option value="Unisex">Unisex</option>
                        <option value="Men">Men</option>
                        <option value="Women">Women</option>
                        <option value="Kids">Kids</option>
                        <option value="Sunglasses">Sunglasses</option>
                        <option value="Computer Glasses">Computer Glasses</option>
                        <option value="Reading Glasses">Reading Glasses</option>
                        <option value="Premium Frames">Premium Frames</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#64748b' }}>Stock Qty</label>
                      <input
                        type="number"
                        value={singleForm.stock_quantity}
                        onChange={(e) => setSingleForm({ ...singleForm, stock_quantity: parseInt(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </div>
                  </div>
                </div>

                {/* MODULE 5: AI Description Generation Section */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Product Description</label>
                    <button
                      type="button"
                      onClick={handleGenerateDescription}
                      disabled={aiDescLoading}
                      style={{
                        background: '#e0f2fe',
                        border: '1px solid #bae6fd',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        color: '#0369a1',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Sparkles size={14} />
                      <span>{aiDescLoading ? 'AI Generating...' : 'AI Generate Description'}</span>
                    </button>
                  </div>
                  <textarea
                    rows="3"
                    placeholder="Enter description or click 'AI Generate Description' above..."
                    value={singleForm.description}
                    onChange={(e) => setSingleForm({ ...singleForm, description: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  ></textarea>
                </div>

                {/* Real Spectacle Photo Selection */}
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>Real Optical Spectacle Photos</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Select from high-definition transparent real spectacle photos or paste an image URL</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setGalleryTarget('add'); setShowGalleryPicker(true); }}
                      style={{
                        padding: '0.45rem 0.9rem',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Glasses size={14} />
                      <span>Choose from Real Frames Gallery</span>
                    </button>
                  </div>
                  {singleForm.front_image && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={singleForm.front_image}
                        alt="Selected frame preview"
                        style={{ width: '80px', height: '48px', objectFit: 'contain', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '4px' }}
                        onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                      />
                      <span style={{ fontSize: '0.78rem', color: '#475569', wordBreak: 'break-all' }}>
                        Selected: <code>{singleForm.front_image}</code>
                      </span>
                    </div>
                  )}
                </div>

                {/* Imagery Inputs */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Front Image URL / Path *</label>
                    <input
                      type="text"
                      required
                      value={singleForm.front_image}
                      onChange={(e) => setSingleForm({ ...singleForm, front_image: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Side Image URL</label>
                    <input
                      type="text"
                      value={singleForm.side_image}
                      onChange={(e) => setSingleForm({ ...singleForm, side_image: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Angled 45° Image URL</label>
                    <input
                      type="text"
                      value={singleForm.angled_image}
                      onChange={(e) => setSingleForm({ ...singleForm, angled_image: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    padding: '0.85rem 1.75rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    cursor: 'pointer'
                  }}
                >
                  Save Frame to Shop Inventory
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: MODULE 4B - BULK UPLOAD (EXCEL/CSV) */}
          {activeTab === 'bulk_upload' && (
            <div style={{ maxWidth: '820px', background: '#ffffff', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                Bulk Frame Inventory Upload (CSV & Excel)
              </h2>
              <p style={{ margin: '0 0 1.25rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                Restore and populate your optical store inventory in seconds. Upload dozens or hundreds of spectacle frames simultaneously. Download the verified template below to ensure proper column alignment.
              </p>

              {/* Verified Template Columns Guide */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1rem 1.25rem',
                marginBottom: '1.5rem',
                fontSize: '0.80rem',
                color: '#334155'
              }}>
                <div style={{ fontWeight: 800, color: '#0f2a56', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <FileSpreadsheet size={16} />
                  <span>Verified CSV Template Structure (14 Standard Headers):</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {[
                    'Brand Name', 'Product Name', 'Frame Model', 'Description', 'Price',
                    'Material', 'Colour', 'Frame Shape', 'Frame Dimensions',
                    'Lens Width (mm)', 'Bridge Width (mm)', 'Temple Length (mm)',
                    'Stock Quantity', 'Product Image Reference'
                  ].map((col, idx) => (
                    <span key={idx} style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      padding: '2px 8px',
                      fontFamily: 'monospace',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#0f172a'
                    }}>
                      {col}
                    </span>
                  ))}
                </div>
                <div style={{ marginTop: '8px', fontSize: '0.74rem', color: '#64748b', lineHeight: 1.4 }}>
                  ✓ <strong>Pre-import validation:</strong> Checks format, positive pricing, and integer stock.<br />
                  ✓ <strong>Duplicate prevention:</strong> Duplicate models within the file or existing shop inventory are caught.<br />
                  ✓ <strong>Data safety:</strong> Imported frames are isolated to your store and existing records are preserved.
                </div>
              </div>

              {/* Download Template Buttons */}
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
                <a
                  href="/api/shop/template?format=csv"
                  download
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '0.65rem 1.25rem',
                    background: '#f0fdf4',
                    border: '1px solid #86efac',
                    borderRadius: '8px',
                    color: '#15803d',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  <Download size={16} color="#15803d" />
                  <span>Download Verified CSV Template</span>
                </a>

                <a
                  href="/api/shop/template?format=xlsx"
                  download
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '0.65rem 1.25rem',
                    background: '#f0f9ff',
                    border: '1px solid #7dd3fc',
                    borderRadius: '8px',
                    color: '#0369a1',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  <FileSpreadsheet size={16} color="#0284c7" />
                  <span>Download Excel (.xlsx) Template</span>
                </a>
              </div>

              {/* Upload Dropzone */}
              <form onSubmit={handleBulkUpload}>
                <div style={{
                  border: '2px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: '2.5rem',
                  textAlign: 'center',
                  background: '#f8fafc',
                  marginBottom: '1.5rem'
                }}>
                  <UploadCloud size={40} color="#0f2a56" style={{ marginBottom: '0.75rem' }} />
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Choose CSV or Excel (.xlsx) File
                  </div>
                  <div style={{ fontSize: '0.80rem', color: '#64748b', marginBottom: '1rem' }}>
                    Automatic validation, duplicate Product ID checking, and instant inventory insertion
                  </div>
                  <input
                    type="file"
                    accept=".csv, .xlsx"
                    onChange={(e) => setBulkFile(e.target.files[0])}
                    style={{ fontSize: '0.85rem' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleBulkPreview}
                    disabled={!bulkFile || bulkUploading}
                    style={{
                      padding: '0.85rem 1.4rem',
                      background: bulkFile ? '#eff6ff' : '#f1f5f9',
                      color: bulkFile ? '#1e3a8a' : '#94a3b8',
                      border: `1px solid ${bulkFile ? '#bfdbfe' : '#cbd5e1'}`,
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.92rem',
                      cursor: bulkFile ? 'pointer' : 'not-allowed'
                    }}
                  >
                    Validate &amp; Preview CSV
                  </button>
                  <button
                    type="submit"
                    disabled={!bulkFile || bulkUploading}
                    style={{
                      padding: '0.85rem 1.75rem',
                      background: bulkFile ? '#0f2a56' : '#94a3b8',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      cursor: bulkFile ? 'pointer' : 'not-allowed'
                    }}
                  >
                    {bulkUploading ? 'Validating and Importing...' : 'Upload & Process Inventory'}
                  </button>
                </div>
              </form>

              {bulkPreview && (
                <div style={{ marginTop: '1.25rem', padding: '1rem', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <div style={{ fontWeight: 800, color: '#0f2a56', marginBottom: '6px' }}>{bulkPreview.message}</div>
                  {bulkPreview.preview_rows && bulkPreview.preview_rows.length > 0 && (
                    <div style={{ overflowX: 'auto', marginTop: '8px', background: '#fff', borderRadius: '8px', border: '1px solid #dbeafe' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569' }}>
                            <th style={{ padding: '6px 10px' }}>Model ID</th>
                            <th style={{ padding: '6px 10px' }}>Product Name</th>
                            <th style={{ padding: '6px 10px' }}>Brand</th>
                            <th style={{ padding: '6px 10px' }}>Category</th>
                            <th style={{ padding: '6px 10px' }}>Price</th>
                            <th style={{ padding: '6px 10px' }}>Stock</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bulkPreview.preview_rows.slice(0, 10).map((pr, idx) => (
                            <tr key={idx} style={{ borderTop: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0284c7' }}>{pr.product_id}</td>
                              <td style={{ padding: '6px 10px', fontWeight: 700 }}>{pr.name}</td>
                              <td style={{ padding: '6px 10px' }}>{pr.brand}</td>
                              <td style={{ padding: '6px 10px' }}>{pr.category}</td>
                              <td style={{ padding: '6px 10px' }}>₹{pr.price}</td>
                              <td style={{ padding: '6px 10px' }}>{pr.stock_quantity}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {bulkPreview.errors && bulkPreview.errors.length > 0 && (
                    <ul style={{ margin: '8px 0 0 18px', color: '#b91c1c', fontSize: '0.78rem' }}>
                      {bulkPreview.errors.map((er, idx) => (
                        <li key={idx}>Row {er.row}: {er.error}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Validation / Success Report */}
              {bulkReport && (
                <div style={{
                  marginTop: '1.75rem',
                  padding: '1.25rem',
                  borderRadius: '10px',
                  background: bulkReport.imported_count > 0 ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${bulkReport.imported_count > 0 ? '#86efac' : '#fecaca'}`
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                    {bulkReport.imported_count > 0 ? (
                      <CheckCircle size={20} color="#16a34a" />
                    ) : (
                      <AlertTriangle size={20} color="#dc2626" />
                    )}
                    <strong style={{ color: bulkReport.imported_count > 0 ? '#15803d' : '#991b1b' }}>
                      {bulkReport.message}
                    </strong>
                  </div>

                  {bulkReport.imported_count > 0 && (
                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => setActiveTab('inventory')}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#0f2a56',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <Glasses size={16} />
                        <span>View Frames in Inventory ({bulkReport.imported_count} new)</span>
                      </button>
                    </div>
                  )}

                  {bulkReport.errors && bulkReport.errors.length > 0 && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#991b1b', marginBottom: '4px' }}>
                        Row Validation Errors ({bulkReport.errors.length}):
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#b91c1c', fontSize: '0.78rem' }}>
                        {bulkReport.errors.map((err, i) => (
                          <li key={i}>Row {err.row}: {err.error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MODULE 6 - AI TEXT-TO-IMAGE FRAME GENERATOR */}
          {activeTab === 'ai_generator' && (
            <div style={{ maxWidth: '860px', background: '#ffffff', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                <Wand2 size={24} color="#0f2a56" />
                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                  AI Text-to-Image Optical Frame Generator
                </h2>
              </div>
              <p style={{ margin: '0 0 1.5rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                Synthesize custom optical spectacle frames from natural language descriptions. Approve the design to create an instant catalog product.
              </p>

              <form onSubmit={handleGenerateFrame}>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                    Natural Language Prompt *
                  </label>
                  <textarea
                    rows="3"
                    required
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. Generate a rectangular spectacle frame, red colour, full rim, acetate material, modern design."
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.92rem', boxSizing: 'border-box' }}
                  ></textarea>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Shape</label>
                    <select value={aiShape} onChange={(e) => setAiShape(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      <option value="Rectangle">Rectangle</option>
                      <option value="Round">Round</option>
                      <option value="Square">Square</option>
                      <option value="Aviator">Aviator</option>
                      <option value="Cat-Eye">Cat-Eye</option>
                      <option value="Geometric">Geometric</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Colour</label>
                    <select value={aiColor} onChange={(e) => setAiColor(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      <option value="Black">Black</option>
                      <option value="Gold">Gold</option>
                      <option value="Silver">Silver</option>
                      <option value="Tortoise">Tortoise</option>
                      <option value="Blue">Blue</option>
                      <option value="Red">Red</option>
                      <option value="Clear">Clear Crystal</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Material</label>
                    <select value={aiMaterial} onChange={(e) => setAiMaterial(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      <option value="Acetate">Acetate</option>
                      <option value="Titanium">Titanium</option>
                      <option value="Metal">Alloy Wire</option>
                      <option value="TR90">TR90 Polymer</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Design Style</label>
                    <select value={aiStyle} onChange={(e) => setAiStyle(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      <option value="Modern">Modern Executive</option>
                      <option value="Vintage">Vintage Heritage</option>
                      <option value="Minimalist">Ultra Minimalist</option>
                      <option value="Avant-Garde">Avant-Garde</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={aiGenerating}
                  style={{
                    padding: '0.85rem 1.75rem',
                    background: 'linear-gradient(135deg, #0f2a56, #1e3a8a)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Sparkles size={18} />
                  <span>{aiGenerating ? 'Synthesizing Eyewear Model...' : 'Generate Spectacle Frame'}</span>
                </button>
              </form>

              {/* Generated Image Result Card */}
              {generatedResult && (
                <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', background: '#dcfce7', color: '#15803d' }}>
                        {generatedResult.engine}
                      </span>
                      <h4 style={{ margin: '0.35rem 0 0 0', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                        AI Generated Model: {generatedResult.specs?.color} {generatedResult.specs?.shape}
                      </h4>
                    </div>

                    <button
                      onClick={handleGenerateFrame}
                      style={{
                        padding: '0.45rem 0.85rem',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <RefreshCw size={14} />
                      Regenerate
                    </button>
                  </div>

                  <div style={{
                    background: '#ffffff',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    padding: '2rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '220px',
                    marginBottom: '1rem'
                  }}>
                    <img
                      src={generatedResult.image_url}
                      alt="AI Generated Spectacle Frame"
                      style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }}
                    />
                  </div>

                  {generatedResult.configuration_notice && (
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1rem' }}>
                      ℹ️ {generatedResult.configuration_notice}
                    </div>
                  )}

                  {approveMsg && (
                    <div style={{
                      padding: '0.65rem 1rem',
                      borderRadius: '6px',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                      background: approveMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                      color: approveMsg.type === 'success' ? '#15803d' : '#b91c1c'
                    }}>
                      {approveMsg.text}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={handleApproveSave}
                      style={{
                        padding: '0.75rem 1.5rem',
                        background: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        fontWeight: 800,
                        fontSize: '0.90rem',
                        cursor: 'pointer'
                      }}
                    >
                      ✓ Approve & Save to Store Inventory
                    </button>

                    <button
                      onClick={() => setGeneratedResult(null)}
                      style={{
                        padding: '0.75rem 1.25rem',
                        background: '#ffffff',
                        color: '#64748b',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '0.90rem',
                        cursor: 'pointer'
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: CUSTOMER ORDERS */}
          {['orders', 'new_orders', 'direct_purchases'].includes(activeTab) && (() => {
            const displayedOrders = orders.filter((o) => {
              if (activeTab === 'new_orders') {
                return ['Order Placed', 'Placed', 'Pending', 'Waiting for Store Approval'].includes(o.status);
              }
              if (activeTab === 'direct_purchases') {
                return Boolean(o.is_direct_purchase) || (!o.is_vision_test_required && !o.is_home_trial);
              }
              return true;
            });
            const sectionTitle =
              activeTab === 'new_orders'
                ? 'New Customer Orders (Awaiting Approval)'
                : activeTab === 'direct_purchases'
                  ? 'Direct Frame Purchases (No Eye Test)'
                  : 'Store Orders & Dispensing Workflow';
            return (
            <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShoppingBag size={22} color="#0f2a56" />
                    {sectionTitle}
                  </h2>
                  <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                    Orders placed with your optical dispensary. Every status transition synchronizes immediately with the Customer Portal timeline.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ padding: '0.4rem 0.85rem', background: '#f1f5f9', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    Showing: {displayedOrders.length} / {orders.length} Orders
                  </span>
                </div>
              </div>

              {displayedOrders.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                  No customer orders in this section yet. Orders placed by customers will appear automatically.
                </div>
              ) : (
                <div style={{ overflowX: 'auto', width: '100%' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Order ID &amp; Date</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Customer &amp; Delivery Address</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Optical Frame &amp; Specs</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Prescription</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Price &amp; Payment</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'left' }}>Status</th>
                        <th style={{ padding: '0.65rem 0.65rem', textAlign: 'right', minWidth: '185px' }}>Workflow Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedOrders.slice(0, visibleOrdersCount).map((o) => (
                        <tr key={o.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ fontWeight: 800, color: '#0284c7' }}>{o.order_number}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{o.created_at}</div>
                            <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                              {!o.is_vision_test_required && !o.is_home_trial && (
                                <span style={{ padding: '2px 6px', background: '#dcfce7', color: '#15803d', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                                  Direct Purchase
                                </span>
                              )}
                              {o.is_home_trial && (
                                <span style={{ padding: '2px 6px', background: '#e0f2fe', color: '#0369a1', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                                  Home Trial
                                </span>
                              )}
                              {o.is_vision_test_required && (
                                <span style={{ padding: '2px 6px', background: '#fef3c7', color: '#b45309', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                                  {o.vision_test_date ? `Vision Test: ${o.vision_test_date}` : 'Vision Test'}
                                </span>
                              )}
                              {o.glasses_purpose && (
                                <span style={{ padding: '2px 6px', background: '#f3e8ff', color: '#7e22ce', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                                  🎯 {o.glasses_purpose}
                                </span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '0.65rem 0.65rem' }}>
                            <div style={{ fontWeight: 800, color: '#0f172a' }}>
                              {o.customer_name} {o.customer_id ? <span style={{ fontSize: '0.70rem', color: '#0284c7', fontWeight: 700 }}>(ID #{o.customer_id})</span> : null}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{o.customer_phone}</div>
                            {o.customer_email && <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{o.customer_email}</div>}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: '#334155', marginTop: '4px' }}>
                              <MapPin size={13} color="#0f2a56" style={{ flexShrink: 0 }} />
                              <span style={{ fontWeight: 600 }}>{o.customer_address || 'Address on file'}</span>
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '56px', height: '38px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                <img
                                  src={o.product_image || '/frames/kaggle/0_mt6960_0.png'}
                                  alt={o.product_name}
                                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                                  onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                                />
                              </div>
                              <div>
                                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.84rem' }}>
                                  {o.brand ? `${o.brand} ` : ''}{o.product_name || o.frame_model}
                                </div>
                                <div style={{ fontSize: '0.70rem', color: '#0284c7', fontWeight: 700 }}>
                                  Product #{o.product_id || '—'} {o.frame_model ? `(${o.frame_model})` : ''}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                                  {o.color || 'Standard'} • {o.material || 'Acetate'}
                                </div>
                                <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                                  Size: {o.dimensions || '52-18-140 mm'}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <button
                              onClick={() => setViewOrderPrescription(o)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '6px',
                                background: o.has_prescription || o.prescription_url || o.prescription_text ? '#e0f2fe' : '#f0fdf4',
                                color: o.has_prescription || o.prescription_url || o.prescription_text ? '#0369a1' : '#15803d',
                                border: `1px solid ${o.has_prescription || o.prescription_url || o.prescription_text ? '#bae6fd' : '#bbf7d0'}`,
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title="Click to view all customer answers, eyewear requirements & prescription"
                            >
                              <FileText size={13} />
                              <span>{o.has_prescription || o.prescription_url || o.prescription_text ? 'View Requirements & Rx' : 'View Requirements'}</span>
                            </button>
                            {o.is_vision_test_required && (
                              <div style={{ fontSize: '0.70rem', color: '#b45309', fontWeight: 600, marginTop: '3px' }}>
                                Home Test: {o.vision_test_date || 'Requested'} {o.vision_test_time ? `(${o.vision_test_time})` : ''}
                              </div>
                            )}
                            {o.has_recent_prescription && (
                              <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                                Rx: {o.has_recent_prescription}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.92rem' }}>
                              ₹{o.total_amount || (o.price * (o.quantity || 1))}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              ₹{o.price || o.total_amount} × {o.quantity || 1}
                            </div>
                            <div style={{ marginTop: '4px' }}>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                background: o.payment_status === 'Paid (Online)' || o.payment_status === 'Paid' ? '#dcfce7' : '#fef3c7',
                                color: o.payment_status === 'Paid (Online)' || o.payment_status === 'Paid' ? '#15803d' : '#b45309'
                              }}>
                                {o.payment_status || 'Pending / COD'}
                              </span>
                            </div>
                            {o.payment_status !== 'Paid' && o.payment_status !== 'Paid (Online)' && (
                              <button
                                type="button"
                                onClick={() => handleOpenCashConfirm(o, 'order')}
                                style={{
                                  marginTop: '4px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  padding: '2px 7px',
                                  background: '#b45309',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '4px',
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                                title="Confirm physical cash received for this order"
                              >
                                <CheckCircle2 size={10} />
                                <span>Confirm Cash</span>
                              </button>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              background:
                                o.status === 'Delivered' || o.status === 'Completed' ? '#dcfce7' :
                                o.status === 'Dispatched' ? '#e0e7ff' :
                                o.status === 'Preparing Lenses' ? '#fef3c7' :
                                o.status === 'Rejected' ? '#fee2e2' : '#e0f2fe',
                              color:
                                o.status === 'Delivered' || o.status === 'Completed' ? '#15803d' :
                                o.status === 'Dispatched' ? '#4338ca' :
                                o.status === 'Preparing Lenses' ? '#b45309' :
                                o.status === 'Rejected' ? '#b91c1c' : '#0369a1'
                            }}>
                              {o.status}
                            </span>
                            {o.rejection_reason && (
                              <div style={{ fontSize: '0.72rem', color: '#b91c1c', marginTop: '4px', maxWidth: '160px' }}>
                                Reason: {o.rejection_reason}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                              {['Order Placed', 'Placed', 'Pending', 'Waiting for Store Approval'].includes(o.status) && (
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Order Accepted')}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#0f2a56',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    ✓ Accept Order
                                  </button>
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Preparing Frames')}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#2563eb',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Prepare Frames
                                  </button>
                                  <button
                                    onClick={() => setOrderRejectionModal(o)}
                                    style={{
                                      padding: '4px 8px',
                                      background: '#ffffff',
                                      color: '#b91c1c',
                                      border: '1px solid #fecaca',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}

                              {['Confirmed', 'Order Accepted'].includes(o.status) && (
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    onClick={() => handleUpdateOrderStatus(o.id, 'Preparing Frames')}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#0284c7',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Prepare Frames
                                  </button>
                                  <button
                                    onClick={() => setOrderRejectionModal(o)}
                                    style={{
                                      padding: '4px 8px',
                                      background: '#ffffff',
                                      color: '#b91c1c',
                                      border: '1px solid #fecaca',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}

                              {['Preparing Lenses', 'Preparing Frames'].includes(o.status) && (
                                <button
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Ready for Dispatch')}
                                  style={{
                                    padding: '4px 10px',
                                    background: '#7c3aed',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Ready for Dispatch
                                </button>
                              )}

                              {o.status === 'Ready for Dispatch' && (
                                <button
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Dispatched')}
                                  style={{
                                    padding: '4px 10px',
                                    background: '#4338ca',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                >
                                  <Truck size={12} />
                                  <span>Mark Dispatched</span>
                                </button>
                              )}

                              {o.status === 'Dispatched' && (
                                <button
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Out for Delivery')}
                                  style={{
                                    padding: '4px 10px',
                                    background: '#0369a1',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Out for Delivery
                                </button>
                              )}

                              {o.status === 'Out for Delivery' && (
                                <button
                                  onClick={() => handleUpdateOrderStatus(o.id, 'Delivered')}
                                  style={{
                                    padding: '4px 10px',
                                    background: '#15803d',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                >
                                  <Check size={12} />
                                  <span>Mark Delivered</span>
                                </button>
                              )}

                              <select
                                value={o.status}
                                onChange={(e) => {
                                  if (e.target.value === 'Rejected') {
                                    setOrderRejectionModal(o);
                                  } else {
                                    handleUpdateOrderStatus(o.id, e.target.value);
                                  }
                                }}
                                style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.74rem', background: '#f8fafc', color: '#0f172a', fontWeight: 600 }}
                              >
                                <option value="Order Placed">Order Placed</option>
                                <option value="Waiting for Store Approval">Waiting for Store Approval</option>
                                <option value="Order Accepted">Order Accepted</option>
                                <option value="Preparing Frames">Preparing Frames</option>
                                <option value="Ready for Dispatch">Ready for Dispatch</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Out for Delivery">Out for Delivery</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {displayedOrders.length > visibleOrdersCount && (
                    <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                      <button
                        type="button"
                        onClick={() => setVisibleOrdersCount((c) => c + 25)}
                        style={{ padding: '0.5rem 1.25rem', background: '#eff6ff', color: '#0f2a56', border: '1px solid #bfdbfe', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                      >
                        Show 25 More Orders ({displayedOrders.length - visibleOrdersCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })()}

          {/* TAB: HOME FRAME TRIALS (Service A) */}
          {activeTab === 'home_trials' && (
            <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Glasses size={22} color="#0f2a56" />
                    Home Frame Trial Visits (Service B)
                  </h2>
                  <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                    Customers select up to 10 optical frames to try at home. An optical shop representative delivers frames to the customer's residential address.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ padding: '0.4rem 0.85rem', background: '#f1f5f9', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    Total Trial Requests: {homeTrials.length}
                  </span>
                </div>
              </div>

              {loadingHomeTrials ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>Loading home trial requests...</div>
              ) : homeTrials.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                  No doorstep home frame trial requests yet. Customers selecting frames for home trial from the cart will appear here.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {homeTrials.slice(0, visibleTrialsCount).map((t) => (
                    <div
                      key={t.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '1.25rem',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0284c7' }}>
                              Visit #{t.appointment_id}
                            </span>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background:
                                t.visit_status === 'Completed' ? '#dcfce7' :
                                t.visit_status === 'Final Frame Selected' ? '#dbeafe' :
                                t.visit_status === 'In Progress' ? '#e0e7ff' :
                                t.visit_status === 'Rejected' ? '#fee2e2' : '#e0f2fe',
                              color:
                                t.visit_status === 'Completed' ? '#15803d' :
                                t.visit_status === 'Final Frame Selected' ? '#1e3a8a' :
                                t.visit_status === 'In Progress' ? '#4338ca' :
                                t.visit_status === 'Rejected' ? '#b91c1c' : '#0369a1'
                            }}>
                              {t.visit_status}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                            Requested on {t.created_at}
                          </div>
                        </div>

                        {/* Customer Info & Staff Optometrist */}
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                            {t.customer_name} {t.customer_id ? <span style={{ fontSize: '0.74rem', color: '#0284c7' }}>(Customer ID #{t.customer_id})</span> : null}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{t.customer_phone} • {t.customer_email}</div>
                          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: t.payment_status === 'Paid' ? '#15803d' : '#b45309', marginTop: '2px' }}>
                            Payment: {t.payment_status || 'Pending'} {t.consultation_fee ? `(₹${t.consultation_fee})` : ''}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', fontSize: '0.76rem', color: '#334155', marginTop: '2px' }}>
                            <MapPin size={13} color="#0f2a56" />
                            <span>{t.customer_address}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', fontSize: '0.76rem', color: '#0284c7', marginTop: '2px', fontWeight: 700 }}>
                            <Calendar size={13} />
                            <span>{t.appointment_date} at {t.appointment_time}</span>
                          </div>

                          {/* Optometrist Assignment */}
                          <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Optometrist:</span>
                            <select
                              value={t.doctor_id || ''}
                              onChange={(e) => handleAssignHomeTrialDoctor(t.id, e.target.value)}
                              style={{
                                padding: '0.25rem 0.5rem',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.74rem',
                                background: t.doctor_id ? '#f0fdf4' : '#ffffff',
                                color: t.doctor_id ? '#166534' : '#64748b',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              <option value="">-- Unassigned --</option>
                              {doctors.filter(d => d.is_active !== false).map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name} ({d.qualification || 'Optometrist'})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Selected Frames (Up to 10 frames) */}
                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                          <div style={{ fontSize: '0.80rem', fontWeight: 800, color: '#0f172a' }}>
                            Frames Selected for Home Trial ({t.selected_frames_count || t.selected_frames?.length || 0} / 10 Max):
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenCustomerPreferences(t)}
                            style={{
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              color: '#1e3a8a',
                              padding: '3px 10px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <Eye size={13} />
                            <span>View Full Customer Preferences (Wishlist, Cart & Trial)</span>
                          </button>
                        </div>
                        {(!t.selected_frames || t.selected_frames.length === 0) ? (
                          <div style={{ fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
                            General frame fitting requested (representative will bring curated shop selection).
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '10px' }}>
                            {t.selected_frames.map((f, idx) => (
                              <div
                                key={f.id || idx}
                                style={{
                                  border: t.final_selected_frame_id && String(f.id || f.product_id) === String(t.final_selected_frame_id) ? '2px solid #0f2a56' : '1px solid #e2e8f0',
                                  borderRadius: '8px',
                                  padding: '8px',
                                  background: t.final_selected_frame_id && String(f.id || f.product_id) === String(t.final_selected_frame_id) ? '#f0fdf4' : '#fafafa',
                                  position: 'relative'
                                }}
                              >
                                {t.final_selected_frame_id && String(f.id || f.product_id) === String(t.final_selected_frame_id) && (
                                  <div style={{ position: 'absolute', top: '4px', right: '4px', background: '#0f2a56', color: '#ffffff', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 800, padding: '2px 5px' }}>
                                    ✓ Chosen
                                  </div>
                                )}
                                <div style={{ height: '55px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px' }}>
                                  <img
                                    src={f.front_image || f.image || '/frames/kaggle/0_mt6960_0.png'}
                                    alt={f.name}
                                    style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                                    onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                                  />
                                </div>
                                <div style={{ fontWeight: 700, fontSize: '0.78rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {f.brand ? `${f.brand} ` : ''}{f.name || f.model}
                                </div>
                                <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
                                  ₹{f.price} • {f.color || 'Classic'} • {f.material || 'Acetate'}
                                </div>
                                <div style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                                  Size: {f.dimensions || (f.lens_width_mm ? `${f.lens_width_mm}□${f.bridge_width_mm}-${f.temple_length_mm} mm` : '52-18-140 mm')}
                                </div>
                                <div style={{ marginTop: '3px' }}>
                                  <span style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    color: (f.stock_quantity ?? 5) > 0 ? '#15803d' : '#b91c1c'
                                  }}>
                                    {(f.stock_quantity ?? 5) > 0 ? `In Stock (${f.stock_quantity ?? 5})` : 'Out of Stock'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Rejection notice if any */}
                      {t.rejection_reason && (
                        <div style={{ padding: '0.5rem 0.85rem', background: '#fee2e2', borderRadius: '6px', color: '#b91c1c', fontSize: '0.76rem', marginBottom: '0.75rem' }}>
                          <strong>Rejection Reason:</strong> {t.rejection_reason}
                        </div>
                      )}

                      {/* Workflow Actions */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {t.final_selected_frame_id ? (
                            <span style={{ color: '#0f2a56', fontWeight: 700 }}>
                              ✓ Customer confirmed selection: ID {t.final_selected_frame_id}
                            </span>
                          ) : (
                            <span>Pending customer final frame selection</span>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <select
                            value={t.visit_status || 'Pending Shop Confirmation'}
                            onChange={(e) => {
                              const nextSt = e.target.value;
                              if (nextSt === 'Rejected') setTrialRejectionModal(t);
                              else handleUpdateHomeTrialStatus(t.id, nextSt);
                            }}
                            style={{
                              padding: '0.4rem 0.65rem',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              color: '#0f2a56',
                              background: '#f8fafc',
                              cursor: 'pointer'
                            }}
                            title="Update Home Frame Trial status"
                          >
                            <option value="Pending Shop Confirmation">Pending Shop Confirmation</option>
                            <option value="Shop Accepted">Shop Accepted</option>
                            <option value="Pending Optometrist Approval">Pending Optometrist Approval</option>
                            <option value="Appointment Confirmed">Appointment Confirmed</option>
                            <option value="Optometrist On the Way">Optometrist On the Way</option>
                            <option value="Examination in Progress">Examination in Progress</option>
                            <option value="Examination Completed">Examination Completed</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                          {['Requested', 'Pending', 'Pending Store Review', 'Pending Shop Confirmation'].includes(t.visit_status || t.status) && (
                            <>
                              <button
                                onClick={() => handleUpdateHomeTrialStatus(t.id, 'Shop Accepted')}
                                style={{
                                  padding: '0.45rem 0.9rem',
                                  background: '#0f2a56',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                ✓ Accept Request
                              </button>
                              <button
                                onClick={() => handleUpdateHomeTrialStatus(t.id, 'Appointment Confirmed')}
                                style={{
                                  padding: '0.45rem 0.8rem',
                                  background: '#dcfce7',
                                  color: '#15803d',
                                  border: '1px solid #bbf7d0',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                ✓ Confirm Visit
                              </button>
                              <button
                                onClick={() => setTrialRejectionModal(t)}
                                style={{
                                  padding: '0.45rem 0.75rem',
                                  background: '#ffffff',
                                  color: '#b91c1c',
                                  border: '1px solid #fecaca',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {['Shop Accepted', 'Optometrist Assigned', 'Pending Optometrist Approval'].includes(t.visit_status || t.status) && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'Appointment Confirmed')}
                              style={{
                                padding: '0.45rem 0.85rem',
                                background: '#dcfce7',
                                color: '#15803d',
                                border: '1px solid #bbf7d0',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              ✓ Approve &amp; Confirm
                            </button>
                          )}
                          {['Appointment Confirmed', 'Confirmed', 'Scheduled'].includes(t.visit_status) && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'Optometrist On the Way')}
                              style={{
                                padding: '0.45rem 0.85rem',
                                background: '#ede9fe',
                                color: '#5b21b6',
                                border: '1px solid #ddd6fe',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              🚗 On the Way
                            </button>
                          )}
                          {['Optometrist On the Way', 'Dispatched'].includes(t.visit_status) && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'Examination in Progress')}
                              style={{
                                padding: '0.45rem 0.85rem',
                                background: '#e0f2fe',
                                color: '#0369a1',
                                border: '1px solid #bae6fd',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              ▶ Start Trial
                            </button>
                          )}
                          {['Examination in Progress', 'In Progress', 'Trial In Progress'].includes(t.visit_status) && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'Examination Completed')}
                              style={{
                                padding: '0.45rem 0.85rem',
                                background: '#15803d',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              ✓ Complete Service
                            </button>
                          )}

                          {(t.visit_status === 'Accepted' || t.visit_status === 'Scheduled') && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'In Progress')}
                              style={{
                                padding: '0.45rem 0.9rem',
                                background: '#4338ca',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Truck size={13} />
                              <span>Dispatch Representative (In Progress)</span>
                            </button>
                          )}

                          {['In Progress', 'Examination in Progress', 'Accepted', 'Scheduled', 'Appointment Confirmed'].includes(t.visit_status) && (
                            <button
                              onClick={() => {
                                setFinalFrameModal(t);
                                setSelectedFinalFrameId(t.final_selected_frame_id || (t.selected_frames?.[0]?.id ? String(t.selected_frames[0].id) : ''));
                              }}
                              style={{
                                padding: '0.45rem 0.9rem',
                                background: '#0284c7',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Glasses size={13} />
                              <span>Record Final Frame Selection</span>
                            </button>
                          )}

                          {t.visit_status === 'Final Frame Selected' && (
                            <button
                              onClick={() => handleUpdateHomeTrialStatus(t.id, 'Completed')}
                              style={{
                                padding: '0.45rem 0.9rem',
                                background: '#15803d',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Check size={13} />
                              <span>Mark Visit Completed</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {homeTrials.length > visibleTrialsCount && (
                    <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setVisibleTrialsCount((c) => c + 25)}
                        style={{ padding: '0.55rem 1.35rem', background: '#eff6ff', color: '#0f2a56', border: '1px solid #bfdbfe', borderRadius: '8px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
                      >
                        Load 25 More Home Trials ({homeTrials.length - visibleTrialsCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: IN-SHOP OPTOMETRISTS, HOME EYE TEST APPOINTMENTS & OPTOMETRY ASSIGNMENTS */}
          {['vision_tests', 'home_eye_tests'].includes(activeTab) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* SECTION 1: IN-SHOP OPTOMETRISTS (Shop Owner Administration) */}
              {!isOptometrist && activeTab === 'vision_tests' && (
                <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Stethoscope size={22} color="#0f2a56" />
                      In-Shop Optometrists & Availability
                    </h2>
                    <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                      Manage qualified eye-care professionals working at your optical shop for home refraction tests and clinical exams.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddDoctorModal(true)}
                    style={{
                      padding: '0.65rem 1.25rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>Add In-Shop Optometrist</span>
                  </button>
                </div>

                {loadingDoctors ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading optometrists...</div>
                ) : doctors.length === 0 ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                    No optometrists linked to your store yet. Click "Add In-Shop Optometrist" above.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Optometrist Practitioner</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Login ID & Contact</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Working Days & Hours</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Status & Availability</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Staff Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doctors.map((d) => (
                          <tr key={d.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {d.profile_photo ? (
                                  <img
                                    src={d.profile_photo}
                                    alt={d.name}
                                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #0f2a56', flexShrink: 0 }}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                  />
                                ) : (
                                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#dbeafe', color: '#1e3a8a', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem', border: '2px solid #bfdbfe', flexShrink: 0 }}>
                                    {d.name ? d.name.charAt(0).toUpperCase() : 'O'}
                                  </div>
                                )}
                                <div>
                                  <div style={{ fontWeight: 800, color: '#0f172a' }}>{d.name}</div>
                                  <div style={{ fontSize: '0.74rem', color: '#0f2a56', fontWeight: 600 }}>{d.qualification || 'Optometrist'}</div>
                                  <div style={{ fontSize: '0.70rem', color: '#64748b' }}>{d.specialization || 'Clinical Optometry'}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.82rem' }}>
                                Login ID: {d.email}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>
                                Mobile: {d.mobile}
                              </div>
                              <div style={{ fontSize: '0.70rem', color: '#94a3b8', marginTop: '1px' }}>
                                Reg: {d.registration_number || 'REG-ACTIVE'}
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.78rem' }}>{d.available_days || 'Mon,Tue,Wed,Thu,Fri,Sat'}</div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{d.available_hours || '09:00 AM - 06:00 PM'}</div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                                <span style={{
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  fontSize: '0.70rem',
                                  fontWeight: 800,
                                  backgroundColor: d.is_active !== false ? '#dcfce7' : '#fee2e2',
                                  color: d.is_active !== false ? '#15803d' : '#b91c1c'
                                }}>
                                  {d.is_active !== false ? 'Account Active' : 'Deactivated'}
                                </span>
                                <span style={{
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  fontSize: '0.70rem',
                                  fontWeight: 700,
                                  backgroundColor: d.is_available !== false ? '#e0f2fe' : '#fef3c7',
                                  color: d.is_available !== false ? '#0369a1' : '#b45309'
                                }}>
                                  {d.is_available !== false ? 'Available' : 'On Leave'}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditOptometristModal(d);
                                    setEditOptometristForm({
                                      id: d.id,
                                      name: d.name || '',
                                      email: d.email || '',
                                      mobile: d.mobile || '',
                                      profile_photo: d.profile_photo || '',
                                      password: '',
                                      available_days: d.available_days || 'Mon,Tue,Wed,Thu,Fri,Sat',
                                      available_hours: d.available_hours || '09:00 AM - 06:00 PM',
                                      is_available: d.is_available !== false,
                                      is_active: d.is_active !== false,
                                      specialization: d.specialization || '',
                                      qualification: d.qualification || ''
                                    });
                                  }}
                                  style={{
                                    padding: '4px 10px',
                                    background: '#0f2a56',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    color: '#ffffff',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Edit Details
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleOptometristActive(d)}
                                  style={{
                                    padding: '4px 8px',
                                    background: d.is_active !== false ? '#fee2e2' : '#dcfce7',
                                    border: `1px solid ${d.is_active !== false ? '#fecaca' : '#bbf7d0'}`,
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    color: d.is_active !== false ? '#b91c1c' : '#15803d',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {d.is_active !== false ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

              {/* SECTION 2: DEDICATED OPTOMETRY SECTION (Service A & Service B Clinical Review) */}
              <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Eye size={22} color="#0f2a56" />
                      {activeTab === 'home_eye_tests' ? 'Home Eye Test Appointments (Service A)' : 'Optometry Assignments & Clinical Console (Service A & B)'}
                    </h2>
                    <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                      {activeTab === 'home_eye_tests'
                        ? 'Customer doorstep eye test appointments received by your optical shop. Accept requests manually, assign an optometrist, and progress each stage.'
                        : 'Unified clinical queue inside the Optical Store Portal. Assign optometrists, review assigned bookings, approve schedules, perform eye exams, and record findings.'}
                    </p>
                  </div>

                  {/* Optometrist Workspace & Service Filters */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {!isOptometrist && (
                      <select
                        value={optometryDoctorFilter}
                        onChange={(e) => setOptometryDoctorFilter(e.target.value)}
                        style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.80rem', fontWeight: 700, color: '#0f2a56', background: '#eff6ff' }}
                        title="Switch Optometrist Workspace"
                      >
                        <option value="all">All Store Appointments</option>
                        {doctors.map((d) => (
                          <option key={d.id} value={String(d.id)}>Optometrist Workspace: {d.name}</option>
                        ))}
                      </select>
                    )}
                    <select
                      value={optometryServiceFilter}
                      onChange={(e) => setOptometryServiceFilter(e.target.value)}
                      style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.80rem', fontWeight: 700, color: '#334155', background: '#ffffff' }}
                    >
                      <option value="all">All Services (A &amp; B)</option>
                      <option value="vision_test">Service A: Home Eye Test</option>
                      <option value="frame_trial">Service B: Frame Trial</option>
                      <option value="both">Combined Service A &amp; B</option>
                    </select>
                    <span style={{ padding: '0.45rem 0.85rem', background: '#f1f5f9', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                      Queue: {visionTests.filter(v => (optometryDoctorFilter === 'all' || String(v.doctor_id) === String(optometryDoctorFilter)) && (optometryServiceFilter === 'all' || (v.service_type || 'vision_test') === optometryServiceFilter)).length}
                    </span>
                  </div>
                </div>

                {/* Continuous Workflow Indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', padding: '0.65rem 0.9rem', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.75rem', color: '#1e3a8a', fontWeight: 700 }}>
                  <span>1. Customer Booking</span><span>→</span>
                  <span>2. Store Assigns Optometrist</span><span>→</span>
                  <span>3. Optometrist Reviews &amp; Approves</span><span>→</span>
                  <span>4. Appointment Scheduled</span><span>→</span>
                  <span>5. Exam Completed &amp; Findings Saved</span>
                </div>

                {/* Disclaimers & Regulatory Banner */}
                <div style={{ padding: '0.75rem 1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.78rem', color: '#166534', lineHeight: 1.5 }}>
                  🛡️ <strong>Clinical Refraction Standard:</strong> Camera scans calibrate physical frame dimensions and temple reach only. Confirmed eye power prescriptions (OD/OS SPH, CYL, AXIS, ADD) and examination findings are recorded only by certified optometrists following examination.
                </div>

                {loadingVisionTests ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>Loading optometry queue...</div>
                ) : visionTests.filter(v => (optometryDoctorFilter === 'all' || String(v.doctor_id) === String(optometryDoctorFilter)) && (optometryServiceFilter === 'all' || (v.service_type || 'vision_test') === optometryServiceFilter)).length === 0 ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                    No appointments match this optometrist workspace / service filter yet.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Appointment &amp; Service</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Customer &amp; Patient Biometrics</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Schedule</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Requirements &amp; Frames</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Assigned Optometrist</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Status &amp; Findings</th>
                          <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Optometry Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visionTests
                          .filter(v => (optometryDoctorFilter === 'all' || String(v.doctor_id) === String(optometryDoctorFilter)) && (activeTab === 'home_eye_tests' ? (v.service_type !== 'frame_trial') : (optometryServiceFilter === 'all' || (v.service_type || 'vision_test') === optometryServiceFilter)))
                          .slice(0, visibleVisionTestsCount)
                          .map((v) => (
                          <tr key={v.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontWeight: 800, color: '#0284c7' }}>#{v.appointment_id}</div>
                              <span style={{ display: 'inline-block', marginTop: '3px', padding: '2px 7px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 800, background: v.service_type === 'frame_trial' ? '#f3e8ff' : '#dbeafe', color: v.service_type === 'frame_trial' ? '#6b21a8' : '#1e40af' }}>
                                {v.service_type === 'frame_trial' ? 'Service B: Frame Trial' : v.service_type === 'both' ? 'Service A & B' : 'Service A: Eye Test'}
                              </span>
                              <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>{v.created_at}</div>
                            </td>

                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontWeight: 800, color: '#0f172a' }}>
                                {v.customer_name} {v.customer_id ? <span style={{ fontSize: '0.70rem', color: '#0284c7' }}>(ID #{v.customer_id})</span> : null}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{v.customer_phone}</div>
                              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: v.payment_status === 'Paid' ? '#15803d' : '#b45309', marginTop: '2px' }}>
                                Fee: ₹{v.consultation_fee || 299} ({v.payment_status || 'Pending'})
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', color: '#334155', marginTop: '2px' }}>
                                <MapPin size={12} color="#0f2a56" />
                                <span>{v.customer_address || 'Address provided on file'}</span>
                              </div>
                              {(v.face_shape || v.ipd_mm) && (
                                <div style={{ fontSize: '0.70rem', color: '#0f2a56', fontWeight: 700, marginTop: '3px' }}>
                                  Biometrics: {v.face_shape || '—'} Face • IPD {v.ipd_mm || '—'} mm
                                </div>
                              )}
                            </td>

                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{v.appointment_date}</div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{v.appointment_time}</div>
                            </td>

                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
                                {v.purpose || (v.has_prescription ? 'Existing Rx Verification' : 'In-Person Refraction Exam')}
                              </div>
                              {v.selected_frames && v.selected_frames.length > 0 && (
                                <div style={{ fontSize: '0.70rem', color: '#0369a1', marginTop: '3px' }}>
                                  Trial Frames ({v.selected_frames.length}): {v.selected_frames.map(f => f.name).slice(0, 2).join(', ')}
                                </div>
                              )}
                              {v.additional_message && (
                                <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px', fontStyle: 'italic' }}>{v.additional_message}</div>
                              )}
                            </td>

                            <td style={{ padding: '0.85rem 1rem' }}>
                              {v.doctor_name && v.doctor_name !== 'Unassigned' ? (
                                <div style={{ fontWeight: 700, color: '#0f2a56' }}>{v.doctor_name}</div>
                              ) : (
                                <span style={{ color: '#b45309', fontWeight: 700, fontSize: '0.76rem' }}>⚠ Needs Assignment</span>
                              )}
                            </td>

                            <td style={{ padding: '0.85rem 1rem' }}>
                              <span style={{
                                padding: '3px 10px',
                                borderRadius: '999px',
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                background:
                                  v.visit_status === 'Completed' ? '#dcfce7' :
                                  v.visit_status === 'Rejected' ? '#fee2e2' :
                                  v.visit_status === 'In Progress' ? '#e0e7ff' :
                                  (v.visit_status === 'Scheduled' || v.visit_status === 'Confirmed' || v.visit_status === 'Approved') ? '#e0f2fe' : '#fef3c7',
                                color:
                                  v.visit_status === 'Completed' ? '#15803d' :
                                  v.visit_status === 'Rejected' ? '#b91c1c' :
                                  v.visit_status === 'In Progress' ? '#4338ca' :
                                  (v.visit_status === 'Scheduled' || v.visit_status === 'Confirmed' || v.visit_status === 'Approved') ? '#0369a1' : '#b45309'
                              }}>
                                {v.visit_status}
                              </span>
                              {v.doctor_notes && (
                                <div style={{ fontSize: '0.70rem', color: '#166534', marginTop: '3px' }}>
                                  Findings: {v.doctor_notes}
                                </div>
                              )}
                              {v.rejection_reason && (
                                <div style={{ fontSize: '0.70rem', color: '#b91c1c', fontStyle: 'italic', marginTop: '3px' }}>
                                  Reason: "{v.rejection_reason}"
                                </div>
                              )}
                            </td>

                            <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                                {!isOptometrist && (
                                  <button
                                    onClick={() => {
                                      setAssignDoctorModal(v);
                                      setSelectedDoctorIdToAssign(v.doctor_id ? String(v.doctor_id) : (doctors[0]?.id ? String(doctors[0].id) : ''));
                                    }}
                                    style={{
                                      padding: '4px 10px',
                                      background: v.doctor_id ? '#f1f5f9' : '#eff6ff',
                                      border: `1px solid ${v.doctor_id ? '#cbd5e1' : '#93c5fd'}`,
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      color: '#0f2a56',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    {v.doctor_name && v.doctor_name !== 'Unassigned' ? 'Reassign Optometrist' : 'Assign Optometrist'}
                                  </button>
                                )}

                                {['Pending', 'Pending Review', 'Pending Store Review', 'Pending Shop Confirmation', 'Shop Accepted', 'Optometrist Assigned', 'Pending Optometrist Approval', 'Requested'].includes(v.visit_status || v.status) && (
                                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    {!['Shop Accepted', 'Optometrist Assigned', 'Pending Optometrist Approval'].includes(v.visit_status || v.status) && (
                                      <button
                                        onClick={() => handleUpdateVisionTestStatus(v.id, 'Shop Accepted')}
                                        style={{
                                          padding: '4px 8px',
                                          background: '#0f2a56',
                                          color: '#ffffff',
                                          border: 'none',
                                          borderRadius: '6px',
                                          fontSize: '0.74rem',
                                          fontWeight: 800,
                                          cursor: 'pointer'
                                        }}
                                        title="Store owner accepts customer booking request"
                                      >
                                        ✓ Accept Request
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleUpdateVisionTestStatus(v.id, 'Approved')}
                                      style={{
                                        padding: '4px 8px',
                                        background: '#dcfce7',
                                        color: '#15803d',
                                        border: '1px solid #bbf7d0',
                                        borderRadius: '6px',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                      title="Optometrist reviews, approves & confirms appointment"
                                    >
                                      ✓ Approve &amp; Confirm
                                    </button>
                                    <button
                                      onClick={() => setVisionTestRejectionModal(v)}
                                      style={{
                                        padding: '4px 8px',
                                        background: '#fee2e2',
                                        color: '#b91c1c',
                                        border: '1px solid #fecaca',
                                        borderRadius: '6px',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      ✗ Reject
                                    </button>
                                  </div>
                                )}

                                {['Scheduled', 'Confirmed', 'Appointment Accepted', 'Appointment Confirmed'].includes(v.visit_status) && (
                                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                    <button
                                      onClick={() => handleUpdateVisionTestStatus(v.id, 'Optometrist On the Way')}
                                      style={{
                                        padding: '4px 10px',
                                        background: '#ede9fe',
                                        color: '#5b21b6',
                                        border: '1px solid #ddd6fe',
                                        borderRadius: '6px',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      🚗 On the Way
                                    </button>
                                    <button
                                      onClick={() => handleUpdateVisionTestStatus(v.id, 'Examination in Progress')}
                                      style={{
                                        padding: '4px 10px',
                                        background: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd',
                                        borderRadius: '6px',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      ▶ Start Exam
                                    </button>
                                  </div>
                                )}

                                {v.visit_status === 'Optometrist On the Way' && (
                                  <button
                                    onClick={() => handleUpdateVisionTestStatus(v.id, 'Examination in Progress')}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#e0f2fe',
                                      color: '#0369a1',
                                      border: '1px solid #bae6fd',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 800,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    ▶ Start Exam
                                  </button>
                                )}

                                {['In Progress', 'Examination in Progress'].includes(v.visit_status) && (
                                  <button
                                    onClick={() => handleUpdateVisionTestStatus(v.id, 'Examination Completed')}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      border: '1px solid #fde68a',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 800,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    ✓ Complete Exam
                                  </button>
                                )}

                                {v.prescription_data ? (
                                  <button
                                    onClick={() => setViewRxModal(v.prescription_data)}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#dcfce7',
                                      color: '#15803d',
                                      border: '1px solid #bbf7d0',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 800,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    View Confirmed Rx
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setRecordRxModal(v);
                                      setRxForm((prev) => ({
                                        ...prev,
                                        optometrist_name: v.doctor_name && v.doctor_name !== 'Unassigned' ? v.doctor_name : (doctors[0]?.name || '')
                                      }));
                                    }}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#0f2a56',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      fontSize: '0.74rem',
                                      fontWeight: 800,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Record Exam Rx
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {(() => {
                      const filteredVt = visionTests.filter(v => (optometryDoctorFilter === 'all' || String(v.doctor_id) === String(optometryDoctorFilter)) && (activeTab === 'home_eye_tests' ? (v.service_type !== 'frame_trial') : (optometryServiceFilter === 'all' || (v.service_type || 'vision_test') === optometryServiceFilter)));
                      return filteredVt.length > visibleVisionTestsCount ? (
                        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                          <button
                            type="button"
                            onClick={() => setVisibleVisionTestsCount((c) => c + 25)}
                            style={{ padding: '0.55rem 1.35rem', background: '#eff6ff', color: '#0f2a56', border: '1px solid #bfdbfe', borderRadius: '8px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
                          >
                            Load 25 More Appointments ({filteredVt.length - visibleVisionTestsCount} remaining)
                          </button>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: COMPLETED SERVICES (Delivered Orders + Completed Home Eye Tests & Trials) */}
          {activeTab === 'completed_services' && (() => {
            const doneOrders = orders.filter((o) => ['Delivered', 'Completed', 'Customer Received'].includes(o.status));
            const doneTests = visionTests.filter((v) => ['Completed', 'Examination Completed'].includes(v.visit_status) || v.status === 'Completed');
            const doneTrials = homeTrials.filter((t) => ['Completed', 'Examination Completed'].includes(t.visit_status) || t.status === 'Completed');
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                  <h2 style={{ margin: '0 0 0.35rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={22} color="#15803d" />
                    Completed Services Archive
                  </h2>
                  <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: '#64748b' }}>
                    All delivered orders, completed home eye examinations with stored findings, and finished home frame trials.
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{ padding: '1rem', borderRadius: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534' }}>Delivered Orders</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#15803d' }}>{doneOrders.length}</div>
                    </div>
                    <div style={{ padding: '1rem', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1e40af' }}>Completed Eye Examinations</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#1d4ed8' }}>{doneTests.length}</div>
                    </div>
                    <div style={{ padding: '1rem', borderRadius: '10px', background: '#faf5ff', border: '1px solid #e9d5ff' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b21a8' }}>Completed Frame Trials</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#7e22ce' }}>{doneTrials.length}</div>
                    </div>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                          <th style={{ padding: '0.75rem 1rem', textAlign: 'left' }}>Service / Reference</th>
                          <th style={{ padding: '0.75rem 1rem', textAlign: 'left' }}>Customer</th>
                          <th style={{ padding: '0.75rem 1rem', textAlign: 'left' }}>Details &amp; Outcome</th>
                          <th style={{ padding: '0.75rem 1rem', textAlign: 'left' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doneOrders.map((o) => (
                          <tr key={`done-ord-${o.id}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: '#0f2a56' }}>Order #{o.order_number}</td>
                            <td style={{ padding: '0.75rem 1rem' }}>{o.customer_name} ({o.customer_phone})</td>
                            <td style={{ padding: '0.75rem 1rem' }}>{o.product_name} — ₹{o.total_amount}</td>
                            <td style={{ padding: '0.75rem 1rem' }}><span style={{ padding: '3px 9px', borderRadius: '999px', background: '#dcfce7', color: '#15803d', fontSize: '0.74rem', fontWeight: 800 }}>{o.status}</span></td>
                          </tr>
                        ))}
                        {doneTests.map((v) => (
                          <tr key={`done-vt-${v.id}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: '#1d4ed8' }}>Exam #{v.appointment_id}</td>
                            <td style={{ padding: '0.75rem 1rem' }}>{v.customer_name} ({v.customer_phone})</td>
                            <td style={{ padding: '0.75rem 1rem' }}>
                              Optometrist: {v.doctor_name || 'In-Shop'} {v.doctor_notes ? `• ${v.doctor_notes}` : ''}
                            </td>
                            <td style={{ padding: '0.75rem 1rem' }}><span style={{ padding: '3px 9px', borderRadius: '999px', background: '#dcfce7', color: '#15803d', fontSize: '0.74rem', fontWeight: 800 }}>{v.visit_status || v.status}</span></td>
                          </tr>
                        ))}
                        {doneTrials.map((t) => (
                          <tr key={`done-ft-${t.id}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem 1rem', fontWeight: 800, color: '#7e22ce' }}>Trial #{t.appointment_id}</td>
                            <td style={{ padding: '0.75rem 1rem' }}>{t.customer_name} ({t.customer_phone})</td>
                            <td style={{ padding: '0.75rem 1rem' }}>{t.selected_frames_count || 0} frame(s) tried on {t.appointment_date}</td>
                            <td style={{ padding: '0.75rem 1rem' }}><span style={{ padding: '3px 9px', borderRadius: '999px', background: '#dcfce7', color: '#15803d', fontSize: '0.74rem', fontWeight: 800 }}>{t.visit_status || t.status}</span></td>
                          </tr>
                        ))}
                        {doneOrders.length === 0 && doneTests.length === 0 && doneTrials.length === 0 && (
                          <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No completed services recorded yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB: RECEIPTS & BILLING CENTER (Part 1, 2, 4) */}
          {activeTab === 'receipts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                {/* Header & Stats Banner */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={22} color="#0f2a56" />
                      Receipts & Billing Center
                    </h2>
                    <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                      Manage verified appointment confirmations and physical cash collection receipts for your dispensary.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={fetchShopReceipts}
                      disabled={loadingShopReceipts}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '0.45rem 0.85rem',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        color: '#334155',
                        cursor: loadingShopReceipts ? 'not-allowed' : 'pointer'
                      }}
                      title="Refresh receipts"
                    >
                      <RefreshCw size={13} className={loadingShopReceipts ? 'animate-spin' : ''} />
                      <span>{loadingShopReceipts ? 'Loading...' : 'Refresh'}</span>
                    </button>
                  </div>
                </div>

                {/* Metrics Highlights Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>
                      Appointment Confirmations
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#14532d', margin: '3px 0' }}>
                      {shopApptReceipts.length}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#15803d' }}>
                      Official confirmation documents issued
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700, textTransform: 'uppercase' }}>
                      Total Payment Receipts
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a', margin: '3px 0' }}>
                      {shopPayReceipts.length}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Orders & Doorstep consultation fees
                    </div>
                  </div>

                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#1d4ed8', fontWeight: 700, textTransform: 'uppercase' }}>
                      Verified Paid Revenue
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e40af', margin: '3px 0' }}>
                      ₹{shopPayReceipts.filter(r => (r.payment_status || '').toUpperCase() === 'PAID').reduce((sum, r) => sum + (r.amount || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#2563eb' }}>
                      Confirmed physical cash & direct payments
                    </div>
                  </div>

                  <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '10px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: 700, textTransform: 'uppercase' }}>
                      Pending Cash Collections
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#92400e', margin: '3px 0' }}>
                      {shopPayReceipts.filter(r => (r.payment_status || '').toUpperCase() !== 'PAID').length}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#b45309' }}>
                      Awaiting shop physical cash confirmation
                    </div>
                  </div>
                </div>

                {/* Subtabs Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e2e8f0', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      onClick={() => setShopReceiptsTab('appointments')}
                      style={{
                        padding: '0.65rem 1.25rem',
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: shopReceiptsTab === 'appointments' ? 800 : 600,
                        color: shopReceiptsTab === 'appointments' ? '#0f2a56' : '#64748b',
                        borderBottom: shopReceiptsTab === 'appointments' ? '3px solid #0f2a56' : '3px solid transparent',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <Calendar size={16} />
                      <span>Appointment Confirmations</span>
                      <span style={{
                        padding: '1px 6px',
                        borderRadius: '999px',
                        fontSize: '0.70rem',
                        fontWeight: 800,
                        background: shopReceiptsTab === 'appointments' ? '#dcfce7' : '#f1f5f9',
                        color: shopReceiptsTab === 'appointments' ? '#15803d' : '#64748b'
                      }}>
                        {shopApptReceipts.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShopReceiptsTab('payments')}
                      style={{
                        padding: '0.65rem 1.25rem',
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: shopReceiptsTab === 'payments' ? 800 : 600,
                        color: shopReceiptsTab === 'payments' ? '#0f2a56' : '#64748b',
                        borderBottom: shopReceiptsTab === 'payments' ? '3px solid #0f2a56' : '3px solid transparent',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <ShoppingBag size={16} />
                      <span>Payment Receipts</span>
                      <span style={{
                        padding: '1px 6px',
                        borderRadius: '999px',
                        fontSize: '0.70rem',
                        fontWeight: 800,
                        background: shopReceiptsTab === 'payments' ? '#dcfce7' : '#f1f5f9',
                        color: shopReceiptsTab === 'payments' ? '#15803d' : '#64748b'
                      }}>
                        {shopPayReceipts.length}
                      </span>
                    </button>
                  </div>

                  {/* Search Bar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="text"
                        placeholder="Search receipt #, customer, ref..."
                        value={shopReceiptSearch}
                        onChange={(e) => setShopReceiptSearch(e.target.value)}
                        style={{
                          padding: '0.45rem 0.65rem 0.45rem 2rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.78rem',
                          width: '240px'
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Subtab 1: Appointment Confirmation Receipts Table */}
                {shopReceiptsTab === 'appointments' && (
                  <div>
                    {loadingShopReceipts && shopApptReceipts.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        <RefreshCw size={28} className="animate-spin" color="#0f2a56" style={{ margin: '0 auto 0.5rem auto' }} />
                        <div>Loading appointment confirmation receipts...</div>
                      </div>
                    ) : shopApptReceipts.length === 0 ? (
                      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                        No appointment confirmation receipts generated yet. When you approve a customer's home vision test or frame trial, the official confirmation document is automatically archived here.
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                          <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Receipt # & Issue Date</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Appointment Ref & Service</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Customer & Contact</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Optometrist & Location</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Scheduled Slot</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Status</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shopApptReceipts
                              .filter((r) => {
                                if (!shopReceiptSearch.trim()) return true;
                                const q = shopReceiptSearch.toLowerCase();
                                return (
                                  (r.receipt_number || '').toLowerCase().includes(q) ||
                                  (r.appointment_code || '').toLowerCase().includes(q) ||
                                  (r.customer_name || '').toLowerCase().includes(q) ||
                                  (r.customer_phone || '').toLowerCase().includes(q)
                                );
                              })
                              .map((rec) => (
                                <tr key={rec.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0f2a56' }}>
                                      {rec.receipt_number}
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                      {rec.confirmation_date || (rec.created_at ? new Date(rec.created_at).toLocaleDateString() : 'N/A')}
                                    </div>
                                    {rec.version > 1 && (
                                      <span style={{ display: 'inline-block', marginTop: '3px', padding: '1px 6px', background: '#eff6ff', color: '#1d4ed8', borderRadius: '4px', fontSize: '0.68rem', fontWeight: 700 }}>
                                        v{rec.version} (Rescheduled)
                                      </span>
                                    )}
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{rec.appointment_code}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>
                                      {rec.service_type === 'frame_trial' ? 'Doorstep Frame Trial' : rec.service_type === 'vision_test' ? 'Home Vision Test' : 'Doorstep Optical Service'}
                                    </div>
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{rec.customer_name}</div>
                                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>📞 {rec.customer_phone}</div>
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                      👨‍⚕️ {rec.doctor_name || 'Designated Optometrist'}
                                    </div>
                                    <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      📍 {rec.appointment_location || 'Address on file'}
                                    </div>
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                      {rec.appointment_date}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#0f2a56', fontWeight: 600 }}>
                                      {rec.appointment_time}
                                    </div>
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <span style={{
                                      padding: '3px 9px',
                                      borderRadius: '999px',
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      background: '#dcfce7',
                                      color: '#15803d',
                                      border: '1px solid #86efac'
                                    }}>
                                      ✓ {rec.appointment_status || 'Confirmed'}
                                    </span>
                                  </td>

                                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedShopReceiptForView({ receipt: rec, type: 'appointment' })}
                                        style={{
                                          padding: '4px 8px',
                                          background: '#f1f5f9',
                                          border: '1px solid #cbd5e1',
                                          borderRadius: '6px',
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          color: '#334155',
                                          cursor: 'pointer'
                                        }}
                                        title="View official document"
                                      >
                                        <Eye size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadShopReceiptPdf(rec, 'appointment')}
                                        disabled={downloadingShopReceiptId === rec.id}
                                        style={{
                                          padding: '4px 8px',
                                          background: '#0f2a56',
                                          color: '#ffffff',
                                          border: 'none',
                                          borderRadius: '6px',
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          cursor: downloadingShopReceiptId === rec.id ? 'not-allowed' : 'pointer'
                                        }}
                                        title="Download PDF"
                                      >
                                        <Download size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handlePrintShopReceipt(rec, 'appointment')}
                                        style={{
                                          padding: '4px 8px',
                                          background: '#ffffff',
                                          border: '1px solid #cbd5e1',
                                          borderRadius: '6px',
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          color: '#475569',
                                          cursor: 'pointer'
                                        }}
                                        title="Print"
                                      >
                                        <Printer size={12} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Subtab 2: Payment Receipts Table */}
                {shopReceiptsTab === 'payments' && (
                  <div>
                    {loadingShopReceipts && shopPayReceipts.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        <RefreshCw size={28} className="animate-spin" color="#0f2a56" style={{ margin: '0 auto 0.5rem auto' }} />
                        <div>Loading payment receipts...</div>
                      </div>
                    ) : shopPayReceipts.length === 0 ? (
                      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                        No payment receipts recorded yet. Orders and appointments booked with your store will appear here for cash collection and settlement.
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                          <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Receipt # & Date</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Type & Reference</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Customer & Contact</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Amount & Method</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Payment Status</th>
                              <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Workflow Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shopPayReceipts
                              .filter((r) => {
                                if (!shopReceiptSearch.trim()) return true;
                                const q = shopReceiptSearch.toLowerCase();
                                return (
                                  (r.receipt_number || '').toLowerCase().includes(q) ||
                                  (r.order_number || '').toLowerCase().includes(q) ||
                                  (r.appointment_code || '').toLowerCase().includes(q) ||
                                  (r.customer_name || '').toLowerCase().includes(q) ||
                                  (r.customer_phone || '').toLowerCase().includes(q)
                                );
                              })
                              .map((pay) => {
                                const isPaid = (pay.payment_status || '').toUpperCase() === 'PAID';
                                return (
                                  <tr key={pay.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '0.85rem 1rem' }}>
                                      <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0f2a56' }}>
                                        {pay.receipt_number}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                        {pay.paid_at || (pay.created_at ? new Date(pay.created_at).toLocaleDateString() : 'N/A')}
                                      </div>
                                    </td>

                                    <td style={{ padding: '0.85rem 1rem' }}>
                                      <div style={{ fontWeight: 800, color: '#0f172a' }}>
                                        {pay.order_number || pay.appointment_code || 'N/A'}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                        {pay.receipt_type === 'Order' ? 'Optical Frame Order' : 'Consultation Visit Fee'}
                                      </div>
                                    </td>

                                    <td style={{ padding: '0.85rem 1rem' }}>
                                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{pay.customer_name}</div>
                                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>📞 {pay.customer_phone}</div>
                                    </td>

                                    <td style={{ padding: '0.85rem 1rem' }}>
                                      <div style={{ fontWeight: 900, color: '#0f172a', fontSize: '0.96rem' }}>
                                        ₹{(pay.amount || 0).toFixed(2)}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '1px' }}>
                                        {pay.invoice_number ? `Inv: ${pay.invoice_number} • ` : ''}
                                        Subtotal: ₹{(pay.subtotal ?? ((pay.amount || 0) / 1.12)).toFixed(2)} + GST ({pay.tax_rate ?? 12}%): ₹{(pay.tax_amount ?? ((pay.amount || 0) - ((pay.amount || 0) / 1.12))).toFixed(2)}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                                        {pay.payment_method || 'Cash on Delivery'}
                                      </div>
                                    </td>

                                    <td style={{ padding: '0.85rem 1rem' }}>
                                      <span style={{
                                        padding: '3px 9px',
                                        borderRadius: '999px',
                                        fontSize: '0.72rem',
                                        fontWeight: 800,
                                        background: isPaid ? '#dcfce7' : '#fef3c7',
                                        color: isPaid ? '#15803d' : '#b45309',
                                        border: `1px solid ${isPaid ? '#86efac' : '#fde68a'}`
                                      }}>
                                        {isPaid ? '✓ PAID' : '⏳ PENDING CASH'}
                                      </span>
                                      {isPaid && pay.cash_collected_by && (
                                        <div style={{ fontSize: '0.70rem', color: '#166534', marginTop: '3px' }}>
                                          Collected by: <strong>{pay.cash_collected_by}</strong>
                                        </div>
                                      )}
                                    </td>

                                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                        {!isPaid && (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenCashConfirm(pay, pay.receipt_type === 'Order' ? 'order' : 'appointment')}
                                            style={{
                                              padding: '4px 10px',
                                              background: '#b45309',
                                              color: '#ffffff',
                                              border: 'none',
                                              borderRadius: '6px',
                                              fontSize: '0.74rem',
                                              fontWeight: 800,
                                              cursor: 'pointer',
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '4px'
                                            }}
                                            title="Confirm physical cash received"
                                          >
                                            <CheckCircle2 size={12} />
                                            <span>Confirm Cash</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => setSelectedShopReceiptForView({ receipt: pay, type: 'payment' })}
                                          style={{
                                            padding: '4px 8px',
                                            background: '#f1f5f9',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '6px',
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            color: '#334155',
                                            cursor: 'pointer'
                                          }}
                                          title="View receipt"
                                        >
                                          <Eye size={12} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDownloadShopReceiptPdf(pay, 'payment')}
                                          disabled={downloadingShopReceiptId === pay.id}
                                          style={{
                                            padding: '4px 8px',
                                            background: isPaid ? '#0f2a56' : '#475569',
                                            color: '#ffffff',
                                            border: 'none',
                                            borderRadius: '6px',
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            cursor: downloadingShopReceiptId === pay.id ? 'not-allowed' : 'pointer'
                                          }}
                                          title="Download PDF"
                                        >
                                          <Download size={12} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handlePrintShopReceipt(pay, 'payment')}
                                          style={{
                                            padding: '4px 8px',
                                            background: '#ffffff',
                                            border: '1px solid #cbd5e1',
                                            borderRadius: '6px',
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            color: '#475569',
                                            cursor: 'pointer'
                                          }}
                                          title="Print"
                                        >
                                          <Printer size={12} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 8: STORE PERFORMANCE & RETAIL ANALYTICS (Requirement 2 - No TAM/SAM/SOM) */}
          {activeTab === 'analytics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1.5rem' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                      Optical Store Performance &amp; Real-Time Analytics
                    </h2>
                    <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                      Live database analytics across revenue periods, best-selling frames, brands, categories, and order fulfillment.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchAnalytics}
                    disabled={loadingAnalytics}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      padding: '0.45rem 0.9rem', background: '#eff6ff', border: '1px solid #bfdbfe',
                      borderRadius: '8px', fontSize: '0.80rem', fontWeight: 700, color: '#0f2a56', cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={13} />
                    <span>{loadingAnalytics ? 'Refreshing...' : 'Refresh Analytics'}</span>
                  </button>
                </div>

                {/* Primary Time-Period & Order KPIs */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '1.1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#1e3a8a', fontWeight: 700, textTransform: 'uppercase' }}>Total Store Sales</div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0f2a56', margin: '4px 0' }}>
                      ₹{(analyticsData?.total_sales ?? stats?.sales_overview?.total_revenue ?? 0).toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#1d4ed8' }}>
                      Collected: ₹{(stats?.sales_overview?.collected_revenue || 0).toLocaleString()} • Pending: ₹{(stats?.sales_overview?.pending_revenue || 0).toLocaleString()}
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700, textTransform: 'uppercase' }}>Monthly / Weekly / Daily</div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f2a56', margin: '4px 0' }}>
                      ₹{(analyticsData?.monthly_revenue || 0).toLocaleString()} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#64748b' }}>/ 30d</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                      Weekly (7d): ₹{(analyticsData?.weekly_revenue || 0).toLocaleString()} • Today: ₹{(analyticsData?.daily_revenue || 0).toLocaleString()}
                    </div>
                  </div>

                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '1.1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#065f46', fontWeight: 700, textTransform: 'uppercase' }}>Estimated Store Profit</div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#047857', margin: '4px 0' }}>
                      ₹{(analyticsData?.estimated_profit ?? stats?.sales_overview?.estimated_profit ?? 0).toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#047857' }}>
                      Margin: {stats?.sales_overview?.profit_margin_pct ?? 0}% (Cost-adjusted)
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.1rem' }}>
                    <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700, textTransform: 'uppercase' }}>Orders Breakdown</div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#2563eb', margin: '4px 0' }}>
                      {analyticsData?.total_orders ?? stats?.total_orders ?? 0} Orders
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Completed: {analyticsData?.completed_orders ?? 0} • Pending: {analyticsData?.pending_orders ?? 0} • Cancelled: {analyticsData?.cancelled_orders ?? 0}
                    </div>
                  </div>
                </div>

                {!analyticsData?.has_data && (stats?.total_orders || 0) === 0 ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1', color: '#64748b' }}>
                    <BarChart3 size={34} color="#94a3b8" style={{ marginBottom: '8px' }} />
                    <div style={{ fontWeight: 800, color: '#0f2a56', marginBottom: '4px' }}>No Sales Transactions Yet</div>
                    <div style={{ fontSize: '0.84rem' }}>
                      Once customers place frame orders or book services with your store, daily/monthly revenue charts, top-selling frames, and brand analytics will populate automatically from the database.
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Daily & Monthly Sales Trend SVG Bar Charts */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                      <div style={{ background: '#f8fafc', padding: '1.1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f2a56', marginBottom: '10px' }}>Daily Sales Trend (Last 7 Days)</div>
                        {(() => {
                          const series = analyticsData?.daily_sales_series || [];
                          const maxVal = Math.max(1, ...series.map(s => s.revenue || 0));
                          return (
                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '130px', paddingTop: '12px' }}>
                              {series.map((d, i) => {
                                const h = Math.max(4, Math.round(((d.revenue || 0) / maxVal) * 95));
                                return (
                                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                    <div style={{ fontSize: '0.64rem', color: '#475569', fontWeight: 700 }}>{d.revenue > 0 ? `₹${Math.round(d.revenue)}` : ''}</div>
                                    <div style={{ width: '100%', maxWidth: '28px', height: `${h}px`, background: d.revenue > 0 ? '#2563eb' : '#cbd5e1', borderRadius: '4px 4px 0 0' }} title={`${d.label}: ₹${d.revenue} (${d.orders} orders)`} />
                                    <div style={{ fontSize: '0.66rem', color: '#64748b' }}>{d.label}</div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>

                      <div style={{ background: '#f8fafc', padding: '1.1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f2a56', marginBottom: '10px' }}>Monthly Revenue Trend (6 Months)</div>
                        {(() => {
                          const series = analyticsData?.monthly_sales_series || [];
                          const maxVal = Math.max(1, ...series.map(s => s.revenue || 0));
                          return (
                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '130px', paddingTop: '12px' }}>
                              {series.map((m, i) => {
                                const h = Math.max(4, Math.round(((m.revenue || 0) / maxVal) * 95));
                                return (
                                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                    <div style={{ fontSize: '0.64rem', color: '#0f2a56', fontWeight: 700 }}>{m.revenue > 0 ? `₹${Math.round(m.revenue)}` : ''}</div>
                                    <div style={{ width: '100%', maxWidth: '32px', height: `${h}px`, background: m.revenue > 0 ? '#0f2a56' : '#cbd5e1', borderRadius: '4px 4px 0 0' }} title={`${m.label}: ₹${m.revenue} (${m.orders} orders)`} />
                                    <div style={{ fontSize: '0.64rem', color: '#64748b' }}>{m.label.split(' ')[0]}</div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Best-Selling Frames, Popular Brands & Category Performance */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '1.25rem' }}>
                      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f2a56', marginBottom: '8px' }}>Best-Selling Frames</div>
                        {(analyticsData?.best_selling_frames || []).map((f, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.80rem' }}>
                            <span><strong>{f.name}</strong> <span style={{ color: '#64748b' }}>({f.brand})</span></span>
                            <span style={{ fontWeight: 800, color: '#0f2a56' }}>{f.units} sold • ₹{f.revenue.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f2a56', marginBottom: '8px' }}>Popular Brands</div>
                        {(analyticsData?.popular_brands || []).map((b, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.80rem' }}>
                            <span style={{ fontWeight: 700 }}>{b.brand}</span>
                            <span style={{ fontWeight: 800, color: '#2563eb' }}>{b.units} units • ₹{b.revenue.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f2a56', marginBottom: '8px' }}>Category Performance</div>
                        {(analyticsData?.category_performance || []).map((c, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.80rem' }}>
                            <span style={{ fontWeight: 700 }}>{c.category}</span>
                            <span style={{ fontWeight: 800, color: '#047857' }}>{c.units} sold • ₹{c.revenue.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB: CUSTOMER DIRECTORY (Shop-Scoped Customers, Contacts, Addresses & Biometrics) */}
          {activeTab === 'customers' && (
            <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={22} color="#0f2a56" />
                    Registered Store Customers ({customers.length})
                  </h2>
                  <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                    Customers who have placed frame orders or booked home eye tests / frame trials with your optical shop.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="Search name, ID, phone, or city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', minWidth: '220px' }}
                  />
                  <button
                    type="button"
                    onClick={fetchCustomers}
                    style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.85rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.80rem', fontWeight: 700, color: '#0f2a56', cursor: 'pointer' }}
                  >
                    <RefreshCw size={14} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {customers.length === 0 ? (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                  No customers have ordered or booked an appointment with your optical store yet.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                        <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>Customer ID &amp; Name</th>
                        <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>Contact Details</th>
                        <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>Residential Address</th>
                        <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>Face Fit Biometrics</th>
                        <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>Store Activity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers
                        .filter((c) => {
                          const q = (searchQuery || '').trim().toLowerCase();
                          if (!q) return true;
                          return (
                            String(c.id || '').includes(q) ||
                            (c.name || '').toLowerCase().includes(q) ||
                            (c.mobile || '').toLowerCase().includes(q) ||
                            (c.email || '').toLowerCase().includes(q) ||
                            (c.address || '').toLowerCase().includes(q)
                          );
                        })
                        .map((c) => {
                          const custOrdersCount = orders.filter((o) => o.customer_id === c.id || (c.mobile && o.customer_phone && o.customer_phone.endsWith(c.mobile.slice(-10)))).length;
                          const custApptsCount = visionTests.filter((v) => v.customer_id === c.id || (c.mobile && v.customer_phone && v.customer_phone.endsWith(c.mobile.slice(-10)))).length;
                          return (
                            <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '0.75rem 0.85rem' }}>
                                <div style={{ fontWeight: 800, color: '#0f172a' }}>
                                  {c.name} <span style={{ color: '#0284c7', fontSize: '0.74rem' }}>(ID #{c.id})</span>
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Registered: {c.created_at || '—'}</div>
                              </td>
                              <td style={{ padding: '0.75rem 0.85rem' }}>
                                <div style={{ fontWeight: 700, color: '#334155' }}>{c.mobile}</div>
                                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{c.email}</div>
                              </td>
                              <td style={{ padding: '0.75rem 0.85rem', color: '#334155', maxWidth: '240px' }}>
                                {c.address || 'Not provided'}
                              </td>
                              <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.76rem', color: '#0f2a56' }}>
                                <div>Shape: <strong>{c.face_shape || 'Not scanned'}</strong></div>
                                {c.ipd_mm && <div>IPD: <strong>{c.ipd_mm} mm</strong></div>}
                                {c.skin_tone && <div style={{ color: '#64748b' }}>{c.skin_tone} ({c.undertone || 'Neutral'})</div>}
                              </td>
                              <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>
                                <div style={{ fontWeight: 700, color: '#0f2a56' }}>{custOrdersCount} Order(s)</div>
                                <div style={{ fontSize: '0.74rem', color: '#0369a1', fontWeight: 700 }}>{custApptsCount} Appointment(s)</div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 9: SHOP PROFILE & MULTI-SHOP MANAGEMENT (Requirement 2) */}
          {activeTab === 'profile' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              {/* Form Section */}
              <div style={{ background: '#ffffff', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.5rem' }}>
                  <Store size={22} color="#0f2a56" />
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    Optical Shop Profile & Settings
                  </h2>
                </div>
                <p style={{ margin: '0 0 1.5rem 0', color: '#64748b', fontSize: '0.85rem' }}>
                  Manage store contact, operating hours, home visit availability, and lab facility info.
                </p>

                {profileMsg && (
                  <div style={{
                    padding: '0.75rem',
                    borderRadius: '6px',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    background: profileMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                    color: profileMsg.type === 'success' ? '#15803d' : '#b91c1c'
                  }}>
                    {profileMsg.text}
                  </div>
                )}

                <form onSubmit={handleUpdateProfile}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Optical Shop Name *</label>
                      <input
                        type="text"
                        required
                        value={profileForm.shop_name}
                        onChange={(e) => setProfileForm({ ...profileForm, shop_name: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Owner Name *</label>
                      <input
                        type="text"
                        required
                        value={profileForm.owner_name}
                        onChange={(e) => setProfileForm({ ...profileForm, owner_name: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Contact Number *</label>
                      <input
                        type="tel"
                        required
                        value={profileForm.mobile_number}
                        onChange={(e) => setProfileForm({ ...profileForm, mobile_number: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Email Address *</label>
                      <input
                        type="email"
                        required
                        value={profileForm.email || ''}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Operating Hours *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 09:00 AM - 08:30 PM, Mon-Sat"
                      value={profileForm.operating_hours || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, operating_hours: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ marginBottom: '1.25rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(profileForm.home_visit_available)}
                        onChange={(e) => setProfileForm({ ...profileForm, home_visit_available: e.target.checked })}
                        style={{ width: '18px', height: '18px', accentColor: '#0f2a56', cursor: 'pointer' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>
                          Doorstep Home Visits Available
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          Enable customer bookings for home frame trials and vision exams by your optometrists.
                        </div>
                      </div>
                    </label>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Physical Store Address *</label>
                    <textarea
                      rows="3"
                      required
                      value={profileForm.shop_address}
                      onChange={(e) => setProfileForm({ ...profileForm, shop_address: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    ></textarea>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                      Shop Information (Lab Equipment, In-Store Facilities & Description)
                    </label>
                    <textarea
                      rows="3"
                      placeholder="e.g. Authorized optical dispensing centre equipped with Essilor Delta computerized lens edger, Nidek auto-refractometer, and full trial lens kit. Certified optometrists available for home vision visits."
                      value={profileForm.shop_info || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, shop_info: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.90rem',
                      cursor: 'pointer'
                    }}
                  >
                    Save Store Profile
                  </button>
                </form>
              </div>

              {/* Dedicated Multi-Shop Information Display Panel (Requirement 2) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ShieldCheck size={20} color="#0f2a56" />
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        Shop Information Panel
                      </h3>
                    </div>
                    <span style={{
                      padding: '3px 10px',
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#065f46'
                    }}>
                      Independent Optical Shop
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.84rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                        Optical Shop Name
                      </div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1.05rem', marginTop: '2px' }}>
                        {profileForm.shop_name || 'Authorized Optical Store'}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                          Contact Number
                        </div>
                        <div style={{ fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                          {profileForm.mobile_number || '—'}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                          Email Address
                        </div>
                        <div style={{ fontWeight: 700, color: '#334155', marginTop: '2px', wordBreak: 'break-all' }}>
                          {profileForm.email || '—'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                          Operating Hours
                        </div>
                        <div style={{ fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                          {profileForm.operating_hours || '09:00 AM - 08:00 PM'}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                          Home Visit Service
                        </div>
                        <div style={{ marginTop: '2px' }}>
                          {profileForm.home_visit_available ? (
                            <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#dcfce7', color: '#15803d', fontSize: '0.72rem', fontWeight: 800 }}>
                              ✓ Active & Available
                            </span>
                          ) : (
                            <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#fee2e2', color: '#b91c1c', fontSize: '0.72rem', fontWeight: 800 }}>
                              ✕ Paused
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                        Store Address
                      </div>
                      <div style={{ color: '#334155', marginTop: '2px', lineHeight: 1.4 }}>
                        {profileForm.shop_address || '—'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                        Store Facilities & Lab Equipment
                      </div>
                      <div style={{ color: '#334155', marginTop: '2px', lineHeight: 1.4, background: '#f8fafc', padding: '0.65rem 0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.80rem' }}>
                        {profileForm.shop_info || 'In-shop lens edging workshop, digital pupilometer, slit lamp biomicroscopy, and home vision test trial sets.'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Multi-Shop Architecture & Data Isolation Guarantee */}
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: 800, fontSize: '0.88rem', marginBottom: '6px' }}>
                    <ShieldCheck size={18} />
                    Multi-Shop Independent Data Isolation
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#15803d', lineHeight: 1.5 }}>
                    Each optical shop (e.g. Swathi Opticals and other authorized stores) operates as an independent business entity. Your spectacle frame inventory, customer orders, home trial bookings, and in-shop optometrist accounts are strictly isolated to your store account and never accessible by other optical retailers.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: OWNER SETTINGS & PASSWORD (Requirement 8) */}
          {activeTab === 'settings' && (
            <div style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Store & Owner Profile Card */}
              <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Owner Profile Settings
                </h2>
                <p style={{ margin: '0 0 1.25rem 0', color: '#64748b', fontSize: '0.84rem' }}>
                  Update your personal profile, optical dispensary details, and contact information.
                </p>

                {profileMsg && (
                  <div style={{
                    padding: '0.75rem',
                    borderRadius: '6px',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    background: profileMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                    color: profileMsg.type === 'success' ? '#15803d' : '#b91c1c'
                  }}>
                    {profileMsg.text}
                  </div>
                )}

                <form onSubmit={handleUpdateProfile}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Optical Shop Name</label>
                      <input
                        type="text"
                        required
                        value={profileForm.shop_name}
                        onChange={(e) => setProfileForm({ ...profileForm, shop_name: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Owner Full Name</label>
                      <input
                        type="text"
                        required
                        value={profileForm.owner_name}
                        onChange={(e) => setProfileForm({ ...profileForm, owner_name: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Mobile Contact</label>
                    <input
                      type="tel"
                      required
                      value={profileForm.mobile_number}
                      onChange={(e) => setProfileForm({ ...profileForm, mobile_number: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Store Address</label>
                    <textarea
                      rows="2"
                      required
                      value={profileForm.shop_address}
                      onChange={(e) => setProfileForm({ ...profileForm, shop_address: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    style={{
                      padding: '0.65rem 1.25rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    Save Profile Changes
                  </button>
                </form>
              </div>

              {/* Change Password Card (Requirement 8) */}
              <div style={{ background: '#ffffff', padding: '1.75rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Change Owner Account Password
                </h3>
                <p style={{ margin: '0 0 1.25rem 0', color: '#64748b', fontSize: '0.84rem' }}>
                  Ensure your optical store owner portal remains secure by setting a strong password.
                </p>

                {passwordMsg && (
                  <div style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    backgroundColor: passwordMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                    color: passwordMsg.type === 'success' ? '#15803d' : '#b91c1c'
                  }}>
                    {passwordMsg.text}
                  </div>
                )}

                <form onSubmit={handleChangePassword}>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                      Current Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Enter current password"
                      value={passwordForm.current_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                        New Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Enter new password"
                        value={passwordForm.new_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                        Confirm New Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Confirm new password"
                        value={passwordForm.confirm_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={passwordLoading}
                    style={{
                      padding: '0.65rem 1.5rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      cursor: passwordLoading ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {passwordLoading ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* EDIT PRODUCT MODAL (Requirement 1) */}
      {editModalOpen && editingProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '640px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Edit size={20} color="#0f2a56" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Edit Frame #{editingProduct.product_id}
                </h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {editSubmitMsg && (
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                backgroundColor: editSubmitMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: editSubmitMsg.type === 'success' ? '#15803d' : '#b91c1c'
              }}>
                {editSubmitMsg.text}
              </div>
            )}

            <form onSubmit={handleEditProductSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Brand</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.brand}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Frame Name</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Shape</label>
                  <select
                    value={editingProduct.shape}
                    onChange={(e) => setEditingProduct({ ...editingProduct, shape: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Round">Round</option>
                    <option value="Rectangle">Rectangle</option>
                    <option value="Square">Square</option>
                    <option value="Aviator">Aviator</option>
                    <option value="Cat-Eye">Cat-Eye</option>
                    <option value="Geometric">Geometric</option>
                    <option value="Oval">Oval</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Material</label>
                  <select
                    value={editingProduct.material}
                    onChange={(e) => setEditingProduct({ ...editingProduct, material: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Acetate">Acetate</option>
                    <option value="Titanium">Titanium</option>
                    <option value="Metal">Metal</option>
                    <option value="TR90">TR90 Polymer</option>
                    <option value="Wood">Wood</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Colour</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.color}
                    onChange={(e) => setEditingProduct({ ...editingProduct, color: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Stock Qty</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock_quantity}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock_quantity: parseInt(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>Frame Type</label>
                  <select
                    value={editingProduct.frame_type || 'Full Rim'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, frame_type: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Full Rim">Full Rim</option>
                    <option value="Semi-Rimless">Semi-Rimless</option>
                    <option value="Rimless">Rimless</option>
                  </select>
                </div>
              </div>

              {/* Photo & Gallery selection */}
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label style={{ fontSize: '0.80rem', fontWeight: 700, color: '#0f172a' }}>Real Spectacle Photo</label>
                  <button
                    type="button"
                    onClick={() => { setGalleryTarget('edit'); setShowGalleryPicker(true); }}
                    style={{
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Change from Gallery
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <img
                    src={editingProduct.front_image}
                    alt={editingProduct.name}
                    style={{ width: '64px', height: '40px', objectFit: 'contain', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '2px' }}
                    onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                  />
                  <input
                    type="text"
                    value={editingProduct.front_image}
                    onChange={(e) => setEditingProduct({ ...editingProduct, front_image: e.target.value })}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  style={{
                    padding: '0.65rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.65rem 1.5rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REAL FRAMES GALLERY MODAL (Requirement 1 - Real optical spectacle photos) */}
      {showGalleryPicker && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '820px',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.25)',
            border: '1px solid #e2e8f0',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Glasses size={20} color="#0f2a56" />
                  Real Optical Spectacle Photos Gallery
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                  Click on any real optical spectacle frame to set it for your product.
                </p>
              </div>
              <button
                onClick={() => setShowGalleryPicker(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              padding: '1.5rem',
              overflowY: 'auto',
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
              gap: '12px',
              backgroundColor: '#ffffff'
            }}>
              {realGallery.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  Loading real spectacle gallery...
                </div>
              ) : (
                realGallery.map((imgUrl, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      if (galleryTarget === 'add') {
                        setSingleForm((prev) => ({
                          ...prev,
                          front_image: imgUrl,
                          side_image: imgUrl,
                          angled_image: imgUrl
                        }));
                      } else if (galleryTarget === 'edit') {
                        setEditingProduct((prev) => ({
                          ...prev,
                          front_image: imgUrl
                        }));
                      }
                      setShowGalleryPicker(false);
                    }}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '8px',
                      cursor: 'pointer',
                      textAlign: 'center',
                      backgroundColor: '#f8fafc',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#0f2a56';
                      e.currentTarget.style.boxShadow = '0 4px 6px rgba(13, 118, 101, 0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#e2e8f0';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <img
                      src={imgUrl}
                      alt={`Optical frame ${i}`}
                      style={{ width: '100%', height: '60px', objectFit: 'contain' }}
                      onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                    />
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {imgUrl.split('/').pop()}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', textAlign: 'right' }}>
              <button
                onClick={() => setShowGalleryPicker(false)}
                style={{
                  padding: '0.5rem 1.25rem',
                  background: '#64748b',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Close Gallery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER REJECTION MODAL */}
      {orderRejectionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#b91c1c' }}>
              Reject Order #{orderRejectionModal.order_number}
            </h3>
            <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
              Please provide a clear reason for rejecting this customer order. The reason will be notified to the customer immediately.
            </p>
            <textarea
              rows="3"
              required
              placeholder="e.g. Frame temporarily out of stock; supplier restocking in 3 days."
              value={orderRejectionReason}
              onChange={(e) => setOrderRejectionReason(e.target.value)}
              style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box', marginBottom: '1rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => { setOrderRejectionModal(null); setOrderRejectionReason(''); }}
                style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', color: '#475569' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!orderRejectionReason.trim()) {
                    alert('Please enter a rejection reason.');
                    return;
                  }
                  handleUpdateOrderStatus(orderRejectionModal.id, 'Rejected', orderRejectionReason.trim());
                }}
                style={{ padding: '0.5rem 1.25rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW ORDER PRESCRIPTION & CUSTOMER REQUIREMENTS MODAL */}
      {viewOrderPrescription && (() => {
        const o = viewOrderPrescription;
        const rx = o.prescription_details || {};
        const odSph = rx.od_sph || rx.OD?.sph || rx.od?.sph || rx.right_sph || '-';
        const odCyl = rx.od_cyl || rx.OD?.cyl || rx.od?.cyl || rx.right_cyl || '-';
        const odAxis = rx.od_axis || rx.OD?.axis || rx.od?.axis || rx.right_axis || '-';
        const odAdd = rx.od_add || rx.OD?.add || rx.od?.add || rx.right_add || '-';
        const osSph = rx.os_sph || rx.OS?.sph || rx.os?.sph || rx.left_sph || '-';
        const osCyl = rx.os_cyl || rx.OS?.cyl || rx.os?.cyl || rx.left_cyl || '-';
        const osAxis = rx.os_axis || rx.OS?.axis || rx.os?.axis || rx.left_axis || '-';
        const osAdd = rx.os_add || rx.OS?.add || rx.os?.add || rx.left_add || '-';
        const hasStructuredRx = (odSph !== '-' || osSph !== '-' || odCyl !== '-' || osCyl !== '-');

        return (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}>
            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
              border: '1px solid #e2e8f0',
              padding: '1.75rem'
            }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                      Customer Requirements & Prescription
                    </h3>
                    <span style={{ padding: '2px 8px', borderRadius: '6px', background: '#e0f2fe', color: '#0369a1', fontSize: '0.72rem', fontWeight: 800 }}>
                      Order #{o.order_number}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px' }}>
                    Placed on {o.created_at || 'Recent'} • Status: <strong style={{ color: '#0f2a56' }}>{o.status}</strong>
                  </div>
                </div>
                <button
                  onClick={() => setViewOrderPrescription(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* 1. Customer & Delivery Information */}
              <div style={{ background: '#f8fafc', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                  Customer Details & Delivery Address
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', fontSize: '0.82rem' }}>
                  <div>
                    <span style={{ color: '#64748b' }}>Name: </span>
                    <strong style={{ color: '#0f172a' }}>{o.customer_name}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Phone: </span>
                    <strong style={{ color: '#0f172a' }}>{o.customer_phone}</strong>
                  </div>
                  {o.customer_email && (
                    <div>
                      <span style={{ color: '#64748b' }}>Email: </span>
                      <strong style={{ color: '#0f172a' }}>{o.customer_email}</strong>
                    </div>
                  )}
                  <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                    <MapPin size={14} color="#0f2a56" style={{ flexShrink: 0 }} />
                    <span style={{ color: '#334155', fontWeight: 600 }}>{o.customer_address || 'Customer address on profile'}</span>
                  </div>
                </div>
              </div>

              {/* 2. Frame & Order Details */}
              <div style={{ background: '#ffffff', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  Selected Frame Specifications
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div style={{ width: '60px', height: '42px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                    <img
                      src={o.product_image || '/frames/kaggle/0_mt6960_0.png'}
                      alt={o.product_name}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.90rem' }}>
                      {o.brand ? `${o.brand} ` : ''}{o.frame_model || o.product_name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      Colour: <strong style={{ color: '#334155' }}>{o.color || 'Standard'}</strong> • Material: <strong style={{ color: '#334155' }}>{o.material || 'Acetate'}</strong> • Size: {o.dimensions || '52-18-140 mm'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 700, marginTop: '2px' }}>
                      Price: ₹{o.unit_price || o.price || o.total_amount} × {o.quantity || 1} = Total ₹{o.total_amount}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Customer Eyewear Requirements Answers */}
              <div style={{ background: '#f0fdf4', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid #bbf7d0', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  Customer Eyewear Requirements
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', fontSize: '0.80rem' }}>
                  {/* Glasses Purpose */}
                  <div>
                    <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Purpose of Glasses:</div>
                    <div style={{ fontWeight: 800, color: '#0f172a', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#e0e7ff', color: '#4338ca', fontSize: '0.76rem' }}>
                        🎯 {o.glasses_purpose || 'Standard / Daily use'}
                      </span>
                    </div>
                  </div>

                  {/* Vision Test Required */}
                  <div>
                    <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Home Vision Test Required:</div>
                    <div style={{ fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                      {o.is_vision_test_required ? (
                        <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#fef3c7', color: '#b45309', fontSize: '0.76rem' }}>
                          Yes, Vision Test Booked
                        </span>
                      ) : (
                        <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#f1f5f9', color: '#475569', fontSize: '0.76rem' }}>
                          No, Has Prescription
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vision Test Appointment Slot */}
                  {o.is_vision_test_required && (
                    <div style={{ gridColumn: '1 / -1', background: '#fffbeb', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                      <div style={{ color: '#92400e', fontWeight: 700, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Calendar size={14} />
                        <span>Booked Home Vision Test Appointment:</span>
                      </div>
                      <div style={{ color: '#78350f', fontWeight: 800, fontSize: '0.84rem', marginTop: '3px' }}>
                        Date: {o.vision_test_date || 'Pending confirmation'} {o.vision_test_time ? `• Time Slot: ${o.vision_test_time}` : ''}
                      </div>
                    </div>
                  )}

                  {/* Recent Prescription Status */}
                  <div>
                    <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Recent Eye Check Status (3 Months):</div>
                    <div style={{ fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                      {o.has_recent_prescription || (o.is_vision_test_required ? 'No (Vision test requested)' : 'Yes (within 3 months)')}
                    </div>
                  </div>

                  {/* Additional Notes */}
                  {o.customer_notes && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Customer Additional Notes:</div>
                      <div style={{ fontWeight: 600, color: '#0f172a', background: '#ffffff', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', marginTop: '3px' }}>
                        💬 {o.customer_notes}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Prescription Details / File */}
              <div style={{ background: '#f8fafc', padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  Prescription Details & Clinical Power
                </div>

                {hasStructuredRx ? (
                  <div style={{ overflowX: 'auto', marginBottom: '10px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'center', background: '#ffffff', borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', color: '#475569', fontWeight: 800 }}>
                          <th style={{ padding: '6px 8px', textAlign: 'left' }}>Eye</th>
                          <th style={{ padding: '6px 8px' }}>SPH</th>
                          <th style={{ padding: '6px 8px' }}>CYL</th>
                          <th style={{ padding: '6px 8px' }}>AXIS</th>
                          <th style={{ padding: '6px 8px' }}>ADD</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '6px 8px', fontWeight: 700, textAlign: 'left', color: '#0284c7' }}>Right (OD)</td>
                          <td style={{ padding: '6px 8px' }}>{odSph}</td>
                          <td style={{ padding: '6px 8px' }}>{odCyl}</td>
                          <td style={{ padding: '6px 8px' }}>{odAxis}</td>
                          <td style={{ padding: '6px 8px' }}>{odAdd}</td>
                        </tr>
                        <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '6px 8px', fontWeight: 700, textAlign: 'left', color: '#0f2a56' }}>Left (OS)</td>
                          <td style={{ padding: '6px 8px' }}>{osSph}</td>
                          <td style={{ padding: '6px 8px' }}>{osCyl}</td>
                          <td style={{ padding: '6px 8px' }}>{osAxis}</td>
                          <td style={{ padding: '6px 8px' }}>{osAdd}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : o.prescription_text ? (
                  <div style={{ marginBottom: '8px' }}>
                    <pre style={{ margin: 0, padding: '0.65rem', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.78rem', whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                      {o.prescription_text}
                    </pre>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.80rem', color: '#64748b', fontStyle: 'italic', marginBottom: '8px' }}>
                    {o.is_vision_test_required ? 'Prescription will be recorded by the visiting optometrist during the home vision test.' : 'Plain / Zero power frame or prescription provided directly.'}
                  </div>
                )}

                {/* Uploaded Document / File */}
                {o.prescription_url && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1' }}>
                    <a
                      href={o.prescription_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        background: '#e0f2fe',
                        color: '#0369a1',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textDecoration: 'none'
                      }}
                    >
                      <FileText size={14} />
                      <span>View Uploaded Prescription Document ↗</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div style={{ textAlign: 'right' }}>
                <button
                  onClick={() => setViewOrderPrescription(null)}
                  style={{ padding: '0.55rem 1.5rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* HOME TRIAL REJECTION MODAL */}
      {trialRejectionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#b91c1c' }}>
              Reject Home Trial Visit #{trialRejectionModal.appointment_id}
            </h3>
            <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
              Please state why this doorstep frame visit cannot be completed (e.g. representative unavailable, outside delivery perimeter).
            </p>
            <textarea
              rows="3"
              required
              placeholder="e.g. Requested time slot is outside our standard delivery hours."
              value={trialRejectionReason}
              onChange={(e) => setTrialRejectionReason(e.target.value)}
              style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box', marginBottom: '1rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => { setTrialRejectionModal(null); setTrialRejectionReason(''); }}
                style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', color: '#475569' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!trialRejectionReason.trim()) {
                    alert('Please enter a rejection reason.');
                    return;
                  }
                  handleUpdateHomeTrialStatus(trialRejectionModal.id, 'Rejected', trialRejectionReason.trim());
                }}
                style={{ padding: '0.5rem 1.25rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISION TEST REJECTION MODAL */}
      {visionTestRejectionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#b91c1c' }}>
              Reject Vision Test Appointment #{visionTestRejectionModal.appointment_id}
            </h3>
            <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
              Please state why this vision examination request cannot be confirmed (e.g. optometrist on leave, address outside service perimeter).
            </p>
            <textarea
              rows="3"
              required
              placeholder="e.g. Optometrist on emergency leave; please reschedule for tomorrow."
              value={visionTestRejectionReason}
              onChange={(e) => setVisionTestRejectionReason(e.target.value)}
              style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box', marginBottom: '1rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => { setVisionTestRejectionModal(null); setVisionTestRejectionReason(''); }}
                style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', color: '#475569' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!visionTestRejectionReason.trim()) {
                    alert('Please enter a rejection reason.');
                    return;
                  }
                  handleUpdateVisionTestStatus(visionTestRejectionModal.id, 'Rejected', visionTestRejectionReason.trim());
                }}
                style={{ padding: '0.5rem 1.25rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECORD FINAL FRAME SELECTION MODAL */}
      {finalFrameModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '620px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Record Customer's Final Frame Choice
                </h3>
                <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.82rem' }}>
                  Visit #{finalFrameModal.appointment_id} • Customer: {finalFrameModal.customer_name}
                </p>
              </div>
              <button
                onClick={() => setFinalFrameModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {finalFrameSubmitMsg && (
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                background: finalFrameSubmitMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: finalFrameSubmitMsg.type === 'success' ? '#15803d' : '#b91c1c'
              }}>
                {finalFrameSubmitMsg.text}
              </div>
            )}

            <form onSubmit={handleRecordFinalFrame}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Select the frame the customer chose from the home trial:
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px', marginBottom: '1.25rem' }}>
                {(finalFrameModal.selected_frames || []).map((f) => {
                  const frameIdStr = String(f.id || f.product_id);
                  const isSelected = String(selectedFinalFrameId) === frameIdStr;
                  return (
                    <div
                      key={frameIdStr}
                      onClick={() => setSelectedFinalFrameId(frameIdStr)}
                      style={{
                        border: isSelected ? '2px solid #0f2a56' : '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '10px',
                        cursor: 'pointer',
                        background: isSelected ? '#f0fdf4' : '#ffffff',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isSelected ? '#0f2a56' : '#64748b' }}>
                          {isSelected ? '✓ Selected' : 'Choose'}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800 }}>₹{f.price}</span>
                      </div>
                      <div style={{ height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '4px' }}>
                        <img
                          src={f.front_image || f.image || '/frames/kaggle/0_mt6960_0.png'}
                          alt={f.name}
                          style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                          onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                        />
                      </div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.brand} {f.name}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setFinalFrameModal(null)}
                  style={{ padding: '0.5rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedFinalFrameId}
                  style={{
                    padding: '0.5rem 1.5rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: selectedFinalFrameId ? 'pointer' : 'not-allowed',
                    opacity: selectedFinalFrameId ? 1 : 0.6
                  }}
                >
                  Confirm Final Selection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN OPTOMETRIST MODAL */}
      {assignDoctorModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              Assign In-Shop Optometrist
            </h3>
            <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.82rem' }}>
              Select an optometrist for Appointment #{assignDoctorModal.appointment_id} ({assignDoctorModal.customer_name}).
            </p>
            <form onSubmit={handleAssignVisionTestOptometrist}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Choose Optometrist
                </label>
                {doctors.length === 0 ? (
                  <div style={{ padding: '0.85rem', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.80rem' }}>
                    <div style={{ fontWeight: 700, marginBottom: '6px' }}>No in-shop optometrists registered yet for this store.</div>
                    <button
                      type="button"
                      onClick={() => {
                        setAssignDoctorModal(null);
                        setActiveTab('vision_tests');
                        setShowAddDoctorModal(true);
                      }}
                      style={{ padding: '0.45rem 0.85rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      + Add In-Shop Optometrist
                    </button>
                  </div>
                ) : (
                  <select
                    value={selectedDoctorIdToAssign}
                    onChange={(e) => setSelectedDoctorIdToAssign(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    <option value="">-- Select Optometrist --</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.qualification || 'Optometrist'}) - {d.available_days || 'Mon-Sat'}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setAssignDoctorModal(null)}
                  style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedDoctorIdToAssign}
                  style={{ padding: '0.5rem 1.25rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: selectedDoctorIdToAssign ? 'pointer' : 'not-allowed' }}
                >
                  Assign Practitioner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD CONFIRMED EXAM PRESCRIPTION MODAL */}
      {recordRxModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '680px',
            maxHeight: '92vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                  Record Confirmed Exam Prescription
                </h3>
                <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.82rem' }}>
                  Customer: <strong>{recordRxModal.customer_name}</strong> • Appointment #{recordRxModal.appointment_id}
                </p>
              </div>
              <button
                onClick={() => setRecordRxModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Regulatory standard note */}
            <div style={{ padding: '0.65rem 0.9rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.76rem', color: '#166534' }}>
              🛡️ <strong>Certified Refraction Record:</strong> Eye power is recorded following an actual physical refraction exam. The system never invents or estimates power from camera images.
            </div>

            {rxSubmitMsg && (
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                background: rxSubmitMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: rxSubmitMsg.type === 'success' ? '#15803d' : '#b91c1c'
              }}>
                {rxSubmitMsg.text}
              </div>
            )}

            <form onSubmit={handleRecordPrescription}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Examining Optometrist Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Rajesh Sharma, M.Optom"
                  value={rxForm.optometrist_name}
                  onChange={(e) => setRxForm({ ...rxForm, optometrist_name: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              {/* Refraction Table (OD / OS) */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto', marginBottom: '1rem' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left' }}>Eye</th>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>SPH (Sphere)</th>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>CYL (Cylinder)</th>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>AXIS (0-180°)</th>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>ADD (Near)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.65rem 0.75rem', fontWeight: 800, color: '#0f172a' }}>OD (Right Eye)</td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          value={rxForm.sph_od}
                          onChange={(e) => setRxForm({ ...rxForm, sph_od: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          value={rxForm.cyl_od}
                          onChange={(e) => setRxForm({ ...rxForm, cyl_od: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          max="180"
                          value={rxForm.axis_od}
                          onChange={(e) => setRxForm({ ...rxForm, axis_od: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          placeholder="+0.00"
                          value={rxForm.add_od}
                          onChange={(e) => setRxForm({ ...rxForm, add_od: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                    </tr>

                    <tr>
                      <td style={{ padding: '0.65rem 0.75rem', fontWeight: 800, color: '#0f172a' }}>OS (Left Eye)</td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          value={rxForm.sph_os}
                          onChange={(e) => setRxForm({ ...rxForm, sph_os: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          value={rxForm.cyl_os}
                          onChange={(e) => setRxForm({ ...rxForm, cyl_os: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          max="180"
                          value={rxForm.axis_os}
                          onChange={(e) => setRxForm({ ...rxForm, axis_os: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          step="0.25"
                          placeholder="+0.00"
                          value={rxForm.add_os}
                          onChange={(e) => setRxForm({ ...rxForm, add_os: e.target.value })}
                          style={{ width: '100%', padding: '0.4rem', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Pupillary Distance (IPD mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={rxForm.ipd_mm}
                    onChange={(e) => setRxForm({ ...rxForm, ipd_mm: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Clinical Findings & Notes
                  </label>
                  <input
                    type="text"
                    value={rxForm.notes}
                    onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
                    placeholder="e.g. Corrected to 6/6 OU. Anti-reflective lenses recommended."
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setRecordRxModal(null)}
                  style={{ padding: '0.55rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.55rem 1.5rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Save Confirmed Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW CONFIRMED PRESCRIPTION MODAL */}
      {viewRxModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '560px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#0f2a56', fontWeight: 800, textTransform: 'uppercase' }}>
                  Optical Examination Record
                </div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Confirmed Ophthalmic Prescription
                </h3>
              </div>
              <button
                onClick={() => setViewRxModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '0.80rem', color: '#64748b', marginBottom: '1rem' }}>
              Examined by <strong>{viewRxModal.optometrist_name}</strong> • {viewRxModal.shop_name} • {viewRxModal.recorded_at}
            </div>

            <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflowX: 'auto', marginBottom: '1rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #cbd5e1', color: '#475569', fontWeight: 700 }}>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'left' }}>Eye</th>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>SPH</th>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>CYL</th>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>AXIS</th>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>ADD</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.65rem 0.75rem', fontWeight: 800, color: '#0f172a' }}>Right (OD)</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center', fontWeight: 700 }}>{viewRxModal.right_eye_od?.sph > 0 ? `+${viewRxModal.right_eye_od?.sph}` : viewRxModal.right_eye_od?.sph} D</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.right_eye_od?.cyl} D</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.right_eye_od?.axis}°</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.right_eye_od?.add ? `+${viewRxModal.right_eye_od?.add}` : '—'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '0.65rem 0.75rem', fontWeight: 800, color: '#0f172a' }}>Left (OS)</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center', fontWeight: 700 }}>{viewRxModal.left_eye_os?.sph > 0 ? `+${viewRxModal.left_eye_os?.sph}` : viewRxModal.left_eye_os?.sph} D</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.left_eye_os?.cyl} D</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.left_eye_os?.axis}°</td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>{viewRxModal.left_eye_os?.add ? `+${viewRxModal.left_eye_os?.add}` : '—'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '6px', fontSize: '0.80rem', color: '#475569', marginBottom: '1.25rem' }}>
              <div><strong>Pupillary Distance (IPD):</strong> {viewRxModal.ipd_mm ? `${viewRxModal.ipd_mm} mm` : '63.0 mm'}</div>
              <div style={{ marginTop: '4px' }}><strong>Clinical Notes:</strong> {viewRxModal.clinical_notes || 'Full refraction completed.'}</div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                onClick={() => setViewRxModal(null)}
                style={{ padding: '0.5rem 1.25rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT IN-SHOP OPTOMETRIST DETAILS MODAL (Requirement 4) */}
      {editOptometristModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Edit Optometrist: {editOptometristModal.name}
                </h3>
                <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.78rem' }}>
                  Update practitioner credentials, working schedule, and account status.
                </p>
              </div>
              <button
                onClick={() => setEditOptometristModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateOptometrist}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Optometrist Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editOptometristForm.name}
                  onChange={(e) => setEditOptometristForm({ ...editOptometristForm, name: e.target.value })}
                  style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Email (Individual Login ID) *
                  </label>
                  <input
                    type="email"
                    required
                    value={editOptometristForm.email}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, email: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={editOptometristForm.mobile}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, mobile: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Qualification *
                  </label>
                  <input
                    type="text"
                    required
                    value={editOptometristForm.qualification}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, qualification: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={editOptometristForm.specialization}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, specialization: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Profile Photo URL
                </label>
                <input
                  type="text"
                  placeholder="https://... or /photos/optometrist.png"
                  value={editOptometristForm.profile_photo || ''}
                  onChange={(e) => setEditOptometristForm({ ...editOptometristForm, profile_photo: e.target.value })}
                  style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Reset Login Password (leave blank to keep unchanged)
                </label>
                <input
                  type="password"
                  placeholder="Enter new password to reset"
                  value={editOptometristForm.password || ''}
                  onChange={(e) => setEditOptometristForm({ ...editOptometristForm, password: e.target.value })}
                  style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Available Working Days
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mon,Tue,Wed,Thu,Fri,Sat"
                    value={editOptometristForm.available_days}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, available_days: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Working Hours
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 09:00 AM - 06:00 PM"
                    value={editOptometristForm.available_hours}
                    onChange={(e) => setEditOptometristForm({ ...editOptometristForm, available_hours: e.target.value })}
                    style={{ width: '100%', padding: '0.60rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={editOptometristForm.is_active !== false}
                      onChange={(e) => setEditOptometristForm({ ...editOptometristForm, is_active: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#0f2a56', cursor: 'pointer' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Account Active</div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Allow portal login access</div>
                    </div>
                  </label>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={editOptometristForm.is_available !== false}
                      onChange={(e) => setEditOptometristForm({ ...editOptometristForm, is_available: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#0f2a56', cursor: 'pointer' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Available on Schedule</div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Available for visit bookings</div>
                    </div>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditOptometristModal(null)}
                  style={{ padding: '0.60rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem', color: '#475569', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.60rem 1.5rem', background: '#0f2a56', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Save Optometrist Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAddDoctorModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Stethoscope size={22} color="#0f2a56" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Add In-Shop Optometrist
                </h3>
              </div>
              <button
                onClick={() => setShowAddDoctorModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {doctorSubmitMsg && (
              <div style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                backgroundColor: doctorSubmitMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: doctorSubmitMsg.type === 'success' ? '#15803d' : '#b91c1c'
              }}>
                {doctorSubmitMsg.text}
              </div>
            )}

            <form onSubmit={handleAddDoctorSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Optometrist Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. S. Ramanathan, B.Optom"
                  value={newDoctorForm.name}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Email (Login ID) *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="doctor@eyereach.com"
                    value={newDoctorForm.email}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, email: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={newDoctorForm.mobile}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, mobile: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Qualification *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. B.Optom, M.Optom, FAAO"
                    value={newDoctorForm.qualification}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, qualification: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Registration No.
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. KA-OPT-2022-9102"
                    value={newDoctorForm.registration_number}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, registration_number: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Specialization
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clinical Optometry & Ophthalmic Dispenser"
                  value={newDoctorForm.specialization}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, specialization: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Profile Photo URL
                </label>
                <input
                  type="text"
                  placeholder="https://... or /photos/optometrist.png"
                  value={newDoctorForm.profile_photo || ''}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, profile_photo: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Available Working Days
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mon,Tue,Wed,Thu,Fri,Sat"
                    value={newDoctorForm.available_days || 'Mon,Tue,Wed,Thu,Fri,Sat'}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, available_days: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Working Hours
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 09:00 AM - 06:00 PM"
                    value={newDoctorForm.available_hours || '09:00 AM - 06:00 PM'}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, available_hours: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newDoctorForm.is_active !== false}
                      onChange={(e) => setNewDoctorForm({ ...newDoctorForm, is_active: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#0f2a56', cursor: 'pointer' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Account Active</div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Allow portal login access</div>
                    </div>
                  </label>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newDoctorForm.is_available !== false}
                      onChange={(e) => setNewDoctorForm({ ...newDoctorForm, is_available: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#0f2a56', cursor: 'pointer' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Available for Visits</div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b' }}>Available for visit bookings</div>
                    </div>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  Portal Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Set login password for optometrist portal"
                  value={newDoctorForm.password}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, password: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddDoctorModal(false)}
                  style={{
                    padding: '0.65rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.65rem 1.5rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  Link Practitioner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER PREFERENCES MODAL (WISHLIST, CART, HOME TRIAL) - Requirement 6 */}
      {customerPreferencesModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '860px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
            padding: '1.75rem'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Heart size={22} color="#0f2a56" />
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    Customer Frame Preferences & Home Trial Kit
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '6px', fontSize: '0.82rem', color: '#64748b', flexWrap: 'wrap' }}>
                  <span><strong>Customer:</strong> {customerPreferencesModal.full_name || customerPreferencesModal.customer_name || 'Customer'}</span>
                  <span><strong>Mobile:</strong> {customerPreferencesModal.mobile_number || customerPreferencesModal.customer_phone || '—'}</span>
                  <span><strong>Scheduled:</strong> {customerPreferencesModal.appointment_date} {customerPreferencesModal.appointment_time}</span>
                </div>
                <div style={{ fontSize: '0.80rem', color: '#475569', marginTop: '4px' }}>
                  <MapPin size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }} />
                  {customerPreferencesModal.home_address || customerPreferencesModal.customer_address || '—'}
                </div>
              </div>
              <button
                onClick={() => setCustomerPreferencesModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            {customerPreferencesLoading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#0f2a56', fontWeight: 700 }}>
                Loading verified customer preferences from store database...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                {/* 1. Frames Selected for Home Trial */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Eye size={16} color="#0f2a56" />
                      Frames Selected for Home Trial ({(customerPreferencesModal.selected_frames || []).length})
                    </h4>
                    <span style={{ fontSize: '0.72rem', color: '#0f2a56', fontWeight: 700, background: '#f0fdf4', padding: '2px 8px', borderRadius: '4px' }}>
                      Requested by Customer for Doorstep Try-On
                    </span>
                  </div>

                  {(!customerPreferencesModal.selected_frames || customerPreferencesModal.selected_frames.length === 0) ? (
                    <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.82rem', textAlign: 'center' }}>
                      No specific frames pre-selected for this home trial.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
                      {customerPreferencesModal.selected_frames.map((frame, idx) => (
                        <div key={idx} style={{ background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '0.85rem', display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <img
                            src={frame.front_image || '/frames/frame_001.svg'}
                            alt={frame.name || 'Frame'}
                            style={{ width: '64px', height: '48px', objectFit: 'contain', background: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '2px', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {frame.name || 'Spectacle Frame'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {frame.brand || 'EyeReach'} • {frame.product_id || frame.id || '—'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                              {frame.color || 'Black'} | {frame.material || 'Acetate'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#0369a1', marginTop: '1px' }}>
                              Dims: {frame.dimensions || '50-18-140 mm'}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                              <span style={{ fontWeight: 800, color: '#0f2a56', fontSize: '0.84rem' }}>
                                ₹{frame.price ? Number(frame.price).toLocaleString('en-IN') : '1,999'}
                              </span>
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: frame.in_stock !== false ? '#dcfce7' : '#fee2e2',
                                color: frame.in_stock !== false ? '#15803d' : '#b91c1c'
                              }}>
                                {frame.in_stock !== false ? `In Stock (${frame.stock_quantity ?? 5})` : 'Out of Stock'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Customer Saved Wishlist & Liked Frames */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Heart size={16} color="#e11d48" />
                      Customer Wishlist & Saved Favourites ({(customerPreferencesModal.wishlist_frames || []).length})
                    </h4>
                    <span style={{ fontSize: '0.72rem', color: '#be123c', fontWeight: 700, background: '#fff1f2', padding: '2px 8px', borderRadius: '4px' }}>
                      Recommended to Carry for Home Comparison
                    </span>
                  </div>

                  {(!customerPreferencesModal.wishlist_frames || customerPreferencesModal.wishlist_frames.length === 0) ? (
                    <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.82rem', textAlign: 'center' }}>
                      No additional frames in customer's wishlist at this time.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
                      {customerPreferencesModal.wishlist_frames.map((frame, idx) => (
                        <div key={idx} style={{ background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '0.85rem', display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <img
                            src={frame.front_image || '/frames/frame_001.svg'}
                            alt={frame.name || 'Frame'}
                            style={{ width: '64px', height: '48px', objectFit: 'contain', background: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '2px', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {frame.name || 'Spectacle Frame'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {frame.brand || 'EyeReach'} • {frame.product_id || frame.id || '—'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                              {frame.color || 'Black'} | {frame.material || 'Acetate'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#0369a1', marginTop: '1px' }}>
                              Dims: {frame.dimensions || '50-18-140 mm'}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                              <span style={{ fontWeight: 800, color: '#0f2a56', fontSize: '0.84rem' }}>
                                ₹{frame.price ? Number(frame.price).toLocaleString('en-IN') : '1,999'}
                              </span>
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: frame.in_stock !== false ? '#dcfce7' : '#fee2e2',
                                color: frame.in_stock !== false ? '#15803d' : '#b91c1c'
                              }}>
                                {frame.in_stock !== false ? `In Stock (${frame.stock_quantity ?? 5})` : 'Out of Stock'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Customer Active Shopping Cart Items */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ShoppingCart size={16} color="#0284c7" />
                      Customer Shopping Cart Items ({(customerPreferencesModal.cart_frames || []).length})
                    </h4>
                    <span style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 700, background: '#e0f2fe', padding: '2px 8px', borderRadius: '4px' }}>
                      Items Prepared in Online Cart
                    </span>
                  </div>

                  {(!customerPreferencesModal.cart_frames || customerPreferencesModal.cart_frames.length === 0) ? (
                    <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', color: '#64748b', fontSize: '0.82rem', textAlign: 'center' }}>
                      No items currently held in customer cart.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
                      {customerPreferencesModal.cart_frames.map((frame, idx) => (
                        <div key={idx} style={{ background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '0.85rem', display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <img
                            src={frame.front_image || '/frames/frame_001.svg'}
                            alt={frame.name || 'Frame'}
                            style={{ width: '64px', height: '48px', objectFit: 'contain', background: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '2px', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {frame.name || 'Spectacle Frame'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {frame.brand || 'EyeReach'} • {frame.product_id || frame.id || '—'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                              {frame.color || 'Black'} | {frame.material || 'Acetate'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#0369a1', marginTop: '1px' }}>
                              Dims: {frame.dimensions || '50-18-140 mm'}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                              <span style={{ fontWeight: 800, color: '#0f2a56', fontSize: '0.84rem' }}>
                                ₹{frame.price ? Number(frame.price).toLocaleString('en-IN') : '1,999'}
                              </span>
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: frame.in_stock !== false ? '#dcfce7' : '#fee2e2',
                                color: frame.in_stock !== false ? '#15803d' : '#b91c1c'
                              }}>
                                {frame.in_stock !== false ? `In Stock (${frame.stock_quantity ?? 5})` : 'Out of Stock'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginTop: '1.75rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setCustomerPreferencesModal(null)}
                style={{
                  padding: '0.60rem 1.5rem',
                  background: '#0f2a56',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Close Customer Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- SHOP OWNER CASH COLLECTION CONFIRMATION MODAL ----------------- */}
      {cashConfirmModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          zIndex: 1100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '500px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={22} color="#0f2a56" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Confirm Physical Cash Collection
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCashConfirmModal(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.45 }}>
              Confirm physical receipt of cash for {cashConfirmModal.type === 'order' ? 'Order' : 'Appointment'}{' '}
              <strong>#{cashConfirmModal.item.order_number || cashConfirmModal.item.appointment_code || cashConfirmModal.item.appointment_id || cashConfirmModal.item.id}</strong>.
              This will transition payment status to <strong>PAID</strong> and generate an official paid receipt.
            </p>

            <form onSubmit={handleSubmitCashConfirm}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={cashForm.amount}
                  onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.90rem', fontWeight: 800, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Cash Received By (Collector Name / Role) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Store Manager, Visiting Optometrist"
                  value={cashForm.collector_name}
                  onChange={(e) => setCashForm({ ...cashForm, collector_name: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Cash Reference / Transaction Memo
                </label>
                <input
                  type="text"
                  value={cashForm.transaction_id}
                  onChange={(e) => setCashForm({ ...cashForm, transaction_id: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Internal Store Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Cash collected upon home delivery verification"
                  value={cashForm.notes}
                  onChange={(e) => setCashForm({ ...cashForm, notes: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                />
              </div>

              {cashSuccessMsg && (
                <div style={{ background: '#dcfce7', border: '1px solid #86efac', padding: '0.75rem', borderRadius: '8px', color: '#15803d', fontSize: '0.80rem', fontWeight: 700, marginBottom: '1rem' }}>
                  ✓ {cashSuccessMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setCashConfirmModal(null)}
                  style={{
                    padding: '0.6rem 1.15rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cashSubmitting}
                  style={{
                    padding: '0.6rem 1.35rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: cashSubmitting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>{cashSubmitting ? 'Confirming...' : 'Confirm Cash Collection'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- SHOP OWNER DETAILED RECEIPT VIEW MODAL ----------------- */}
      {selectedShopReceiptForView && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.8)',
          zIndex: 1100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '650px',
            width: '100%',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc'
            }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
                Store Copy: {selectedShopReceiptForView.type === 'appointment' ? 'Appointment Confirmation' : 'Payment Receipt'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleDownloadShopReceiptPdf(selectedShopReceiptForView.receipt, selectedShopReceiptForView.type)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '0.4rem 0.75rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Download size={13} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintShopReceipt(selectedShopReceiptForView.receipt, selectedShopReceiptForView.type)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '0.4rem 0.75rem',
                    background: '#ffffff',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Printer size={13} />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedShopReceiptForView(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Document Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', background: '#f1f5f9' }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '12px',
                padding: '2rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f2a56', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f2a56', letterSpacing: '-0.5px' }}>
                      EyeReach
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Optical Store Management & Dispensing Network
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '4px' }}>
                      Store: <strong>{selectedShopReceiptForView.receipt.shop_name}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      background: selectedShopReceiptForView.type === 'appointment' ? '#dcfce7' : ((selectedShopReceiptForView.receipt.payment_status || '').toUpperCase() === 'PAID' ? '#dcfce7' : '#fef3c7'),
                      color: selectedShopReceiptForView.type === 'appointment' ? '#15803d' : ((selectedShopReceiptForView.receipt.payment_status || '').toUpperCase() === 'PAID' ? '#15803d' : '#b45309')
                    }}>
                      {selectedShopReceiptForView.type === 'appointment' ? (selectedShopReceiptForView.receipt.appointment_status || 'CONFIRMED') : (selectedShopReceiptForView.receipt.payment_status || 'PAID')}
                    </span>
                    <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#0f172a', marginTop: '6px' }}>
                      {selectedShopReceiptForView.receipt.receipt_number}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      Issued: {selectedShopReceiptForView.receipt.confirmation_date || (selectedShopReceiptForView.receipt.created_at ? new Date(selectedShopReceiptForView.receipt.created_at).toLocaleDateString() : 'N/A')}
                    </div>
                  </div>
                </div>

                {/* Info Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '1.25rem' }}>
                  <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, textTransform: 'uppercase', color: '#475569', fontSize: '0.70rem', marginBottom: '4px' }}>
                      Customer Record
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedShopReceiptForView.receipt.customer_name}</div>
                    <div style={{ color: '#475569' }}>📞 {selectedShopReceiptForView.receipt.customer_phone}</div>
                    {selectedShopReceiptForView.receipt.customer_email && <div style={{ color: '#475569' }}>✉️ {selectedShopReceiptForView.receipt.customer_email}</div>}
                    {selectedShopReceiptForView.receipt.appointment_location && (
                      <div style={{ color: '#64748b', marginTop: '2px' }}>📍 {selectedShopReceiptForView.receipt.appointment_location}</div>
                    )}
                  </div>

                  <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, textTransform: 'uppercase', color: '#475569', fontSize: '0.70rem', marginBottom: '4px' }}>
                      Store Information
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedShopReceiptForView.receipt.shop_name}</div>
                    {selectedShopReceiptForView.receipt.shop_phone && <div style={{ color: '#475569' }}>📞 {selectedShopReceiptForView.receipt.shop_phone}</div>}
                    {selectedShopReceiptForView.receipt.shop_address && <div style={{ color: '#64748b' }}>📍 {selectedShopReceiptForView.receipt.shop_address}</div>}
                    {selectedShopReceiptForView.type === 'appointment' && (
                      <div style={{ color: '#0f2a56', fontWeight: 700, marginTop: '2px' }}>
                        Optometrist: {selectedShopReceiptForView.receipt.doctor_name || 'Designated Optometrist'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Particulars Table */}
                {selectedShopReceiptForView.type === 'appointment' ? (
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.80rem', marginBottom: '1rem' }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1', textAlign: 'left', color: '#334155' }}>
                          <th style={{ padding: '8px 10px' }}>Service Category</th>
                          <th style={{ padding: '8px 10px' }}>Appointment Code</th>
                          <th style={{ padding: '8px 10px' }}>Scheduled Date</th>
                          <th style={{ padding: '8px 10px' }}>Slot Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 700 }}>
                            {selectedShopReceiptForView.receipt.service_type === 'frame_trial' ? 'Doorstep Frame Trial' : selectedShopReceiptForView.receipt.service_type === 'vision_test' ? 'Home Vision Test' : 'Doorstep Optical Service'}
                          </td>
                          <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{selectedShopReceiptForView.receipt.appointment_code}</td>
                          <td style={{ padding: '8px 10px' }}>{selectedShopReceiptForView.receipt.appointment_date}</td>
                          <td style={{ padding: '8px 10px' }}>{selectedShopReceiptForView.receipt.appointment_time}</td>
                        </tr>
                      </tbody>
                    </table>

                    {selectedShopReceiptForView.receipt.reschedule_history && (
                      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '0.65rem 0.85rem', borderRadius: '6px', fontSize: '0.74rem', color: '#1d4ed8', marginBottom: '1rem' }}>
                        <strong>Reschedule Record:</strong> {selectedShopReceiptForView.receipt.reschedule_history}
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.80rem', marginBottom: '1rem' }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1', textAlign: 'left', color: '#334155' }}>
                          <th style={{ padding: '8px 10px' }}>Description</th>
                          <th style={{ padding: '8px 10px' }}>Reference</th>
                          <th style={{ padding: '8px 10px' }}>Mode</th>
                          <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 700 }}>{selectedShopReceiptForView.receipt.description}</td>
                          <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{selectedShopReceiptForView.receipt.order_number || selectedShopReceiptForView.receipt.appointment_code || 'N/A'}</td>
                          <td style={{ padding: '8px 10px' }}>{selectedShopReceiptForView.receipt.payment_method || 'Cash'}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, fontSize: '0.90rem' }}>
                            ₹{(selectedShopReceiptForView.receipt.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                        <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
                          <td colSpan={3} style={{ padding: '8px 10px', textAlign: 'right' }}>Total Amount:</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: '#0f2a56', fontSize: '0.95rem' }}>
                            ₹{(selectedShopReceiptForView.receipt.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {selectedShopReceiptForView.receipt.cash_collected_by && (
                      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '0.65rem 0.85rem', borderRadius: '6px', fontSize: '0.74rem', color: '#166534', marginBottom: '1rem' }}>
                        ✓ <strong>Verified Payment:</strong> Cash received and validated by <strong>{selectedShopReceiptForView.receipt.cash_collected_by}</strong>.
                      </div>
                    )}
                  </div>
                )}

                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '0.75rem', fontSize: '0.70rem', color: '#94a3b8', textAlign: 'center' }}>
                  Authentic EyeReach Digital Document • Verified Optical Network Certificate • Internal Store Audit Copy
                </div>
              </div>
            </div>

            <div style={{ padding: '0.85rem 1.5rem', borderTop: '1px solid #e2e8f0', textAlign: 'right', background: '#ffffff' }}>
              <button
                type="button"
                onClick={() => setSelectedShopReceiptForView(null)}
                style={{
                  padding: '0.55rem 1.25rem',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
