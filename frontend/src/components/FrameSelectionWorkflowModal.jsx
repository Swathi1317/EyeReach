import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Glasses,
  Stethoscope,
  CheckCircle2,
  X,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  ShoppingBag,
  FileText,
  Trash2,
  Loader2,
  Check,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  Calendar,
  CreditCard
} from 'lucide-react';

export default function FrameSelectionWorkflowModal({
  isOpen,
  onClose,
  selectedFrames = [],
  onUpdateSelectedFrames,
  faceShape = 'Detected',
  ipdMm = null,
  customerUser = null,
  onViewCart,
  onProceedToPayment,
  onBookAppointment,
  onAddedToCart
}) {
  // Workflow steps:
  // 1. 'review_and_ask': Review selected frames & prompt "Would you like to have an eye test?"
  // 2. 'testing_questionnaire': Combined eyewear & eye-testing questionnaire
  // 3. 'success_confirmation': Success state with direct Cart, Payment, and Appointment actions
  const [step, setStep] = useState('review_and_ask');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [addedCount, setAddedCount] = useState(0);
  const [addedNeedsEyeTest, setAddedNeedsEyeTest] = useState(false);
  const [needsEyeTestChoice, setNeedsEyeTestChoice] = useState(true);
  const errorBannerRef = useRef(null);

  // Questionnaire state
  const [lastEyeCheck, setLastEyeCheck] = useState('within_3_months'); // 'within_3_months' | 'more_than_3_months' | 'never'
  const [hasExistingRx, setHasExistingRx] = useState(null); // true | false
  const [rxFileUrl, setRxFileUrl] = useState(null);
  const [rxFileName, setRxFileName] = useState('');
  const [rxPreviewUrl, setRxPreviewUrl] = useState(null);
  const [rxUploadError, setRxUploadError] = useState(null);
  const [rxQualityWarnings, setRxQualityWarnings] = useState([]);
  const [isUploadingRx, setIsUploadingRx] = useState(false);
  const [rawOcrData, setRawOcrData] = useState(null);
  const [ocrQuality, setOcrQuality] = useState(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [glassesPurpose, setGlassesPurpose] = useState('Everyday / General use');
  const [customerNotes, setCustomerNotes] = useState('');

  // Reset transient modal workflow state cleanly each time modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('review_and_ask');
      setSubmitError(null);
      setRxUploadError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (submitError && errorBannerRef.current) {
      errorBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [submitError]);

  if (!isOpen) return null;

  const handleRxImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|pdf)$/i)) {
      setRxUploadError('Please upload a valid prescription image (JPG, PNG, WEBP) or PDF.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setRxUploadError('File size exceeds 10 MB. Please choose a smaller image.');
      return;
    }

    setRxUploadError(null);
    setRxQualityWarnings([]);
    setIsUploadingRx(true);

    if (file.type.startsWith('image/') || file.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
      const reader = new FileReader();
      reader.onload = () => setRxPreviewUrl(reader.result);
      reader.readAsDataURL(file);
    } else {
      setRxPreviewUrl(null);
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post('/api/customer/prescription/ocr', formData, {
        headers: { ...headers, 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.status === 'success') {
        setRxFileUrl(res.data.file_url);
        setRxFileName(res.data.original_filename || file.name);
        setRawOcrData(res.data.extracted_values || null);
        setOcrQuality(res.data.quality_check || null);
        setRxQualityWarnings(res.data.quality_warnings || []);
      } else {
        setRxUploadError(res.data?.message || 'Could not upload prescription image.');
        setRxFileUrl(null);
        setRxPreviewUrl(null);
      }
    } catch (err) {
      console.error('Prescription image upload error:', err);
      setRxUploadError(err.response?.data?.detail || 'Failed to upload prescription image. Please try again.');
      setRxFileUrl(null);
      setRxPreviewUrl(null);
    } finally {
      setIsUploadingRx(false);
    }
  };

  const handleClearRxImage = () => {
    setRxFileUrl(null);
    setRxFileName('');
    setRxPreviewUrl(null);
    setRxUploadError(null);
    setRxQualityWarnings([]);
    setRawOcrData(null);
    setOcrQuality(null);
  };

  const toggleSymptom = (sym) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleRemoveFrame = (frameId) => {
    if (selectedFrames.length <= 1) {
      alert('You have 1 frame selected. At least 1 frame must be selected to proceed.');
      return;
    }
    const updated = selectedFrames.filter((f) => f.id !== frameId);
    if (onUpdateSelectedFrames) {
      onUpdateSelectedFrames(updated);
    }
  };

  // Customer submits the single combined questionnaire (for both YES and NO eye test choices)
  const handleSubmitQuestionnaire = async (e) => {
    if (e) e.preventDefault();
    if (!selectedFrames || selectedFrames.length === 0) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem('smartframe_token');
      if (!token) {
        setSubmitError('Please sign in with your Name and Mobile Number first so your selected frames can be saved to your Cart and Appointment.');
        setIsSubmitting(false);
        return;
      }
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const productIds = selectedFrames.map((f) => (f.db_id != null ? f.db_id : (f.product_id || f.id))).filter(id => id != null && id !== '');

      if (productIds.length === 0) {
        setSubmitError('No valid frame IDs found in your selection. Please re-select frames and try again.');
        setIsSubmitting(false);
        return;
      }

      const questionnairePayload = {
        purpose: glassesPurpose,
        lastCheck:
          lastEyeCheck === 'within_3_months'
            ? 'Within the last 3 months'
            : lastEyeCheck === 'more_than_3_months'
            ? 'More than 3 months ago'
            : 'Never / First time',
        hasRx: hasExistingRx,
        prescriptionFileUrl: hasExistingRx ? rxFileUrl : null,
        prescriptionFileName: hasExistingRx ? rxFileName : null,
        rawOcr: hasExistingRx ? rawOcrData : null,
        ocrQuality: hasExistingRx ? ocrQuality : null,
        prescriptionDetails: null,
        symptoms: selectedSymptoms,
        notes: customerNotes
      };

      const res = await axios.post('/api/customer/face-analysis/add-to-cart', {
        product_ids: productIds,
        needs_eye_test: needsEyeTestChoice,
        questionnaire: questionnairePayload,
        customer_mobile: customerUser?.mobile || null
      }, { headers });

      if (res.data?.status === 'success') {
        setAddedCount(res.data.added_count || selectedFrames.length);
        setAddedNeedsEyeTest(needsEyeTestChoice);
        setStep('success_confirmation');
        if (onAddedToCart) onAddedToCart();
      } else {
        setSubmitError(res.data?.message || 'Failed to save questionnaire and add frames.');
      }
    } catch (err) {
      console.error('Error submitting questionnaire:', err);
      setSubmitError(err.response?.data?.detail || 'Failed to submit questionnaire. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // OPTION A: Direct Frame Purchase without an eye test (Skip Questionnaire -> Add to Cart)
  const handleDirectPurchaseSkipEyeTest = async () => {
    if (!selectedFrames || selectedFrames.length === 0) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const token = localStorage.getItem('smartframe_token');
      if (!token) {
        setSubmitError('Please sign in with your Name and Mobile Number first so your selected frames can be added to your Cart.');
        setIsSubmitting(false);
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      const productIds = selectedFrames
        .map((f) => (f.db_id != null ? f.db_id : (f.product_id || f.id)))
        .filter((id) => id != null && id !== '');

      if (productIds.length === 0) {
        setSubmitError('No valid frame IDs found in your selection. Please re-select frames and try again.');
        setIsSubmitting(false);
        return;
      }

      const res = await axios.post('/api/customer/face-analysis/add-to-cart', {
        product_ids: productIds,
        needs_eye_test: false,
        questionnaire: {
          purpose: 'Fashion / Personal Use (No Eye Test)',
          lastCheck: 'Skipped (No Eye Test Required)',
          hasRx: false,
          prescriptionFileUrl: null,
          prescriptionFileName: null,
          rawOcr: null,
          ocrQuality: null,
          prescriptionDetails: null,
          symptoms: [],
          notes: 'Direct frame purchase without eye test'
        },
        customer_mobile: customerUser?.mobile || null
      }, { headers });

      if (res.data?.status === 'success') {
        setNeedsEyeTestChoice(false);
        setAddedCount(res.data.added_count || selectedFrames.length);
        setAddedNeedsEyeTest(false);
        setStep('success_confirmation');
        if (onAddedToCart) onAddedToCart();
      } else {
        setSubmitError(res.data?.message || 'Failed to add frames for direct purchase.');
      }
    } catch (err) {
      console.error('Error skipping eye test for direct purchase:', err);
      setSubmitError(err.response?.data?.detail || 'Failed to add frames to cart. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '740px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.2rem 1.5rem',
            background: '#0f2a56',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #1e3a8a'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: step === 'success_confirmation' ? '#059669' : '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              {step === 'review_and_ask' ? (
                <Glasses size={20} />
              ) : step === 'testing_questionnaire' ? (
                <FileText size={20} />
              ) : (
                <CheckCircle2 size={20} />
              )}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
                {step === 'review_and_ask' && 'Review Selected Frames & Eye Test Option'}
                {step === 'testing_questionnaire' && 'EyeReach Eye Testing Questionnaire'}
                {step === 'success_confirmation' && 'Selected Frames Added to Shopping Cart'}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#dbeafe', marginTop: '1px' }}>
                Face Shape: <strong>{faceShape}</strong> • Pupillary Distance:{' '}
                <strong>{ipdMm ? `${ipdMm} mm` : 'Calibrated'}</strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px'
            }}
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
          {submitError && (
            <div
              ref={errorBannerRef}
              style={{
                marginBottom: '1rem',
                padding: '10px 14px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#dc2626',
                fontSize: '0.84rem',
                fontWeight: 600
              }}
            >
              ⚠️ {submitError}
            </div>
          )}

          {/* ================= STEP 1: REVIEW SELECTED FRAMES & ASK THE QUESTION ================= */}
          {step === 'review_and_ask' && (
            <div>
              {/* Summary of Selected Frames */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.75rem'
                  }}
                >
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
                    1. Summary of Selected Frames ({selectedFrames.length} Selected)
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: '#ecfdf5',
                      color: '#065f46',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      border: '1px solid #a7f3d0'
                    }}
                  >
                    ✓ Face Geometry Match
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '10px',
                    maxHeight: '210px',
                    overflowY: 'auto',
                    padding: '4px'
                  }}
                >
                  {selectedFrames.map((frame) => (
                    <div
                      key={frame.id}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1.5px solid #e2e8f0',
                        background: '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        position: 'relative'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleRemoveFrame(frame.id)}
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          background: '#fee2e2',
                          color: '#ef4444',
                          border: 'none',
                          borderRadius: '999px',
                          width: '20px',
                          height: '20px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          fontWeight: 800
                        }}
                        title="Remove frame"
                      >
                        ×
                      </button>

                      <div
                        style={{
                          height: '55px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#ffffff',
                          borderRadius: '6px',
                          padding: '4px'
                        }}
                      >
                        <img
                          src={frame.image || frame.front_image}
                          alt={frame.name}
                          style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                          onError={(e) => {
                            e.target.src = '/frames/frame_001.svg';
                          }}
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: '0.70rem',
                            fontWeight: 800,
                            color: '#2563eb',
                            textTransform: 'uppercase'
                          }}
                        >
                          {frame.brand || 'EyeReach'}
                        </div>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: '#0f172a',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                          title={frame.name}
                        >
                          {frame.name}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: '2px'
                          }}
                        >
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {frame.shape || frame.category || 'Standard'}
                          </span>
                          <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                            ₹{frame.price}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* THE CORE QUESTION */}
              <div
                style={{
                  background: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '14px',
                  padding: '1.35rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <HelpCircle size={20} color="#2563eb" />
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      color: '#1e3a8a',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    Next Step
                  </span>
                </div>

                <h3
                  style={{
                    margin: '0 0 6px 0',
                    fontSize: '1.22rem',
                    fontWeight: 800,
                    color: '#0f2a56',
                    lineHeight: 1.35
                  }}
                >
                  &quot;Would you like to have an eye test?&quot;
                </h3>

                <p style={{ margin: '0 0 1.2rem 0', fontSize: '0.84rem', color: '#334155', lineHeight: 1.45 }}>
                  Please choose how you would like to proceed with your {selectedFrames.length} selected frames:
                </p>

                {/* The Two Clear Options */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
                  {/* OPTION A: BUY FRAMES WITHOUT AN EYE TEST */}
                  <div
                    style={{
                      padding: '1.1rem 1rem',
                      borderRadius: '12px',
                      border: '1.5px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#1e293b',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                      transition: 'all 0.15s ease',
                      boxShadow: '0 2px 4px rgba(15, 23, 42, 0.03)'
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontWeight: 800,
                          fontSize: '0.94rem',
                          color: '#0f2a56'
                        }}
                      >
                        <ShoppingBag size={18} color="#2563eb" />
                        <span>BUY FRAMES WITHOUT AN EYE TEST</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '6px', lineHeight: 1.4 }}>
                        Buying spectacles for fashion, personal use, or zero-power wear? Skip the eye test and add all {selectedFrames.length} frame(s) straight to your Cart for immediate purchase.
                      </div>
                      {submitError && (
                        <div style={{ marginTop: '8px', padding: '6px 8px', borderRadius: '6px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.75rem', fontWeight: 600 }}>
                          {submitError}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleDirectPurchaseSkipEyeTest}
                        style={{
                          width: '100%',
                          padding: '0.62rem 0.9rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#2563eb',
                          color: '#ffffff',
                          fontSize: '0.80rem',
                          fontWeight: 800,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>{isSubmitting ? 'Adding to Cart...' : `Skip Eye Test & Buy Directly (${selectedFrames.length})`}</span>
                        <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setNeedsEyeTestChoice(false);
                          setHasExistingRx(true);
                          setStep('testing_questionnaire');
                        }}
                        style={{
                          width: '100%',
                          padding: '0.42rem 0.65rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          background: '#f8fafc',
                          color: '#334155',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer'
                        }}
                      >
                        Have an existing Rx to upload? Attach Prescription →
                      </button>
                    </div>
                  </div>

                  {/* OPTION B: YES -> Skip questionnaire & go straight to Home Test Appointment (Trial only, Location-based Home Test Cost) */}
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      onClose();
                      if (onBookAppointment) {
                        onBookAppointment(selectedFrames, {
                          purpose: 'Comprehensive Home Eye & Vision Exam',
                          additionalMessage: `Direct Home Eye Test & Trial Appointment for ${selectedFrames.length} selected frame(s) (No frame payment required upfront; home eye test cost only based on location).`,
                          needsEyeTest: true
                        });
                      }
                    }}
                    style={{
                      padding: '1.1rem 1rem',
                      borderRadius: '12px',
                      border: '2px solid #0f2a56',
                      background: '#0f2a56',
                      color: '#ffffff',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                      transition: 'all 0.15s ease',
                      boxShadow: '0 4px 12px rgba(15, 42, 86, 0.2)'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSubmitting) e.currentTarget.style.backgroundColor = '#1e3a8a';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSubmitting) e.currentTarget.style.backgroundColor = '#0f2a56';
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontWeight: 800,
                          fontSize: '0.94rem',
                          color: '#ffffff'
                        }}
                      >
                        <Stethoscope size={18} color="#93c5fd" />
                        <span>YES, I NEED AN EYE TEST.</span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: '#dbeafe',
                          marginTop: '6px',
                          lineHeight: 1.4
                        }}
                      >
                        No questionnaire needed. Directly book your home eye test appointment — selected {selectedFrames.length} frames come for free home trial (no frame payment required; only location-based home eye test fee applies).
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        color: '#93c5fd'
                      }}
                    >
                      <span>Book Home Test &amp; Appointment Directly</span>
                      <ArrowRight size={14} />
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: ONE COMBINED EYE TESTING QUESTIONNAIRE ================= */}
          {step === 'testing_questionnaire' && (
            <form onSubmit={handleSubmitQuestionnaire}>
              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginBottom: '1.25rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0f2a56', fontWeight: 800, fontSize: '0.88rem' }}>
                  <Stethoscope size={16} />
                  <span>
                    {needsEyeTestChoice
                      ? `One Combined Eye Testing Questionnaire (${selectedFrames.length} Frames Selected)`
                      : `One Combined Eyewear Questionnaire (${selectedFrames.length} Frames • Purchase & Payment)`}
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#1e3a8a', lineHeight: 1.4 }}>
                  This questionnaire is answered <strong>only once</strong> for all {selectedFrames.length} selected frames. After submitting, all selected frames move to your Shopping Cart so you can proceed directly to purchase &amp; payment.
                </p>
              </div>

              {/* Question 1: Last Eye Check */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  1. Have you checked your eyes within the last 3 months?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
                  {[
                    { id: 'within_3_months', label: 'Yes, within last 3 months', desc: 'Recent prescription' },
                    { id: 'more_than_3_months', label: 'No, > 3 months ago', desc: 'New power check recommended' },
                    { id: 'never', label: 'Never / First time', desc: 'Baseline eye exam needed' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLastEyeCheck(opt.id)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '8px',
                        border: lastEyeCheck === opt.id ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: lastEyeCheck === opt.id ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '0.78rem', color: lastEyeCheck === opt.id ? '#0f2a56' : '#1e293b' }}>
                        {opt.label}
                      </div>
                      <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2: Existing Prescription */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  2. Do you have an existing prescription?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px', marginBottom: hasExistingRx ? '10px' : '0' }}>
                  <button
                    type="button"
                    onClick={() => setHasExistingRx(true)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: hasExistingRx === true ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: hasExistingRx === true ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.82rem', color: hasExistingRx === true ? '#0f2a56' : '#1e293b' }}>
                      Yes, I have an existing prescription
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Upload an image / photo of your prescription</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasExistingRx(false)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: hasExistingRx === false ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: hasExistingRx === false ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.82rem', color: hasExistingRx === false ? '#0f2a56' : '#1e293b' }}>
                      {needsEyeTestChoice
                        ? 'No, I need a fresh eye test'
                        : 'No prescription needed (Zero power / Plain lenses)'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {needsEyeTestChoice
                        ? 'Optometrist will conduct power check'
                        : 'Fashion, zero-power, or share prescription later'}
                    </div>
                  </button>
                </div>

                {hasExistingRx === true && (
                  <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #cbd5e1', marginTop: '8px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ImageIcon size={16} color="#2563eb" />
                      <span>Upload Prescription Image</span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#475569', marginBottom: '10px', lineHeight: 1.4 }}>
                      Please upload a photo or image of your prescription instead of entering numbers manually. Our optometrist will read and verify all eye power values accurately for you.
                    </div>

                    <input
                      type="file"
                      id="face-rx-image-upload"
                      accept="image/jpeg,image/png,image/jpg,image/webp,.jpg,.jpeg,.png,.webp,.pdf"
                      onChange={handleRxImageUpload}
                      style={{ display: 'none' }}
                    />

                    {!rxFileUrl ? (
                      <label
                        htmlFor="face-rx-image-upload"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '18px 14px',
                          borderRadius: '10px',
                          border: '2px dashed #2563eb',
                          background: '#ffffff',
                          cursor: isUploadingRx ? 'wait' : 'pointer',
                          textAlign: 'center',
                          transition: 'background 0.15s ease'
                        }}
                      >
                        {isUploadingRx ? (
                          <>
                            <Loader2 size={24} color="#2563eb" className="animate-spin" />
                            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f2a56' }}>
                              Uploading & verifying prescription image...
                            </div>
                          </>
                        ) : (
                          <>
                            <Upload size={24} color="#2563eb" />
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                              Click to Upload Prescription Image
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              Supports JPG, PNG, WEBP, or PDF (Max 10 MB)
                            </div>
                          </>
                        )}
                      </label>
                    ) : (
                      <div style={{
                        background: '#ffffff',
                        border: '1px solid #86efac',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          {rxPreviewUrl ? (
                            <img
                              src={rxPreviewUrl}
                              alt="Uploaded prescription preview"
                              style={{
                                width: '64px',
                                height: '64px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                flexShrink: 0
                              }}
                            />
                          ) : (
                            <div style={{
                              width: '52px',
                              height: '52px',
                              borderRadius: '8px',
                              background: '#ecfdf5',
                              border: '1px solid #a7f3d0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}>
                              <FileText size={22} color="#059669" />
                            </div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#047857', background: '#d1fae5', padding: '2px 8px', borderRadius: '999px' }}>
                                ✓ Prescription Image Uploaded
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginTop: '4px', wordBreak: 'break-all' }}>
                              {rxFileName || 'Prescription Image'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <label
                            htmlFor="face-rx-image-upload"
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid #2563eb',
                              background: '#eff6ff',
                              color: '#0f2a56',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Replace Image
                          </label>
                          <button
                            type="button"
                            onClick={handleClearRxImage}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              background: '#fef2f2',
                              color: '#dc2626',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}

                    {rxQualityWarnings.length > 0 && (
                      <div style={{
                        marginTop: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        color: '#92400e',
                        fontSize: '0.73rem',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px'
                      }}>
                        <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
                        <div>
                          <strong>Image Tip:</strong> {rxQualityWarnings.join(' ')} You can replace it with a clearer photo if needed.
                        </div>
                      </div>
                    )}

                    {rxUploadError && (
                      <div style={{
                        marginTop: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#b91c1c',
                        fontSize: '0.74rem',
                        fontWeight: 600
                      }}>
                        {rxUploadError}
                      </div>
                    )}

                    <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: '8px' }}>
                      Optional: If you don't have the image handy right now, you can still submit and share it during the optometrist visit.
                    </div>
                  </div>
                )}
              </div>

              {/* Question 3: Eye Symptoms & Conditions */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  3. Are you experiencing any specific eye symptoms or vision conditions?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  {[
                    'Blurry distance vision',
                    'Trouble reading / near blur',
                    'Eye fatigue & screen strain',
                    'Frequent headaches',
                    'Dry or irritated eyes',
                    'Night driving glare'
                  ].map((sym) => {
                    const isChecked = selectedSymptoms.includes(sym);
                    return (
                      <div
                        key={sym}
                        onClick={() => toggleSymptom(sym)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: isChecked ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          background: isChecked ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '0.78rem',
                          fontWeight: isChecked ? 700 : 500,
                          color: isChecked ? '#0f2a56' : '#334155'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          style={{ accentColor: '#2563eb' }}
                        />
                        <span>{sym}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Question 4: Primary Purpose of Glasses */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', color: '#0f172a', marginBottom: '6px' }}>
                  4. What is the primary purpose of your selected glasses?
                </label>
                <select
                  value={glassesPurpose}
                  onChange={(e) => setGlassesPurpose(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    color: '#0f172a',
                    background: '#ffffff',
                    fontWeight: 600
                  }}
                >
                  <option value="Everyday / General use">Everyday / General use</option>
                  <option value="Reading & Close Work">Reading & Close Work</option>
                  <option value="Distance Vision & Driving">Distance Vision & Driving</option>
                  <option value="Computer & Screen Protection">Computer & Screen Protection</option>
                  <option value="Bifocal / Progressive Multifocal">Bifocal / Progressive Multifocal</option>
                  <option value="Fashion / Zero Power Frame">Fashion / Zero Power Frame</option>
                </select>
              </div>

              {/* Question 5: Additional Customer Notes */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.82rem', color: '#475569', marginBottom: '4px' }}>
                  Additional Notes or Questions for the Optometrist (Optional):
                </label>
                <textarea
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="e.g. Preferred frame fit, history of migraines, progressive bifocal preferences..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Questionnaire Action Buttons */}
              {submitError && (
                <div
                  style={{
                    marginBottom: '0.85rem',
                    padding: '10px 12px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    color: '#dc2626',
                    fontSize: '0.82rem',
                    fontWeight: 600
                  }}
                >
                  ⚠️ {submitError}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setStep('review_and_ask')}
                  style={{
                    padding: '0.65rem 1.1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <ArrowLeft size={16} />
                  <span>Back to Frame Review</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingRx}
                  style={{
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#0f2a56',
                    color: '#ffffff',
                    fontSize: '0.90rem',
                    fontWeight: 800,
                    cursor: (isSubmitting || isUploadingRx) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 10px rgba(15, 42, 86, 0.25)'
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Saving & Adding to Cart...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Questionnaire & Add All ({selectedFrames.length}) to Cart</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ================= STEP 3: SUCCESS CONFIRMATION ================= */}
          {step === 'success_confirmation' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem'
                }}
              >
                <CheckCircle2 size={40} />
              </div>

              <h2
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '1.40rem',
                  fontWeight: 900,
                  color: '#0f2a56'
                }}
              >
                {addedNeedsEyeTest
                  ? `All ${addedCount} Frames Added with Eye Test Request!`
                  : `All ${addedCount} Frames Added to Shopping Cart!`}
              </h2>

              <p
                style={{
                  maxWidth: '520px',
                  margin: '0 auto 1.5rem',
                  fontSize: '0.88rem',
                  color: '#475569',
                  lineHeight: 1.5
                }}
              >
                {addedNeedsEyeTest
                  ? `Your combined eye-testing questionnaire has been saved once and linked to all ${addedCount} selected frames. Each frame's individual identity, specifications, and details are preserved in your cart.`
                  : `Your combined eyewear questionnaire and preferences have been saved once and linked to all ${addedCount} selected frames without an eye test request. You can review them in your cart and proceed directly with your purchase.`}
              </p>

              {/* Frames Summary Grid */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '12px',
                  maxWidth: '560px',
                  margin: '0 auto 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', textAlign: 'left' }}>
                  Preserved Cart Items ({selectedFrames.length} items):
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                  {selectedFrames.map((f) => (
                    <div
                      key={f.id}
                      style={{
                        padding: '8px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        textAlign: 'center'
                      }}
                    >
                      <img
                        src={f.image || f.front_image}
                        alt={f.name}
                        style={{ height: '40px', maxWidth: '100%', objectFit: 'contain', margin: '0 auto 4px' }}
                        onError={(e) => { e.target.src = '/frames/frame_001.svg'; }}
                      />
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#2563eb' }}>
                        ₹{f.price}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onViewCart) onViewCart();
                  }}
                  style={{
                    padding: '0.82rem 1.4rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0f2a56',
                    color: '#ffffff',
                    fontSize: '0.90rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(15, 42, 86, 0.25)'
                  }}
                >
                  <ShoppingBag size={18} />
                  <span>View Shopping Cart ({addedCount}) →</span>
                </button>

                {onProceedToPayment && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onProceedToPayment();
                    }}
                    style={{
                      padding: '0.82rem 1.4rem',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontSize: '0.90rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
                    }}
                  >
                    <CreditCard size={18} />
                    <span>Proceed to Payment →</span>
                  </button>
                )}

                {onBookAppointment && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBookAppointment(selectedFrames, {
                        purpose: glassesPurpose,
                        additionalMessage: customerNotes,
                        needsEyeTest: addedNeedsEyeTest
                      });
                    }}
                    style={{
                      padding: '0.82rem 1.4rem',
                      borderRadius: '10px',
                      border: '1.5px solid #2563eb',
                      background: '#eff6ff',
                      color: '#0f2a56',
                      fontSize: '0.90rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Calendar size={18} color="#2563eb" />
                    <span>{addedNeedsEyeTest ? 'Book Eye Test Appointment →' : 'Book Home Visit / Appointment →'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '0.82rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
