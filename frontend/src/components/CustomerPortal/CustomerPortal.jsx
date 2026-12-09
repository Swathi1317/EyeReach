import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Glasses,
  Search,
  Filter,
  Eye,
  RotateCw,
  ShoppingBag,
  Store,
  MapPin,
  Sparkles,
  User,
  CheckCircle,
  HelpCircle,
  SlidersHorizontal,
  ArrowRight,
  Calendar,
  Trash2,
  Check,
  Clock,
  AlertCircle,
  Stethoscope,
  ShoppingCart,
  Bell,
  FileText,
  Phone,
  Mail,
  Home,
  Plus,
  Minus,
  X,
  CheckCircle2,
  ShieldCheck,
  Download,
  Package,
  Truck,
  Printer,
  Edit3,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet
} from 'lucide-react';
import ProductDetailModal from '../ProductDetailModal';
import AiRequirementAssistantModal from './AiRequirementAssistantModal';

export default function CustomerPortal({
  customerUser,
  onOpenScan,
  onOpenTryOn,
  onOpenAppointment,
  detectedFaceData,
  autoOpenCart = false,
  onCartDrawerClosed,
  autoOpenCheckout = false,
  onCheckoutModalOpened
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [genderCategory, setGenderCategory] = useState('All');
  const [faceShapeCategory, setFaceShapeCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedMaterial, setSelectedMaterial] = useState('All');
  const [selectedPriceRange, setSelectedPriceRange] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductForDetail, setSelectedProductForDetail] = useState(null);

  // EyeReach Collection State (Wishlist)
  const [picks, setPicks] = useState([]);
  const [showPicksView, setShowPicksView] = useState(false);
  const [actionToast, setActionToast] = useState('');
  const [selectedForHomeVisit, setSelectedForHomeVisit] = useState(new Set());

  // Doctor Appointment State for Customer Dashboard
  const [customerAppointment, setCustomerAppointment] = useState(null);
  const [customerAppointments, setCustomerAppointments] = useState([]);
  const [refreshingAppointment, setRefreshingAppointment] = useState(false);

  // ----------------- NEW ENHANCEMENTS STATE -----------------

  // Profile Modal State
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: customerUser?.name || '',
    mobile: customerUser?.mobile || '',
    email: customerUser?.email || '',
    address: customerUser?.address || ''
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  // Cart State
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [trialCount, setTrialCount] = useState(0);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [pendingAutoCheckout, setPendingAutoCheckout] = useState(false);

  useEffect(() => {
    if (autoOpenCart) {
      fetchCart();
      setShowCartDrawer(true);
    }
  }, [autoOpenCart]);

  useEffect(() => {
    if (autoOpenCheckout) {
      setPendingAutoCheckout(true);
      fetchCart();
    }
  }, [autoOpenCheckout]);

  useEffect(() => {
    if (pendingAutoCheckout && cartItems.length > 0) {
      const missingReqItem = cartItems.find(i => !i.has_requirement);
      setPendingAutoCheckout(false);
      if (onCheckoutModalOpened) onCheckoutModalOpened();
      if (missingReqItem) {
        setShowCartDrawer(true);
        handleEditCartItemAnswers(missingReqItem);
      } else {
        setShowCartDrawer(false);
        setCheckoutModalOpen(true);
      }
    }
  }, [pendingAutoCheckout, cartItems]);

  const closeCartDrawer = () => {
    setShowCartDrawer(false);
    if (onCartDrawerClosed) onCartDrawerClosed();
  };

  // AI Requirement Assistant State (Process 5)
  const [showAiAssistantModal, setShowAiAssistantModal] = useState(false);
  const [aiAssistantTargetProduct, setAiAssistantTargetProduct] = useState(null);
  const [aiAssistantInitialRequirement, setAiAssistantInitialRequirement] = useState(null);
  const [aiAssistantEditCartItemId, setAiAssistantEditCartItemId] = useState(null);
  const [aiAssistantTriggerSource, setAiAssistantTriggerSource] = useState(null); // 'add_to_cart' | 'go_to_cart' | 'edit_cart_item'
  const [checkoutForm, setCheckoutForm] = useState({
    name: customerUser?.name || '',
    mobile: customerUser?.mobile || '',
    email: customerUser?.email || '',
    address: customerUser?.address || '',
    has_prescription: false,
    prescription_text: '',
    prescription_url: '',
    is_home_trial: false,
    notes: '',
    payment_method: 'Cash on Delivery',
    upi_id: '',
    card_number: '',
    card_expiry: '',
    card_cvv: '',
    net_banking_bank: 'HDFC Bank'
  });
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState(null);

  // Sync checkout customer contact fields when customerUser or modal opens
  useEffect(() => {
    if (customerUser || checkoutModalOpen) {
      setCheckoutForm((prev) => ({
        ...prev,
        name: prev.name || customerUser?.name || '',
        mobile: prev.mobile || customerUser?.mobile || '',
        email: prev.email || customerUser?.email || '',
        address: prev.address || customerUser?.address || ''
      }));
    }
  }, [customerUser, checkoutModalOpen]);

  // Customer Orders & Delivery Status (Correction 1 & 8)
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [confirmingOrderId, setConfirmingOrderId] = useState(null);

  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // Two Distinct Home Services Modal State
  const [showHomeServicesModal, setShowHomeServicesModal] = useState(false);
  const [serviceCategory, setServiceCategory] = useState('both'); // 'frame_trial' | 'vision_test' | 'both'
  const [visionTestOption, setVisionTestOption] = useState('new_test'); // 'existing_rx' | 'new_test'
  const [homeServiceForm, setHomeServiceForm] = useState({
    appointment_date: '',
    appointment_time: '10:30 AM',
    home_address: customerUser?.address || '',
    full_name: customerUser?.name || '',
    mobile_number: customerUser?.mobile || '',
    email: customerUser?.email || '',
    additional_message: '',
    // Existing prescription fields (if visionTestOption === 'existing_rx')
    sph_od: '',
    cyl_od: '',
    axis_od: '',
    add_od: '',
    sph_os: '',
    cyl_os: '',
    axis_os: '',
    add_os: '',
    rx_notes: '',
    rx_file_url: ''
  });
  const [homeServiceSubmitting, setHomeServiceSubmitting] = useState(false);
  const [homeServiceMsg, setHomeServiceMsg] = useState(null);

  // Dynamic Available Slots & Rescheduling/Cancellation State (Mentor Requirement 5)
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleModalAppt, setRescheduleModalAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:30 AM');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [cancelModalAppt, setCancelModalAppt] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [personalizedSuggestions, setPersonalizedSuggestions] = useState([]);

  // Receipts State (Part 1, 2, 3)
  const [showReceiptsModal, setShowReceiptsModal] = useState(false);
  const [receiptsTab, setReceiptsTab] = useState('appointments'); // 'appointments' | 'payments'
  const [appointmentReceipts, setAppointmentReceipts] = useState([]);
  const [paymentReceipts, setPaymentReceipts] = useState([]);
  const [receiptsLoading, setReceiptsLoading] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(null); // { receipt, type: 'appointment' | 'payment' }
  const [downloadingReceiptId, setDownloadingReceiptId] = useState(null);

  const fetchAvailableSlots = async (targetDate) => {
    if (!targetDate) return;
    setLoadingSlots(true);
    try {
      const shopParam = selectedShopId ? `&shop_id=${selectedShopId}` : '';
      const res = await axios.get(`/api/customer/available-slots?date=${targetDate}${shopParam}`);
      if (res.data?.slots) {
        setAvailableSlots(res.data.slots);
        const avail = res.data.slots.find(s => s.is_available);
        if (avail && !res.data.slots.some(s => s.slot_time === homeServiceForm.appointment_time && s.is_available)) {
          setHomeServiceForm(prev => ({ ...prev, appointment_time: avail.slot_time }));
        }
      }
    } catch (err) {
      console.warn('Failed to load dynamic slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  };

  const fetchRescheduleSlots = async (targetDate, shopId) => {
    if (!targetDate) return;
    try {
      const shopParam = shopId ? `&shop_id=${shopId}` : '';
      const res = await axios.get(`/api/customer/available-slots?date=${targetDate}${shopParam}`);
      if (res.data?.slots) {
        setRescheduleSlots(res.data.slots);
        const avail = res.data.slots.find(s => s.is_available);
        if (avail && !res.data.slots.some(s => s.slot_time === rescheduleTime && s.is_available)) {
          setRescheduleTime(avail.slot_time);
        }
      }
    } catch (err) {
      console.warn('Failed to load reschedule slots:', err);
    }
  };

  const handleCancelAppointment = async (apptId) => {
    if (!apptId) return;
    setCancelling(true);
    try {
      await axios.put(`/api/customer/appointments/${apptId}/cancel`, { reason: 'Cancelled by customer from portal' });
      alert('Your appointment has been cancelled successfully.');
      setCancelModalAppt(null);
      fetchCustomerAppointment();
      fetchNotifications();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to cancel appointment.');
    } finally {
      setCancelling(false);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleModalAppt || !rescheduleDate || !rescheduleTime) return;
    setRescheduleLoading(true);
    try {
      await axios.put(`/api/customer/appointments/${rescheduleModalAppt.id}/reschedule`, {
        new_date: rescheduleDate,
        new_time: rescheduleTime,
        reason: 'Rescheduled by customer from portal'
      });
      alert(`Appointment successfully rescheduled to ${rescheduleDate} at ${rescheduleTime}!`);
      setRescheduleModalAppt(null);
      fetchCustomerAppointment();
      fetchNotifications();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to reschedule appointment. The slot may be fully booked.');
    } finally {
      setRescheduleLoading(false);
    }
  };

  const fetchPersonalizedSuggestions = async () => {
    try {
      const params = {};
      if (customerUser?.mobile) params.customer_mobile = customerUser.mobile;
      const res = await axios.get('/api/customer/personalized-suggestions', { params });
      if (res.data?.suggestions) {
        setPersonalizedSuggestions(res.data.suggestions);
      }
    } catch (err) {
      console.warn('Failed to load personalized suggestions:', err);
    }
  };

  useEffect(() => {
    fetchPersonalizedSuggestions();
  }, [customerUser?.mobile]);

  useEffect(() => {
    if (showHomeServicesModal) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      const targetDate = homeServiceForm.appointment_date || tomorrowStr;
      if (!homeServiceForm.appointment_date) {
        setHomeServiceForm(prev => ({ ...prev, appointment_date: tomorrowStr }));
      }
      fetchAvailableSlots(targetDate);
    }
  }, [showHomeServicesModal]);

  // Prescription View Modal
  const [selectedPrescriptionView, setSelectedPrescriptionView] = useState(null);

  // Sync profile form when customerUser updates
  useEffect(() => {
    if (customerUser) {
      setProfileForm({
        name: customerUser.name || '',
        mobile: customerUser.mobile || '',
        email: customerUser.email || '',
        address: customerUser.address || ''
      });
      setCheckoutForm(prev => ({
        ...prev,
        name: customerUser.name || prev.name,
        mobile: customerUser.mobile || prev.mobile,
        email: customerUser.email || prev.email,
        address: customerUser.address || prev.address
      }));
      setHomeServiceForm(prev => ({
        ...prev,
        full_name: customerUser.name || prev.full_name,
        mobile_number: customerUser.mobile || prev.mobile_number,
        email: customerUser.email || prev.email,
        home_address: customerUser.address || prev.home_address
      }));
    }
  }, [customerUser]);

  // Fetch Cart from Backend
  const fetchCart = async () => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      const res = await axios.get('/api/customer/cart', { headers, params });
      if (res.data?.status === 'success') {
        setCartItems(res.data.items || []);
        setCartTotal(res.data.total_amount || 0);
        setTrialCount(res.data.trial_frames_count || 0);
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
    }
  };

  // Fetch Notifications from Backend
  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      const res = await axios.get('/api/customer/notifications', { headers, params });
      if (res.data?.status === 'success') {
        setNotifications(res.data.notifications || []);
        setUnreadNotifsCount(res.data.unread_count || 0);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  // Fetch Customer Orders from Backend
  const fetchCustomerOrders = async () => {
    try {
      setOrdersLoading(true);
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      const res = await axios.get('/api/customer/orders', { headers, params });
      if (res.data?.status === 'success') {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.error('Error fetching customer orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch customer receipts (Appointment Confirmations & Payment Receipts)
  const fetchCustomerReceipts = async () => {
    setReceiptsLoading(true);
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_phone: customerUser.mobile } : {};

      const [apptRes, payRes] = await Promise.all([
        axios.get('/api/customer/receipts/appointments', { headers, params }).catch(() => ({ data: [] })),
        axios.get('/api/customer/receipts/payments', { headers, params }).catch(() => ({ data: [] }))
      ]);

      if (Array.isArray(apptRes.data)) {
        setAppointmentReceipts(apptRes.data);
      }
      if (Array.isArray(payRes.data)) {
        setPaymentReceipts(payRes.data);
      }
    } catch (err) {
      console.warn('Error fetching customer receipts:', err);
    } finally {
      setReceiptsLoading(false);
    }
  };

  const handleDownloadReceiptPdf = async (receipt, type) => {
    try {
      setDownloadingReceiptId(receipt.id);
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_phone: customerUser.mobile } : {};
      const endpoint = type === 'appointment' ? 'appointments' : 'payments';
      const url = `/api/customer/receipts/${endpoint}/${receipt.id}/download`;

      const response = await axios.get(url, {
        headers,
        params,
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute(
        'download',
        `${type === 'appointment' ? 'Appointment_Confirmation' : 'Payment_Receipt'}_${receipt.receipt_number}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      showToast('Receipt PDF Downloaded');
    } catch (err) {
      alert('Failed to download PDF receipt. Please verify authentication.');
      console.error(err);
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const handlePrintReceipt = (receipt, type) => {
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
          <title>${receipt.receipt_number} - EyeReach Receipt</title>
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
              <div class="tagline">Smart Optical Care & Doorstep Vision Services</div>
              <p style="margin: 5px 0 0 0; font-size: 12px; color: #475569;">
                Partner Store: <strong>${receipt.shop_name || 'EyeReach Partner Store'}</strong>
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
            ${isAppt ? 'Official Appointment Confirmation Document' : 'Official Payment & Tax Invoice Receipt'}
          </h3>

          <div class="grid">
            <div class="card">
              <h4>Customer Information</h4>
              <p><strong>Name:</strong> ${receipt.customer_name || 'Valued Customer'}</p>
              <p><strong>Phone:</strong> ${receipt.customer_phone || 'N/A'}</p>
              ${receipt.customer_email ? `<p><strong>Email:</strong> ${receipt.customer_email}</p>` : ''}
              ${receipt.appointment_location ? `<p><strong>Location:</strong> ${receipt.appointment_location}</p>` : ''}
            </div>
            <div class="card">
              <h4>Optical Clinic & Provider</h4>
              <p><strong>Store:</strong> ${receipt.shop_name || 'EyeReach Partner Store'}</p>
              ${receipt.shop_phone ? `<p><strong>Phone:</strong> ${receipt.shop_phone}</p>` : ''}
              ${receipt.shop_address ? `<p><strong>Address:</strong> ${receipt.shop_address}</p>` : ''}
              ${isAppt && receipt.doctor_name ? `<p><strong>Assigned Optometrist:</strong> ${receipt.doctor_name}</p>` : ''}
            </div>
          </div>

          ${isAppt ? `
            <table>
              <thead>
                <tr>
                  <th>Service Type</th>
                  <th>Appointment Reference</th>
                  <th>Scheduled Date</th>
                  <th>Scheduled Time</th>
                  <th>Version</th>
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
            ${receipt.reschedule_history ? `<div style="font-size: 12px; color: #0284c7; background: #f0f9ff; padding: 10px; border-radius: 6px; margin-bottom: 15px;"><strong>Reschedule History:</strong> ${receipt.reschedule_history}</div>` : ''}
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
                  <td colspan="4" style="text-align: right;">Total Received:</td>
                  <td style="text-align: right; color: #0f2a56;">₹${(receipt.amount || 0).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
            ${receipt.cash_collected_by ? `<div style="font-size: 12px; color: #166534; background: #f0fdf4; padding: 10px; border-radius: 6px; margin-bottom: 15px;"><strong>Verified Payment:</strong> Cash payment collected and validated by <strong>${receipt.cash_collected_by}</strong>.</div>` : ''}
          `}

          <div class="footer">
            <p>This is an authentic computer-generated receipt issued by EyeReach in partnership with licensed optical dispensaries.</p>
            <p>For questions or assistance, please contact your optical store partner or EyeReach Customer Support.</p>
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

  useEffect(() => {
    setOrders([]);
    setCustomerAppointments([]);
    setCustomerAppointment(null);
    fetchCart();
    fetchNotifications();
    fetchCustomerOrders();
    fetchCustomerReceipts();
  }, [customerUser?.id, customerUser?.mobile]);

  // Fetch latest customer appointments from backend
  const fetchCustomerAppointment = async () => {
    try {
      if (customerUser && !customerUser.isGuest && (customerUser.id || customerUser.mobile || customerUser.email)) {
        const params = {};
        if (customerUser.id) params.customer_id = customerUser.id;
        if (customerUser.mobile) params.mobile_number = customerUser.mobile;
        if (customerUser.email) params.email = customerUser.email;
        const res = await axios.get('/api/appointments', { params });
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCustomerAppointments(res.data);
          setCustomerAppointment(res.data[0]);
          localStorage.setItem('eyereach_last_appointment_id', res.data[0].appointment_id);
        } else {
          setCustomerAppointments([]);
          setCustomerAppointment(null);
          localStorage.removeItem('eyereach_last_appointment_id');
        }
        return;
      }
      const storedApptId = localStorage.getItem('eyereach_last_appointment_id');
      if (storedApptId) {
        const res = await axios.get(`/api/appointments/${storedApptId}`);
        if (res.data) {
          setCustomerAppointment(res.data);
          setCustomerAppointments([res.data]);
        }
      }
    } catch (err) {
      // Quiet fallback if no appointment
    }
  };

  useEffect(() => {
    fetchCustomerAppointment();
  }, [customerUser?.id, customerUser?.mobile, customerUser?.email]);

  // Real-time bidirectional sync polling every 10s + tab focus refresh
  useEffect(() => {
    if (!customerUser?.id && !customerUser?.mobile && !customerAppointment?.appointment_id) return;
    const syncPortalState = () => {
      fetchCustomerAppointment();
      fetchCustomerOrders();
      fetchNotifications();
      fetchCustomerReceipts();
    };
    const timer = setInterval(syncPortalState, 10000);
    window.addEventListener('focus', syncPortalState);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', syncPortalState);
    };
  }, [customerUser?.mobile, customerUser?.email, customerAppointment?.appointment_id]);

  const handleManualRefreshAppointment = async () => {
    setRefreshingAppointment(true);
    try {
      await fetchCustomerAppointment();
      fetchNotifications();
    } catch (err) {
      console.error('Error refreshing appointment status:', err);
    } finally {
      setRefreshingAppointment(false);
    }
  };

  // Fetch registered shops
  const fetchShops = async () => {
    try {
      const res = await axios.get('/api/customer/shops');
      setShops(res.data || []);
    } catch (err) {
      console.error('Error fetching shops:', err);
    }
  };

  // Fetch catalog products
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/customer/products', {
        params: {
          gender: genderCategory !== 'All' ? genderCategory : undefined,
          face_shape: faceShapeCategory !== 'All' ? faceShapeCategory : undefined,
          shop_id: selectedShopId ? parseInt(selectedShopId) : undefined,
          search: searchQuery ? searchQuery.trim() : undefined
        }
      });
      setProducts(res.data || []);
    } catch (err) {
      console.error('Error fetching customer products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [genderCategory, faceShapeCategory, selectedShopId]);

  // Dynamic filter list for Material from current catalogue
  const availableMaterials = useMemo(() => {
    return ['All', ...new Set(products.map(p => p.material).filter(Boolean))];
  }, [products]);

  // Client-side filtering by Search Query (brand, shape, color, name), Material, and Price Range
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match = (p.name && p.name.toLowerCase().includes(q)) ||
                      (p.brand && p.brand.toLowerCase().includes(q)) ||
                      (p.color && p.color.toLowerCase().includes(q)) ||
                      (p.shape && p.shape.toLowerCase().includes(q)) ||
                      (p.material && p.material.toLowerCase().includes(q));
        if (!match) return false;
      }
      if (selectedMaterial !== 'All' && p.material !== selectedMaterial) return false;
      if (selectedPriceRange === 'under_2000' && p.price >= 2000) return false;
      if (selectedPriceRange === '2000_5000' && (p.price < 2000 || p.price > 5000)) return false;
      if (selectedPriceRange === 'above_5000' && p.price <= 5000) return false;
      return true;
    });
  }, [products, searchQuery, selectedMaterial, selectedPriceRange]);

  // Fetch saved customer picks from database
  const fetchPicks = async () => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      const res = await axios.get('/api/customer/picks', { headers, params });
      const list = res.data?.picks || [];
      setPicks(list);
      setSelectedForHomeVisit(new Set(list.map(p => String(p.product_id))));
    } catch (err) {
      console.error('Error fetching frame picks:', err);
    }
  };

  useEffect(() => {
    fetchPicks();
  }, [customerUser?.mobile]);

  const showToast = (msg) => {
    setActionToast(msg);
    setTimeout(() => {
      setActionToast('');
    }, 2800);
  };

  // Toggle Favorite in Wishlist
  const handleTogglePick = async (prod) => {
    const prodId = prod.product_id || prod.id;
    const isCurrentlyLiked = picks.some(p => String(p.product_id) === String(prodId));

    if (isCurrentlyLiked) {
      setPicks(prev => prev.filter(p => String(p.product_id) !== String(prodId)));
      showToast(`Removed "${prod.name}" from Wishlist`);
    } else {
      const newPick = {
        product_id: prodId,
        brand: prod.brand || 'EyeReach',
        name: prod.name,
        shape: prod.shape || 'Round',
        color: prod.color || 'Black',
        price: prod.price || 0,
        material: prod.material || 'Acetate',
        front_image: prod.front_image || prod.image || ''
      };
      setPicks(prev => [newPick, ...prev]);
      setSelectedForHomeVisit(prev => new Set([...prev, String(prodId)]));
      showToast(`Saved "${prod.name}" to Wishlist ❤️`);
    }

    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const payload = {
        customer_mobile: customerUser?.mobile || null,
        product_id: prodId,
        brand: prod.brand || 'EyeReach',
        name: prod.name,
        shape: prod.shape || 'Round',
        color: prod.color || 'Black',
        price: prod.price || 0,
        material: prod.material || 'Acetate',
        front_image: prod.front_image || prod.image || ''
      };
      const res = await axios.post('/api/customer/picks/toggle', payload, { headers });
      if (res.data?.picks) {
        setPicks(res.data.picks);
      }
    } catch (err) {
      console.error('Error toggling frame pick:', err);
      fetchPicks();
    }
  };

  const handleRemovePick = async (productId) => {
    const pId = String(productId);
    setPicks(prev => prev.filter(p => String(p.product_id) !== pId));
    setSelectedForHomeVisit(prev => {
      const next = new Set(prev);
      next.delete(pId);
      return next;
    });
    showToast('Removed frame from Wishlist');

    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post('/api/customer/picks/remove', {
        customer_mobile: customerUser?.mobile || null,
        product_id: parseInt(productId) || productId
      }, { headers });
      if (res.data?.picks) {
        setPicks(res.data.picks);
      }
    } catch (err) {
      console.error('Error removing pick:', err);
      fetchPicks();
    }
  };

  // Trigger AI Requirement Assistant on Add to Cart (Process 5)
  const handleTriggerAiAssistantForAddToCart = (prod) => {
    setAiAssistantTargetProduct(prod);
    setAiAssistantInitialRequirement(null);
    setAiAssistantEditCartItemId(null);
    setAiAssistantTriggerSource('add_to_cart');
    setShowAiAssistantModal(true);
  };

  // Trigger AI Requirement Assistant to Edit Cart Item Answers
  const handleEditCartItemAnswers = (item) => {
    setAiAssistantTargetProduct({
      id: item.product_id,
      name: item.name,
      brand: item.brand,
      price: item.price,
      front_image: item.front_image,
      shop_id: item.shop?.id || 1,
      color: item.color,
      shape: item.shape
    });
    setAiAssistantInitialRequirement(item.requirement);
    setAiAssistantEditCartItemId(item.id);
    setAiAssistantTriggerSource('edit_cart_item');
    setShowAiAssistantModal(true);
  };

  const handleViewPrescriptionDocument = async (fileUrl) => {
    if (!fileUrl) return;
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(fileUrl, { headers, responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error('Failed to load prescription document:', err);
      alert(err.response?.data?.detail || 'Unable to open prescription image.');
    }
  };

  // Open Shopping Cart directly (Customer Experience Fix)
  const handleOpenCartDrawer = () => {
    fetchCart();
    setShowCartDrawer(true);
  };

  // Keep backwards compatibility
  const handleTriggerAiAssistantForGoToCart = () => {
    fetchCart();
    setShowCartDrawer(true);
  };

  // Callback when AI Requirement Assistant is confirmed
  const handleAiAssistantConfirmed = (result) => {
    setShowAiAssistantModal(false);
    setAiAssistantTargetProduct(null);
    setAiAssistantInitialRequirement(null);
    setAiAssistantEditCartItemId(null);
    fetchCart();
    if (result?.targetProduct && !result?.alreadyAddedToCart && !result?.editMode) {
      handleAddToCart(result.targetProduct, result?.requestFrameTrial);
    }
    if (result?.goToCart) {
      setShowCartDrawer(true);
    }
  };

  // Validate cart items and proceed to checkout
  const handleProceedToCheckout = () => {
    if (!cartItems || cartItems.length === 0) {
      alert('Your cart is empty. Please select frames and answer the requirements.');
      return;
    }
    const missingReqItem = cartItems.find(i => !i.has_requirement);
    if (missingReqItem) {
      alert(`Please answer the required eyewear questions for "${missingReqItem.name}" before proceeding to checkout.`);
      handleEditCartItemAnswers(missingReqItem);
      return;
    }
    setShowCartDrawer(false);
    setCheckoutModalOpen(true);
  };

  // Add Item to Cart
  const handleAddToCart = async (prod, selectedForTrial = false) => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const payload = {
        product_id: prod.id,
        quantity: 1,
        selected_for_trial: selectedForTrial,
        customer_mobile: customerUser?.mobile || null
      };
      const res = await axios.post('/api/customer/cart', payload, { headers });
      showToast(`Added "${prod.name}" to Cart 🛒`);
      fetchCart();
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to add frame to cart.';
      alert(detail);
    }
  };

  // Move from Wishlist to Cart
  const handleMoveWishlistToCart = async (productId) => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post('/api/customer/cart/move-from-wishlist', {
        product_id: productId,
        customer_mobile: customerUser?.mobile || null
      }, { headers });
      showToast(res.data?.message || 'Moved frame to Cart 🛒');
      fetchCart();
      fetchPicks();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to move to cart.');
    }
  };

  // Update Cart Quantity
  const handleUpdateCartQuantity = async (itemId, newQty) => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`/api/customer/cart/${itemId}`, { quantity: newQty }, { headers });
      fetchCart();
    } catch (err) {
      console.error('Error updating quantity:', err);
    }
  };

  // Toggle Cart Item for Home Trial
  const handleToggleCartTrial = async (itemId, currentVal) => {
    if (!currentVal && trialCount >= 10) {
      alert('You can select a maximum of 10 spectacle frames for home trial.');
      return;
    }
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.put(`/api/customer/cart/${itemId}`, { selected_for_trial: !currentVal }, { headers });
      fetchCart();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update trial selection.');
    }
  };

  // Remove from Cart
  const handleRemoveFromCart = async (itemId) => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.delete(`/api/customer/cart/${itemId}`, { headers });
      showToast('Item removed from Cart');
      fetchCart();
    } catch (err) {
      console.error('Error removing from cart:', err);
    }
  };

  // Multi-Shop Cart Checkout
  const handleCheckoutCart = async (e) => {
    e.preventDefault();
    if (!checkoutForm.address?.trim() || checkoutForm.address.trim().length < 5) {
      alert('Please enter a valid residential delivery address.');
      return;
    }
    setCheckoutSubmitting(true);
    setCheckoutResult(null);
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const payload = {
        customer_name: checkoutForm.name.trim(),
        customer_phone: checkoutForm.mobile.trim(),
        customer_email: checkoutForm.email.trim(),
        customer_address: checkoutForm.address.trim(),
        has_prescription: checkoutForm.has_prescription,
        prescription_text: checkoutForm.prescription_text.trim() || null,
        prescription_url: checkoutForm.prescription_url.trim() || null,
        is_home_trial: checkoutForm.is_home_trial,
        notes: checkoutForm.notes.trim() || null,
        payment_method: checkoutForm.payment_method || 'Cash on Delivery'
      };
      const res = await axios.post('/api/customer/cart/checkout', payload, { headers });
      setCheckoutResult(res.data);
      fetchCart();
      fetchNotifications();
      fetchCustomerOrders();
      showToast('Orders successfully placed across optical shop partners!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Checkout failed. Please check inputs.');
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  // Save Customer Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.put('/api/customer/profile', profileForm, { headers });
      if (res.data?.token) {
        localStorage.setItem('smartframe_token', res.data.token);
      }
      setProfileMsg({ type: 'success', text: 'Profile and address updated successfully!' });
      showToast('Profile Updated');
      fetchNotifications();
      setTimeout(() => {
        setShowProfileModal(false);
        setProfileMsg(null);
      }, 1200);
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to update profile.' });
    } finally {
      setProfileSaving(false);
    }
  };

  // Book Home Service (Service A, Service B, or Both)
  const handleBookHomeService = async (e) => {
    e.preventDefault();
    if (homeServiceSubmitting) return;

    if (!homeServiceForm.appointment_date) {
      alert('Please select a preferred appointment date.');
      return;
    }
    if (!homeServiceForm.home_address?.trim()) {
      alert('Please enter your complete residential address for doorstep visit.');
      return;
    }

    // Prevent duplicate bookings on same date and time slot
    const activeAppts = customerAppointments.length > 0 ? customerAppointments : (customerAppointment ? [customerAppointment] : []);
    const isDuplicate = activeAppts.some(a => 
      (a.status === 'Pending' || a.status === 'Confirmed') &&
      a.appointment_date === homeServiceForm.appointment_date &&
      a.appointment_time === homeServiceForm.appointment_time
    );
    if (isDuplicate) {
      setHomeServiceMsg({
        type: 'error',
        text: `You already have an active doorstep booking on ${homeServiceForm.appointment_date} at ${homeServiceForm.appointment_time}. Please select another date or time slot.`
      });
      return;
    }

    // Prepare frames list for trial (Only for Frame Trial or Both Services; empty for Vision Test Only)
    let trialFrames = [];
    if (serviceCategory === 'frame_trial' || serviceCategory === 'both') {
      const cartTrialItems = cartItems.filter(i => i.selected_for_trial);
      if (cartTrialItems.length > 0) {
        trialFrames = cartTrialItems.map(i => ({
          product_id: i.product_id,
          name: i.name,
          brand: i.brand,
          price: i.price,
          front_image: i.front_image
        }));
      } else if (picks.length > 0) {
        trialFrames = picks.slice(0, 10).map(p => ({
          product_id: p.product_id,
          name: p.name,
          brand: p.brand,
          price: p.price,
          front_image: p.front_image
        }));
      }
    }

    if ((serviceCategory === 'frame_trial' || serviceCategory === 'both') && trialFrames.length > 10) {
      alert('You can select a maximum of 10 frames for home trial.');
      return;
    }

    setHomeServiceSubmitting(true);
    setHomeServiceMsg(null);
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const hasRx = (serviceCategory === 'vision_test' || serviceCategory === 'both') && visionTestOption === 'existing_rx';
      const rxData = hasRx ? {
        sph_od: parseFloat(homeServiceForm.sph_od) || 0,
        cyl_od: parseFloat(homeServiceForm.cyl_od) || 0,
        axis_od: parseFloat(homeServiceForm.axis_od) || 0,
        add_od: homeServiceForm.add_od ? parseFloat(homeServiceForm.add_od) : null,
        sph_os: parseFloat(homeServiceForm.sph_os) || 0,
        cyl_os: parseFloat(homeServiceForm.cyl_os) || 0,
        axis_os: parseFloat(homeServiceForm.axis_os) || 0,
        add_os: homeServiceForm.add_os ? parseFloat(homeServiceForm.add_os) : null,
        notes: homeServiceForm.rx_notes || 'Customer entered existing valid prescription.'
      } : null;

      const targetShopId = selectedShopId
        ? parseInt(selectedShopId)
        : (trialFrames[0]?.shop_id || (shops && shops.length > 0 ? shops[0].id : undefined));

      const payload = {
        service_type: serviceCategory,
        shop_id: targetShopId,
        appointment_date: homeServiceForm.appointment_date,
        appointment_time: homeServiceForm.appointment_time,
        full_name: homeServiceForm.full_name.trim(),
        mobile_number: homeServiceForm.mobile_number.trim(),
        email: homeServiceForm.email.trim(),
        home_address: homeServiceForm.home_address.trim(),
        additional_message: homeServiceForm.additional_message.trim() || null,
        selected_frames: trialFrames,
        has_prescription: hasRx,
        prescription_data: rxData,
        prescription_file: homeServiceForm.rx_file_url || null,
        face_analysis: detectedFaceData ? {
          face_shape: detectedFaceData.face_shape,
          ipd_mm: detectedFaceData.ipd_mm,
          face_analysis_summary: "Physical frame sizing reference only. Camera measurements do not determine eye power."
        } : null
      };

      const res = await axios.post('/api/customer/home-services/book', payload, { headers });
      setHomeServiceMsg({ type: 'success', text: res.data.message });
      fetchCustomerAppointment();
      fetchNotifications();
      showToast('Home Service Request Submitted');
      setTimeout(() => {
        setShowHomeServicesModal(false);
        setHomeServiceMsg(null);
      }, 2000);
    } catch (err) {
      setHomeServiceMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to submit home service request.' });
    } finally {
      setHomeServiceSubmitting(false);
    }
  };

  // Mark Notification as read
  const handleMarkNotifRead = async (notifId) => {
    try {
      await axios.patch(`/api/customer/notifications/${notifId}/read`);
      setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, is_read: true } : n));
      setUnreadNotifsCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      await axios.post('/api/customer/notifications/mark-all-read', {}, { headers, params });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadNotifsCount(0);
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  const handleScheduleCheckup = async (months = 6) => {
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = { months, customer_mobile: customerUser?.mobile };
      await axios.post('/api/customer/reminders/checkup', {}, { headers, params });
      showToast(`Reminder scheduled for ${months} months!`);
      fetchNotifications();
    } catch (err) {
      console.error('Error scheduling checkup:', err);
    }
  };

  // Confirm Customer Delivery Receipt (Correction 1)
  const handleConfirmDelivery = async (orderId) => {
    try {
      setConfirmingOrderId(orderId);
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = customerUser?.mobile ? { customer_mobile: customerUser.mobile } : {};
      const res = await axios.patch(`/api/customer/orders/${orderId}/received`, {}, { headers, params });
      if (res.data?.status === 'success') {
        showToast('Delivery Confirmed! Marked as Customer Received');
        fetchCustomerOrders();
        fetchNotifications();
      }
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to confirm delivery receipt.');
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const getOrderStatusStep = (statusStr) => {
    if (!statusStr) return 2;
    const s = statusStr.toLowerCase();
    if (s.includes('received') || s === 'completed') return 9;
    if (s.includes('delivered')) return 8;
    if (s.includes('out for delivery')) return 7;
    if (s.includes('dispatched') || s.includes('shipped')) return 6;
    if (s.includes('ready for dispatch')) return 5;
    if (s.includes('preparing')) return 4;
    if (s.includes('accepted') || s.includes('confirmed')) return 3;
    if (s.includes('waiting') || s.includes('placed') || s.includes('pending')) return 2;
    return 2;
  };

  const getAppointmentStatusStep = (appt) => {
    if (!appt) return 2;
    const vs = (appt.visit_status || '').toLowerCase();
    const st = (appt.status || '').toLowerCase();
    if (vs.includes('examination completed') || st === 'completed') return 11;
    if (vs.includes('in progress') || st === 'in progress') return 9;
    if (vs.includes('on the way') || vs === 'dispatched') return 8;
    if (vs.includes('appointment confirmed') || vs === 'scheduled' || st === 'confirmed') return 7;
    if (vs.includes('appointment accepted') || vs === 'approved' || vs === 'accepted') return 6;
    if (vs.includes('pending optometrist') || vs === 'pending review') return 5;
    if (vs.includes('optometrist assigned')) return 4;
    if (vs.includes('shop accepted') || st === 'shop accepted') return 3;
    return 2;
  };

  const faceShapes = [
    { id: 'All', label: 'All Face Shapes' },
    { id: 'Oval', label: 'Oval Face' },
    { id: 'Round', label: 'Round Face' },
    { id: 'Square', label: 'Square Face' },
    { id: 'Heart', label: 'Heart Face' },
    { id: 'Diamond', label: 'Diamond Face' },
    { id: 'Oblong', label: 'Oblong Face' }
  ];

  const genderTabs = ['All', 'Men', 'Women', 'Unisex'];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      
      {/* CLEAN WELCOMING PAGE HEADER WITH FACE FIT ASSISTANT */}
      <section style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '1.75rem 1.5rem'
      }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ flex: '1 1 520px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.3rem 0.75rem',
              borderRadius: '999px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e3a8a',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBottom: '0.65rem'
            }}>
              <Sparkles size={13} color="#2563eb" />
              <span>Optical Boutique &amp; Doorstep Eye Care</span>
            </div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f2a56', margin: '0 0 0.4rem 0', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
              Find Your Perfect Frames &amp; Book Home Care
            </h1>
            <p style={{ fontSize: '0.94rem', color: '#475569', margin: '0 0 1rem 0', maxWidth: '640px', lineHeight: 1.5 }}>
              Browse frames from local optical shops. Add frames to your cart with a quick prescription or eye-test check, or schedule an optometrist home visit (up to 10 trial frames).
            </p>

            {/* Quick 3-Step Visual Guide */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {[
                '1. Pick frames or run Face Fit Scan',
                '2. Upload prescription or request eye test',
                '3. Try at home or order directly'
              ].map((stepLabel) => (
                <span
                  key={stepLabel}
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: '#1e3a8a',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    padding: '4px 10px',
                    borderRadius: '8px'
                  }}
                >
                  {stepLabel}
                </span>
              ))}
            </div>
          </div>

          {/* Facial Scan Prompt Card (Soft Blue & Navy) */}
          <div style={{
            background: '#eff6ff',
            border: '1.5px solid #bfdbfe',
            borderRadius: '16px',
            padding: '1.15rem 1.35rem',
            maxWidth: '350px',
            width: '100%'
          }}>
            {detectedFaceData ? (
              <div>
                <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  ✓ Fit Scan Active
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f2a56', margin: '4px 0', textTransform: 'capitalize' }}>
                  {detectedFaceData.face_shape} Face Detected
                </div>
                <div style={{ fontSize: '0.78rem', color: '#334155', marginBottom: '0.85rem' }}>
                  IPD: <strong>{detectedFaceData.ipd_mm} mm</strong> • Ready for tailored frame fit.
                </div>
                <button
                  type="button"
                  onClick={onOpenScan}
                  style={{
                    width: '100%',
                    padding: '0.6rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  Retake Face Fit Scan
                </button>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f2a56', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Eye size={17} color="#2563eb" />
                  <span>Not Sure Which Frame Fits?</span>
                </div>
                <p style={{ fontSize: '0.78rem', color: '#334155', lineHeight: 1.45, margin: '0 0 0.85rem 0' }}>
                  Run a quick camera scan to detect your face shape and Pupillary Distance (IPD) for personalized frame matches.
                </p>
                <button
                  type="button"
                  onClick={onOpenScan}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 8px rgba(15, 42, 86, 0.2)'
                  }}
                >
                  <Eye size={16} />
                  <span>Start Face Fit Scan</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ACCOUNT UTILITIES & CATALOG FILTER BAR */}
      <div style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)'
      }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0.9rem 1.5rem' }}>
          
          {/* Row 1: Customer Quick Actions (Cart, Orders, Receipts, Doorstep Services, Notifications, Profile) */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            paddingBottom: '0.85rem',
            marginBottom: '0.85rem',
            borderBottom: '1px solid #f1f5f9'
          }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Your Account &amp; Actions
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {/* Cart Button */}
              <button
                type="button"
                onClick={handleOpenCartDrawer}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#0f2a56',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.5rem 0.95rem',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(15, 42, 86, 0.18)'
                }}
                title="View Shopping Cart & Select Trial Frames"
              >
                <ShoppingCart size={15} />
                <span>Cart</span>
                <span style={{
                  backgroundColor: '#dbeafe',
                  color: '#0f2a56',
                  borderRadius: '999px',
                  padding: '1px 7px',
                  fontSize: '0.72rem',
                  fontWeight: 800
                }}>
                  {cartItems.length}
                </span>
              </button>

              {/* Orders & Delivery Tracking Button */}
              <button
                type="button"
                onClick={() => {
                  fetchCustomerOrders();
                  setShowOrdersModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#ffffff',
                  color: '#0f2a56',
                  border: '1px solid #cbd5e1',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="View My Orders & Track Delivery Status"
              >
                <Package size={15} color="#2563eb" />
                <span>Orders</span>
                {orders.length > 0 && (
                  <span style={{
                    backgroundColor: '#eff6ff',
                    color: '#1e3a8a',
                    border: '1px solid #bfdbfe',
                    borderRadius: '999px',
                    padding: '1px 6px',
                    fontSize: '0.70rem',
                    fontWeight: 800
                  }}>
                    {orders.length}
                  </span>
                )}
              </button>

              {/* Receipts Center Button */}
              <button
                type="button"
                onClick={() => {
                  fetchCustomerReceipts();
                  setShowReceiptsModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#ffffff',
                  color: '#0f2a56',
                  border: '1px solid #cbd5e1',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                title="View Appointment Confirmation & Payment Receipts"
              >
                <FileText size={15} color="#2563eb" />
                <span>Receipts</span>
                {(appointmentReceipts.length + paymentReceipts.length) > 0 && (
                  <span style={{
                    backgroundColor: '#eff6ff',
                    color: '#1e3a8a',
                    border: '1px solid #bfdbfe',
                    borderRadius: '999px',
                    padding: '1px 6px',
                    fontSize: '0.70rem',
                    fontWeight: 800
                  }}>
                    {appointmentReceipts.length + paymentReceipts.length}
                  </span>
                )}
              </button>

              {/* Doorstep Home Services Button */}
              <button
                type="button"
                onClick={() => setShowHomeServicesModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#eff6ff',
                  color: '#0f2a56',
                  border: '1px solid #bfdbfe',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Home size={15} color="#2563eb" />
                <span>Doorstep Services</span>
              </button>

              {/* Notifications Bell */}
              <button
                type="button"
                onClick={() => setShowNotificationsModal(true)}
                style={{
                  position: 'relative',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '0.5rem 0.65rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Notifications & Updates"
              >
                <Bell size={16} color="#0f2a56" />
                {unreadNotifsCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-5px',
                    right: '-5px',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    borderRadius: '50%',
                    width: '17px',
                    height: '17px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {unreadNotifsCount}
                  </span>
                )}
              </button>

              {/* Customer Profile Button */}
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '0.5rem 0.85rem',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#0f2a56',
                  cursor: 'pointer'
                }}
                title="Manage Profile and Residential Address"
              >
                <User size={15} color="#2563eb" />
                <span style={{ maxWidth: '90px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {customerUser?.name?.split(' ')[0] || 'Profile'}
                </span>
              </button>
            </div>
          </div>

          {/* Row 2: Search, Store Filter & Gender Category */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '0.75rem' }}>
            {/* Gender Category Tabs */}
            <div style={{ display: 'flex', gap: '4px', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
              {genderTabs.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderCategory(g)}
                  style={{
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: genderCategory === g ? '#0f2a56' : 'transparent',
                    color: genderCategory === g ? '#ffffff' : '#475569',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {g === 'All' ? 'All Frames' : g}
                </button>
              ))}
            </div>

            {/* Optical Shop Filter & Search Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 auto', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Store size={16} color="#2563eb" />
                <select
                  value={selectedShopId}
                  onChange={(e) => setSelectedShopId(e.target.value)}
                  style={{
                    padding: '0.5rem 0.8rem',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    color: '#0f172a',
                    fontWeight: 600,
                    background: '#ffffff'
                  }}
                >
                  <option value="">All Partner Optical Stores</option>
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shop_name} ({s.product_count} frames)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                padding: '0.45rem 0.8rem',
                background: '#f8fafc',
                minWidth: '210px'
              }}>
                <Search size={15} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search brand, shape, color..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') fetchProducts(); }}
                  style={{ border: 'none', outline: 'none', fontSize: '0.84rem', width: '100%', background: 'transparent' }}
                />
              </div>
            </div>
          </div>

          {/* Face Shape Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginRight: '4px', whiteSpace: 'nowrap' }}>
              Shape:
            </span>
            {faceShapes.map((fs) => {
              const isSelected = faceShapeCategory === fs.id;
              return (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => setFaceShapeCategory(fs.id)}
                  style={{
                    padding: '0.32rem 0.8rem',
                    borderRadius: '999px',
                    border: isSelected ? '1px solid #2563eb' : '1px solid #e2e8f0',
                    background: isSelected ? '#eff6ff' : '#ffffff',
                    color: isSelected ? '#0f2a56' : '#475569',
                    fontSize: '0.76rem',
                    fontWeight: isSelected ? 700 : 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {fs.label}
                </button>
              );
            })}
          </div>

          {/* Secondary Filter Bar: Material, Price Range, and Active Filters */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '0.65rem',
            paddingTop: '0.65rem',
            borderTop: '1px dashed #e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {/* Material Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Material:
                </span>
                <select
                  value={selectedMaterial}
                  onChange={(e) => setSelectedMaterial(e.target.value)}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.78rem',
                    color: '#0f172a',
                    fontWeight: 600,
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  {availableMaterials.map((m) => (
                    <option key={m} value={m}>{m === 'All' ? 'All Materials' : m}</option>
                  ))}
                </select>
              </div>

              {/* Price Range Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Price:
                </span>
                <select
                  value={selectedPriceRange}
                  onChange={(e) => setSelectedPriceRange(e.target.value)}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.78rem',
                    color: '#0f172a',
                    fontWeight: 600,
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="All">All Prices</option>
                  <option value="under_2000">Under ₹2,000</option>
                  <option value="2000_5000">₹2,000 - ₹5,000</option>
                  <option value="above_5000">Above ₹5,000</option>
                </select>
              </div>

              {/* Reset Filters button if any are active */}
              {(selectedMaterial !== 'All' || selectedPriceRange !== 'All' || genderCategory !== 'All' || faceShapeCategory !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMaterial('All');
                    setSelectedPriceRange('All');
                    setGenderCategory('All');
                    setFaceShapeCategory('All');
                    setSearchQuery('');
                  }}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Reset Filters
                </button>
              )}
            </div>

            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
              Showing <strong>{filteredProducts.length}</strong> of {products.length} frames
            </span>
          </div>

        </div>
      </div>

      {/* PRODUCT GRID CONTAINER */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 2rem 3rem' }}>
        
        {/* Live Doctor Appointment Status Card */}
        {(customerAppointments.length > 0 ? customerAppointments : (customerAppointment ? [customerAppointment] : [])).slice(0, 5).map((appt) => {
          const apptStep = getAppointmentStatusStep(appt);
          const isApptRejected = appt.status === 'Rejected' || appt.status === 'Cancelled';
          const apptStages = [
            { step: 1, label: 'Appointment Requested' },
            { step: 2, label: 'Pending Shop Confirmation' },
            { step: 3, label: 'Shop Accepted' },
            { step: 4, label: 'Optometrist Assigned' },
            { step: 5, label: 'Pending Optometrist Approval' },
            { step: 6, label: 'Appointment Accepted' },
            { step: 7, label: 'Appointment Confirmed' },
            { step: 8, label: 'Optometrist On the Way' },
            { step: 9, label: 'Examination in Progress' },
            { step: 10, label: 'Examination Completed' }
          ];
          return (
          <div key={appt.appointment_id || appt.id} style={{
            background: appt.status === 'Confirmed' || appt.status === 'Completed'
              ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)'
              : appt.status === 'Rejected'
                ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)'
                : 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
            border: appt.status === 'Confirmed' || appt.status === 'Completed'
              ? '1px solid #86efac'
              : appt.status === 'Rejected'
                ? '1px solid #fecaca'
                : '1px solid #bae6fd',
            borderRadius: '16px',
            padding: '1.25rem 1.6rem',
            marginBottom: '1rem',
            boxShadow: '0 4px 15px rgba(0,0,0,0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1, minWidth: '280px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: appt.status === 'Confirmed'
                    ? '#16a34a'
                    : appt.status === 'Rejected'
                      ? '#dc2626'
                      : (appt.service_type === 'frame_trial' ? '#0f2a56' : '#0284c7'),
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                }}>
                  {appt.status === 'Confirmed' ? (
                    <CheckCircle size={24} />
                  ) : appt.status === 'Rejected' ? (
                    <AlertCircle size={24} />
                  ) : (
                    <Clock size={24} />
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span style={{
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: appt.service_type === 'frame_trial' ? '#dcfce7' : '#e0f2fe',
                      color: appt.service_type === 'frame_trial' ? '#0f2a56' : '#0369a1'
                    }}>
                      {appt.service_type === 'frame_trial' ? 'Frame Trial at Home' : appt.service_type === 'vision_test' ? 'Home Vision Test' : 'Doorstep Service'}
                    </span>
                    <span style={{
                      fontSize: '1.02rem',
                      fontWeight: 800,
                      color: appt.status === 'Confirmed'
                        ? '#15803d'
                        : appt.status === 'Rescheduled'
                          ? '#0284c7'
                          : appt.status === 'Cancelled'
                            ? '#64748b'
                            : appt.status === 'Rejected'
                              ? '#b91c1c'
                              : '#0369a1'
                    }}>
                      {appt.status === 'Completed' || appt.visit_status === 'Examination Completed'
                        ? 'Your home eye examination is completed!'
                        : appt.status === 'In Progress' || appt.visit_status === 'Examination in Progress'
                          ? 'Your home eye examination is in progress'
                          : appt.visit_status === 'Optometrist On the Way'
                            ? 'Optometrist is on the way to your address!'
                            : appt.status === 'Confirmed' || appt.visit_status === 'Appointment Confirmed'
                              ? 'Your home appointment has been confirmed!'
                              : appt.visit_status === 'Shop Accepted' || appt.status === 'Shop Accepted'
                                ? 'Optical shop accepted your appointment request!'
                                : appt.status === 'Rescheduled'
                                  ? 'Your appointment has been rescheduled'
                                  : appt.status === 'Cancelled'
                                    ? 'Appointment Cancelled'
                                    : appt.status === 'Rejected'
                                      ? 'Appointment Request Declined'
                                      : appt.doctor_name
                                        ? 'Optometrist assigned — awaiting approval'
                                        : 'Your doorstep service request is pending optical shop confirmation'}
                    </span>
                    <span style={{
                      backgroundColor: (appt.status === 'Confirmed' || appt.status === 'Completed' || appt.visit_status === 'Shop Accepted')
                        ? '#dcfce7'
                        : appt.status === 'Rescheduled' || appt.status === 'In Progress' || appt.visit_status === 'Optometrist On the Way'
                          ? '#e0f2fe'
                          : appt.status === 'Cancelled'
                            ? '#f1f5f9'
                            : appt.status === 'Rejected'
                              ? '#fee2e2'
                              : '#fef3c7',
                      color: (appt.status === 'Confirmed' || appt.status === 'Completed' || appt.visit_status === 'Shop Accepted')
                        ? '#15803d'
                        : appt.status === 'Rescheduled' || appt.status === 'In Progress' || appt.visit_status === 'Optometrist On the Way'
                          ? '#0284c7'
                          : appt.status === 'Cancelled'
                            ? '#64748b'
                            : appt.status === 'Rejected'
                              ? '#b91c1c'
                              : '#b45309',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: '999px',
                      border: (appt.status === 'Confirmed' || appt.status === 'Completed' || appt.visit_status === 'Shop Accepted')
                        ? '1px solid #bbf7d0'
                        : appt.status === 'Rescheduled' || appt.status === 'In Progress' || appt.visit_status === 'Optometrist On the Way'
                          ? '1px solid #bae6fd'
                          : appt.status === 'Cancelled'
                            ? '1px solid #cbd5e1'
                            : appt.status === 'Rejected'
                              ? '1px solid #fecaca'
                              : '1px solid #fde68a'
                    }}>
                      {appt.visit_status && appt.visit_status !== 'Pending'
                        ? appt.visit_status
                        : appt.status === 'Confirmed'
                          ? '✓ Appointment Confirmed'
                          : appt.status === 'Rescheduled'
                            ? '↻ Rescheduled'
                            : appt.status === 'Cancelled'
                              ? '✗ Cancelled'
                              : appt.status === 'Rejected'
                                ? '✗ Declined'
                                : (appt.doctor_name ? 'Pending Optometrist Approval' : '⏳ Pending Shop Confirmation')}
                    </span>
                    {appt.payment_status && (
                      <span style={{
                        backgroundColor: appt.payment_status === 'Paid' ? '#dcfce7' : '#eff6ff',
                        color: appt.payment_status === 'Paid' ? '#15803d' : '#1e40af',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: '999px',
                        border: appt.payment_status === 'Paid' ? '1px solid #bbf7d0' : '1px solid #bfdbfe'
                      }}>
                        {appt.payment_status === 'Paid'
                          ? `✓ Payment Retrieved (₹${appt.consultation_fee || 0})`
                          : `Fee: ₹${appt.consultation_fee || 0} (${appt.payment_status})`}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.45 }}>
                    {appt.status === 'Completed' ? (
                      <>
                        <strong style={{ color: '#15803d' }}>Eye Examination Completed</strong> on <strong>{appt.appointment_date}</strong>.
                        {appt.doctor_name && <span> Examined by <strong>{appt.doctor_name}</strong>.</span>}
                        {appt.doctor_notes && (
                          <div style={{ marginTop: '4px', padding: '6px 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', fontSize: '0.80rem', color: '#166534' }}>
                            <strong>Clinical Findings &amp; Notes:</strong> {appt.doctor_notes}
                          </div>
                        )}
                        {appt.prescription_data && (appt.prescription_data.right_eye_od || appt.prescription_data.left_eye_os) && (
                          <div style={{ marginTop: '6px', padding: '8px 10px', background: '#ffffff', border: '1px solid #86efac', borderRadius: '8px', fontSize: '0.78rem', color: '#0f172a' }}>
                            <div style={{ fontWeight: 800, color: '#15803d', marginBottom: '3px' }}>Confirmed Exam Prescription Stored</div>
                            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                              <span><strong>OD (Right):</strong> SPH {appt.prescription_data.right_eye_od?.sph ?? '0.00'} | CYL {appt.prescription_data.right_eye_od?.cyl ?? '0.00'} | AXIS {appt.prescription_data.right_eye_od?.axis ?? '0'}</span>
                              <span><strong>OS (Left):</strong> SPH {appt.prescription_data.left_eye_os?.sph ?? '0.00'} | CYL {appt.prescription_data.left_eye_os?.cyl ?? '0.00'} | AXIS {appt.prescription_data.left_eye_os?.axis ?? '0'}</span>
                              {appt.prescription_data.ipd_mm && <span><strong>IPD:</strong> {appt.prescription_data.ipd_mm} mm</span>}
                            </div>
                          </div>
                        )}
                      </>
                    ) : appt.status === 'In Progress' || appt.visit_status === 'Examination in Progress' ? (
                      <>
                        Your examination is currently <strong>In Progress</strong> ({appt.appointment_date} at {appt.appointment_time}).
                        {appt.doctor_name && <span> Optometrist: <strong>{appt.doctor_name}</strong>.</span>}
                      </>
                    ) : appt.visit_status === 'Optometrist On the Way' ? (
                      <>
                        Optometrist <strong>{appt.doctor_name || 'Specialist'}</strong> is <strong>On the Way</strong> to your address for <strong>{appt.appointment_date}</strong> ({appt.appointment_time}).
                      </>
                    ) : appt.status === 'Confirmed' ? (
                      <>
                        Approved &amp; scheduled for <strong>{appt.appointment_date}</strong> at <strong>{appt.appointment_time}</strong>.
                        {appt.doctor_name && (
                          <span> Assigned Optometrist: <strong>{appt.doctor_name}</strong>.</span>
                        )}
                        {appt.home_address && (
                          <div style={{ fontSize: '0.80rem', color: '#64748b', marginTop: '3px' }}>
                            📍 Doorstep Destination: {appt.home_address}
                          </div>
                        )}
                      </>
                    ) : appt.status === 'Rejected' ? (
                      <>
                        Your request could not be confirmed.
                        {appt.rejection_reason && (
                          <span> Reason: <em>"{appt.rejection_reason}"</em></span>
                        )}
                        {appt.doctor_notes && (
                          <span> Note: <em>"{appt.doctor_notes}"</em></span>
                        )}
                      </>
                    ) : (
                      <>
                        {appt.doctor_name ? (
                          <span>Assigned to <strong>{appt.doctor_name}</strong> (Pending Optometrist Review) for <strong>{appt.appointment_date}</strong> at <strong>{appt.appointment_time}</strong>.</span>
                        ) : (
                          <span>Requested for <strong>{appt.appointment_date}</strong> at <strong>{appt.appointment_time}</strong>. Store owner will assign an optometrist shortly.</span>
                        )}
                        {' '}Ref: <code style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: '4px' }}>{appt.appointment_id}</code>.
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleManualRefreshAppointment}
                  disabled={refreshingAppointment}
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
                    cursor: refreshingAppointment ? 'not-allowed' : 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                  }}
                  title="Check latest status from database"
                >
                  <RotateCw size={13} style={{ animation: refreshingAppointment ? 'spin 1s linear infinite' : 'none' }} />
                  <span>{refreshingAppointment ? 'Checking...' : 'Refresh'}</span>
                </button>

                {['Pending', 'Confirmed', 'Rescheduled', 'Approved', 'Scheduled'].includes(appt.status) && (
                  <>
                    {['Confirmed', 'Rescheduled', 'Completed'].includes(appt.status) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetchCustomerReceipts();
                          const matched = appointmentReceipts.find(
                            r => r.appointment_id === appt.id || r.appointment_code === appt.appointment_id
                          );
                          if (matched) {
                            setViewingReceipt({ receipt: matched, type: 'appointment' });
                          } else {
                            setReceiptsTab('appointments');
                            setShowReceiptsModal(true);
                          }
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '0.45rem 0.85rem',
                          background: '#f0fdf4',
                          border: '1px solid #86efac',
                          borderRadius: '8px',
                          fontSize: '0.80rem',
                          fontWeight: 700,
                          color: '#15803d',
                          cursor: 'pointer'
                        }}
                        title="View Official Appointment Confirmation Receipt"
                      >
                        <FileText size={13} />
                        <span>Confirmation Receipt</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleModalAppt(appt);
                        setRescheduleDate(appt.appointment_date || new Date().toISOString().split('T')[0]);
                        setRescheduleTime(appt.appointment_time || '10:30 AM');
                        fetchRescheduleSlots(appt.appointment_date || new Date().toISOString().split('T')[0], appt.shop_id);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '0.45rem 0.85rem',
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        borderRadius: '8px',
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        color: '#1d4ed8',
                        cursor: 'pointer'
                      }}
                      title="Reschedule appointment date or time"
                    >
                      <Calendar size={13} />
                      <span>Reschedule</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCancelModalAppt(appt)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '0.45rem 0.85rem',
                        background: '#fff1f2',
                        border: '1px solid #fecdd3',
                        borderRadius: '8px',
                        fontSize: '0.80rem',
                        fontWeight: 700,
                        color: '#e11d48',
                        cursor: 'pointer'
                      }}
                      title="Cancel this appointment"
                    >
                      <X size={13} />
                      <span>Cancel</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowHomeServicesModal(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.45rem 0.95rem',
                    background: '#0f2a56',
                    border: 'none',
                    borderRadius: '9px',
                    fontSize: '0.80rem',
                    fontWeight: 700,
                    color: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <Calendar size={13} />
                  <span>{appt.status === 'Rejected' ? 'Book Another Visit' : 'Manage Home Services'}</span>
                </button>
              </div>
            </div>

            {/* 10-Stage Appointment Tracking Timeline */}
            {!isApptRejected && (
              <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px dashed rgba(148, 163, 184, 0.45)', overflowX: 'auto', overflowY: 'hidden' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f2a56', marginBottom: '0.55rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Home Appointment Tracking Progress {appt.shop_name ? `• ${appt.shop_name}` : ''}</span>
                  <span style={{ color: '#0369a1' }}>{appt.visit_status || appt.status}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(74px, 1fr))', gap: '4px', minWidth: '760px', paddingBottom: '2px' }}>
                  {apptStages.map((st) => {
                    const recordedStages = new Map((appt.status_history || []).map((h) => [h.stage, h.timestamp]));
                    const isCurrent = apptStep === st.step;
                    const hasStageRecord =
                      recordedStages.has(st.label) ||
                      (st.label === 'Pending Shop Confirmation' && recordedStages.has('Pending Store Review'));
                    const isCompleted = !isCurrent && (st.step === 1 ? apptStep > 1 : (hasStageRecord && apptStep > st.step));
                    const histEntry = (appt.status_history || []).find((h) => h.stage === st.label || (st.label === 'Pending Shop Confirmation' && h.stage === 'Pending Store Review'));
                    const tsLabel = histEntry?.timestamp || (st.step === 1 ? appt.created_at : null);
                    return (
                      <div key={st.step} style={{ textAlign: 'center' }}>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: isCompleted ? '#0f2a56' : isCurrent ? '#ffffff' : '#e2e8f0',
                          color: isCompleted ? '#ffffff' : isCurrent ? '#0f2a56' : '#64748b',
                          border: isCompleted ? '2px solid #0f2a56' : isCurrent ? '2.5px solid #0284c7' : '2px solid #cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 4px auto',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          boxShadow: isCurrent ? '0 0 0 3px rgba(2, 132, 199, 0.18)' : 'none'
                        }}>
                          {isCompleted ? <Check size={12} /> : st.step}
                        </div>
                        <div style={{ fontSize: '0.64rem', fontWeight: isCompleted || isCurrent ? 700 : 500, color: isCompleted || isCurrent ? '#0f172a' : '#64748b', lineHeight: 1.15 }}>
                          {st.label}
                        </div>
                        {tsLabel && (isCompleted || isCurrent) && (
                          <div style={{ fontSize: '0.56rem', color: '#475569', marginTop: '2px', lineHeight: 1.1 }}>
                            {tsLabel}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          );
        })}

        {/* Live Order Tracking Summary Card right on Customer Dashboard */}
        {orders.length > 0 && (
          <div style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '14px',
            padding: '1rem 1.35rem',
            marginBottom: '1rem',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: '#0f2a56', fontSize: '0.96rem' }}>
                <ShoppingBag size={18} color="#2563eb" />
                <span>My Recent Frame Orders ({orders.length})</span>
              </div>
              <button
                type="button"
                onClick={() => { fetchCustomerOrders(); setShowOrdersModal(true); }}
                style={{
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Track Full 8-Stage Progress →
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
              {orders.slice(0, 3).map((ord) => (
                <div
                  key={`live-ord-${ord.id}`}
                  onClick={() => setShowOrdersModal(true)}
                  style={{
                    cursor: 'pointer',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '0.75rem 0.9rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {ord.product_name} {ord.product_id ? `(Frame #${ord.product_id})` : ''}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                      #{ord.order_number} • Store: <strong>{ord.shop_name}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0f2a56' }}>₹{ord.total_amount}</div>
                    <span style={{
                      display: 'inline-block',
                      marginTop: '2px',
                      padding: '2px 7px',
                      borderRadius: '999px',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      background: ord.status === 'Delivered' ? '#dcfce7' : ord.status === 'Rejected' ? '#fee2e2' : '#dbeafe',
                      color: ord.status === 'Delivered' ? '#15803d' : ord.status === 'Rejected' ? '#b91c1c' : '#1e40af'
                    }}>
                      {ord.status === 'Order Placed' ? 'Waiting for Store Approval' : ord.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION HEADER: TITLE & WISHLIST SWITCHER */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.35rem', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f2a56', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
              {showPicksView ? (
                <>
                  <Glasses size={22} color="#2563eb" />
                  <span>My Wishlist ({picks.length})</span>
                </>
              ) : (
                'Spectacle Frame Collection'
              )}
            </h2>
            <div style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '3px' }}>
              {showPicksView 
                ? `Favorite frames saved to your Wishlist • Move items to cart or select up to 10 for doorstep home visit trial` 
                : `Showing ${filteredProducts.length} eyewear styles from registered optical boutiques`}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setShowPicksView(!showPicksView)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: showPicksView ? '#0f2a56' : '#ffffff',
                color: showPicksView ? '#ffffff' : '#0f2a56',
                border: '1.5px solid #bfdbfe',
                padding: '0.55rem 1.05rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(15, 42, 86, 0.08)',
                transition: 'all 0.15s ease'
              }}
            >
              <Glasses size={16} color={showPicksView ? '#ffffff' : '#2563eb'} />
              <span>{showPicksView ? '← Back to Catalogue' : 'My Wishlist'}</span>
              <span style={{
                backgroundColor: showPicksView ? '#2563eb' : '#eff6ff',
                color: showPicksView ? '#ffffff' : '#0f2a56',
                borderRadius: '999px',
                padding: '1px 8px',
                fontSize: '0.74rem',
                fontWeight: 800
              }}>
                {picks.length}
              </span>
            </button>
          </div>
        </div>

        {/* VIEW A: WISHLIST VIEW */}
        {showPicksView ? (
          <div>
            {picks.length === 0 ? (
              <div style={{
                backgroundColor: '#ffffff',
                border: '2px dashed #cbd5e1',
                borderRadius: '16px',
                padding: '4rem 2rem',
                textAlign: 'center'
              }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem auto'
                }}>
                  <Glasses size={32} color="#94a3b8" />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                  Your Wishlist is Empty
                </h3>
                <p style={{ fontSize: '0.90rem', color: '#64748b', maxWidth: '440px', margin: '0 auto 1.5rem auto' }}>
                  Click the heart/glasses icon on any frame in the catalogue to save it to your Wishlist for easy moving to your cart or home trial.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPicksView(false)}
                  style={{
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.7rem 1.5rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer'
                  }}
                >
                  Browse Spectacle Frames
                </button>
              </div>
            ) : (
              <div>
                {/* Wishlist Grid */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '1.5rem'
                }}>
                  {picks.map((pick) => {
                    return (
                      <div
                        key={pick.product_id}
                        style={{
                          background: '#ffffff',
                          borderRadius: '16px',
                          border: '1px solid #e2e8f0',
                          overflow: 'hidden',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                          display: 'flex',
                          flexDirection: 'column',
                          position: 'relative'
                        }}
                      >
                        {/* Image Area */}
                        <div style={{
                          background: '#f8fafc',
                          padding: '1.5rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minHeight: '170px',
                          position: 'relative'
                        }}>
                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() => handleRemovePick(pick.product_id)}
                            title="Remove from Wishlist"
                            style={{
                              position: 'absolute',
                              top: '12px',
                              right: '12px',
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: '#ffffff',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            <Trash2 size={14} color="#64748b" />
                          </button>

                          <img
                            src={pick.front_image}
                            alt={pick.name}
                            style={{ maxWidth: '100%', maxHeight: '130px', objectFit: 'contain' }}
                            onError={(e) => { e.target.src = '/frames/frame_001.svg'; }}
                          />
                        </div>

                        {/* Details Body */}
                        <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                            {pick.brand}
                          </div>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0.5rem 0' }}>
                            {pick.name}
                          </h3>

                          <div style={{ display: 'flex', gap: '6px', fontSize: '0.75rem', color: '#475569', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
                            <span>Shape: <strong>{pick.shape}</strong></span>
                            <span>•</span>
                            <span>Color: <strong>{pick.color}</strong></span>
                            {pick.material && (
                              <>
                                <span>•</span>
                                <span>{pick.material}</span>
                              </>
                            )}
                          </div>

                          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f172a' }}>
                              ₹{pick.price}
                            </div>
                            <span style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: '#eff6ff',
                              color: '#1e3a8a',
                              border: '1px solid #dbeafe'
                            }}>
                              In Wishlist
                            </span>
                          </div>

                          {/* Action Buttons: 1. Move to Cart | 2. Try On */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleMoveWishlistToCart(pick.product_id)}
                              style={{
                                padding: '0.65rem',
                                background: '#0f2a56',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: 800,
                                fontSize: '0.80rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px'
                              }}
                            >
                              <ShoppingCart size={14} />
                              <span>Move to Cart</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenTryOn(pick)}
                              style={{
                                padding: '0.65rem',
                                background: '#ffffff',
                                color: '#0f172a',
                                border: '1px solid #cbd5e1',
                                borderRadius: '8px',
                                fontWeight: 700,
                                fontSize: '0.80rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px'
                              }}
                            >
                              <Eye size={14} />
                              <span>Try On</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* VIEW B: CATALOGUE GRID */
          <div>
            {/* PERSONALIZED IN-STOCK SUGGESTIONS (Requirement 8) */}
            {personalizedSuggestions.length > 0 && (
              <div style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%)',
                borderRadius: '16px',
                border: '1px solid #bbf7d0',
                padding: '1.25rem',
                marginBottom: '1.5rem',
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={18} color="#2563eb" />
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                      Personalized In-Stock Picks For You
                    </h3>
                    <span style={{ fontSize: '0.70rem', background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '999px', fontWeight: 800 }}>
                      ✓ Strictly In Stock
                    </span>
                  </div>
                  <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    Curated for your facial geometry & style preferences
                  </span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: '12px'
                }}>
                  {personalizedSuggestions.slice(0, 4).map(s => (
                    <div
                      key={s.id}
                      onClick={() => setSelectedProductForDetail(s)}
                      style={{
                        background: '#ffffff',
                        borderRadius: '12px',
                        padding: '0.85rem',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px' }}>
                        <img src={s.front_image} alt={s.name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.80rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.name}
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#2563eb', fontWeight: 700, margin: '2px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.match_reason}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a' }}>₹{s.price}</span>
                        <span style={{ fontSize: '0.68rem', color: '#15803d', fontWeight: 700 }}>In Stock ({s.stock_quantity})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loading ? (
              <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
                Loading optical catalogue...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div style={{ padding: '4rem 1.5rem', textAlign: 'center', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <Glasses size={48} color="#94a3b8" style={{ marginBottom: '0.85rem' }} />
                <h3 style={{ margin: '0 0 0.45rem 0', color: '#0f2a56', fontSize: '1.15rem', fontWeight: 800 }}>No frames matching your filters</h3>
                <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 1.25rem 0' }}>
                  Try selecting &quot;All Frames&quot;, searching for another brand or shape, or clearing active filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMaterial('All');
                    setSelectedPriceRange('All');
                    setGenderCategory('All');
                    setFaceShapeCategory('All');
                    setSelectedShopId('');
                    setSearchQuery('');
                  }}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0f2a56',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                gap: '1.35rem'
              }}>
                {filteredProducts.map((p) => {
                  const isLiked = picks.some(pick => String(pick.product_id) === String(p.id));
                  return (
                    <div
                      key={p.id}
                      style={{
                        background: '#ffffff',
                        borderRadius: '16px',
                        border: isLiked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                        overflow: 'hidden',
                        boxShadow: isLiked ? '0 4px 14px rgba(37, 99, 235, 0.12)' : '0 2px 6px rgba(15, 23, 42, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                      }}
                    >
                      {/* Product Image Area */}
                      <div style={{
                        background: '#f8fafc',
                        padding: '1.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '170px',
                        position: 'relative',
                        borderBottom: '1px solid #f1f5f9'
                      }}>
                        <span style={{
                          position: 'absolute',
                          top: '12px',
                          left: '12px',
                          fontSize: '0.70rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          color: '#0f2a56',
                          textTransform: 'uppercase'
                        }}>
                          {p.shape}
                        </span>

                        {/* Wishlist Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePick(p);
                          }}
                          title={isLiked ? "Saved to Wishlist" : "Save to Wishlist"}
                          style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: isLiked ? '#eff6ff' : '#ffffff',
                            border: isLiked ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
                            transition: 'all 0.15s ease',
                            zIndex: 2
                          }}
                        >
                          <Glasses 
                            size={18} 
                            color={isLiked ? '#2563eb' : '#94a3b8'} 
                          />
                        </button>

                        <img
                          src={p.front_image}
                          alt={p.name}
                          style={{ maxWidth: '100%', maxHeight: '130px', objectFit: 'contain' }}
                          onError={(e) => { e.target.src = '/frames/frame_001.svg'; }}
                        />
                      </div>

                      {/* Details Body */}
                      <div style={{ padding: '1.15rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        
                        {/* Brand & Frame Name */}
                        <div style={{ fontSize: '0.74rem', color: '#2563eb', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                          {p.brand}
                        </div>
                        <h3 style={{ fontSize: '1.04rem', fontWeight: 800, color: '#0f2a56', margin: '3px 0 0.45rem 0' }}>
                          {p.name}
                        </h3>

                        {/* Material, Color & Dimension Specs */}
                        <div style={{ display: 'flex', gap: '6px', fontSize: '0.75rem', color: '#475569', marginBottom: '0.55rem', flexWrap: 'wrap' }}>
                          <span>Material: <strong>{p.material}</strong></span>
                          <span>•</span>
                          <span>Color: <strong>{p.color}</strong></span>
                          <span>•</span>
                          <span>Size: <strong>{p.size || '50-18-140'}</strong></span>
                        </div>

                        {/* Boxing Physical Dimensions */}
                        {(p.lens_width_mm || p.bridge_width_mm || p.temple_length_mm) && (
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '0.65rem' }}>
                            Lens <strong>{p.lens_width_mm || 50}mm</strong> • Bridge <strong>{p.bridge_width_mm || 18}mm</strong> • Temple <strong>{p.temple_length_mm || 140}mm</strong>
                          </div>
                        )}

                        {/* Optical Shop Supplier Badge */}
                        {p.shop && (
                          <div style={{
                            background: '#eff6ff',
                            border: '1px solid #dbeafe',
                            borderRadius: '8px',
                            padding: '0.45rem 0.65rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            marginBottom: '0.85rem',
                            fontSize: '0.75rem',
                            color: '#1e3a8a',
                            fontWeight: 700
                          }}>
                            <Store size={14} color="#2563eb" />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.shop.shop_name} • ID #{p.id}
                            </span>
                          </div>
                        )}

                        {/* Price & In-Stock Availability */}
                        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f2a56' }}>
                            ₹{p.price}
                          </div>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '999px',
                            background: (p.stock_quantity || 0) > 0 ? '#ecfdf5' : '#fef2f2',
                            color: (p.stock_quantity || 0) > 0 ? '#059669' : '#dc2626'
                          }}>
                            {(p.stock_quantity || 0) > 0 ? `In Stock (${p.stock_quantity})` : 'Out of Stock'}
                          </span>
                        </div>

                        {/* Action Buttons: 1. Add to Cart | 2. Try On | 3. Details */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr 0.9fr', gap: '6px' }}>
                          <button
                            type="button"
                            disabled={(p.stock_quantity || 0) <= 0}
                            onClick={() => handleTriggerAiAssistantForAddToCart(p)}
                            style={{
                              padding: '0.62rem 0.4rem',
                              background: (p.stock_quantity || 0) > 0 ? '#0f2a56' : '#94a3b8',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '9px',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              cursor: (p.stock_quantity || 0) > 0 ? 'pointer' : 'not-allowed',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px'
                            }}
                          >
                            <ShoppingCart size={13} />
                            <span>Add Cart</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenTryOn(p)}
                            style={{
                              padding: '0.62rem 0.4rem',
                              background: '#eff6ff',
                              color: '#0f2a56',
                              border: '1px solid #bfdbfe',
                              borderRadius: '9px',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px'
                            }}
                          >
                            <Eye size={13} color="#2563eb" />
                            <span>Try On</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedProductForDetail(p)}
                            style={{
                              padding: '0.62rem 0.4rem',
                              background: '#ffffff',
                              color: '#334155',
                              border: '1px solid #cbd5e1',
                              borderRadius: '9px',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px'
                            }}
                          >
                            <RotateCw size={13} />
                            <span>Details</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ----------------- SHOPPING CART DRAWER (EyeReach Redesign) ----------------- */}
      {showCartDrawer && (
        <div
          onClick={closeCartDrawer}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 999,
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '640px',
              backgroundColor: '#ffffff',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(0,0,0,0.2)'
            }}
          >
            {/* Drawer Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#0f2a56',
              color: '#ffffff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShoppingCart size={20} color="#93c5fd" />
                <span style={{ fontWeight: 800, fontSize: '1.15rem' }}>Your Shopping Cart</span>
                <span style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  padding: '2px 9px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 800
                }}>
                  {cartItems.length} frames
                </span>
              </div>
              <button
                type="button"
                onClick={closeCartDrawer}
                style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: '8px', padding: '5px', color: '#e2e8f0', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Trial Notice & Indicator */}
            <div style={{
              padding: '0.75rem 1.25rem',
              background: '#eff6ff',
              borderBottom: '1px solid #bfdbfe',
              fontSize: '0.82rem',
              color: '#1e3a8a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span>Selected for Home Trial: <strong>{trialCount} / 10 frames max</strong></span>
              {trialCount > 0 && <span style={{ fontWeight: 700, color: '#059669' }}>✓ Doorstep Trial Ready</span>}
            </div>

            {/* Cart Items List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
              {cartItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
                  <ShoppingCart size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f2a56' }}>Your cart is empty</div>
                  <p style={{ fontSize: '0.85rem', margin: '8px 0 1.5rem 0' }}>
                    Select any eyewear frame, answer its quick requirement questions, and submit to add it to your cart.
                  </p>
                  <button
                    type="button"
                    onClick={closeCartDrawer}
                    style={{
                      padding: '0.65rem 1.4rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Explore Eyewear Catalogue
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {cartItems.map((item) => {
                    const sharedGroupItems = item.requirement_id ? cartItems.filter(ci => ci.requirement_id === item.requirement_id) : [];
                    const isSharedGroup = sharedGroupItems.length > 1;
                    const isFirstInSharedGroup = isSharedGroup && cartItems.findIndex(ci => ci.requirement_id === item.requirement_id) === cartItems.indexOf(item);
                    const isDirectPurchaseNoTest = item.requirement && item.requirement.is_vision_test_requested === false && item.requirement.existing_prescription_status === 'no_test_needed' && !item.requirement.prescription_file_url && !item.requirement.customer_notes;

                    return (
                    <div
                      key={item.id}
                      style={{
                        padding: '14px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        background: '#ffffff',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      {/* Top Row: Image, Brand, Name, Price, Quantity, Remove */}
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                        <img
                          src={item.front_image}
                          alt={item.name}
                          style={{
                            width: '90px',
                            height: '65px',
                            objectFit: 'contain',
                            background: '#f8fafc',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            padding: '4px',
                            flexShrink: 0
                          }}
                          onError={(e) => { e.target.src = '/frames/frame_001.svg'; }}
                        />

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                {item.brand} • {item.product_code}
                              </div>
                              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {item.name}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '1px' }}>
                                Optical Store: <strong>{item.shop?.shop_name}</strong>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(item.id)}
                              style={{
                                background: '#fef2f2',
                                border: '1px solid #fee2e2',
                                color: '#ef4444',
                                borderRadius: '6px',
                                padding: '4px 6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.72rem',
                                fontWeight: 700
                              }}
                              title="Remove Frame from Cart"
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
                            </button>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                            <div>
                              <span style={{ fontWeight: 900, fontSize: '1.05rem', color: '#0f172a' }}>
                                ₹{item.price}
                              </span>
                              {item.quantity > 1 && (
                                <span style={{ fontSize: '0.78rem', color: '#64748b', marginLeft: '6px' }}>
                                  (Line Total: ₹{item.line_total})
                                </span>
                              )}
                            </div>

                            {/* Quantity control */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', borderRadius: '8px', padding: '3px 8px' }}>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQuantity(item.id, Math.max(1, item.quantity - 1))}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#475569' }}
                                title="Decrease quantity"
                              >
                                <Minus size={13} />
                              </button>
                              <span style={{ fontSize: '0.84rem', fontWeight: 800, minWidth: '18px', textAlign: 'center' }}>{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQuantity(item.id, item.quantity + 1)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#475569' }}
                                title="Increase quantity"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Product Specifications Grid */}
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '6px',
                        fontSize: '0.74rem'
                      }}>
                        <div><span style={{ color: '#64748b' }}>Shape:</span> <strong style={{ color: '#1e293b' }}>{item.shape || 'Standard'}</strong></div>
                        <div><span style={{ color: '#64748b' }}>Colour:</span> <strong style={{ color: '#1e293b' }}>{item.color || 'Standard'}</strong></div>
                        <div><span style={{ color: '#64748b' }}>Material:</span> <strong style={{ color: '#1e293b' }}>{item.material || 'Acetate'}</strong></div>
                        <div><span style={{ color: '#64748b' }}>Dimensions:</span> <strong style={{ color: '#1e293b' }}>{item.dimensions || item.size || '50-18-140 mm'}</strong></div>
                        <div><span style={{ color: '#64748b' }}>Frame Type:</span> <strong style={{ color: '#1e293b' }}>{item.frame_type || 'Full Rim'}</strong></div>
                        <div><span style={{ color: '#64748b' }}>Category:</span> <strong style={{ color: '#1e293b' }}>{item.gender_category || 'Unisex'}</strong></div>
                      </div>

                      {/* Customer Requirements & Answers Card */}
                      {isDirectPurchaseNoTest ? (
                        <div style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CheckCircle2 size={16} color="#2563eb" />
                            <div>
                              <div style={{ fontSize: '0.80rem', fontWeight: 800, color: '#0f172a' }}>
                                Direct Frame Purchase <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>(No eye test requested)</span>
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                                Purpose: <strong style={{ color: '#1e3a8a' }}>{item.requirement?.purpose || 'Everyday / General use'}</strong> • Optical Lens: Standard Optical Lenses
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleEditCartItemAnswers(item)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#475569',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                            title="Edit frame purpose"
                          >
                            <Edit3 size={11} />
                            <span>Edit</span>
                          </button>
                        </div>
                      ) : (isSharedGroup && !isFirstInSharedGroup) ? (
                        <div style={{
                          background: '#f0fdf4',
                          border: '1px solid #86efac',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileText size={16} color="#059669" />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '0.80rem', fontWeight: 800, color: '#166534' }}>
                                  {item.requirement?.is_vision_test_requested ? 'Shared Eye Testing Requirement' : 'Shared Eyewear Requirement'}
                                </span>
                                <span style={{ background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontSize: '0.70rem', fontWeight: 800 }}>
                                  ✓ Group of {sharedGroupItems.length} Frames
                                </span>
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>
                                Purpose: <strong style={{ color: '#166534' }}>{item.requirement?.purpose || 'Everyday / General use'}</strong> • Vision Test: <strong style={{ color: item.requirement?.is_vision_test_requested ? '#059669' : '#64748b' }}>{item.requirement?.is_vision_test_requested ? 'Requested' : 'Not Requested'}</strong>
                                {item.requirement?.prescription_file_url && (
                                  <> • <strong style={{ color: '#0369a1' }}>📎 Prescription Image Attached</strong></>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleEditCartItemAnswers(item)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              border: '1px solid #2563eb',
                              background: '#ffffff',
                              color: '#2563eb',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                            title="Edit questionnaire answers"
                          >
                            <Edit3 size={11} />
                            <span>Edit</span>
                          </button>
                        </div>
                      ) : (
                        <div style={{
                          background: '#f0fdf4',
                          border: '1px solid #86efac',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.80rem', fontWeight: 800, color: '#166534' }}>
                              <FileText size={14} />
                              <span>Frame Requirements & Answers</span>
                              {isSharedGroup && isFirstInSharedGroup && (
                                <span style={{ background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: '4px', fontSize: '0.70rem', fontWeight: 800 }}>
                                  ✓ Shared for {sharedGroupItems.length} Frames
                                </span>
                              )}
                            </div>

                            {/* "Edit Answers" Button */}
                            <button
                              type="button"
                              onClick={() => handleEditCartItemAnswers(item)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: '1px solid #2563eb',
                                background: '#ffffff',
                                color: '#2563eb',
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                cursor: 'pointer'
                              }}
                              title="Edit requirement answers for this frame"
                            >
                              <Edit3 size={12} />
                              <span>Edit Answers</span>
                            </button>
                          </div>

                          {/* Purpose Badge */}
                          <div style={{ fontSize: '0.76rem', color: '#1e293b' }}>
                            <span style={{ color: '#15803d', fontWeight: 700 }}>• Purpose of Glasses: </span>
                            <span style={{ background: '#dcfce7', color: '#166534', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                              {item.requirement?.purpose || 'Everyday / General use'}
                            </span>
                          </div>

                          {/* Questions & Customer Answers */}
                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            <span style={{ color: '#15803d', fontWeight: 700 }}>• Vision Test: </span>
                            <span>
                              {item.requirement?.is_vision_test_requested
                                ? `Yes, Home Vision Test Requested${item.requirement.preferred_test_date ? ` (${item.requirement.preferred_test_date} at ${item.requirement.preferred_test_time})` : ''}`
                                : (item.requirement?.prescription_file_url ? 'No eye test needed (Prescription image uploaded)' : 'No eye test needed')}
                            </span>
                          </div>

                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            <span style={{ color: '#15803d', fontWeight: 700 }}>• Last Eye Check: </span>
                            <span>
                              {item.requirement?.prescription_date || (item.requirement?.existing_prescription_status === 'yes_existing' ? 'Checked within last 3 months' : 'More than 3 months ago')}
                            </span>
                          </div>

                          {/* Selected Lens Recommendation */}
                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            <span style={{ color: '#15803d', fontWeight: 700 }}>• Lens Preference: </span>
                            <strong>{item.requirement?.lens_type || 'Standard Optical Lenses'}</strong>
                          </div>

                          {/* Prescription Details (if present) */}
                          {item.requirement?.prescription_details && (
                            <div style={{
                              background: '#ffffff',
                              border: '1px solid #bbf7d0',
                              borderRadius: '6px',
                              padding: '6px 8px',
                              fontSize: '0.72rem',
                              marginTop: '2px'
                            }}>
                              <div>
                                <strong style={{ color: '#1e3a8a' }}>OD (Right):</strong> SPH: {item.requirement.prescription_details.od_sph || '0.00'} | CYL: {item.requirement.prescription_details.od_cyl || '0.00'} | AXIS: {item.requirement.prescription_details.od_axis || '0'}° {item.requirement.prescription_details.od_add ? `| ADD: ${item.requirement.prescription_details.od_add}` : ''}
                              </div>
                              <div style={{ marginTop: '2px' }}>
                                <strong style={{ color: '#1e3a8a' }}>OS (Left):</strong> SPH: {item.requirement.prescription_details.os_sph || '0.00'} | CYL: {item.requirement.prescription_details.os_cyl || '0.00'} | AXIS: {item.requirement.prescription_details.os_axis || '0'}° {item.requirement.prescription_details.os_add ? `| ADD: ${item.requirement.prescription_details.os_add}` : ''}
                              </div>
                            </div>
                          )}

                          {item.requirement?.prescription_file_url && (
                            <div style={{ fontSize: '0.73rem', color: '#0369a1', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span>📎 Prescription Image: <strong>Uploaded</strong></span>
                              <button
                                type="button"
                                onClick={() => handleViewPrescriptionDocument(item.requirement.prescription_file_url)}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: '5px',
                                  border: '1px solid #7dd3fc',
                                  background: '#f0f9ff',
                                  color: '#0369a1',
                                  fontSize: '0.71rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                View Image
                              </button>
                            </div>
                          )}

                          {/* Customer Notes */}
                          {item.requirement?.customer_notes && (
                            <div style={{ fontSize: '0.73rem', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                              Notes: "{item.requirement.customer_notes}"
                            </div>
                          )}
                        </div>
                      )}

                      {/* Home Trial Selection Checkbox */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={item.selected_for_trial}
                            onChange={() => handleToggleCartTrial(item.id, item.selected_for_trial)}
                            style={{ accentColor: '#0f2a56', cursor: 'pointer' }}
                          />
                          <span>Include in Doorstep Trial ({trialCount}/10 frames max)</span>
                        </label>
                      </div>
                    </div>
                  );
                })}
                </div>
              )}
            </div>

            {/* Cart Footer */}
            {cartItems.length > 0 && (
              <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '0.85rem', color: '#64748b' }}>
                  <span>Total Frame Units:</span>
                  <span>{cartItems.reduce((acc, i) => acc + i.quantity, 0)} frames</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                  <span>Subtotal:</span>
                  <span>₹{cartTotal}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
                  {trialCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        closeCartDrawer();
                        setServiceCategory('frame_trial');
                        setShowHomeServicesModal(true);
                      }}
                      style={{
                        padding: '0.75rem',
                        background: '#eff6ff',
                        color: '#0f2a56',
                        border: '1px solid #bfdbfe',
                        borderRadius: '10px',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Home size={15} color="#2563eb" />
                      <span>Book Trial ({trialCount})</span>
                    </button>
                  ) : onOpenAppointment && (
                    <button
                      type="button"
                      onClick={() => {
                        closeCartDrawer();
                        onOpenAppointment(cartItems);
                      }}
                      style={{
                        padding: '0.75rem',
                        background: '#eff6ff',
                        color: '#0f2a56',
                        border: '1px solid #bfdbfe',
                        borderRadius: '10px',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Calendar size={15} color="#2563eb" />
                      <span>Book Home Visit / Eye Test</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    style={{
                      padding: '0.82rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 10px rgba(15, 42, 86, 0.22)'
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>Buy Now / Proceed to Payment (₹{cartTotal})</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- ORDER SUMMARY & PAYMENT MODAL ----------------- */}
      {checkoutModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '18px',
            maxWidth: '620px',
            width: '100%',
            maxHeight: '92vh',
            overflowY: 'auto',
            padding: '1.75rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.30rem', fontWeight: 800, color: '#0f172a' }}>
                  Order Summary & Payment
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                  Review your frame specifications, customized answers, and select your preferred payment method.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={22} />
              </button>
            </div>

            {checkoutResult ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <CheckCircle2 size={54} color="#16a34a" style={{ marginBottom: '1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#0f172a', fontSize: '1.25rem', fontWeight: 800 }}>
                  Order Placed Successfully!
                </h4>
                <p style={{ color: '#64748b', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
                  {checkoutResult.message}
                </p>

                <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'left', marginBottom: '1.5rem', fontSize: '0.82rem' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: '8px', fontSize: '0.90rem' }}>
                    Generated Order Details:
                  </div>
                  {checkoutResult.orders?.map(o => (
                    <div key={o.order_number} style={{ marginBottom: '8px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#1e3a8a' }}>
                        <span>Order ID: {o.order_number}</span>
                        <span>₹{o.total_amount}</span>
                      </div>
                      <div style={{ color: '#334155', marginTop: '2px' }}>
                        Product: <strong>{o.product_name}</strong> • Store: {o.shop_name}
                      </div>
                      <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                        Payment: <strong>{o.payment_method || checkoutForm.payment_method}</strong> ({o.payment_status || 'Pending'}) {o.transaction_id ? `• Ref: ${o.transaction_id}` : ''}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      setCheckoutResult(null);
                      setShowOrdersModal(true);
                      fetchCustomerOrders();
                    }}
                    style={{
                      padding: '0.75rem 1rem',
                      background: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    View in Order History
                  </button>

                  {onOpenAppointment && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutModalOpen(false);
                        setCheckoutResult(null);
                        onOpenAppointment([]);
                      }}
                      style={{
                        padding: '0.75rem 1rem',
                        background: '#eff6ff',
                        color: '#0f2a56',
                        border: '1.5px solid #2563eb',
                        borderRadius: '10px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Book Home Eye Test / Visit
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      setCheckoutResult(null);
                    }}
                    style={{
                      padding: '0.75rem 1rem',
                      background: '#0f2a56',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckoutCart}>
                {/* 1. ORDER SUMMARY: Frames & Question Answers */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                    1. Selected Frames & Requirement Summary ({cartItems.length} items)
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto', paddingRight: '4px' }}>
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          padding: '8px 10px',
                          fontSize: '0.78rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img
                            src={item.front_image}
                            alt={item.name}
                            style={{ width: '48px', height: '36px', objectFit: 'contain', background: '#ffffff', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            onError={(e) => { e.target.src = '/frames/frame_001.svg'; }}
                          />
                          <div>
                            <div style={{ fontWeight: 800, color: '#0f172a' }}>{item.name} ({item.quantity}x)</div>
                            <div style={{ color: '#64748b', fontSize: '0.72rem' }}>
                              {item.color} • {item.dimensions || item.size} • Purpose: <strong>{item.requirement?.purpose || 'Everyday'}</strong>
                            </div>
                          </div>
                        </div>

                        <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.88rem' }}>
                          ₹{item.line_total}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', padding: '8px 12px', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065f46' }}>Total Order Amount:</span>
                    <span style={{ fontSize: '1.20rem', fontWeight: 900, color: '#047857' }}>₹{cartTotal}</span>
                  </div>
                </div>

                {/* 2. DELIVERY ADDRESS */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                    2. Delivery Details
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={checkoutForm.name}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
                        style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={checkoutForm.mobile}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, mobile: e.target.value })}
                        style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '8px' }}>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
                      Delivery Address *
                    </label>
                    <textarea
                      rows={2}
                      required
                      placeholder="Door/Flat No., Street, Landmark, City, Pincode"
                      value={checkoutForm.address}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                {/* 3. PAYMENT OPTIONS */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                    3. Choose Payment Method
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Option: UPI */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: checkoutForm.payment_method === 'UPI' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: checkoutForm.payment_method === 'UPI' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="UPI"
                        checked={checkoutForm.payment_method === 'UPI'}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })}
                        style={{ accentColor: '#0f2a56' }}
                      />
                      <Smartphone size={18} color="#2563eb" />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                          UPI (Google Pay, PhonePe, Paytm, BHIM)
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Instant digital payment via UPI QR code or VPA
                        </div>
                      </div>
                    </label>

                    {checkoutForm.payment_method === 'UPI' && (
                      <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', marginLeft: '26px' }}>
                        <input
                          type="text"
                          placeholder="Enter your UPI ID (e.g. name@okaxis, 9800000000@ybl)"
                          value={checkoutForm.upi_id || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, upi_id: e.target.value })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    )}

                    {/* Option: Credit Card */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: checkoutForm.payment_method === 'Credit Card' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: checkoutForm.payment_method === 'Credit Card' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="Credit Card"
                        checked={checkoutForm.payment_method === 'Credit Card'}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })}
                        style={{ accentColor: '#0f2a56' }}
                      />
                      <CreditCard size={18} color="#2563eb" />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                          Credit Card (Visa, MasterCard, RuPay, Amex)
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Safe & secure 256-bit encrypted online card transaction
                        </div>
                      </div>
                    </label>

                    {checkoutForm.payment_method === 'Credit Card' && (
                      <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', marginLeft: '26px', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Card Number"
                          value={checkoutForm.card_number || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_number: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                        <input
                          type="text"
                          placeholder="MM/YY"
                          value={checkoutForm.card_expiry || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_expiry: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="CVV"
                          value={checkoutForm.card_cvv || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_cvv: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    )}

                    {/* Option: Debit Card */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: checkoutForm.payment_method === 'Debit Card' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: checkoutForm.payment_method === 'Debit Card' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="Debit Card"
                        checked={checkoutForm.payment_method === 'Debit Card'}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })}
                        style={{ accentColor: '#0f2a56' }}
                      />
                      <CreditCard size={18} color="#0284c7" />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                          Debit Card (All Major Indian Banks)
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Direct bank debit card verification
                        </div>
                      </div>
                    </label>

                    {checkoutForm.payment_method === 'Debit Card' && (
                      <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', marginLeft: '26px', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Card Number"
                          value={checkoutForm.card_number || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_number: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                        <input
                          type="text"
                          placeholder="MM/YY"
                          value={checkoutForm.card_expiry || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_expiry: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="CVV"
                          value={checkoutForm.card_cvv || ''}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, card_cvv: e.target.value })}
                          style={{ padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    )}

                    {/* Option: Net Banking */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: checkoutForm.payment_method === 'Net Banking' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: checkoutForm.payment_method === 'Net Banking' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="Net Banking"
                        checked={checkoutForm.payment_method === 'Net Banking'}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })}
                        style={{ accentColor: '#0f2a56' }}
                      />
                      <Landmark size={18} color="#6366f1" />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                          Net Banking
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Transfer securely via your bank portal
                        </div>
                      </div>
                    </label>

                    {checkoutForm.payment_method === 'Net Banking' && (
                      <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', marginLeft: '26px' }}>
                        <select
                          value={checkoutForm.net_banking_bank || 'HDFC Bank'}
                          onChange={(e) => setCheckoutForm({ ...checkoutForm, net_banking_bank: e.target.value })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.78rem' }}
                        >
                          <option value="HDFC Bank">HDFC Bank</option>
                          <option value="State Bank of India">State Bank of India (SBI)</option>
                          <option value="ICICI Bank">ICICI Bank</option>
                          <option value="Axis Bank">Axis Bank</option>
                          <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                          <option value="Punjab National Bank">Punjab National Bank</option>
                          <option value="Other Bank">Other Indian Bank</option>
                        </select>
                      </div>
                    )}

                    {/* Option: Cash on Delivery */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: checkoutForm.payment_method === 'Cash on Delivery' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: checkoutForm.payment_method === 'Cash on Delivery' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="payment_method"
                        value="Cash on Delivery"
                        checked={checkoutForm.payment_method === 'Cash on Delivery'}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })}
                        style={{ accentColor: '#0f2a56' }}
                      />
                      <Wallet size={18} color="#059669" />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                          Cash on Delivery (COD)
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Pay with cash or UPI QR when your frames are delivered
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="submit"
                    disabled={checkoutSubmitting}
                    style={{
                      flex: 1,
                      padding: '0.80rem',
                      background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.94rem',
                      cursor: checkoutSubmitting ? 'not-allowed' : 'pointer',
                      boxShadow: '0 4px 6px -1px rgba(13, 148, 136, 0.25)'
                    }}
                  >
                    {checkoutSubmitting ? 'Placing Orders...' : `Confirm & Place Order (₹${cartTotal})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutModalOpen(false)}
                    style={{
                      padding: '0.80rem 1.25rem',
                      background: '#f1f5f9',
                      color: '#475569',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ----------------- TWO DISTINCT HOME SERVICES MODAL (Part 1 - Requirement 4) ----------------- */}
      {showHomeServicesModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '580px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Home size={20} color="#0f2a56" />
                  <span>EyeReach Doorstep Home Services</span>
                </h3>
                <div style={{ fontSize: '0.80rem', color: '#64748b', marginTop: '2px' }}>
                  Book Frame Selection Home Visit, Home Vision Exam, or Both together.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHomeServicesModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Exactly Three Simple Service Choices (Correction 2) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '8px',
              marginBottom: '1.25rem'
            }}>
              {/* Choice A: Frame Trial at Home */}
              <div
                onClick={() => setServiceCategory('frame_trial')}
                style={{
                  cursor: 'pointer',
                  border: serviceCategory === 'frame_trial' ? '2px solid #0f2a56' : '1px solid #cbd5e1',
                  backgroundColor: serviceCategory === 'frame_trial' ? '#eff6ff' : '#ffffff',
                  borderRadius: '10px',
                  padding: '0.85rem 0.65rem',
                  transition: 'all 0.2s ease',
                  textAlign: 'left',
                  boxShadow: serviceCategory === 'frame_trial' ? '0 2px 4px rgba(15, 42, 86, 0.12)' : 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.82rem', color: serviceCategory === 'frame_trial' ? '#0f2a56' : '#1e293b' }}>
                  <Glasses size={17} color={serviceCategory === 'frame_trial' ? '#0f2a56' : '#64748b'} />
                  <span>A. Frame Trial at Home</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px', lineHeight: 1.35 }}>
                  Select up to 10 frames to try at home.
                </div>
              </div>

              {/* Choice B: Home Vision Test */}
              <div
                onClick={() => setServiceCategory('vision_test')}
                style={{
                  cursor: 'pointer',
                  border: serviceCategory === 'vision_test' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  backgroundColor: serviceCategory === 'vision_test' ? '#f0f9ff' : '#ffffff',
                  borderRadius: '10px',
                  padding: '0.85rem 0.65rem',
                  transition: 'all 0.2s ease',
                  textAlign: 'left',
                  boxShadow: serviceCategory === 'vision_test' ? '0 2px 4px rgba(2, 132, 199, 0.15)' : 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.82rem', color: serviceCategory === 'vision_test' ? '#0284c7' : '#1e293b' }}>
                  <Stethoscope size={17} color={serviceCategory === 'vision_test' ? '#0284c7' : '#64748b'} />
                  <span>B. Home Vision Test</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px', lineHeight: 1.35 }}>
                  Existing Rx or new optometrist home exam.
                </div>
              </div>

              {/* Choice C: Both Services */}
              <div
                onClick={() => setServiceCategory('both')}
                style={{
                  cursor: 'pointer',
                  border: serviceCategory === 'both' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                  backgroundColor: serviceCategory === 'both' ? '#faf5ff' : '#ffffff',
                  borderRadius: '10px',
                  padding: '0.85rem 0.65rem',
                  transition: 'all 0.2s ease',
                  textAlign: 'left',
                  boxShadow: serviceCategory === 'both' ? '0 2px 4px rgba(124, 58, 237, 0.15)' : 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '0.82rem', color: serviceCategory === 'both' ? '#7c3aed' : '#1e293b' }}>
                  <Sparkles size={17} color={serviceCategory === 'both' ? '#7c3aed' : '#64748b'} />
                  <span>C. Both Services</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px', lineHeight: 1.35 }}>
                  Trial 10 frames + Vision test combined.
                </div>
              </div>
            </div>

            {/* Strict Regulatory / Clinical Rules Notice */}
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              fontSize: '0.78rem',
              color: '#166534',
              marginBottom: '1.25rem',
              lineHeight: 1.45
            }}>
              <strong>Clinical Guarantee:</strong> Camera scan measurements assist with physical frame fit & temple reach only. The platform never claims camera images determine eye power. You are never forced to take a vision test if you have an existing prescription.
            </div>

            <form onSubmit={handleBookHomeService}>
              {/* Optical Shop Selector (Ensures booking reaches exact Store Owner Portal) */}
              {shops && shops.length > 0 && (
                <div style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '0.8rem 0.9rem',
                  marginBottom: '1rem'
                }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#0f2a56', marginBottom: '5px' }}>
                    Select Optical Store / Dispensary *
                  </label>
                  <select
                    value={selectedShopId || shops[0]?.id || ''}
                    onChange={(e) => {
                      setSelectedShopId(e.target.value);
                      if (homeServiceForm.appointment_date) {
                        setTimeout(() => fetchAvailableSlots(homeServiceForm.appointment_date), 0);
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '8px',
                      border: '1px solid #93c5fd',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      background: '#ffffff'
                    }}
                  >
                    {shops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shop_name} {s.shop_address ? `— ${s.shop_address}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Service A: Frame Selection Info (Choices A & C) */}
              {(serviceCategory === 'frame_trial' || serviceCategory === 'both') && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '0.85rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Glasses size={16} color="#0f2a56" />
                      <span>Frame Trial at Home (Up to 10 Frames)</span>
                    </div>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      background: '#dcfce7',
                      color: '#15803d',
                      padding: '2px 8px',
                      borderRadius: '10px'
                    }}>
                      {(cartItems.filter(i => i.selected_for_trial).length > 0 ? cartItems.filter(i => i.selected_for_trial) : picks).slice(0, 10).length} / 10 Selected
                    </span>
                  </div>

                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.65rem' }}>
                    A visiting optical representative will bring your selected frames directly to your home so you can try them on and finalize your preferred frame fit.
                  </div>

                  {/* Selected Frames Preview Thumbnails */}
                  {(cartItems.filter(i => i.selected_for_trial).length > 0 ? cartItems.filter(i => i.selected_for_trial) : picks).length > 0 ? (
                    <div style={{
                      display: 'flex',
                      gap: '8px',
                      overflowX: 'auto',
                      padding: '4px 0 6px 0'
                    }}>
                      {(cartItems.filter(i => i.selected_for_trial).length > 0 ? cartItems.filter(i => i.selected_for_trial) : picks).slice(0, 10).map((f, idx) => (
                        <div
                          key={f.product_id || idx}
                          style={{
                            flexShrink: 0,
                            width: '85px',
                            background: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            padding: '4px',
                            textAlign: 'center'
                          }}
                        >
                          {f.front_image ? (
                            <img src={f.front_image} alt={f.name} style={{ width: '100%', height: '36px', objectFit: 'contain' }} />
                          ) : (
                            <div style={{ height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Glasses size={18} color="#94a3b8" />
                            </div>
                          )}
                          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {f.name}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: '#0f2a56', fontWeight: 800 }}>
                            ₹{f.price}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{
                      fontSize: '0.74rem',
                      color: '#b45309',
                      background: '#fffbeb',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid #fde68a'
                    }}>
                      Tip: You can select up to 10 frames from your Wishlist ❤️ or Cart ('Select for Home Trial') to try them at home.
                    </div>
                  )}
                </div>
              )}

              {/* Service B: Vision Test Options (Choices B & C) */}
              {(serviceCategory === 'vision_test' || serviceCategory === 'both') && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '0.85rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Stethoscope size={16} color="#0284c7" />
                    <span>Home Vision Test</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '0.85rem' }}>
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: visionTestOption === 'existing_rx' ? '#e0f2fe' : '#ffffff',
                      border: visionTestOption === 'existing_rx' ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="vision_test_opt"
                        checked={visionTestOption === 'existing_rx'}
                        onChange={() => setVisionTestOption('existing_rx')}
                        style={{ accentColor: '#0284c7' }}
                      />
                      <span>Option 1: Existing Prescription</span>
                    </label>

                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: visionTestOption === 'new_test' ? '#e0f2fe' : '#ffffff',
                      border: visionTestOption === 'new_test' ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="vision_test_opt"
                        checked={visionTestOption === 'new_test'}
                        onChange={() => setVisionTestOption('new_test')}
                        style={{ accentColor: '#0284c7' }}
                      />
                      <span>Option 2: New Vision Exam at Home</span>
                    </label>
                  </div>

                  {visionTestOption === 'existing_rx' && (
                    <div style={{ background: '#ffffff', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                      <div style={{ fontSize: '0.74rem', color: '#0369a1', background: '#f0f9ff', padding: '0.5rem 0.65rem', borderRadius: '6px', marginBottom: '8px', border: '1px solid #bae6fd' }}>
                        Enter existing eye power or upload prescription. We will not force a new examination.
                      </div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                        Enter Eye Power (Optional if prescription uploaded):
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))', gap: '6px', marginBottom: '6px' }}>
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OD SPH"
                          value={homeServiceForm.sph_od}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, sph_od: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OD CYL"
                          value={homeServiceForm.cyl_od}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, cyl_od: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          placeholder="OD AXIS"
                          value={homeServiceForm.axis_od}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, axis_od: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OD ADD"
                          value={homeServiceForm.add_od}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, add_od: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))', gap: '6px', marginBottom: '8px' }}>
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OS SPH"
                          value={homeServiceForm.sph_os}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, sph_os: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OS CYL"
                          value={homeServiceForm.cyl_os}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, cyl_os: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          placeholder="OS AXIS"
                          value={homeServiceForm.axis_os}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, axis_os: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                        <input
                          type="number"
                          step="0.25"
                          placeholder="OS ADD"
                          value={homeServiceForm.add_os}
                          onChange={(e) => setHomeServiceForm({ ...homeServiceForm, add_os: e.target.value })}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </div>

                      {/* File Upload Option */}
                      <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                          Upload Prescription (PDF or Image):
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  setHomeServiceForm(prev => ({
                                    ...prev,
                                    rx_file_url: reader.result,
                                    rx_notes: prev.rx_notes ? `${prev.rx_notes} (Attached: ${file.name})` : `Attached: ${file.name}`
                                  }));
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{ fontSize: '0.75rem' }}
                          />
                          {homeServiceForm.rx_file_url && (
                            <span style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700, background: '#dcfce7', padding: '2px 8px', borderRadius: '4px' }}>
                              ✓ File Attached
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {visionTestOption === 'new_test' && (
                    <div style={{ fontSize: '0.78rem', color: '#0369a1', background: '#f0f9ff', padding: '0.65rem', borderRadius: '6px' }}>
                      Select an available appointment slot. A certified optometrist will visit with clinical refraction trial lenses to examine your eyes at home and issue a confirmed prescription.
                    </div>
                  )}
                </div>
              )}

              {/* Service C: Both Services Dual Appointment Notice */}
              {serviceCategory === 'both' && (
                <div style={{
                  background: '#faf5ff',
                  border: '1px solid #e9d5ff',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.76rem',
                  color: '#6b21a8',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Sparkles size={15} color="#7c3aed" style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Two Independent Bookings:</strong> The system will create two distinct appointments (HS-FT for Frame Trial and HS-VT for Vision Exam) for independent status tracking.
                  </span>
                </div>
              )}

              {/* Date & Time Selection */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={homeServiceForm.appointment_date}
                    onChange={(e) => {
                      const newD = e.target.value;
                      setHomeServiceForm({ ...homeServiceForm, appointment_date: newD });
                      fetchAvailableSlots(newD);
                    }}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Preferred Time Slot * {loadingSlots && <span style={{ fontSize: '0.70rem', color: '#0284c7', fontWeight: 500 }}>(Checking optometrists...)</span>}
                  </label>
                  <select
                    value={homeServiceForm.appointment_time}
                    onChange={(e) => setHomeServiceForm({ ...homeServiceForm, appointment_time: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', background: '#ffffff' }}
                  >
                    {availableSlots.length > 0 ? (
                      availableSlots.map(s => (
                        <option key={s.slot_time} value={s.slot_time} disabled={!s.is_available}>
                          {s.label} {s.is_available ? `(${s.remaining_capacity} available)` : '• FULLY BOOKED'}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="09:00 AM">09:00 AM - Morning Slot</option>
                        <option value="10:30 AM">10:30 AM - Morning Slot</option>
                        <option value="12:00 PM">12:00 PM - Midday Slot</option>
                        <option value="02:30 PM">02:30 PM - Afternoon Slot</option>
                        <option value="04:00 PM">04:00 PM - Evening Slot</option>
                        <option value="05:30 PM">05:30 PM - Evening Slot</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Residential Delivery Address */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Doorstep Residential Address *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Enter complete home address for visiting optical team"
                  value={homeServiceForm.home_address}
                  onChange={(e) => setHomeServiceForm({ ...homeServiceForm, home_address: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              {/* Optional Appointment / Delivery Notes */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Optional Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ring doorbell, landmark near garden, prefer afternoon"
                  value={homeServiceForm.additional_message}
                  onChange={(e) => setHomeServiceForm({ ...homeServiceForm, additional_message: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.80rem' }}
                />
              </div>

              {homeServiceMsg && (
                <div style={{
                  padding: '0.65rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  marginBottom: '1rem',
                  background: homeServiceMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                  color: homeServiceMsg.type === 'success' ? '#15803d' : '#b91c1c'
                }}>
                  {homeServiceMsg.text}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="submit"
                  disabled={homeServiceSubmitting}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'linear-gradient(135deg, #0f2a56, #1e3a8a)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {homeServiceSubmitting
                    ? 'Submitting Request...'
                    : serviceCategory === 'frame_trial'
                    ? 'Book Frame Trial at Home'
                    : serviceCategory === 'vision_test'
                    ? 'Book Home Vision Test'
                    : 'Book Both Services'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowHomeServicesModal(false)}
                  style={{
                    padding: '0.75rem 1.25rem',
                    background: '#e2e8f0',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- CUSTOMER ORDERS & DELIVERY TRACKING MODAL (Correction 1 & 8) ----------------- */}
      {showOrdersModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '720px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={22} color="#0f2a56" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    My Orders & Delivery Tracking
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    Live synchronization with optical shops from order dispatch to doorstep receipt
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={fetchCustomerOrders}
                  disabled={ordersLoading}
                  style={{
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#334155',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                  title="Refresh Orders"
                >
                  <RotateCw size={13} className={ordersLoading ? 'animate-spin' : ''} />
                  <span>{ordersLoading ? 'Refreshing...' : 'Refresh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOrdersModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {ordersLoading && orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                <RotateCw size={32} className="animate-spin" color="#0f2a56" style={{ margin: '0 auto 0.75rem auto' }} />
                <div style={{ fontWeight: 700, color: '#0f172a' }}>Loading your orders...</div>
              </div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748b' }}>
                <ShoppingBag size={48} color="#cbd5e1" style={{ margin: '0 auto 0.75rem auto', display: 'block' }} />
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>No orders placed yet</div>
                <p style={{ fontSize: '0.82rem', maxWidth: '380px', margin: '6px auto 1.25rem auto', lineHeight: 1.45 }}>
                  Browse our designer optical collection, try frames in 360° or Virtual Try-On, and place orders directly with partner optical shops.
                </p>
                <button
                  type="button"
                  onClick={() => setShowOrdersModal(false)}
                  style={{
                    padding: '0.6rem 1.2rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Explore Frame Catalog
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {orders.map((ord) => {
                  const currentStep = getOrderStatusStep(ord.status);
                  const isRejected = ord.status === 'Rejected' || ord.status === 'Cancelled';
                  const steps = [
                    { step: 1, label: 'Order Placed' },
                    { step: 2, label: 'Waiting for Store Approval' },
                    { step: 3, label: 'Order Accepted' },
                    { step: 4, label: 'Preparing Frames' },
                    { step: 5, label: 'Ready for Dispatch' },
                    { step: 6, label: 'Dispatched' },
                    { step: 7, label: 'Out for Delivery' },
                    { step: 8, label: 'Delivered' }
                  ];

                  return (
                    <div
                      key={ord.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '1.25rem',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                      }}
                    >
                      {/* Order Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '0.85rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                              #{ord.order_number}
                            </span>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.70rem',
                              fontWeight: 800,
                              background: isRejected ? '#fee2e2' : ord.status === 'Customer Received' ? '#dcfce7' : ord.status === 'Delivered' ? '#dbeafe' : '#f0fdf4',
                              color: isRejected ? '#b91c1c' : ord.status === 'Customer Received' ? '#15803d' : ord.status === 'Delivered' ? '#1d4ed8' : '#0f2a56',
                              border: `1px solid ${isRejected ? '#fca5a5' : ord.status === 'Customer Received' ? '#86efac' : ord.status === 'Delivered' ? '#93c5fd' : '#bbf7d0'}`
                            }}>
                              {ord.status}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span>Placed on {ord.created_at}</span>
                            <span>•</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Store size={12} color="#0f2a56" />
                              <strong>{ord.shop_name}</strong>
                            </span>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
                            ₹{ord.total_amount}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            Qty: {ord.quantity} item{ord.quantity > 1 ? 's' : ''}
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetchCustomerReceipts();
                              const matched = paymentReceipts.find(r => r.order_id === ord.id || r.order_number === ord.order_number);
                              if (matched) {
                                setViewingReceipt({ receipt: matched, type: 'payment' });
                              } else {
                                setReceiptsTab('payments');
                                setShowReceiptsModal(true);
                              }
                            }}
                            style={{
                              marginTop: '5px',
                              background: '#f0fdf4',
                              border: '1px solid #86efac',
                              borderRadius: '6px',
                              padding: '3px 8px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: '#15803d',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                            title="View Official Payment Receipt"
                          >
                            <FileText size={11} />
                            <span>Payment Receipt</span>
                          </button>
                        </div>
                      </div>

                      {/* Product Preview Row */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        background: '#f8fafc',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        marginBottom: '1rem'
                      }}>
                        {ord.front_image ? (
                          <img
                            src={ord.front_image}
                            alt={ord.product_name}
                            style={{ width: '60px', height: '40px', objectFit: 'contain', borderRadius: '4px', background: '#ffffff', border: '1px solid #e2e8f0' }}
                          />
                        ) : (
                          <div style={{ width: '60px', height: '40px', background: '#e2e8f0', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Glasses size={22} color="#64748b" />
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {ord.product_name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                            Model: {ord.product_code || 'Standard'} {ord.is_home_trial ? '• Home Trial Order' : '• Doorstep Delivery'}
                          </div>
                        </div>
                        {ord.has_prescription && (
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, background: '#e0f2fe', color: '#0369a1', padding: '3px 7px', borderRadius: '4px', border: '1px solid #bae6fd' }}>
                            Prescription Included
                          </span>
                        )}
                      </div>

                      {/* Delivery Address */}
                      <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '1rem', display: 'flex', alignItems: 'flex-start', gap: '5px' }}>
                        <MapPin size={13} color="#64748b" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span><strong>Deliver to:</strong> {ord.customer_address}</span>
                      </div>

                      {/* Rejection Alert */}
                      {isRejected && (
                        <div style={{
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                          borderRadius: '8px',
                          padding: '0.75rem',
                          fontSize: '0.78rem',
                          color: '#991b1b',
                          marginBottom: '0.5rem'
                        }}>
                          <strong>Order Status: Declined by Shop.</strong>
                          <div style={{ marginTop: '2px' }}>
                            Reason: {ord.rejection_reason || 'Frame temporarily out of stock. Please browse alternate frames.'}
                          </div>
                        </div>
                      )}

                      {/* 6-Stage Delivery Progress Stepper (Active Orders) */}
                      {!isRejected && (
                        <div>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '0.6rem' }}>
                            Delivery Progression:
                          </div>

                          <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(8, minmax(74px, 1fr))',
                              gap: '6px',
                              position: 'relative',
                              minWidth: '610px'
                            }}>
                            {steps.map((st) => {
                              const recordedOrderMap = new Map((ord.status_history || []).map((h) => [h.stage, h.timestamp]));
                              const isCurrent = currentStep === st.step;
                              const isCompleted = !isCurrent && (st.step === 1 ? currentStep > 1 : (recordedOrderMap.has(st.label) && currentStep > st.step));
                              const histEntry = (ord.status_history || []).find((h) => h.stage === st.label);
                              const tsLabel = histEntry?.timestamp || (st.step === 1 ? ord.created_at : null);

                              let circleBg = '#e2e8f0';
                              let circleColor = '#64748b';
                              let circleBorder = '2px solid #cbd5e1';
                              let textWeight = 500;
                              let textColor = '#64748b';

                              if (isCompleted) {
                                circleBg = '#0f2a56';
                                circleColor = '#ffffff';
                                circleBorder = '2px solid #0f2a56';
                                textColor = '#0f2a56';
                                textWeight = 700;
                              } else if (isCurrent) {
                                circleBg = '#ffffff';
                                circleColor = '#0f2a56';
                                circleBorder = '2.5px solid #0f2a56';
                                textColor = '#0f172a';
                                textWeight = 800;
                              }

                              return (
                                <div key={st.step} style={{ textAlign: 'center', position: 'relative' }}>
                                  <div style={{
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '50%',
                                    background: circleBg,
                                    color: circleColor,
                                    border: circleBorder,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto 6px auto',
                                    fontSize: '0.70rem',
                                    fontWeight: 800,
                                    transition: 'all 0.2s ease',
                                    boxShadow: isCurrent ? '0 0 0 4px rgba(13, 118, 101, 0.15)' : 'none'
                                  }}>
                                    {isCompleted ? <Check size={14} /> : st.step}
                                  </div>
                                  <div style={{
                                    fontSize: '0.66rem',
                                    fontWeight: textWeight,
                                    color: textColor,
                                    lineHeight: 1.2
                                  }}>
                                    {st.label}
                                  </div>
                                  {tsLabel && (isCompleted || isCurrent) && (
                                    <div style={{ fontSize: '0.57rem', color: '#475569', marginTop: '2px', lineHeight: 1.1 }}>
                                      {tsLabel}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            </div>
                          </div>

                          {/* Delivery Receipt Confirmation Action */}
                          {(currentStep === 8 || ord.status === 'Delivered') && (
                            <div style={{
                              background: '#f0fdf4',
                              border: '1px solid #86efac',
                              borderRadius: '8px',
                              padding: '0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '10px'
                            }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#166534' }}>
                                  Package Delivered to Your Address!
                                </div>
                                <div style={{ fontSize: '0.74rem', color: '#15803d' }}>
                                  Please inspect your frames and tap below to confirm delivery receipt.
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleConfirmDelivery(ord.id)}
                                disabled={confirmingOrderId === ord.id}
                                style={{
                                  background: 'linear-gradient(135deg, #0f2a56, #1e3a8a)',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '0.55rem 1rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  boxShadow: '0 2px 4px rgba(13, 118, 101, 0.2)'
                                }}
                              >
                                <CheckCircle2 size={15} />
                                <span>{confirmingOrderId === ord.id ? 'Confirming Receipt...' : 'Confirm Delivery / Customer Received'}</span>
                              </button>
                            </div>
                          )}

                          {/* Customer Received Confirmation Badge */}
                          {currentStep === 6 && (
                            <div style={{
                              background: '#ecfdf5',
                              border: '1px solid #a7f3d0',
                              borderRadius: '8px',
                              padding: '0.7rem 0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.78rem',
                              color: '#065f46',
                              fontWeight: 700
                            }}>
                              <CheckCircle2 size={18} color="#059669" />
                              <span>✓ Order Complete: Verified as Customer Received. Thank you for choosing EyeReach!</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CUSTOMER NOTIFICATIONS MODAL (Part 3) ----------------- */}
      {showNotificationsModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.7)',
          zIndex: 1000,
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
            maxHeight: '85vh',
            overflowY: 'auto',
            padding: '1.5rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bell size={20} color="#0f2a56" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Notifications & Reminders
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {unreadNotifsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotifsRead}
                    style={{ background: 'none', border: 'none', color: '#0f2a56', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotificationsModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                <Bell size={40} color="#cbd5e1" style={{ marginBottom: '0.75rem' }} />
                <div style={{ fontWeight: 700, color: '#0f172a' }}>No notifications yet</div>
                <p style={{ fontSize: '0.80rem', margin: '4px 0 0 0' }}>
                  Order progression, home trial updates, and optometrist prescriptions will appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => { if (!n.is_read) handleMarkNotifRead(n.id); }}
                    style={{
                      padding: '0.85rem',
                      borderRadius: '10px',
                      background: n.is_read ? '#ffffff' : '#f0fdf4',
                      border: n.is_read ? '1px solid #e2e8f0' : '1.5px solid #86efac',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3px' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#0f172a' }}>
                        {n.title}
                      </span>
                      <span style={{ fontSize: '0.70rem', color: '#94a3b8' }}>
                        {n.created_at}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#475569', lineHeight: 1.4 }}>
                      {n.message}
                    </div>

                    {n.notification_type === 'reminder' && (
                      <div style={{ marginTop: '6px' }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowNotificationsModal(false);
                            setServiceCategory('vision_test');
                            setShowHomeServicesModal(true);
                          }}
                          style={{
                            padding: '0.35rem 0.75rem',
                            background: '#0f2a56',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Book Routine Vision Exam →
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ----------------- CUSTOMER PROFILE MODAL (Part 1 - Requirement 1) ----------------- */}
      {showProfileModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '480px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={20} color="#0f2a56" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Customer Profile & Address
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.mobile}
                  onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Residential Address *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Flat/House No., Street, Locality, City, Pincode"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              {profileMsg && (
                <div style={{
                  padding: '0.6rem',
                  borderRadius: '6px',
                  fontSize: '0.80rem',
                  marginBottom: '1rem',
                  background: profileMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                  color: profileMsg.type === 'success' ? '#15803d' : '#b91c1c'
                }}>
                  {profileMsg.text}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="submit"
                  disabled={profileSaving}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    background: '#0f2a56',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {profileSaving ? 'Saving...' : 'Save Profile Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  style={{
                    padding: '0.7rem 1.25rem',
                    background: '#e2e8f0',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- APPOINTMENT RESCHEDULING MODAL (Requirement 5) ----------------- */}
      {rescheduleModalAppt && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '460px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  Reschedule Appointment
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleModalAppt(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
              Select a new date and available time slot for appointment #{rescheduleModalAppt.appointment_id}.
            </p>

            <form onSubmit={handleRescheduleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  New Date *
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={rescheduleDate}
                  onChange={(e) => {
                    const newD = e.target.value;
                    setRescheduleDate(newD);
                    fetchRescheduleSlots(newD, rescheduleModalAppt.shop_id);
                  }}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Available Time Slot *
                </label>
                <select
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', background: '#ffffff' }}
                >
                  {rescheduleSlots.length > 0 ? (
                    rescheduleSlots.map(s => (
                      <option key={s.slot_time} value={s.slot_time} disabled={!s.is_available}>
                        {s.label} {s.is_available ? `(${s.remaining_capacity} available)` : '• FULLY BOOKED'}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="09:00 AM">09:00 AM - Morning Slot</option>
                      <option value="10:30 AM">10:30 AM - Morning Slot</option>
                      <option value="12:00 PM">12:00 PM - Midday Slot</option>
                      <option value="02:30 PM">02:30 PM - Afternoon Slot</option>
                      <option value="04:00 PM">04:00 PM - Evening Slot</option>
                      <option value="05:30 PM">05:30 PM - Evening Slot</option>
                    </>
                  )}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="submit"
                  disabled={rescheduleLoading}
                  style={{
                    flex: 1,
                    padding: '0.7rem',
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    cursor: rescheduleLoading ? 'not-allowed' : 'pointer'
                  }}
                >
                  {rescheduleLoading ? 'Confirming...' : 'Confirm Reschedule'}
                </button>
                <button
                  type="button"
                  onClick={() => setRescheduleModalAppt(null)}
                  style={{
                    padding: '0.7rem 1.25rem',
                    background: '#e2e8f0',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- APPOINTMENT CANCELLATION CONFIRMATION MODAL ----------------- */}
      {cancelModalAppt && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '440px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', fontWeight: 800, color: '#b91c1c' }}>
              Cancel Appointment #{cancelModalAppt.appointment_id}?
            </h3>
            <p style={{ margin: '0 0 1.25rem 0', color: '#64748b', fontSize: '0.85rem', lineHeight: 1.45 }}>
              Are you sure you want to cancel this visit scheduled for <strong>{cancelModalAppt.appointment_date}</strong> at <strong>{cancelModalAppt.appointment_time}</strong>? The reserved optometrist slot will be released back to the store.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setCancelModalAppt(null)}
                style={{
                  padding: '0.65rem 1.15rem',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => handleCancelAppointment(cancelModalAppt.id)}
                style={{
                  padding: '0.65rem 1.25rem',
                  background: '#e11d48',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: cancelling ? 'not-allowed' : 'pointer'
                }}
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- CUSTOMER RECEIPTS & BILLING CENTER MODAL ----------------- */}
      {showReceiptsModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '850px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1.75rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={22} color="#0f2a56" />
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    Receipts & Billing Center
                  </h3>
                </div>
                <p style={{ margin: '3px 0 0 0', fontSize: '0.80rem', color: '#64748b' }}>
                  Official Appointment Confirmation Documents & Verified Payment Receipts
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={fetchCustomerReceipts}
                  disabled={receiptsLoading}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '0.4rem 0.75rem',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#334155',
                    cursor: receiptsLoading ? 'not-allowed' : 'pointer'
                  }}
                  title="Refresh receipts"
                >
                  <RotateCw size={12} className={receiptsLoading ? 'animate-spin' : ''} />
                  <span>{receiptsLoading ? 'Loading...' : 'Refresh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowReceiptsModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{
              display: 'flex',
              borderBottom: '1px solid #e2e8f0',
              background: '#ffffff',
              padding: '0 1.5rem'
            }}>
              <button
                type="button"
                onClick={() => setReceiptsTab('appointments')}
                style={{
                  padding: '0.85rem 1.25rem',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: receiptsTab === 'appointments' ? 800 : 600,
                  color: receiptsTab === 'appointments' ? '#0f2a56' : '#64748b',
                  borderBottom: receiptsTab === 'appointments' ? '2.5px solid #0f2a56' : '2.5px solid transparent',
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
                  background: receiptsTab === 'appointments' ? '#dcfce7' : '#f1f5f9',
                  color: receiptsTab === 'appointments' ? '#15803d' : '#64748b'
                }}>
                  {appointmentReceipts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setReceiptsTab('payments')}
                style={{
                  padding: '0.85rem 1.25rem',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: receiptsTab === 'payments' ? 800 : 600,
                  color: receiptsTab === 'payments' ? '#0f2a56' : '#64748b',
                  borderBottom: receiptsTab === 'payments' ? '2.5px solid #0f2a56' : '2.5px solid transparent',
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
                  background: receiptsTab === 'payments' ? '#dcfce7' : '#f1f5f9',
                  color: receiptsTab === 'payments' ? '#15803d' : '#64748b'
                }}>
                  {paymentReceipts.length}
                </span>
              </button>
            </div>

            {/* Tab Contents */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#f8fafc' }}>
              {receiptsLoading && appointmentReceipts.length === 0 && paymentReceipts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                  <RotateCw size={32} className="animate-spin" color="#0f2a56" style={{ margin: '0 auto 0.75rem auto' }} />
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Loading your verified receipts...</div>
                </div>
              ) : receiptsTab === 'appointments' ? (
                /* TAB 1: APPOINTMENT CONFIRMATION RECEIPTS */
                appointmentReceipts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748b' }}>
                    <Calendar size={44} color="#cbd5e1" style={{ margin: '0 auto 0.75rem auto', display: 'block' }} />
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>No Appointment Receipts Yet</div>
                    <p style={{ fontSize: '0.82rem', maxWidth: '380px', margin: '6px auto 1.25rem auto', lineHeight: 1.45 }}>
                      When your optical store confirms or reschedules a home vision test or frame trial, your official confirmation receipt will appear here.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {appointmentReceipts.map((rec) => (
                      <div
                        key={rec.id}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          padding: '1.25rem',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '0.75rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem', color: '#0f2a56' }}>
                                {rec.receipt_number}
                              </span>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                background: rec.appointment_status === 'Confirmed' ? '#dcfce7' : '#e0f2fe',
                                color: rec.appointment_status === 'Confirmed' ? '#15803d' : '#0369a1',
                                border: `1px solid ${rec.appointment_status === 'Confirmed' ? '#86efac' : '#bae6fd'}`
                              }}>
                                ✓ {rec.appointment_status || 'Confirmed'}
                              </span>
                              {rec.version > 1 && (
                                <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.68rem', fontWeight: 700 }}>
                                  v{rec.version} (Rescheduled)
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>Ref: <strong>{rec.appointment_code}</strong></span>
                              <span>•</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Store size={12} color="#0f2a56" />
                                <strong>{rec.shop_name}</strong>
                              </span>
                            </div>
                          </div>

                          {/* Quick Action Buttons */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => setViewingReceipt({ receipt: rec, type: 'appointment' })}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '0.45rem 0.75rem',
                                background: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: '#334155',
                                cursor: 'pointer'
                              }}
                              title="View formatted receipt"
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadReceiptPdf(rec, 'appointment')}
                              disabled={downloadingReceiptId === rec.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '0.45rem 0.75rem',
                                background: '#0f2a56',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: '#ffffff',
                                cursor: downloadingReceiptId === rec.id ? 'not-allowed' : 'pointer'
                              }}
                              title="Download official PDF document"
                            >
                              <Download size={13} />
                              <span>{downloadingReceiptId === rec.id ? 'Downloading...' : 'PDF'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePrintReceipt(rec, 'appointment')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '0.45rem 0.75rem',
                                background: '#ffffff',
                                border: '1px solid #cbd5e1',
                                borderRadius: '6px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: '#475569',
                                cursor: 'pointer'
                              }}
                              title="Print receipt document"
                            >
                              <Printer size={13} />
                              <span>Print</span>
                            </button>
                          </div>
                        </div>

                        {/* Details Grid */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: '10px',
                          background: '#f8fafc',
                          padding: '0.75rem 1rem',
                          borderRadius: '8px',
                          fontSize: '0.78rem'
                        }}>
                          <div>
                            <span style={{ color: '#64748b' }}>Scheduled Schedule:</span>
                            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                              📅 {rec.appointment_date} at {rec.appointment_time}
                            </div>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Assigned Optometrist:</span>
                            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                              👨‍⚕️ {rec.doctor_name || 'Designated Optometrist'}
                            </div>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Service Type:</span>
                            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                              {rec.service_type === 'frame_trial' ? 'Doorstep Frame Trial' : rec.service_type === 'vision_test' ? 'Home Vision Test' : 'Comprehensive Home Visit'}
                            </div>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Destination Address:</span>
                            <div style={{ fontWeight: 600, color: '#334155', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              📍 {rec.appointment_location || 'Address on file'}
                            </div>
                          </div>
                        </div>

                        {rec.reschedule_history && (
                          <div style={{ marginTop: '0.5rem', fontSize: '0.72rem', color: '#0369a1', background: '#eff6ff', padding: '4px 8px', borderRadius: '4px' }}>
                            <strong>Reschedule Log:</strong> {rec.reschedule_history}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                /* TAB 2: PAYMENT RECEIPTS */
                paymentReceipts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748b' }}>
                    <ShoppingBag size={44} color="#cbd5e1" style={{ margin: '0 auto 0.75rem auto', display: 'block' }} />
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>No Payment Receipts Yet</div>
                    <p style={{ fontSize: '0.82rem', maxWidth: '380px', margin: '6px auto 1.25rem auto', lineHeight: 1.45 }}>
                      Payment receipts generated for your frame purchases or doorstep clinical visits will be archived here.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {paymentReceipts.map((pay) => {
                      const isPaid = (pay.payment_status || '').toUpperCase() === 'PAID';
                      return (
                        <div
                          key={pay.id}
                          style={{
                            background: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '12px',
                            padding: '1.25rem',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '0.75rem' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                                  {pay.receipt_number}
                                </span>
                                <span style={{
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  background: isPaid ? '#dcfce7' : '#fef3c7',
                                  color: isPaid ? '#15803d' : '#b45309',
                                  border: `1px solid ${isPaid ? '#86efac' : '#fde68a'}`
                                }}>
                                  {isPaid ? '✓ PAID' : '⏳ PENDING CASH COLLECTION'}
                                </span>
                                <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#f1f5f9', color: '#475569', fontSize: '0.68rem', fontWeight: 700 }}>
                                  {pay.receipt_type === 'Order' ? 'Frame Order' : 'Appointment Consultation'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>Ref: <strong>{pay.order_number || pay.appointment_code || 'N/A'}</strong></span>
                                <span>•</span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  <Store size={12} color="#0f2a56" />
                                  <strong>{pay.shop_name}</strong>
                                </span>
                              </div>
                            </div>

                            {/* Quick Action Buttons */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => setViewingReceipt({ receipt: pay, type: 'payment' })}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '0.45rem 0.75rem',
                                  background: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  color: '#334155',
                                  cursor: 'pointer'
                                }}
                                title="View formatted receipt"
                              >
                                <Eye size={13} />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadReceiptPdf(pay, 'payment')}
                                disabled={downloadingReceiptId === pay.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '0.45rem 0.75rem',
                                  background: isPaid ? '#0f2a56' : '#b45309',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  color: '#ffffff',
                                  cursor: downloadingReceiptId === pay.id ? 'not-allowed' : 'pointer'
                                }}
                                title="Download official PDF document"
                              >
                                <Download size={13} />
                                <span>{downloadingReceiptId === pay.id ? 'Downloading...' : 'PDF'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintReceipt(pay, 'payment')}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '0.45rem 0.75rem',
                                  background: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  color: '#475569',
                                  cursor: 'pointer'
                                }}
                                title="Print receipt document"
                              >
                                <Printer size={13} />
                                <span>Print</span>
                              </button>
                            </div>
                          </div>

                          {/* Details Grid */}
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: '10px',
                            background: '#f8fafc',
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            fontSize: '0.78rem'
                          }}>
                            <div>
                              <span style={{ color: '#64748b' }}>Amount:</span>
                              <div style={{ fontWeight: 900, color: '#0f172a', fontSize: '1rem', marginTop: '1px' }}>
                                ₹{(pay.amount || 0).toFixed(2)}
                              </div>
                            </div>
                            <div>
                              <span style={{ color: '#64748b' }}>Payment Mode:</span>
                              <div style={{ fontWeight: 700, color: '#334155', marginTop: '2px' }}>
                                💳 {pay.payment_method || 'Cash'}
                              </div>
                            </div>
                            <div>
                              <span style={{ color: '#64748b' }}>Transaction ID:</span>
                              <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#475569', marginTop: '2px' }}>
                                {pay.transaction_id || 'Pending Settlement'}
                              </div>
                            </div>
                            <div>
                              <span style={{ color: '#64748b' }}>Settlement Info:</span>
                              <div style={{ fontWeight: 600, color: isPaid ? '#15803d' : '#b45309', marginTop: '2px' }}>
                                {isPaid ? `Verified by ${pay.cash_collected_by || 'Store Manager'}` : 'Awaiting physical cash collection'}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '1rem 1.75rem',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#ffffff'
            }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Total Verified Receipts: <strong>{appointmentReceipts.length + paymentReceipts.length}</strong>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptsModal(false)}
                style={{
                  padding: '0.55rem 1.25rem',
                  background: '#0f2a56',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- DETAILED RECEIPT VIEW MODAL ----------------- */}
      {viewingReceipt && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.8)',
          zIndex: 1050,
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
            {/* Modal Actions Header */}
            <div style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc'
            }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
                {viewingReceipt.type === 'appointment' ? 'Appointment Confirmation' : 'Payment Receipt'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptPdf(viewingReceipt.receipt, viewingReceipt.type)}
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
                  onClick={() => handlePrintReceipt(viewingReceipt.receipt, viewingReceipt.type)}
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
                  onClick={() => setViewingReceipt(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Printable Receipt Paper Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', background: '#f1f5f9' }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '12px',
                padding: '2rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
              }}>
                {/* Brand & Letterhead */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f2a56', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f2a56', letterSpacing: '-0.5px' }}>
                      EyeReach
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Smart Optical Care & Doorstep Vision Services
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '4px' }}>
                      Dispensary: <strong>{viewingReceipt.receipt.shop_name}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      background: viewingReceipt.type === 'appointment' ? '#dcfce7' : ((viewingReceipt.receipt.payment_status || '').toUpperCase() === 'PAID' ? '#dcfce7' : '#fef3c7'),
                      color: viewingReceipt.type === 'appointment' ? '#15803d' : ((viewingReceipt.receipt.payment_status || '').toUpperCase() === 'PAID' ? '#15803d' : '#b45309')
                    }}>
                      {viewingReceipt.type === 'appointment' ? (viewingReceipt.receipt.appointment_status || 'CONFIRMED') : (viewingReceipt.receipt.payment_status || 'PAID')}
                    </span>
                    <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#0f172a', marginTop: '6px' }}>
                      {viewingReceipt.receipt.receipt_number}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      Issued: {viewingReceipt.receipt.confirmation_date || (viewingReceipt.receipt.created_at ? new Date(viewingReceipt.receipt.created_at).toLocaleDateString() : 'N/A')}
                    </div>
                  </div>
                </div>

                {/* Info Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '1.25rem' }}>
                  <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, textTransform: 'uppercase', color: '#475569', fontSize: '0.70rem', marginBottom: '4px' }}>
                      Customer Information
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{viewingReceipt.receipt.customer_name}</div>
                    <div style={{ color: '#475569' }}>📞 {viewingReceipt.receipt.customer_phone}</div>
                    {viewingReceipt.receipt.customer_email && <div style={{ color: '#475569' }}>✉️ {viewingReceipt.receipt.customer_email}</div>}
                    {viewingReceipt.receipt.appointment_location && (
                      <div style={{ color: '#64748b', marginTop: '2px' }}>📍 {viewingReceipt.receipt.appointment_location}</div>
                    )}
                  </div>

                  <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, textTransform: 'uppercase', color: '#475569', fontSize: '0.70rem', marginBottom: '4px' }}>
                      Optical Store & Clinic
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{viewingReceipt.receipt.shop_name}</div>
                    {viewingReceipt.receipt.shop_phone && <div style={{ color: '#475569' }}>📞 {viewingReceipt.receipt.shop_phone}</div>}
                    {viewingReceipt.receipt.shop_address && <div style={{ color: '#64748b' }}>📍 {viewingReceipt.receipt.shop_address}</div>}
                    {viewingReceipt.type === 'appointment' && (
                      <div style={{ color: '#0f2a56', fontWeight: 700, marginTop: '2px' }}>
                        Optometrist: {viewingReceipt.receipt.doctor_name || 'Store Optometrist'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Particulars Table */}
                {viewingReceipt.type === 'appointment' ? (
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
                            {viewingReceipt.receipt.service_type === 'frame_trial' ? 'Doorstep Frame Trial' : viewingReceipt.receipt.service_type === 'vision_test' ? 'Home Vision Test' : 'Doorstep Optical Service'}
                          </td>
                          <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{viewingReceipt.receipt.appointment_code}</td>
                          <td style={{ padding: '8px 10px' }}>{viewingReceipt.receipt.appointment_date}</td>
                          <td style={{ padding: '8px 10px' }}>{viewingReceipt.receipt.appointment_time}</td>
                        </tr>
                      </tbody>
                    </table>

                    {viewingReceipt.receipt.reschedule_history && (
                      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '0.65rem 0.85rem', borderRadius: '6px', fontSize: '0.74rem', color: '#1d4ed8', marginBottom: '1rem' }}>
                        <strong>Reschedule Record:</strong> {viewingReceipt.receipt.reschedule_history}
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
                          <td style={{ padding: '8px 10px', fontWeight: 700 }}>{viewingReceipt.receipt.description}</td>
                          <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{viewingReceipt.receipt.order_number || viewingReceipt.receipt.appointment_code || 'N/A'}</td>
                          <td style={{ padding: '8px 10px' }}>{viewingReceipt.receipt.payment_method || 'Cash'}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, fontSize: '0.90rem' }}>
                            ₹{(viewingReceipt.receipt.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                        <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
                          <td colSpan={3} style={{ padding: '8px 10px', textAlign: 'right' }}>Total Amount:</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: '#0f2a56', fontSize: '0.95rem' }}>
                            ₹{(viewingReceipt.receipt.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {viewingReceipt.receipt.cash_collected_by && (
                      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '0.65rem 0.85rem', borderRadius: '6px', fontSize: '0.74rem', color: '#166534', marginBottom: '1rem' }}>
                        ✓ <strong>Verified Payment:</strong> Cash received and validated by <strong>{viewingReceipt.receipt.cash_collected_by}</strong>.
                      </div>
                    )}
                  </div>
                )}

                {/* Footer disclaimer */}
                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '0.75rem', fontSize: '0.70rem', color: '#94a3b8', textAlign: 'center' }}>
                  Authentic EyeReach Digital Document • Verified Optical Network Certificate • System Hash Validated
                </div>
              </div>
            </div>

            {/* Modal Bottom Close */}
            <div style={{ padding: '0.85rem 1.5rem', borderTop: '1px solid #e2e8f0', textAlign: 'right', background: '#ffffff' }}>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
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

      {/* Floating Action Feedback Toast */}
      {actionToast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '0.75rem 1.25rem',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.88rem',
          fontWeight: 600
        }}>
          <Glasses size={16} color="#2dd4bf" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* 360-DEGREE / MULTI-ANGLE MODAL */}
      <ProductDetailModal
        product={selectedProductForDetail}
        isOpen={Boolean(selectedProductForDetail)}
        onClose={() => setSelectedProductForDetail(null)}
        onAddToCart={(prod) => {
          setSelectedProductForDetail(null);
          handleTriggerAiAssistantForAddToCart(prod);
        }}
        onTryOn={(prod) => {
          setSelectedProductForDetail(null);
          onOpenTryOn(prod);
        }}
        onOrderSuccess={() => {
          setSelectedProductForDetail(null);
          fetchProducts();
          fetchCart();
        }}
      />

      {/* AI CUSTOMER REQUIREMENT ASSISTANT (Process 5) */}
      <AiRequirementAssistantModal
        key={aiAssistantEditCartItemId ? `edit-cart-${aiAssistantEditCartItemId}` : (aiAssistantTargetProduct ? `assistant-prod-${aiAssistantTargetProduct.id}` : 'assistant-none')}
        isOpen={showAiAssistantModal}
        onClose={() => {
          setShowAiAssistantModal(false);
          setAiAssistantTargetProduct(null);
          setAiAssistantInitialRequirement(null);
          setAiAssistantEditCartItemId(null);
        }}
        targetProduct={aiAssistantTargetProduct}
        initialRequirement={aiAssistantInitialRequirement}
        editCartItemId={aiAssistantEditCartItemId}
        cartItems={cartItems}
        customerUser={customerUser}
        shopId={selectedShopId || 1}
        onConfirmed={handleAiAssistantConfirmed}
      />

    </div>
  );
}
