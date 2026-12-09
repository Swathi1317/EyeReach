import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Video, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  RotateCcw, 
  RotateCw, 
  Sparkles, 
  Eye, 
  Home, 
  Users, 
  FileText,
  Copy,
  Check,
  Printer,
  Camera,
  Activity,
  Stethoscope,
  ShieldCheck,
  Glasses
} from 'lucide-react';

const API_BASE = '';

const PURPOSE_OPTIONS = [
  'Doorstep Spectacle Trial & Frame Fitting Verification',
  'Comprehensive Home Eye & Vision Exam',
  'Senior Citizen Doorstep Vision Check',
  'Refraction, Power Testing & Lens Prescription',
  'Mobile Frame Trial & Fit Verification',
  'Pediatric & Student Vision Screening',
  'Custom Request'
];

const TIME_SLOTS = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
  '06:30 PM'
];

const LOCATION_FEE_TIERS = [
  { id: 'metro_core', label: 'Metro Core / City Center (0–5 km)', desc: 'Within 5 km of partner optical store', fee: 199 },
  { id: 'suburban', label: 'Suburban / City Limits (5–15 km)', desc: 'Standard city residential visit', fee: 299 },
  { id: 'extended_suburbs', label: 'Extended Suburbs (15–25 km)', desc: 'Extended doorstep optometrist travel', fee: 399 },
  { id: 'outer_region', label: 'Outer Region / Outskirts (25+ km)', desc: 'Outstation / outer-zone visit', fee: 499 }
];

export default function AppointmentScheduler({ 
  onBack, 
  onOpenScan = null,
  onOpenBoutique = null,
  defaultUser = null,
  faceAnalysisData = null,
  preSelectedFrames = [],
  initialPurpose = null,
  initialAdditionalMessage = null,
  initialSelectedTests = []
}) {
  const todayISO = new Date().toISOString().split('T')[0];

  // Extract Face Analysis Data & Generated Face Sketch
  const hasFaceAnalysis = Boolean(
    faceAnalysisData && (
      (faceAnalysisData.phase1Result && faceAnalysisData.phase1Result.face_shape) ||
      (faceAnalysisData.phase2Result && (faceAnalysisData.phase2Result.annotated_image || faceAnalysisData.phase2Result.ipd)) ||
      faceAnalysisData.capturedImage
    )
  );

  const faceShape = faceAnalysisData?.phase1Result?.face_shape || null;
  const faceShapeConfidence = faceAnalysisData?.phase1Result?.confidence 
    ? Math.round(faceAnalysisData.phase1Result.confidence * 100) 
    : null;
  const ipdMm = faceAnalysisData?.phase2Result?.ipd?.status === 'valid'
    ? faceAnalysisData.phase2Result.ipd.ipd_mm
    : (faceAnalysisData?.phase2Result?.ipd?.ipd_mm || null);
  const eyeShape = faceAnalysisData?.phase2Result?.eye_shape?.eye_shape || null;
  const skinTone = faceAnalysisData?.phase2Result?.skin_tone?.skin_tone || null;
  const undertone = faceAnalysisData?.phase2Result?.skin_tone?.undertone || null;
  const faceWidthMm = faceAnalysisData?.phase2Result?.measurements?.cheekbone_width_mm || null;
  const faceLengthMm = faceAnalysisData?.phase2Result?.measurements?.face_length_mm || null;
  const jawWidthMm = faceAnalysisData?.phase2Result?.measurements?.jaw_width_mm || null;
  const headCircumferenceCm = faceAnalysisData?.headCircumferenceResult?.head_circumference_cm || null;
  const eyeToEarMm = faceAnalysisData?.rightSideResult?.measurements?.eye_to_ear_distance_mm || 
                     faceAnalysisData?.leftSideResult?.measurements?.eye_to_ear_distance_mm || null;
  const faceSketchImage = faceAnalysisData?.phase2Result?.annotated_image || faceAnalysisData?.capturedImage || null;

  // Form State: Exclusively Home Testing / Home Visit Appointment
  const appointmentType = 'home_testing';
  const [fullName, setFullName] = useState(defaultUser?.name || defaultUser?.owner_name || '');
  const [mobileNumber, setMobileNumber] = useState(defaultUser?.mobile || defaultUser?.mobile_number || '');
  const [email, setEmail] = useState(defaultUser?.email || '');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('10:30 AM');
  const [homeAddress, setHomeAddress] = useState(defaultUser?.address || defaultUser?.shop_address || '');
  const [purpose, setPurpose] = useState(() => {
    if (initialPurpose) {
      return PURPOSE_OPTIONS.includes(initialPurpose) ? initialPurpose : 'Custom Eye Care Consultation';
    }
    return PURPOSE_OPTIONS[0];
  });
  const [customPurpose, setCustomPurpose] = useState(() => {
    if (initialPurpose && !PURPOSE_OPTIONS.includes(initialPurpose)) {
      return initialPurpose;
    }
    return '';
  });
  const [additionalMessage, setAdditionalMessage] = useState(initialAdditionalMessage || '');
  const [serviceLocationZone, setServiceLocationZone] = useState('suburban');
  const [homeTestPaymentMethod, setHomeTestPaymentMethod] = useState('Cash / UPI on Visit');

  const selectedLocationTier = LOCATION_FEE_TIERS.find(t => t.id === serviceLocationZone) || LOCATION_FEE_TIERS[1];

  // EyeReach Collection & Store Integration
  const [availablePicks, setAvailablePicks] = useState([]);
  const [selectedFrameIds, setSelectedFrameIds] = useState(new Set());
  const [loadingPicks, setLoadingPicks] = useState(true);
  const [shopsList, setShopsList] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState(() => {
    const firstShopId = preSelectedFrames?.[0]?.shop_id;
    return firstShopId ? String(firstShopId) : '';
  });

  // Load registered optical shops so booking goes directly to the selected shop
  useEffect(() => {
    axios.get(`${API_BASE}/api/customer/shops`)
      .then((res) => {
        const list = res.data?.shops || [];
        setShopsList(list);
        if (!selectedShopId && list.length > 0) {
          const preferred = preSelectedFrames?.[0]?.shop_id;
          setSelectedShopId(preferred ? String(preferred) : String(list[0].id));
        }
      })
      .catch(() => {});
  }, []);

  // Sync user defaults if defaultUser changes
  useEffect(() => {
    if (defaultUser) {
      if (!fullName && (defaultUser.name || defaultUser.owner_name)) {
        setFullName(defaultUser.name || defaultUser.owner_name);
      }
      if (!mobileNumber && (defaultUser.mobile || defaultUser.mobile_number)) {
        setMobileNumber(defaultUser.mobile || defaultUser.mobile_number);
      }
      if (!email && defaultUser.email) {
        setEmail(defaultUser.email);
      }
      if (!homeAddress && (defaultUser.address || defaultUser.shop_address)) {
        setHomeAddress(defaultUser.address || defaultUser.shop_address);
      }
    }
  }, [defaultUser]);

  // Fetch saved customer frame picks and merge with preSelectedFrames
  useEffect(() => {
    const preMap = new Map();
    if (preSelectedFrames && preSelectedFrames.length > 0) {
      preSelectedFrames.forEach(f => {
        const pId = String(f.product_id || f.id);
        preMap.set(pId, {
          product_id: pId,
          id: f.id || pId,
          shop_id: f.shop_id,
          name: f.name,
          brand: f.brand,
          shape: f.shape || f.category,
          color: f.color,
          price: f.price,
          material: f.material,
          front_image: f.front_image || f.image,
          lens_width_mm: f.lens_width_mm,
          bridge_width_mm: f.bridge_width_mm,
          temple_length_mm: f.temple_length_mm
        });
      });
      setAvailablePicks(Array.from(preMap.values()));
      setSelectedFrameIds(new Set(Array.from(preMap.keys()).slice(0, 10)));
    }

    const token = localStorage.getItem('smartframe_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const params = defaultUser?.mobile ? { customer_mobile: defaultUser.mobile } : {};

    axios.get('/api/customer/picks', { headers, params })
      .then((res) => {
        const picksList = res.data?.picks || [];
        const combinedMap = new Map(preMap);

        // Add saved picks from customer collection
        picksList.forEach(p => {
          const pId = String(p.product_id || p.id);
          if (!combinedMap.has(pId)) {
            combinedMap.set(pId, p);
          }
        });

        const combinedList = Array.from(combinedMap.values());
        setAvailablePicks(combinedList);

        const initialSelected = new Set();
        if (preSelectedFrames && preSelectedFrames.length > 0) {
          preSelectedFrames.slice(0, 10).forEach(f => initialSelected.add(String(f.product_id || f.id)));
        } else {
          combinedList.slice(0, 10).forEach(p => initialSelected.add(String(p.product_id || p.id)));
        }
        setSelectedFrameIds(initialSelected);
      })
      .catch((err) => {
        console.error('Error fetching picks for appointment:', err);
      })
      .finally(() => {
        setLoadingPicks(false);
      });
  }, [defaultUser?.mobile, preSelectedFrames]);

  const handleToggleFrameSelect = (pId) => {
    setSelectedFrameIds(prev => {
      const next = new Set(prev);
      if (next.has(pId)) {
        next.delete(pId);
      } else {
        if (next.size >= 10) {
          alert('You can select a maximum of 10 frames to try at home.');
          return prev;
        }
        next.add(pId);
      }
      return next;
    });
  };

  const handleSelectAllFrames = () => {
    const all = new Set(availablePicks.slice(0, 10).map(p => String(p.product_id || p.id)));
    setSelectedFrameIds(all);
  };

  const handleClearFrameSelection = () => {
    setSelectedFrameIds(new Set());
  };

  // UI States
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmationData, setConfirmationData] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form Reset
  const handleReset = () => {
    setFullName(defaultUser?.name || defaultUser?.owner_name || '');
    setMobileNumber(defaultUser?.mobile || defaultUser?.mobile_number || '');
    setEmail(defaultUser?.email || '');
    setAppointmentDate('');
    setAppointmentTime('10:30 AM');
    setHomeAddress(defaultUser?.address || defaultUser?.shop_address || '');
    setServiceLocationZone('suburban');
    setHomeTestPaymentMethod('Cash / UPI on Visit');
    setPurpose(PURPOSE_OPTIONS[0]);
    setCustomPurpose('');
    setAdditionalMessage('');
    setErrorMessage('');
    setConfirmationData(null);
  };

  const getFormattedDateSummary = (dateStr) => {
    if (!dateStr) return 'Please choose a date';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
    } catch {
      // fallback
    }
    return dateStr;
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!mobileNumber.trim() || mobileNumber.trim().length < 8) {
      setErrorMessage('Please enter a valid mobile number (at least 8 digits).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!appointmentDate) {
      setErrorMessage('Please select an appointment date.');
      return;
    }
    if (appointmentDate < todayISO) {
      setErrorMessage('Appointment date cannot be in the past. Please select today or a future date.');
      return;
    }
    if (!appointmentTime) {
      setErrorMessage('Please choose your preferred appointment time.');
      return;
    }

    if (!homeAddress.trim() || homeAddress.trim().length < 6) {
      setErrorMessage('Please provide your complete home address for the doorstep testing team.');
      return;
    }

    if (selectedFrameIds.size === 0) {
      setErrorMessage('Please select at least 1 spectacle frame (maximum 10 frames) for the optical shop optometrist to bring to your home.');
      return;
    }

    if (selectedFrameIds.size > 10) {
      setErrorMessage('Please select a maximum of 10 spectacle frames for your home visit trial.');
      return;
    }

    const finalPurpose = purpose.includes('Custom') && customPurpose.trim()
      ? customPurpose.trim()
      : purpose;

    const chosenFrames = availablePicks.filter(p => selectedFrameIds.has(String(p.product_id || p.id)));

    setSubmitting(true);
    try {
      const targetShopId = selectedShopId
        ? Number(selectedShopId)
        : (chosenFrames[0]?.shop_id ? Number(chosenFrames[0].shop_id) : (shopsList[0]?.id || undefined));

      const payload = {
        appointment_type: 'Schedule a Home Testing Appointment',
        shop_id: targetShopId,
        customer_id: defaultUser?.id || undefined,
        full_name: fullName.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        meeting_mode: null,
        home_address: homeAddress.trim(),
        purpose: finalPurpose,
        additional_message: additionalMessage.trim() || null,
        service_location_zone: selectedLocationTier.id,
        consultation_fee: selectedLocationTier.fee,
        payment_method: homeTestPaymentMethod,
        selected_frames: chosenFrames.map(f => ({
          product_id: f.product_id || f.id,
          shop_id: f.shop_id,
          brand: f.brand,
          name: f.name,
          shape: f.shape,
          color: f.color,
          price: f.price,
          material: f.material,
          front_image: f.front_image
        })),
        // Transfer available face analysis & sketch to doctor file
        face_analysis: hasFaceAnalysis ? {
          face_shape: faceShape,
          face_shape_confidence: faceShapeConfidence ? faceShapeConfidence / 100 : null,
          ipd_mm: ipdMm,
          eye_shape: eyeShape,
          skin_tone: skinTone,
          undertone: undertone,
          face_width_mm: faceWidthMm,
          face_length_mm: faceLengthMm,
          jaw_width_mm: jawWidthMm,
          head_circumference_cm: headCircumferenceCm,
          face_sketch_image: faceSketchImage,
          face_analysis_summary: `${faceShape || 'Standard'} face shape, ${ipdMm ? ipdMm + 'mm IPD' : 'IPD calibrated'}, ${skinTone || 'Medium'} skin tone, Face Width ${faceWidthMm || 'standard'}mm`
        } : null
      };

      const res = await axios.post(`${API_BASE}/api/appointments`, payload);
      setConfirmationData(res.data);
      if (res.data?.appointment_id) {
        localStorage.setItem('eyereach_last_appointment_id', res.data.appointment_id);
      }
    } catch (err) {
      console.error('Error submitting appointment:', err);
      const detail = err.response?.data?.detail;
      setErrorMessage(
        typeof detail === 'string'
          ? detail
          : 'Unable to schedule appointment. Please check your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const [checkingStatus, setCheckingStatus] = useState(false);
  const handleRefreshStatus = async () => {
    if (!confirmationData?.appointment_id) return;
    setCheckingStatus(true);
    try {
      const res = await axios.get(`${API_BASE}/api/appointments/${confirmationData.appointment_id}`);
      if (res.data) {
        setConfirmationData(res.data);
      }
    } catch (err) {
      console.error('Error refreshing appointment status:', err);
    } finally {
      setCheckingStatus(false);
    }
  };

  // Real-time polling while appointment is active (Requirement 4)
  useEffect(() => {
    if (!confirmationData?.appointment_id || ['Completed', 'Examination Completed', 'Rejected', 'Cancelled'].includes(confirmationData?.status)) return;
    const timer = setInterval(async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/appointments/${confirmationData.appointment_id}`);
        if (res.data && (res.data.status !== confirmationData.status || res.data.visit_status !== confirmationData.visit_status)) {
          setConfirmationData(res.data);
        }
      } catch (err) {
        // silent polling catch
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [confirmationData?.appointment_id, confirmationData?.status, confirmationData?.visit_status]);

  const handleCopyAppointmentId = () => {
    if (confirmationData?.appointment_id) {
      navigator.clipboard.writeText(confirmationData.appointment_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2500);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      color: '#0f172a',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    }}>
      {/* Main Body */}
      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem 1.25rem 4rem' }}>
        {/* Clean Page Header */}
        <div className="er-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  color: '#0f2a56',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>
            )}
            <div>
              <h1 className="er-page-title">Schedule Home Eye Care Visit</h1>
              <p className="er-page-desc">
                Book a home vision exam with a certified optometrist, request up to 10 frames for home try-on, or both.
              </p>
            </div>
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.80rem',
            color: '#0f2a56',
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            padding: '6px 12px',
            borderRadius: '999px',
            fontWeight: 700
          }}>
            <Stethoscope size={14} color="#2563eb" />
            <span>Certified Optometrist Visit</span>
          </div>
        </div>
        
        {/* SUCCESS / CONFIRMATION VIEW */}
        {confirmationData ? (
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden'
          }}>
            {/* Header banner */}
            <div style={{
              background: confirmationData.status === 'Confirmed'
                ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                : confirmationData.status === 'Rejected'
                ? 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
                : 'linear-gradient(135deg, #0f2a56 0%, #2563eb 100%)',
              color: '#ffffff',
              padding: '2.5rem 2rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(8px)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                border: '2px solid rgba(255, 255, 255, 0.4)'
              }}>
                {confirmationData.status === 'Confirmed' ? (
                  <CheckCircle2 size={36} color="#ffffff" />
                ) : confirmationData.status === 'Rejected' ? (
                  <AlertCircle size={36} color="#ffffff" />
                ) : (
                  <Clock size={36} color="#ffffff" />
                )}
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
                {confirmationData.status === 'Confirmed'
                  ? 'Your appointment has been confirmed by the doctor!'
                  : confirmationData.status === 'Rejected'
                  ? 'Appointment Rejected'
                  : 'Your appointment request is pending doctor review'}
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem', maxWidth: '560px', marginInline: 'auto' }}>
                {confirmationData.status === 'Confirmed'
                  ? `Thank you, ${confirmationData.full_name}. The attending doctor has reviewed and confirmed your appointment.`
                  : confirmationData.status === 'Rejected'
                  ? `Your appointment request was declined by the clinic. Please choose another date or contact our team.`
                  : `Thank you, ${confirmationData.full_name}. Your appointment is currently Pending doctor review. Once the doctor approves, it will be marked as Confirmed.`}
              </p>
            </div>

            <div style={{ padding: '2rem' }}>
              
              {/* Doctor Notice Card */}
              <div style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '14px',
                padding: '1rem 1.25rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Stethoscope size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e3a8a' }}>
                    Allocated Optometrist: {confirmationData.doctor_name || 'Dr. Priya Nair (Attending Optometrist)'}
                  </div>
                  <div style={{ fontSize: '0.80rem', color: '#334155', marginTop: '2px' }}>
                    {confirmationData.doctor_name ? `Optometrist ${confirmationData.doctor_name} has been assigned to your home testing visit.` : 'An optometrist has been allocated to your home visit.'}{' '}
                    Your selected frames ({confirmationData.selected_frames?.length || 0}), testing requirements, and biometric measurements are shared with the doctor.
                  </div>
                </div>
              </div>

              {/* Appointment Details Grid */}
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '1.5rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #e2e8f0',
                  paddingBottom: '1rem',
                  marginBottom: '1.25rem',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.05em' }}>
                      Appointment Reference ID
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                      <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0369a1', fontFamily: 'monospace' }}>
                        {confirmationData.appointment_id}
                      </span>
                      <button
                        onClick={handleCopyAppointmentId}
                        style={{
                          background: copiedId ? '#dcfce7' : '#ffffff',
                          color: copiedId ? '#15803d' : '#475569',
                          border: '1px solid #cbd5e1',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        {copiedId ? <Check size={13} /> : <Copy size={13} />}
                        {copiedId ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      onClick={handleRefreshStatus}
                      disabled={checkingStatus}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '20px',
                        padding: '5px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: checkingStatus ? 'not-allowed' : 'pointer',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                      }}
                      title="Refresh status from clinic database"
                    >
                      <RotateCw size={13} style={{ animation: checkingStatus ? 'spin 1s linear infinite' : 'none' }} />
                      <span>{checkingStatus ? 'Checking...' : 'Check Status'}</span>
                    </button>

                    {confirmationData.status === 'Pending' ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#fef3c7',
                        color: '#b45309',
                        padding: '6px 14px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                      }}>
                        <Clock size={15} />
                        Pending Doctor Review
                      </span>
                    ) : confirmationData.status === 'Rejected' ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#fee2e2',
                        color: '#b91c1c',
                        padding: '6px 14px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                      }}>
                        <AlertCircle size={15} />
                        Rejected
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#dcfce7',
                        color: '#15803d',
                        padding: '6px 14px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                      }}>
                        <CheckCircle2 size={15} />
                        Confirmed
                      </span>
                    )}
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1.25rem'
                }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Customer / Patient Name</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                      {confirmationData.full_name}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Allocated Optometrist</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#1e3a8a', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Stethoscope size={15} color="#2563eb" />
                      <span>{confirmationData.doctor_name || 'Dr. Priya Nair'}</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Appointment Type</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0369a1', marginTop: '2px' }}>
                      {confirmationData.appointment_type_label}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Selected Date</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} color="#0284c7" />
                      {getFormattedDateSummary(confirmationData.appointment_date)}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Selected Time</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={16} color="#2563eb" />
                      {confirmationData.appointment_time}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Contact Details</div>
                    <div style={{ fontSize: '0.88rem', color: '#334155', marginTop: '2px' }}>
                      📞 {confirmationData.mobile_number} <br />
                      ✉️ {confirmationData.email}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                      Doorstep Testing Address
                    </div>
                    <div style={{ fontSize: '0.88rem', color: '#334155', marginTop: '2px', fontWeight: 600 }}>
                      <span style={{ display: 'flex', alignItems: 'flex-start', gap: '4px' }}>
                        <MapPin size={16} color="#2563eb" style={{ marginTop: '2px', flexShrink: 0 }} />
                        {confirmationData.home_address}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                      Home Eye Test Fee (Trial Frames: ₹0 Upfront)
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>
                      ₹{confirmationData.consultation_fee || selectedLocationTier.fee} ({confirmationData.payment_method || homeTestPaymentMethod})
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '1px' }}>
                      No payment needed for trial frames — pay only if you select a frame to buy.
                    </div>
                  </div>
                </div>

                {/* Selected Frames for Doorstep Trial */}
                {confirmationData.selected_frames && confirmationData.selected_frames.length > 0 && (
                  <div style={{
                    marginTop: '1.25rem',
                    paddingTop: '1.25rem',
                    borderTop: '1px solid #e2e8f0'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      color: '#1e3a8a',
                      marginBottom: '10px'
                    }}>
                      <Glasses size={16} color="#2563eb" />
                      Frames to be brought for Home Trial ({confirmationData.selected_frames.length}):
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: '10px'
                    }}>
                      {confirmationData.selected_frames.map((frame, idx) => (
                        <div key={idx} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          backgroundColor: '#ffffff',
                          padding: '8px 12px',
                          borderRadius: '12px',
                          border: '1px solid #cbd5e1'
                        }}>
                          {frame.front_image && (
                            <img
                              src={frame.front_image}
                              alt={frame.name}
                              style={{ width: '48px', height: '32px', objectFit: 'contain' }}
                            />
                          )}
                          <div style={{ overflow: 'hidden' }}>
                            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                              {frame.name}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                              {frame.shape} • {frame.color}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Face Biometrics Summary (If Transferred) */}
                {confirmationData.face_shape && (
                  <div style={{
                    marginTop: '1.25rem',
                    paddingTop: '1.25rem',
                    borderTop: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap'
                  }}>
                    {confirmationData.face_sketch_image && (
                      <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        border: '2px solid #2563eb',
                        flexShrink: 0,
                        backgroundColor: '#0f172a'
                      }}>
                        <img 
                          src={confirmationData.face_sketch_image} 
                          alt="Face Sketch" 
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1e3a8a', textTransform: 'uppercase' }}>
                        Attached Biometric Findings
                      </div>
                      <div style={{ fontSize: '0.88rem', color: '#1e293b', fontWeight: 600, marginTop: '2px' }}>
                        Face Shape: <strong>{confirmationData.face_shape}</strong> • IPD: <strong>{confirmationData.ipd_mm || 'Calibrated'} mm</strong>
                      </div>
                      {confirmationData.face_analysis_summary && (
                        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                          {confirmationData.face_analysis_summary}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={handleReset}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)'
                  }}
                >
                  <RotateCcw size={16} />
                  Schedule Another Appointment
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '12px',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    cursor: 'pointer'
                  }}
                >
                  <Printer size={16} />
                  Print Receipt
                </button>

                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#f1f5f9',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '0.75rem 1.5rem',
                      borderRadius: '12px',
                      fontWeight: 600,
                      fontSize: '0.92rem',
                      cursor: 'pointer'
                    }}
                  >
                    <ArrowLeft size={16} />
                    Back to Store
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* FORM VIEW */
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.04)',
            overflow: 'hidden'
          }}>
            {/* Title Section */}
            <div style={{
              padding: '2.25rem 2.25rem 1.5rem',
              borderBottom: '1px solid #f1f5f9',
              textAlign: 'center'
            }}>
              <span style={{
                backgroundColor: '#eff6ff',
                color: '#1e3a8a',
                border: '1px solid #dbeafe',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                EyeReach • Healthcare Appointment
              </span>
              <h2 style={{
                fontSize: '1.9rem',
                fontWeight: 800,
                color: '#0f172a',
                margin: '0.65rem 0 0.35rem',
                letterSpacing: '-0.02em'
              }}>
                Schedule an Appointment
              </h2>
              <p style={{
                margin: 0,
                color: '#64748b',
                fontSize: '0.95rem',
                maxWidth: '600px',
                marginInline: 'auto'
              }}>
                Book an optical consultation or home eye testing visit. Your biometric facial analysis details will automatically attach to your doctor's clinical review.
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '2rem 2.25rem' }}>
              
              {/* SECTION 1: HOME TESTING / HOME VISIT APPOINTMENT */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '0.75rem'
                }}>
                  1. Appointment Service
                </label>

                <div style={{
                  padding: '1.35rem 1.6rem',
                  borderRadius: '16px',
                  border: '2px solid #2563eb',
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  boxShadow: '0 4px 16px rgba(13, 148, 136, 0.08)'
                }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Home size={26} />
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.08rem', color: '#1e3a8a' }}>
                        Home Testing / Home Visit Appointment
                      </span>
                      <span style={{
                        backgroundColor: '#dbeafe',
                        color: '#1e3a8a',
                        border: '1px solid #bfdbfe',
                        padding: '2px 10px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em'
                      }}>
                        Doorstep Service
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#475569', lineHeight: 1.45 }}>
                      Our certified optometrist and healthcare representative will visit your home with your selected spectacle frames for doorstep trial, precision fitting, and complete vision evaluation.
                    </p>

                    {initialSelectedTests && initialSelectedTests.length > 0 && (
                      <div style={{
                        marginTop: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: '#ffffff',
                        border: '1.5px solid #bfdbfe'
                      }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1e3a8a', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Stethoscope size={14} color="#2563eb" />
                          <span>Requested Eye Tests (From Facial Analysis Flow):</span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {initialSelectedTests.map((t, idx) => (
                            <span key={idx} style={{
                              background: '#dbeafe',
                              color: '#1e3a8a',
                              border: '1px solid #bfdbfe',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 700
                            }}>
                              ✓ {t}
                            </span>
                          ))}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '6px' }}>
                          Your requested eye tests and questionnaire responses are saved and attached to this appointment.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 2: AUTOMATICALLY POPULATED FACE ANALYSIS & SKETCH CARD */}
              <div style={{
                marginBottom: '2rem',
                backgroundColor: hasFaceAnalysis ? '#eff6ff' : '#f8fafc',
                borderRadius: '18px',
                border: hasFaceAnalysis ? '1.5px solid #bfdbfe' : '1px dashed #cbd5e1',
                padding: '1.4rem 1.6rem'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={18} color="#2563eb" />
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#1e3a8a' }}>
                      2. Biometric Facial Analysis & Scan Sketch (Auto-Transferred)
                    </h3>
                  </div>

                  {hasFaceAnalysis ? (
                    <span style={{
                      backgroundColor: '#dbeafe',
                      color: '#1e3a8a',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <CheckCircle2 size={13} />
                      Scan Data Attached to File
                    </span>
                  ) : (
                    onOpenScan && (
                      <button
                        type="button"
                        onClick={onOpenScan}
                        style={{
                          background: '#ffffff',
                          color: '#0284c7',
                          border: '1px solid #bae6fd',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Camera size={13} />
                        Run Quick Face Scan
                      </button>
                    )
                  )}
                </div>

                {hasFaceAnalysis ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.5rem',
                    flexWrap: 'wrap'
                  }}>
                    {/* Face Sketch / Scan Image Preview */}
                    {faceSketchImage && (
                      <div style={{
                        position: 'relative',
                        width: '120px',
                        height: '140px',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '2px solid #2563eb',
                        backgroundColor: '#0f172a',
                        boxShadow: '0 4px 12px rgba(13, 148, 136, 0.15)',
                        flexShrink: 0
                      }}>
                        <img 
                          src={faceSketchImage} 
                          alt="Face Analysis Sketch" 
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          backgroundColor: 'rgba(15, 23, 42, 0.85)',
                          color: '#5eead4',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '3px 4px',
                          textAlign: 'center',
                          letterSpacing: '0.03em'
                        }}>
                          FACE SKETCH
                        </div>
                      </div>
                    )}

                    {/* Biometric Measurements Grid */}
                    <div style={{
                      flex: 1,
                      minWidth: '240px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: '0.75rem',
                      backgroundColor: '#ffffff',
                      padding: '1rem',
                      borderRadius: '12px',
                      border: '1px solid #dbeafe'
                    }}>
                      {faceShape && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Face Shape</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
                            {faceShape} {faceShapeConfidence ? `(${faceShapeConfidence}%)` : ''}
                          </div>
                        </div>
                      )}

                      {ipdMm && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Interpupillary (IPD)</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0284c7' }}>
                            {typeof ipdMm === 'number' ? ipdMm.toFixed(1) : ipdMm} mm
                          </div>
                        </div>
                      )}

                      {eyeShape && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Eye Shape</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {eyeShape}
                          </div>
                        </div>
                      )}

                      {faceWidthMm && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Face Width</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {faceWidthMm} mm
                          </div>
                        </div>
                      )}

                      {faceLengthMm && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Face Length</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {faceLengthMm} mm
                          </div>
                        </div>
                      )}

                      {skinTone && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Skin Tone</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {skinTone} {undertone ? `(${undertone})` : ''}
                          </div>
                        </div>
                      )}

                      {headCircumferenceCm && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Head Circumference</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {headCircumferenceCm} cm
                          </div>
                        </div>
                      )}

                      {eyeToEarMm && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Eye to Ear</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            {eyeToEarMm} mm
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '0.75rem 0', color: '#64748b', fontSize: '0.86rem' }}>
                    No face scan data available in this session yet. You can complete your appointment booking below, or take a quick 1-minute face scan to attach your facial measurements & face sketch for the doctor.
                  </div>
                )}

                <div style={{
                  fontSize: '0.74rem',
                  color: '#1e3a8a',
                  fontWeight: 600,
                  marginTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <ShieldCheck size={14} />
                  These measurements and the face sketch will be saved and transferred directly to your attending doctor before your appointment.
                </div>
              </div>

              {/* SECTION 3: FRAMES FOR DOORSTEP TRIAL (FROM MY COLLECTION) */}
              <div style={{
                marginBottom: '2rem',
                backgroundColor: '#ffffff',
                padding: '1.5rem',
                borderRadius: '18px',
                border: '1.5px solid #dbeafe'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '1rem'
                }}>
                  <h3 style={{
                    fontSize: '0.98rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    margin: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap'
                  }}>
                    <Glasses size={18} color="#2563eb" />
                    <span>3. Select Frames for Doorstep Trial (₹0 Upfront — Trial Only)</span>
                  </h3>

                  {availablePicks.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={handleSelectAllFrames}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#1e3a8a',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '2px 6px'
                        }}
                      >
                        Select All
                      </button>
                      <span style={{ color: '#cbd5e1' }}>•</span>
                      <button
                        type="button"
                        onClick={handleClearFrameSelection}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '2px 6px'
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {loadingPicks ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                    Loading saved frames...
                  </div>
                ) : availablePicks.length === 0 ? (
                  <div style={{
                    padding: '1.5rem',
                    borderRadius: '14px',
                    backgroundColor: '#f8fafc',
                    border: '1px dashed #cbd5e1',
                    textAlign: 'center'
                  }}>
                    <Glasses size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>
                      No frames saved in your collection yet
                    </div>
                    <p style={{ margin: '4px 0 12px', fontSize: '0.82rem', color: '#64748b', maxWidth: '440px', marginInline: 'auto' }}>
                      You can schedule your home visit right now, or explore our Optical Boutique to save frames to your EyeReach Collection so our representative brings them to your door.
                    </p>
                    {onOpenBoutique && (
                      <button
                        type="button"
                        onClick={onOpenBoutique}
                        style={{
                          backgroundColor: '#eff6ff',
                          color: '#1e3a8a',
                          border: '1px solid #bfdbfe',
                          padding: '0.55rem 1.2rem',
                          borderRadius: '10px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Browse Optical Boutique & Add Frames to Collection
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '10px',
                      fontSize: '0.8rem',
                      color: '#475569'
                    }}>
                      <span>
                        Select the frames you want our representative to bring to your home:
                      </span>
                      <span style={{
                        backgroundColor: selectedFrameIds.size >= 1 && selectedFrameIds.size <= 10 ? '#dbeafe' : '#fee2e2',
                        color: selectedFrameIds.size >= 1 && selectedFrameIds.size <= 10 ? '#115e59' : '#b91c1c',
                        padding: '3px 12px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        fontSize: '0.76rem'
                      }}>
                        Selected: {selectedFrameIds.size} / 10 frames (Min 1, Max 10)
                      </span>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: '12px'
                    }}>
                      {availablePicks.map((pick) => {
                        const pickId = String(pick.product_id || pick.id);
                        const isSelected = selectedFrameIds.has(pickId);
                        return (
                          <div
                            key={pickId}
                            onClick={() => handleToggleFrameSelect(pickId)}
                            style={{
                              padding: '10px 12px',
                              borderRadius: '12px',
                              border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
                              backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              transition: 'all 0.15s',
                              boxShadow: isSelected ? '0 2px 8px rgba(13, 148, 136, 0.12)' : 'none'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              style={{ accentColor: '#2563eb', width: '16px', height: '16px', cursor: 'pointer' }}
                            />
                            {pick.front_image && (
                              <img
                                src={pick.front_image}
                                alt={pick.name}
                                style={{ width: '48px', height: '32px', objectFit: 'contain' }}
                              />
                            )}
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                              <div style={{
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                color: isSelected ? '#1e3a8a' : '#0f172a',
                                whiteSpace: 'nowrap',
                                textOverflow: 'ellipsis',
                                overflow: 'hidden'
                              }}>
                                {pick.name}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                {pick.shape} • {pick.color}
                              </div>
                              {pick.price && (
                                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#1e3a8a' }}>
                                  ₹{pick.price}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* SECTION 4: PATIENT & CONTACT DETAILS */}
              <div style={{
                marginBottom: '2rem',
                backgroundColor: '#f8fafc',
                padding: '1.5rem',
                borderRadius: '18px',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{
                  fontSize: '0.98rem',
                  fontWeight: 700,
                  color: '#1e293b',
                  margin: '0 0 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <User size={18} color="#2563eb" />
                  4. Patient & Doorstep Contact Details
                </h3>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1rem'
                }}>
                  {/* Full Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      Patient / Full Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Dr. Rajesh Sharma"
                        required
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.75rem 0.65rem 2.2rem',
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.9rem',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                      <User size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      Mobile Number <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="e.g. 9876543210"
                        required
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.75rem 0.65rem 2.2rem',
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.9rem',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                      <Phone size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      Email Address <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. name@example.com"
                        required
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.75rem 0.65rem 2.2rem',
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.9rem',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                      <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                </div>

                {/* Home Address (Mandatory for Home Testing / Home Visit) */}
                <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                    Home Address for Doorstep Testing & Frame Trial <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <textarea
                      value={homeAddress}
                      onChange={(e) => setHomeAddress(e.target.value)}
                      placeholder="House / Flat No., Apartment / Building Name, Street, Landmark & PIN Code"
                      rows={3}
                      required
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.75rem 0.65rem 2.2rem',
                        borderRadius: '10px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.9rem',
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        boxSizing: 'border-box',
                        outline: 'none',
                        resize: 'vertical'
                      }}
                    />
                    <MapPin size={16} color="#2563eb" style={{ position: 'absolute', left: '10px', top: '14px' }} />
                  </div>
                  <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    Our mobile optometrist will arrive at this address with your selected trial frames and testing equipment.
                  </span>
                </div>

                {/* Location Zone & Home Eye Test Fee Calculation (Trial Frames = ₹0, Pay Home Test Cost Only) */}
                <div style={{
                  marginTop: '1.25rem',
                  padding: '1.1rem',
                  backgroundColor: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '14px'
                }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f2a56', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={16} color="#2563eb" />
                    <span>Service Location Zone &amp; Home Eye Test Cost</span>
                  </div>
                  <p style={{ margin: '0 0 10px 0', fontSize: '0.77rem', color: '#1e3a8a', lineHeight: 1.4 }}>
                    Selected frames are brought strictly for <strong>free home trial (₹0 upfront)</strong> — you do not pay for all the glasses. Only the home eye test fee applies based on your location:
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                    {LOCATION_FEE_TIERS.map((tier) => {
                      const active = serviceLocationZone === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setServiceLocationZone(tier.id)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: active ? '2px solid #0f2a56' : '1px solid #cbd5e1',
                            backgroundColor: active ? '#ffffff' : '#f8fafc',
                            textAlign: 'left',
                            cursor: 'pointer',
                            boxShadow: active ? '0 2px 8px rgba(15, 42, 86, 0.12)' : 'none'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: active ? '#0f2a56' : '#1e293b' }}>
                              {tier.label}
                            </span>
                            <span style={{ fontSize: '0.84rem', fontWeight: 900, color: '#2563eb' }}>
                              ₹{tier.fee}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '3px' }}>
                            {tier.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    border: '1px solid #dbeafe',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '0.80rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Trial Spectacle Frames ({selectedFrameIds.size} selected):</span>
                      <strong style={{ color: '#059669' }}>₹0 (Free Home Trial — No Frame Payment)</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Home Eye Test Cost ({selectedLocationTier.label}):</span>
                      <strong style={{ color: '#0f2a56' }}>₹{selectedLocationTier.fee}</strong>
                    </div>
                    <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.92rem' }}>
                      <strong style={{ color: '#0f2a56' }}>Total Home Eye Test Fee Only:</strong>
                      <strong style={{ color: '#0f2a56', fontSize: '1.05rem' }}>₹{selectedLocationTier.fee}</strong>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Pay Home Test Fee Via:</span>
                      {['Cash / UPI on Visit', 'UPI Online'].map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setHomeTestPaymentMethod(pm)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            border: homeTestPaymentMethod === pm ? '1.5px solid #0f2a56' : '1px solid #cbd5e1',
                            background: homeTestPaymentMethod === pm ? '#0f2a56' : '#ffffff',
                            color: homeTestPaymentMethod === pm ? '#ffffff' : '#334155',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Purpose of Home Visit */}
                <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                    Purpose of Home Visit <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.75rem',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.9rem',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  >
                    {PURPOSE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  {purpose.includes('Custom') && (
                    <input
                      type="text"
                      value={customPurpose}
                      onChange={(e) => setCustomPurpose(e.target.value)}
                      placeholder="Please specify your testing or consultation request"
                      required
                      style={{
                        width: '100%',
                        marginTop: '8px',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  )}
                </div>

                {/* Additional Message */}
                <div style={{ marginTop: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                    Additional Notes / Health Symptoms <span style={{ color: '#94a3b8' }}>(Optional)</span>
                  </label>
                  <textarea
                    value={additionalMessage}
                    onChange={(e) => setAdditionalMessage(e.target.value)}
                    placeholder="Any specific symptoms, current frame details, or special requests..."
                    rows={2}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.75rem',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.88rem',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                      outline: 'none',
                      resize: 'vertical'
                    }}
                  />
                </div>
              </div>

              {/* SECTION 4: DATE & TIME SELECTION */}
              <div style={{
                marginBottom: '2rem',
                backgroundColor: '#ffffff',
                padding: '1.5rem',
                borderRadius: '18px',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{
                  fontSize: '0.98rem',
                  fontWeight: 700,
                  color: '#1e293b',
                  margin: '0 0 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <Calendar size={18} color="#2563eb" />
                  5. Select Optical Shop, Date and Time
                </h3>

                {shopsList.length > 0 && (
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f2a56', marginBottom: '6px' }}>
                      Optical Shop / Dispensary <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={selectedShopId || shopsList[0]?.id || ''}
                      onChange={(e) => setSelectedShopId(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.75rem',
                        borderRadius: '10px',
                        border: '1.5px solid #93c5fd',
                        fontSize: '0.90rem',
                        fontWeight: 700,
                        backgroundColor: '#eff6ff',
                        color: '#0f172a',
                        boxSizing: 'border-box',
                        outline: 'none'
                      }}
                    >
                      {shopsList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.shop_name} {s.shop_address ? `— ${s.shop_address}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1.25rem'
                }}>
                  {/* Date Picker */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                      Select Date <span style={{ color: '#ef4444' }}>*</span> (No past dates)
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="date"
                        min={todayISO}
                        value={appointmentDate}
                        onChange={(e) => setAppointmentDate(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.75rem 0.65rem 2.2rem',
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.92rem',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      />
                      <Calendar size={16} color="#0284c7" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                    <span style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginTop: '4px' }}>
                      Available for booking from today onward.
                    </span>
                  </div>

                  {/* Time Selector */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                      Select Time <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    
                    {/* Time Slot Buttons */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
                      gap: '8px',
                      marginBottom: '8px'
                    }}>
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setAppointmentTime(slot)}
                          style={{
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: appointmentTime === slot ? '2px solid #2563eb' : '1px solid #e2e8f0',
                            backgroundColor: appointmentTime === slot ? '#dbeafe' : '#f8fafc',
                            color: appointmentTime === slot ? '#1e3a8a' : '#334155',
                            fontWeight: appointmentTime === slot ? 700 : 500,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s'
                          }}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>

                    <div style={{ position: 'relative', marginTop: '6px' }}>
                      <input
                        type="text"
                        value={appointmentTime}
                        onChange={(e) => setAppointmentTime(e.target.value)}
                        placeholder="Or type custom time (e.g. 11:15 AM)"
                        style={{
                          width: '100%',
                          padding: '0.55rem 0.75rem 0.55rem 2.2rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.85rem',
                          backgroundColor: '#ffffff',
                          color: '#0f172a',
                          boxSizing: 'border-box'
                        }}
                      />
                      <Clock size={15} color="#2563eb" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    </div>
                  </div>
                </div>

                {/* DATE & TIME SUMMARY PREVIEW */}
                <div style={{
                  marginTop: '1.25rem',
                  padding: '1rem',
                  borderRadius: '12px',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Calendar size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.04em' }}>
                      Date & Time Summary
                    </div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#134e4a' }}>
                      {getFormattedDateSummary(appointmentDate)} {appointmentDate && appointmentTime ? `• at ${appointmentTime}` : ''}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#1e3a8a', marginTop: '2px' }}>
                      Type: <strong>Home Testing / Home Visit Appointment</strong> (Doorstep Frame Trial & Vision Check)
                    </div>
                  </div>
                </div>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div style={{
                  marginBottom: '1.5rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '12px',
                  color: '#b91c1c',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <div>{errorMessage}</div>
                </div>
              )}

              {/* SECTION 5: FORM BUTTONS */}
              <div style={{
                display: 'flex',
                gap: '14px',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingTop: '0.5rem'
              }}>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={submitting}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    border: '1px solid #cbd5e1',
                    padding: '0.75rem 1.4rem',
                    borderRadius: '12px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  <RotateCcw size={16} />
                  Reset Form
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.8rem 2rem',
                    borderRadius: '12px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(15, 42, 86, 0.25)',
                    transition: 'all 0.2s',
                    opacity: submitting ? 0.7 : 1
                  }}
                >
                  {submitting ? (
                    <>
                      <span className="spinner" style={{
                        display: 'inline-block',
                        width: '16px',
                        height: '16px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderRadius: '50%',
                        borderTopColor: '#ffffff',
                        animation: 'spin 0.8s linear infinite'
                      }} />
                      Submitting Appointment...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      Schedule Home Eye Test &amp; Trial (Fee: ₹{selectedLocationTier.fee})
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}
      </main>
    </div>
  );
}
