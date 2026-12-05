import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Sparkles, X, Check, ArrowRight, ArrowLeft, Calendar, Clock, 
  Upload, FileText, Glasses, ShieldCheck, Eye, AlertCircle, RefreshCw, Edit3,
  Sun, Monitor, BookOpen, Compass, Activity, Award, ShoppingBag, CheckCircle2
} from 'lucide-react';

// Multilingual Dictionary for Simplified Add-to-Cart Flow (en, ta, hi)
const ASSISTANT_I18N = {
  en: {
    modalTitle: 'Add to Cart • Quick Eyewear Setup',
    modalSubtitle: 'Please answer a few quick questions to prepare your order',
    step: 'Step',
    of: 'of',
    back: 'Back',
    continue: 'Continue',
    cancel: 'Cancel',
    confirmAndAdd: 'Submit & Add to Cart 🛒',
    continueToCart: 'Submit & Add to Cart 🛒',
    saveAndClose: 'Save Changes & Update Cart 🛒',
    bookVisionTestBtn: 'Book Home Vision Test',
    confirmRxBtn: 'Confirm Prescription Details',
    rxConfirmedBadge: '✓ Prescription Confirmed',

    // Question 1: Vision Test
    q1_title: 'Do you need an eye / vision test?',
    q1_sub: 'Let us know if you need an eye test or if you already have an eye prescription.',
    q1_opt_yes: 'Yes, I need a vision test',
    q1_opt_yes_desc: 'A certified optometrist will visit your home with your selected frames and digital testing equipment.',
    q1_opt_no: 'No, I already have my eye prescription',
    q1_opt_no_desc: 'I have a prescription ready to upload or enter for this order.',

    // Question 2: 3-month check
    q2_title: 'Have you checked your eyes within the last 3 months?',
    q2_sub: 'Please tell us when you had your last eye examination.',
    q2_opt_yes: 'Yes, within the last 3 months',
    q2_opt_yes_desc: 'My prescription is recent, fresh, and current.',
    q2_opt_no: 'No, it has been more than 3 months',
    q2_opt_no_desc: 'It has been more than 3 months since my last checkup.',

    // Older than 3 months recommendation
    older_title: 'Recommended Home Vision Test',
    older_msg: 'Your last eye check was more than 3 months ago. We recommend booking a new vision test before preparing your glasses.',
    older_notice: 'Important: The 3-month period is an EyeReach project workflow guideline to ensure vision comfort, not a medical diagnosis. We do not claim your eye power has changed.',

    // Slot selection
    slot_title: 'Select Home Vision Test Appointment',
    slot_sub: 'Choose a suitable date and available time slot for your doorstep visit with the selected frames.',
    date_label: 'Appointment Date',
    slot_label: 'Available Time Slot',
    loading_slots: 'Checking slot availability...',
    booked_label: '(Booked / Unavailable)',
    slot_notes_label: 'Any special instructions for the optometrist? (Optional)',

    // Upload & Purpose
    upload_title: 'Prescription & Purpose of Glasses',
    upload_sub: 'Upload your latest prescription image or enter the parameters, then select your primary use.',
    upload_box_title: 'Upload Latest Prescription (JPG, PNG, PDF)',
    upload_box_sub: 'Drag & drop your prescription or browse your files',
    ocr_extracting: 'Analyzing prescription parameters...',
    ocr_disclaimer: 'Notice: OCR extraction is provided for convenience and does not constitute clinical approval. Please verify all values. An authorized optometrist will verify your prescription.',
    manual_entry_toggle: 'Enter Prescription Manually',

    // Question: Purpose
    purpose_title: 'Why do you need these glasses?',
    purpose_sub: 'Select the primary purpose for your glasses:',
    purposes: {
      computer: 'Computer / Laptop use',
      reading: 'Reading',
      driving: 'Driving',
      outdoor: 'Outdoor / UV protection',
      sports: 'Sports',
      everyday: 'Everyday use',
      fashion: 'Fashion',
      other: 'Other'
    },
    other_placeholder: 'Please specify your purpose...',
    notes_label: 'Additional notes or requirements for the optician (Optional):',

    // Success Screen
    success_title: 'Your product has been added to your cart.',
    success_sub: 'Your requirements have been securely recorded and linked to this product.',
    continue_shopping: 'Continue Shopping',
    view_cart_btn: 'View Cart & Checkout 🛒'
  },
  ta: {
    modalTitle: 'வண்டியில் சேர்க்க • விரைவு அமைப்பு',
    modalSubtitle: 'உங்கள் ஆர்டரை தயாரிக்க சில எளிய கேள்விகளுக்கு பதிலளிக்கவும்',
    step: 'படி',
    of: '/',
    back: 'பின்செல்',
    continue: 'தொடர்க',
    cancel: 'ரத்துசெய்',
    confirmAndAdd: 'உறுதிசெய்து வண்டியில் சேர் 🛒',
    continueToCart: 'வண்டியில் தொடரவும் 🛒',
    bookVisionTestBtn: 'வீட்டு பார்வை பரிசோதனை பதிவு செய்க',
    confirmRxBtn: 'மருந்து விவரங்களை உறுதிப்படுத்து',
    rxConfirmedBadge: '✓ விவரங்கள் உறுதிப்படுத்தப்பட்டன',

    q1_title: 'உங்களுக்கு கண் / பார்வை பரிசோதனை தேவையா?',
    q1_sub: 'உங்களுக்கு கண் பரிசோதனை தேவையா அல்லது ஏற்கனவே மருந்துச்சீட்டு உள்ளதா என தெரிவிக்கவும்.',
    q1_opt_yes: 'ஆம், எனக்கு பார்வை பரிசோதனை தேவை',
    q1_opt_yes_desc: 'சான்றளிக்கப்பட்ட கண் மருத்துவர் நீங்கள் தேர்ந்தெடுத்த பிரேம்களுடன் உங்கள் வீட்டிற்கு வந்து பரிசோதனை மேற்கொள்வார்.',
    q1_opt_no: 'இல்லை, என்னிடம் ஏற்கனவே மருந்துச்சீட்டு உள்ளது',
    q1_opt_no_desc: 'பயன்படுத்த தயாராக உள்ள மருந்துச்சீட்டு என்னிடம் உள்ளது.',

    q2_title: 'கடந்த 3 மாதங்களுக்குள் உங்கள் கண்களை பரிசோதித்தீர்களா?',
    q2_sub: 'உங்கள் கடைசி கண் பரிசோதனை எப்போது நடந்தது என்று கூறவும்.',
    q2_opt_yes: 'ஆம், கடந்த 3 மாதங்களுக்குள்',
    q2_opt_yes_desc: 'என் மருந்துச்சீட்டு அண்மையிலானது மற்றும் செல்லுபடியாகும்.',
    q2_opt_no: 'இல்லை, 3 மாதங்களுக்கு மேல் ஆகிறது',
    q2_opt_no_desc: 'என் கடைசி பரிசோதனைக்கு பிறகு 3 மாதங்கள் கடந்துவிட்டன.',

    older_title: 'பரிந்துரைக்கப்படும் வீட்டு பார்வை பரிசோதனை',
    older_msg: 'உங்கள் கடைசி கண் பரிசோதனை 3 மாதங்களுக்கு முன்பு நடந்தது. கண்ணாடியை தயாரிக்கும் முன் புதிய பார்வை பரிசோதனையை பதிவு செய்ய பரிந்துரைக்கிறோம்.',
    older_notice: 'முக்கிய அறிவிப்பு: இந்த 3 மாத விதி EyeReach திட்ட வழிகாட்டல் மட்டுமே, மருத்துவக் கணிப்பு அல்ல.',

    slot_title: 'வீட்டு பார்வை பரிசோதனை நேரம் தேர்வு செய்க',
    slot_sub: 'தேர்ந்தெடுக்கப்பட்ட பிரேம்களுடன் உங்கள் வீட்டு பரிசோதனைக்கான தேதி மற்றும் நேரத்தை தேர்வு செய்யவும்.',
    date_label: 'பரிசோதனை தேதி',
    slot_label: 'கிடைக்கும் நேர இடைவெளி',
    loading_slots: 'நேரங்களை சரிபார்க்கிறது...',
    booked_label: '(பதிவு செய்யப்பட்டது)',
    slot_notes_label: 'மருத்துவருக்கான சிறப்பு குறிப்புகள் (விருப்பத்தேர்வு)',

    upload_title: 'மருந்துச்சீட்டு & கண்ணாடியின் தேவை',
    upload_sub: 'உங்கள் அண்மைக்கால மருந்துச்சீட்டை பதிவேற்றி அல்லது உள்ளிட்டு பயன்பாட்டு தேவையை தேர்வு செய்யவும்.',
    upload_box_title: 'மருந்துச்சீட்டை பதிவேற்றவும் (JPG, PNG, PDF)',
    upload_box_sub: 'கோப்பை இங்கே இழுத்துவிடவும் அல்லது கோப்பகத்தில் தேர்வு செய்யவும்',
    ocr_extracting: 'அளவுருக்களை பிரித்தெடுக்கிறது...',
    ocr_disclaimer: 'குறிப்பு: OCR பிரித்தெடுத்தல் மருத்துவ ஒப்புதல் அல்ல. மதிப்புகளை சரிபார்த்து உறுதிப்படுத்தவும்.',
    manual_entry_toggle: 'கைமுறையாக விவரங்களை உள்ளிடவும்',

    purpose_title: 'இந்த கண்ணாடி உங்களுக்கு எதற்காக தேவைப்படுகிறது?',
    purpose_sub: 'உங்கள் கண்ணாடியின் முதன்மை தேவையை தேர்ந்தெடுக்கவும்:',
    purposes: {
      computer: 'கணினி / மடிக்கணினி பயன்பாடு',
      reading: 'வாசிப்பு',
      driving: 'வாகனம் ஓட்டுதல்',
      outdoor: 'வெளிப்புற / புறஊதா பாதுகாப்பு',
      sports: 'விளையாட்டு',
      everyday: 'தினசரி பயன்பாடு',
      fashion: 'அழகு / ஃபேஷன்',
      other: 'பிற'
    },
    other_placeholder: 'உங்கள் தேவையை குறிப்பிடவும்...',
    notes_label: 'கூடுதல் குறிப்புகள் (விருப்பத்தேர்வு):',

    success_title: 'உங்கள் தயாரிப்பு வண்டியில் சேர்க்கப்பட்டது.',
    success_sub: 'உங்கள் தேவைகள் பாதுகாப்பாக பதிவு செய்யப்பட்டு தயாரிப்புடன் இணைக்கப்பட்டுள்ளன.',
    continue_shopping: 'தொடர்ந்து பொருட்கள் பார்க்க',
    view_cart_btn: 'வண்டியைப் பார்த்து பணம் செலுத்த 🛒'
  },
  hi: {
    modalTitle: 'कार्ट में जोड़ें • त्वरित चश्मा सेटअप',
    modalSubtitle: 'अपना ऑर्डर तैयार करने के लिए कुछ सरल प्रश्नों के उत्तर दें',
    step: 'चरण',
    of: 'का',
    back: 'पीछे',
    continue: 'आगे बढ़ें',
    cancel: 'रद्द करें',
    confirmAndAdd: 'पुष्टि करें और कार्ट में जोड़ें 🛒',
    continueToCart: 'कार्ट में आगे बढ़ें 🛒',
    bookVisionTestBtn: 'होम विजन टेस्ट बुक करें',
    confirmRxBtn: 'प्रिस्क्रिप्शन विवरण की पुष्टि करें',
    rxConfirmedBadge: '✓ प्रिस्क्रिप्शन की पुष्टि हो गई',

    q1_title: 'क्या आपको आंखों / दृष्टि परीक्षण की आवश्यकता है?',
    q1_sub: 'हमें बताएं कि क्या आपको आई टेस्ट की आवश्यकता है या आपके पास पहले से प्रिस्क्रिप्शन है।',
    q1_opt_yes: 'हाँ, मुझे विजन टेस्ट की आवश्यकता है',
    q1_opt_yes_desc: 'प्रमाणित ऑप्टोमेट्रिस्ट आपके चयनित फ्रेम और टेस्टिंग किट के साथ आपके घर आएंगे।',
    q1_opt_no: 'नहीं, मेरे पास पहले से प्रिस्क्रिप्शन है',
    q1_opt_no_desc: 'मेरे पास इस ऑर्डर के लिए मान्य प्रिस्क्रिप्शन तैयार है।',

    q2_title: 'क्या आपने पिछले 3 महीनों में अपनी आंखों की जांच कराई है?',
    q2_sub: 'कृपया बताएं कि आपने पिछली बार आंखों की जांच कब कराई थी।',
    q2_opt_yes: 'हाँ, पिछले 3 महीनों के भीतर',
    q2_opt_yes_desc: 'मेरा प्रिस्क्रिप्शन हाल का और पूरी तरह मान्य है।',
    q2_opt_no: 'नहीं, 3 महीने से अधिक हो गए हैं',
    q2_opt_no_desc: 'मेरी पिछली जांच को 3 महीने से अधिक समय हो गया है।',

    older_title: 'अनुशंसित होम विजन टेस्ट',
    older_msg: 'आपकी अंतिम नेत्र जांच 3 महीने से अधिक पहले हुई थी। हम आपका चश्मा तैयार करने से पहले एक नया विजन टेस्ट बुक करने की सलाह देते हैं।',
    older_notice: 'महत्वपूर्ण: 3 महीने की अवधि केवल EyeReach दिशानिर्देश है, कोई चिकित्सा निदान नहीं। हम यह दावा नहीं करते कि आपके नंबर में बदलाव हुआ है।',

    slot_title: 'होम विजन टेस्ट अपॉइंटमेंट चुनें',
    slot_sub: 'चयनित फ्रेम के साथ अपने घर पर परीक्षण के लिए सुविधाजनक तिथि और समय चुनें।',
    date_label: 'अपॉइंटमेंट तिथि',
    slot_label: 'उपलब्ध समय स्लॉट',
    loading_slots: 'स्लॉट उपलब्धता जांची जा रही है...',
    booked_label: '(बुक हो चुका है)',
    slot_notes_label: 'ऑप्टोमेट्रिस्ट के लिए विशेष निर्देश (वैकल्पिक)',

    upload_title: 'प्रिस्क्रिप्शन व चश्मे का उद्देश्य',
    upload_sub: 'अपना नवीनतम प्रिस्क्रिप्शन अपलोड करें या विवरण दर्ज करें, फिर मुख्य उपयोग चुनें।',
    upload_box_title: 'नवीनतम प्रिस्क्रिप्शन अपलोड करें (JPG, PNG, PDF)',
    upload_box_sub: 'फ़ाइल खींचकर छोड़ें या फ़ाइल चुनें',
    ocr_extracting: 'प्रिस्क्रिप्शन पढ़ा जा रहा है...',
    ocr_disclaimer: 'सूचना: OCR कोई चिकित्सा स्वीकृति नहीं है। कृपया पुष्टि करने से पहले सभी मान जांच लें।',
    manual_entry_toggle: 'मैन्युअल रूप से मान दर्ज करें',

    purpose_title: 'आपको यह चश्मा किस काम के लिए चाहिए?',
    purpose_sub: 'अपने चश्मे का मुख्य उद्देश्य चुनें:',
    purposes: {
      computer: 'कंप्यूटर / लैपटॉप उपयोग',
      reading: 'पढ़ना',
      driving: 'ड्राइविंग',
      outdoor: 'धूप / यूवी सुरक्षा',
      sports: 'खेलकूद',
      everyday: 'दैनिक उपयोग',
      fashion: 'फैशन',
      other: 'अन्य'
    },
    other_placeholder: 'कृपया अपना उद्देश्य लिखें...',
    notes_label: 'ऑप्टिशियन के लिए अतिरिक्त निर्देश (वैकल्पिक):',

    success_title: 'आपका उत्पाद आपके कार्ट में जोड़ दिया गया है।',
    success_sub: 'आपकी आवश्यकताएं सुरक्षित रूप से दर्ज कर इस उत्पाद से जोड़ दी गई हैं।',
    continue_shopping: 'खरीदारी जारी रखें',
    view_cart_btn: 'कार्ट देखें व चेकआउट करें 🛒'
  }
};

export default function AiRequirementAssistantModal({
  isOpen,
  onClose,
  targetProduct,
  cartItems = [],
  customerUser,
  onConfirmed,
  shopId = 1,
  initialRequirement = null,
  editCartItemId = null
}) {
  // Current screen step:
  // 'q1_vision_test' -> 'slot_selection' | 'q2_3months'
  // 'q2_3months' -> 'recommend_vision_test' | 'rx_and_purpose'
  // 'recommend_vision_test' -> 'slot_selection'
  // 'success'
  const [step, setStep] = useState('q1_vision_test');
  const [appLang, setAppLang] = useState(() => localStorage.getItem('eyereach_scan_lang') || 'en');
  const t = ASSISTANT_I18N[appLang] || ASSISTANT_I18N.en;

  // Selected Product
  const selectedProduct = targetProduct || (cartItems && cartItems.length > 0 ? (cartItems[0].product || cartItems[0]) : null);

  // Form State
  const [needsVisionTest, setNeedsVisionTest] = useState(null); // true | false
  const [isRecent3Months, setIsRecent3Months] = useState(null); // true | false
  const [bookingFromOlderNotice, setBookingFromOlderNotice] = useState(false);

  // Slot Selection State
  const getTomorrowDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  };
  const [appointmentDate, setAppointmentDate] = useState(getTomorrowDate);
  const [appointmentTime, setAppointmentTime] = useState('10:30 AM');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotInstructions, setSlotInstructions] = useState('');

  // Prescription State
  const [uploadedFileUrl, setUploadedFileUrl] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [rawOcrData, setRawOcrData] = useState(null);
  const [rxConfirmed, setRxConfirmed] = useState(false);
  const [manualRx, setManualRx] = useState({
    od_sph: '-1.50',
    od_cyl: '-0.50',
    od_axis: '90',
    od_add: '',
    os_sph: '-1.50',
    os_cyl: '-0.50',
    os_axis: '90',
    os_add: ''
  });
  const [showManualForm, setShowManualForm] = useState(false);

  // Purpose State
  const [selectedPurpose, setSelectedPurpose] = useState('Computer / Laptop use');
  const [otherPurposeText, setOtherPurposeText] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');

  // Processing & Success State
  const [saving, setSaving] = useState(false);
  const [hasAddedToCart, setHasAddedToCart] = useState(false);
  const [savedAppointmentId, setSavedAppointmentId] = useState(null);

  // Reset or pre-fill question flow and form state whenever modal is opened
  useEffect(() => {
    if (isOpen) {
      if (initialRequirement) {
        const isVt = Boolean(initialRequirement.is_vision_test_requested);
        setNeedsVisionTest(isVt);
        if (isVt) {
          setStep('slot_selection');
          if (initialRequirement.preferred_test_date) setAppointmentDate(initialRequirement.preferred_test_date);
          if (initialRequirement.preferred_test_time) setAppointmentTime(initialRequirement.preferred_test_time);
        } else {
          setStep('rx_and_purpose');
          setIsRecent3Months(initialRequirement.existing_prescription_status === 'yes_existing');
        }
        if (initialRequirement.prescription_file_url) {
          setUploadedFileUrl(initialRequirement.prescription_file_url);
        }
        if (initialRequirement.prescription_details) {
          setManualRx(prev => ({ ...prev, ...initialRequirement.prescription_details }));
          setRxConfirmed(true);
        }
        if (initialRequirement.purpose) {
          setSelectedPurpose(initialRequirement.purpose);
        }
        if (initialRequirement.customer_notes) {
          setCustomerNotes(initialRequirement.customer_notes);
        }
        setSlotInstructions(initialRequirement.customer_notes || '');
        setBookingFromOlderNotice(false);
        setSaving(false);
        setHasAddedToCart(false);
        setSavedAppointmentId(null);
      } else {
        setStep('q1_vision_test');
        setNeedsVisionTest(null);
        setIsRecent3Months(null);
        setBookingFromOlderNotice(false);
        setAppointmentDate(getTomorrowDate());
        setAppointmentTime('10:30 AM');
        setSlotInstructions('');
        setUploadedFileUrl(null);
        setUploadedFileName('');
        setRawOcrData(null);
        setRxConfirmed(false);
        setShowManualForm(false);
        setSelectedPurpose('Computer / Laptop use');
        setOtherPurposeText('');
        setCustomerNotes('');
        setSaving(false);
        setHasAddedToCart(false);
        setSavedAppointmentId(null);
      }
    }
  }, [isOpen, targetProduct?.id, initialRequirement?.requirement_id, editCartItemId]);

  // Fetch slots whenever appointmentDate changes
  useEffect(() => {
    if ((step === 'slot_selection' || step === 'recommend_vision_test') && appointmentDate) {
      fetchSlots(appointmentDate);
    }
  }, [step, appointmentDate, shopId]);

  const fetchSlots = async (targetDate) => {
    if (!targetDate) return;
    setLoadingSlots(true);
    try {
      const sId = selectedProduct?.shop_id || shopId || 1;
      const res = await axios.get(`/api/customer/available-slots?date=${targetDate}&shop_id=${sId}`);
      if (res.data?.slots && res.data.slots.length > 0) {
        setAvailableSlots(res.data.slots);
        const firstAvail = res.data.slots.find(s => s.is_available);
        if (firstAvail && !res.data.slots.some(s => s.slot_time === appointmentTime && s.is_available)) {
          setAppointmentTime(firstAvail.slot_time);
        }
      } else {
        setAvailableSlots([
          { slot_time: '09:30 AM', is_available: true },
          { slot_time: '11:30 AM', is_available: true },
          { slot_time: '02:00 PM', is_available: true },
          { slot_time: '04:00 PM', is_available: true },
          { slot_time: '06:00 PM', is_available: true }
        ]);
      }
    } catch (err) {
      console.warn('Failed to fetch slots:', err);
      setAvailableSlots([
        { slot_time: '09:30 AM', is_available: true },
        { slot_time: '11:30 AM', is_available: true },
        { slot_time: '02:00 PM', is_available: true },
        { slot_time: '04:00 PM', is_available: true },
        { slot_time: '06:00 PM', is_available: true }
      ]);
    } finally {
      setLoadingSlots(false);
    }
  };

  // OCR Upload Handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|pdf)$/i)) {
      alert('Please upload a valid JPG, PNG, or PDF prescription file.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post('/api/customer/prescription/ocr', formData, {
        headers: { ...headers, 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.status === 'success') {
        setUploadedFileUrl(res.data.file_url);
        setUploadedFileName(res.data.filename);
        setRawOcrData(res.data.extracted_values);

        const ext = res.data.extracted_values || {};
        setManualRx({
          od_sph: ext.od?.sph || '-1.50',
          od_cyl: ext.od?.cyl || '-0.50',
          od_axis: ext.od?.axis || '90',
          od_add: ext.od?.add || '',
          os_sph: ext.os?.sph || '-1.50',
          os_cyl: ext.os?.cyl || '-0.50',
          os_axis: ext.os?.axis || '90',
          os_add: ext.os?.add || ''
        });
        setRxConfirmed(true);
      } else {
        alert(res.data?.message || 'Could not process prescription image.');
      }
    } catch (err) {
      console.error('OCR Upload error:', err);
      alert(err.response?.data?.detail || 'Failed to upload prescription. Please check the image and try again.');
    } finally {
      setUploading(false);
    }
  };

  // Switch Language
  const changeLang = (lang) => {
    setAppLang(lang);
    localStorage.setItem('eyereach_scan_lang', lang);
  };

  // Reset and Close
  const handleCancel = () => {
    // If cancelled before adding to cart, do not save incomplete answers
    onClose();
  };

  // Final Action: Save Requirement & Add to Cart
  const executeSaveAndAddToCart = async (params) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('smartframe_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const isVisionReq = Boolean(params.isVisionTest);
      const targetShop = selectedProduct?.shop_id || shopId || 1;

      // 1. Save Customer Requirement
      const purposeVal = params.purpose === 'Other'
        ? (otherPurposeText.trim() || 'Other Purpose')
        : (params.purpose || selectedPurpose);

      const reqPayload = {
        requirement_id: initialRequirement?.requirement_id || null,
        purposes: [purposeVal],
        purpose_followups: { notes: customerNotes.trim() || slotInstructions.trim() || '' },
        existing_prescription_status: isVisionReq ? 'no_prescription' : (isRecent3Months ? 'yes_existing' : 'older_unsure'),
        prescription_date: isVisionReq ? null : (isRecent3Months ? 'Within 3 months' : 'More than 3 months'),
        prescription_entry_type: isVisionReq ? 'combined_test' : (uploadedFileUrl ? 'upload_ocr' : 'manual'),
        prescription_file_url: uploadedFileUrl || null,
        manual_prescription: (rxConfirmed || manualRx.od_sph) ? manualRx : null,
        raw_ocr: rawOcrData || null,
        is_confirmed_by_customer: rxConfirmed,
        is_vision_test_requested: isVisionReq,
        preferred_test_date: isVisionReq ? (params.date || appointmentDate) : null,
        preferred_test_time: isVisionReq ? (params.time || appointmentTime) : null,
        is_frame_trial_requested: false,
        selected_cart_product_ids: selectedProduct ? [selectedProduct.id] : [],
        target_shop_id: targetShop,
        lens_preferences: ['Standard Optical Lenses'],
        service_choice: isVisionReq ? 'combined_service' : 'prescription_order'
      };

      const reqRes = await axios.post('/api/customer/requirements', reqPayload, { headers });
      const createdReqId = reqRes.data?.requirement_id;
      const createdApptId = reqRes.data?.appointment_id;
      setSavedAppointmentId(createdApptId);

      // 2. Add or update Cart Item
      if (editCartItemId) {
        await axios.put(`/api/customer/cart/${editCartItemId}`, {
          requirement_id: createdReqId
        }, { headers });
        setHasAddedToCart(true);
      } else if (selectedProduct && !hasAddedToCart) {
        await axios.post('/api/customer/cart', {
          product_id: selectedProduct.id,
          quantity: 1,
          selected_for_trial: false,
          customer_mobile: customerUser?.mobile || null,
          requirement_id: createdReqId
        }, { headers });
        setHasAddedToCart(true);
      }

      // 3. Move to Success Screen
      setStep('success');
    } catch (err) {
      console.error('Save requirement error:', err);
      alert(err.response?.data?.detail || 'Failed to save eyewear requirement. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(5px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999,
      padding: '1rem',
      overflowY: 'auto'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '18px',
        width: '100%',
        maxWidth: '580px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(to right, #f8fafc, #ffffff)'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                background: '#dbeafe',
                color: '#1e3a8a',
                borderRadius: '6px',
                padding: '3px 8px',
                fontSize: '0.72rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <Glasses size={13} />
                EyeReach Cart Assistant
              </span>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                {step === 'q1_vision_test' && `${t.step} 1 ${t.of} 2`}
                {step === 'slot_selection' && `${t.step} 2 ${t.of} 2`}
                {step === 'q2_3months' && `${t.step} 2 ${t.of} 3`}
                {step === 'recommend_vision_test' && `${t.step} 3 ${t.of} 3`}
                {step === 'rx_and_purpose' && `${t.step} 3 ${t.of} 3`}
                {step === 'success' && '✓ Ready'}
              </span>
            </div>
            <h3 style={{ margin: '4px 0 0 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              {t.modalTitle}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Multilingual Selector */}
            <div style={{
              display: 'flex',
              background: '#f1f5f9',
              borderRadius: '8px',
              padding: '2px',
              fontSize: '0.72rem',
              fontWeight: 700
            }}>
              {['en', 'ta', 'hi'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => changeLang(lang)}
                  style={{
                    border: 'none',
                    background: appLang === lang ? '#ffffff' : 'transparent',
                    color: appLang === lang ? '#1e3a8a' : '#64748b',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    boxShadow: appLang === lang ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                    fontWeight: appLang === lang ? 800 : 600
                  }}
                >
                  {lang === 'en' ? 'EN' : lang === 'ta' ? 'தமிழ்' : 'हिंदी'}
                </button>
              ))}
            </div>

            <button
              onClick={handleCancel}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center'
              }}
              title={t.cancel}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Selected Frame Quick Preview (Always Visible) */}
        {selectedProduct && step !== 'success' && (
          <div style={{
            padding: '0.75rem 1.5rem',
            background: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '48px',
                height: '32px',
                borderRadius: '6px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden'
              }}>
                <img
                  src={selectedProduct.front_image || '/frames/kaggle/0_mt6960_0.png'}
                  alt={selectedProduct.name}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  onError={(e) => { e.target.src = '/frames/kaggle/0_mt6960_0.png'; }}
                />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>
                  {selectedProduct.brand ? `${selectedProduct.brand} ` : ''}{selectedProduct.name}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  {selectedProduct.shape} • {selectedProduct.color || 'Standard'}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#1e3a8a' }}>
                ₹{selectedProduct.price}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 700 }}>
                In Stock
              </div>
            </div>
          </div>
        )}

        {/* Modal Body Area */}
        <div style={{ padding: '1.5rem', maxHeight: '72vh', overflowY: 'auto' }}>

          {/* ================= STEP 1: VISION TEST NEED ================= */}
          {step === 'q1_vision_test' && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {t.q1_title}
                </h4>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                  {t.q1_sub}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                {/* Option 1: Yes, I need a vision test */}
                <button
                  type="button"
                  onClick={() => {
                    setNeedsVisionTest(true);
                    setStep('slot_selection');
                  }}
                  style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '2px solid #2563eb',
                    background: '#eff6ff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#dbeafe',
                    color: '#1e3a8a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Eye size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>{t.q1_opt_yes}</span>
                      <ArrowRight size={18} color="#2563eb" />
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                      {t.q1_opt_yes_desc}
                    </div>
                  </div>
                </button>

                {/* Option 2: No, I already have my prescription */}
                <button
                  type="button"
                  onClick={() => {
                    setNeedsVisionTest(false);
                    setStep('q2_3months');
                  }}
                  style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '2px solid #cbd5e1',
                    background: '#ffffff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#f1f5f9',
                    color: '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <FileText size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>{t.q1_opt_no}</span>
                      <ArrowRight size={18} color="#64748b" />
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                      {t.q1_opt_no_desc}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2-SLOT: VISION TEST SLOT SELECTION ================= */}
          {step === 'slot_selection' && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {t.slot_title}
                </h4>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                  {t.slot_sub}
                </p>
              </div>

              <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                {/* Date Input */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    <Calendar size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: '-2px' }} />
                    {t.date_label}
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.90rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Available Slot Selector */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    <Clock size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: '-2px' }} />
                    {t.slot_label} {loadingSlots && <span style={{ color: '#2563eb', fontSize: '0.72rem' }}>{t.loading_slots}</span>}
                  </label>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px' }}>
                    {availableSlots.map((s) => (
                      <button
                        key={s.slot_time}
                        type="button"
                        disabled={!s.is_available}
                        onClick={() => setAppointmentTime(s.slot_time)}
                        style={{
                          padding: '0.60rem 0.5rem',
                          borderRadius: '8px',
                          border: appointmentTime === s.slot_time && s.is_available
                            ? '2px solid #2563eb'
                            : '1px solid #cbd5e1',
                          background: !s.is_available
                            ? '#f1f5f9'
                            : (appointmentTime === s.slot_time ? '#dbeafe' : '#ffffff'),
                          color: !s.is_available
                            ? '#94a3b8'
                            : (appointmentTime === s.slot_time ? '#1e3a8a' : '#1e293b'),
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: s.is_available ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '2px'
                        }}
                      >
                        <span>{s.slot_time}</span>
                        {!s.is_available && (
                          <span style={{ fontSize: '0.65rem', color: '#ef4444', fontWeight: 600 }}>
                            {t.booked_label}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes Input */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.80rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    {t.slot_notes_label}
                  </label>
                  <input
                    type="text"
                    value={slotInstructions}
                    onChange={(e) => setSlotInstructions(e.target.value)}
                    placeholder="e.g. Near Apollo Hospital, call on arrival..."
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Bottom Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setStep(bookingFromOlderNotice ? 'recommend_vision_test' : 'q1_vision_test')}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <ArrowLeft size={16} />
                  {t.back}
                </button>

                <button
                  type="button"
                  disabled={saving || !appointmentTime}
                  onClick={() => executeSaveAndAddToCart({
                    isVisionTest: true,
                    date: appointmentDate,
                    time: appointmentTime,
                    purpose: 'Home Vision Test & Frame Fitting'
                  })}
                  style={{
                    padding: '0.65rem 1.5rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                    color: '#ffffff',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    cursor: (saving || !appointmentTime) ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(13, 148, 136, 0.2)'
                  }}
                >
                  {saving ? 'Saving...' : (editCartItemId ? t.saveAndClose : t.continueToCart)}
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2: 3-MONTH CHECK ================= */}
          {step === 'q2_3months' && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {t.q2_title}
                </h4>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                  {t.q2_sub}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px', marginBottom: '1.5rem' }}>
                {/* Option: Yes, within 3 months */}
                <button
                  type="button"
                  onClick={() => {
                    setIsRecent3Months(true);
                    setStep('rx_and_purpose');
                  }}
                  style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '2px solid #2563eb',
                    background: '#eff6ff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px'
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#dbeafe',
                    color: '#1e3a8a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <CheckCircle2 size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>{t.q2_opt_yes}</span>
                      <ArrowRight size={18} color="#2563eb" />
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                      {t.q2_opt_yes_desc}
                    </div>
                  </div>
                </button>

                {/* Option: No, more than 3 months */}
                <button
                  type="button"
                  onClick={() => {
                    setIsRecent3Months(false);
                    setStep('recommend_vision_test');
                  }}
                  style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '2px solid #cbd5e1',
                    background: '#ffffff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px'
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#fef3c7',
                    color: '#b45309',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Clock size={22} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>{t.q2_opt_no}</span>
                      <ArrowRight size={18} color="#64748b" />
                    </div>
                    <div style={{ fontSize: '0.80rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                      {t.q2_opt_no_desc}
                    </div>
                  </div>
                </button>
              </div>

              {/* Back Button */}
              <button
                type="button"
                onClick={() => setStep('q1_vision_test')}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <ArrowLeft size={16} />
                {t.back}
              </button>
            </div>
          )}

          {/* ================= STEP 3-RECOMMEND: >3 MONTHS NOTICE & BOOKING ================= */}
          {step === 'recommend_vision_test' && (
            <div>
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '14px',
                padding: '1.4rem',
                marginBottom: '1.5rem',
                textAlign: 'center'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#fef3c7',
                  color: '#b45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px auto'
                }}>
                  <AlertCircle size={26} />
                </div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', fontWeight: 800, color: '#92400e' }}>
                  {t.older_title}
                </h4>
                <p style={{ margin: '0 0 10px 0', fontSize: '0.90rem', color: '#78350f', lineHeight: 1.5, fontWeight: 600 }}>
                  {t.older_msg}
                </p>
                <p style={{ margin: 0, fontSize: '0.74rem', color: '#a16207', lineHeight: 1.4, background: '#ffffff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #fef08a' }}>
                  {t.older_notice}
                </p>
              </div>

              {/* Action Button: Book Home Vision Test */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setNeedsVisionTest(true);
                    setBookingFromOlderNotice(true);
                    setStep('slot_selection');
                  }}
                  style={{
                    width: '100%',
                    padding: '0.9rem 1.5rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                    color: '#ffffff',
                    fontSize: '0.95rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 6px -1px rgba(13, 148, 136, 0.25)'
                  }}
                >
                  <Calendar size={18} />
                  <span>{t.bookVisionTestBtn}</span>
                  <ArrowRight size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setStep('q2_3months')}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <ArrowLeft size={16} />
                  {t.back}
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 3-PURPOSE: RX UPLOAD & PURPOSE ================= */}
          {step === 'rx_and_purpose' && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {t.upload_title}
                </h4>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                  {t.upload_sub}
                </p>
              </div>

              {/* Prescription Upload Card */}
              <div style={{
                background: '#f8fafc',
                border: rxConfirmed ? '2px solid #10b981' : '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.25rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Upload size={16} color="#2563eb" />
                    <span>{t.upload_box_title}</span>
                  </div>
                  {rxConfirmed && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#047857', background: '#d1fae5', padding: '2px 8px', borderRadius: '999px' }}>
                      {t.rxConfirmedBadge}
                    </span>
                  )}
                </div>

                {/* Upload Input */}
                <div style={{
                  border: '2px dashed #cbd5e1',
                  borderRadius: '10px',
                  padding: '1rem',
                  textAlign: 'center',
                  background: '#ffffff',
                  marginBottom: '10px'
                }}>
                  <input
                    type="file"
                    id="rx-upload-input"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="rx-upload-input" style={{ cursor: 'pointer', display: 'block' }}>
                    <div style={{ color: '#2563eb', marginBottom: '4px' }}>
                      <Upload size={24} style={{ margin: '0 auto' }} />
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                      {uploading ? t.ocr_extracting : (uploadedFileName || t.upload_box_sub)}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      Supports JPG, PNG, PDF up to 10 MB
                    </div>
                  </label>
                </div>

                {/* Editable Parameters / Confirmation */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>Prescription Values (OD / OS):</span>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(!showManualForm)}
                      style={{ fontSize: '0.70rem', color: '#2563eb', background: 'none', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {showManualForm ? 'Hide Details' : 'Edit Values ✎'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))', gap: '6px', fontSize: '0.75rem', textAlign: 'center' }}>
                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px' }}>
                      <span style={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>OD SPH</span>
                      <strong style={{ color: '#0f172a' }}>{manualRx.od_sph || 'N/A'}</strong>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px' }}>
                      <span style={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>OD CYL</span>
                      <strong style={{ color: '#0f172a' }}>{manualRx.od_cyl || 'N/A'}</strong>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px' }}>
                      <span style={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>OS SPH</span>
                      <strong style={{ color: '#0f172a' }}>{manualRx.os_sph || 'N/A'}</strong>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px' }}>
                      <span style={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>OS CYL</span>
                      <strong style={{ color: '#0f172a' }}>{manualRx.os_cyl || 'N/A'}</strong>
                    </div>
                  </div>

                  {showManualForm && (
                    <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div>
                        <label style={{ fontSize: '0.70rem', color: '#475569' }}>Right Eye (OD) SPH:</label>
                        <input
                          type="text"
                          value={manualRx.od_sph}
                          onChange={(e) => setManualRx({ ...manualRx, od_sph: e.target.value })}
                          style={{ width: '100%', padding: '4px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.70rem', color: '#475569' }}>Left Eye (OS) SPH:</label>
                        <input
                          type="text"
                          value={manualRx.os_sph}
                          onChange={(e) => setManualRx({ ...manualRx, os_sph: e.target.value })}
                          style={{ width: '100%', padding: '4px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>
                  )}

                  {!rxConfirmed && (
                    <button
                      type="button"
                      onClick={() => setRxConfirmed(true)}
                      style={{
                        marginTop: '8px',
                        width: '100%',
                        padding: '6px',
                        background: '#1e3a8a',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {t.confirmRxBtn}
                    </button>
                  )}
                </div>
              </div>

              {/* Question: Why do you need these glasses? */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ marginBottom: '10px' }}>
                  <h5 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
                    {t.purpose_title}
                  </h5>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                    {t.purpose_sub}
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '10px' }}>
                  {[
                    { key: 'computer', label: t.purposes.computer, icon: <Monitor size={15} /> },
                    { key: 'reading', label: t.purposes.reading, icon: <BookOpen size={15} /> },
                    { key: 'driving', label: t.purposes.driving, icon: <Compass size={15} /> },
                    { key: 'outdoor', label: t.purposes.outdoor, icon: <Sun size={15} /> },
                    { key: 'sports', label: t.purposes.sports, icon: <Activity size={15} /> },
                    { key: 'everyday', label: t.purposes.everyday, icon: <Glasses size={15} /> },
                    { key: 'fashion', label: t.purposes.fashion, icon: <Sparkles size={15} /> },
                    { key: 'other', label: t.purposes.other, icon: <Edit3 size={15} /> }
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setSelectedPurpose(p.key === 'other' ? 'Other' : p.label)}
                      style={{
                        padding: '0.65rem 0.75rem',
                        borderRadius: '8px',
                        border: (selectedPurpose === p.label || (p.key === 'other' && selectedPurpose === 'Other'))
                          ? '2px solid #2563eb'
                          : '1px solid #cbd5e1',
                        background: (selectedPurpose === p.label || (p.key === 'other' && selectedPurpose === 'Other'))
                          ? '#eff6ff'
                          : '#ffffff',
                        color: (selectedPurpose === p.label || (p.key === 'other' && selectedPurpose === 'Other'))
                          ? '#1e3a8a'
                          : '#1e293b',
                        fontWeight: 700,
                        fontSize: '0.80rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        textAlign: 'left'
                      }}
                    >
                      {p.icon}
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>

                {/* If Other selected, show short text response */}
                {selectedPurpose === 'Other' && (
                  <div style={{ marginBottom: '10px' }}>
                    <input
                      type="text"
                      value={otherPurposeText}
                      onChange={(e) => setOtherPurposeText(e.target.value)}
                      placeholder={t.other_placeholder}
                      style={{
                        width: '100%',
                        padding: '0.60rem 0.80rem',
                        borderRadius: '8px',
                        border: '1px solid #2563eb',
                        fontSize: '0.82rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                )}

                {/* Customer Notes */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    {t.notes_label}
                  </label>
                  <input
                    type="text"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="e.g. Anti-reflective coating preferred, lightweight lenses..."
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.80rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Bottom Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setStep('q2_3months')}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <ArrowLeft size={16} />
                  {t.back}
                </button>

                <button
                  type="button"
                  disabled={saving || (selectedPurpose === 'Other' && !otherPurposeText.trim())}
                  onClick={() => executeSaveAndAddToCart({
                    isVisionTest: false,
                    purpose: selectedPurpose
                  })}
                  style={{
                    padding: '0.65rem 1.5rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                    color: '#ffffff',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(13, 148, 136, 0.2)'
                  }}
                >
                  {saving ? 'Adding to Cart...' : (editCartItemId ? t.saveAndClose : t.confirmAndAdd)}
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP SUCCESS: ADDED TO CART ================= */}
          {step === 'success' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
                boxShadow: '0 10px 15px -3px rgba(22, 163, 74, 0.2)'
              }}>
                <CheckCircle2 size={36} />
              </div>

              <h4 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                {t.success_title}
              </h4>
              <p style={{ margin: '0 0 20px 0', fontSize: '0.86rem', color: '#64748b' }}>
                {t.success_sub}
              </p>

              {/* Product Confirmation Card */}
              {selectedProduct && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                  textAlign: 'left'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '60px',
                      height: '42px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden'
                    }}>
                      <img
                        src={selectedProduct.front_image || '/frames/kaggle/0_mt6960_0.png'}
                        alt={selectedProduct.name}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.90rem', color: '#0f172a' }}>
                        {selectedProduct.brand ? `${selectedProduct.brand} ` : ''}{selectedProduct.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        {selectedProduct.color || 'Standard'} • {selectedProduct.shape}
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                        {needsVisionTest ? (
                          <span style={{ fontSize: '0.68rem', background: '#e0f2fe', color: '#0369a1', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                            🗓️ Vision Test: {appointmentDate} {appointmentTime}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.68rem', background: '#dcfce7', color: '#15803d', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                            ✓ Confirmed Rx • {selectedPurpose === 'Other' ? otherPurposeText : selectedPurpose}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a' }}>
                    ₹{selectedProduct.price}
                  </div>
                </div>
              )}

              {/* Two Clear Choices: Continue Shopping OR View Cart */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    onConfirmed && onConfirmed({ targetProduct: selectedProduct, alreadyAddedToCart: true, goToCart: false });
                    onClose();
                  }}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#334155',
                    fontSize: '0.90rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.continue_shopping}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onConfirmed && onConfirmed({ targetProduct: selectedProduct, alreadyAddedToCart: true, goToCart: true });
                    onClose();
                  }}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0f2a56 0%, #1e3a8a 100%)',
                    color: '#ffffff',
                    fontSize: '0.90rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(13, 148, 136, 0.25)'
                  }}
                >
                  {t.view_cart_btn}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
