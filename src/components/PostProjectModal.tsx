import React, { useState, useRef, useEffect } from 'react';
import { ProjectItem, AppUser } from '../types';
import { auth, sanitizeFirestorePayload } from '../firebase';
import { processAndUploadImage, getImgbbApiKey, setImgbbApiKey } from '../utils/imageUpload';
import { checkIsAdmin } from '../utils/adminAuth';
import {
  X,
  Upload,
  Cpu,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  CheckSquare,
  Square,
  Key,
  Settings,
  Sparkles,
  MessageSquare,
  Mail,
  GraduationCap,
} from 'lucide-react';

export const PAKISTANI_UNIVERSITIES = [
  'UET Lahore',
  'FAST NUCES',
  'NUST',
  'COMSATS',
  'LUMS',
  'PU (Punjab University)',
  'GIKI',
  'NED University',
  'ITU Lahore',
  'Bahria University',
  'Air University',
  'Mehran UET (MUET)',
  'PIEAS',
  'Other University',
];

interface PostProjectModalProps {
  user: AppUser | null;
  initialProject?: ProjectItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (projectData: Omit<ProjectItem, 'id' | 'createdAt'>, existingId?: string) => Promise<void>;
  onPromptLogin: () => void;
}

export const COMMON_DLD_COMPONENTS: { category: string; items: string[] }[] = [
  {
    category: 'Basic Logic Gates',
    items: [
      'AND Gate (74LS08)',
      'OR Gate (74LS32)',
      'NOT / Hex Inverter (74LS04)',
      'NAND Gate (74LS00)',
      'NOR Gate (74LS02)',
      'XOR Gate (74LS86)',
      'XNOR Gate (74LS266)',
    ],
  },
  {
    category: 'Flip-Flops & Registers',
    items: [
      'Dual D Flip-Flop (74LS74)',
      'Dual JK Flip-Flop (74LS76)',
      'Quad D Flip-Flop (74LS175)',
      '8-Bit D-Latch (74LS373)',
      '8-Bit Shift Register (74LS164/194)',
      'SR Latch (74LS279)',
    ],
  },
  {
    category: 'Counters & Arithmetic',
    items: [
      'Decade Counter (74LS90)',
      '4-Bit Binary Counter (74LS93/161)',
      'Up/Down Counter (74LS193)',
      '4-Bit ALU (74LS181)',
      '4-Bit Binary Adder (74LS83/283)',
      '4-Bit Magnitude Comparator (74LS85)',
    ],
  },
  {
    category: 'Decoders, Encoders & MUX',
    items: [
      'BCD to 7-Segment Decoder (74LS47)',
      '3-to-8 Line Decoder (74LS138)',
      'Dual 2-to-4 Decoder (74LS139)',
      '8-to-3 Priority Encoder (74LS148)',
      '8:1 Multiplexer (74LS151)',
      'Dual 4:1 Multiplexer (74LS153)',
    ],
  },
  {
    category: 'Displays, Timers & Clocking',
    items: [
      'NE555 Timer IC',
      'Common Anode 7-Segment',
      'Common Cathode 7-Segment',
      '4-Digit 7-Segment Display',
      '10-Segment LED Bar Graph',
      'Red/Yellow/Green 5mm LEDs',
      '16x2 LCD Display (HD44780)',
    ],
  },
  {
    category: 'Switches, Boards & Power',
    items: [
      '8-Pin DIP Switch',
      '4-Pin DIP Switch',
      '4x4 Matrix Keypad',
      'Tactile Push Buttons',
      '5V DC Relay Module',
      'Solderless Breadboard (830-Pt)',
      'Jumper Wires (Male-to-Male)',
      '7805 Voltage Regulator (5V)',
      '9V Battery Clip Connector',
      'Piezo Buzzer (5V)',
    ],
  },
];

export const PostProjectModal: React.FC<PostProjectModalProps> = ({
  user,
  initialProject,
  isOpen,
  onClose,
  onSubmit,
  onPromptLogin,
}) => {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [description, setDescription] = useState('');
  const [componentInput, setComponentInput] = useState('');
  const [components, setComponents] = useState<string[]>([]);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [university, setUniversity] = useState('UET Lahore');
  
  // Images
  const [images, setImages] = useState<string[]>([]);
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // ImgBB custom key configuration
  const [showImgbbSettings, setShowImgbbSettings] = useState(false);
  const [customImgbbKey, setCustomImgbbKey] = useState(getImgbbApiKey());
  const [uploadStatusText, setUploadStatusText] = useState('');

  // Selected component category tab for quick adding
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialProject) {
      setTitle(initialProject.title);
      setPrice(initialProject.price);
      setIsNegotiable(initialProject.isNegotiable ?? true);
      setDescription(initialProject.description);
      setComponents(initialProject.components || []);
      setWhatsappNumber(initialProject.whatsappNumber || (initialProject.sellerContact && !initialProject.sellerContact.includes('@') ? initialProject.sellerContact : ''));
      setSellerEmail(initialProject.sellerEmail || '');
      setUniversity(initialProject.university || 'UET Lahore');
      setImages(initialProject.images || []);
      setImagePreviews(initialProject.images || []);
      setNewImageFiles([]);
    } else {
      // Reset form
      setTitle('');
      setPrice('');
      setIsNegotiable(true);
      setDescription('');
      setComponents([]);
      setWhatsappNumber('');
      setSellerEmail('');
      setUniversity('UET Lahore');
      setImages([]);
      setImagePreviews([]);
      setNewImageFiles([]);
    }
    setErrorMsg('');
  }, [initialProject, isOpen, user]);

  if (!isOpen) return null;

  const handleAddComponent = (comp: string) => {
    const trimmed = comp.trim();
    if (trimmed && !components.includes(trimmed)) {
      setComponents([...components, trimmed]);
      setComponentInput('');
    }
  };

  const handleRemoveComponent = (index: number) => {
    setComponents(components.filter((_, i) => i !== index));
  };

  const handleKeyDownComponent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddComponent(componentInput);
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);
    addFiles(selectedFiles);
  };

  const addFiles = (selectedFiles: File[]) => {
    const totalCurrent = imagePreviews.length;
    const maxAllowed = 8;
    const remainingSlots = maxAllowed - totalCurrent;

    if (remainingSlots <= 0) {
      setErrorMsg(`You can upload a maximum of ${maxAllowed} images.`);
      return;
    }

    const filesToAdd = selectedFiles.slice(0, remainingSlots);
    const newPreviews = filesToAdd.map((file) => URL.createObjectURL(file));

    setNewImageFiles((prev) => [...prev, ...filesToAdd]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
    setErrorMsg('');
  };

  const handleRemoveImage = (index: number) => {
    if (index < images.length) {
      setImages(images.filter((_, i) => i !== index));
    } else {
      const fileIndex = index - images.length;
      setNewImageFiles(newImageFiles.filter((_, i) => i !== fileIndex));
    }
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleSaveImgbbKey = () => {
    setImgbbApiKey(customImgbbKey);
    setShowImgbbSettings(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const isAdmin = checkIsAdmin(user);

    if (!user && !isAdmin) {
      setErrorMsg('You must sign in with Google or authenticate as Administrator to edit listings.');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Please enter a project title.');
      return;
    }

    if (price === '' || isNaN(Number(price)) || Number(price) < 0) {
      setErrorMsg('Please enter a valid non-negative price in PKR.');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('Please describe what your DLD project does.');
      return;
    }

    if (components.length === 0) {
      setErrorMsg('Please specify at least one component or IC used.');
      return;
    }

    if (imagePreviews.length === 0) {
      setErrorMsg('Please upload at least 1 image of your circuit or project.');
      return;
    }

    if (!whatsappNumber.trim()) {
      setErrorMsg('WhatsApp Number is mandatory. Please provide a valid WhatsApp number so buyers can reach you.');
      return;
    }

    try {
      setIsSubmitting(true);

      // Upload newly added files with ImgBB API
      const uploadedUrls: string[] = [...images];
      const uploaderId = user?.uid || initialProject?.sellerId || 'admin';
      for (let i = 0; i < newImageFiles.length; i++) {
        const file = newImageFiles[i];
        setUploadStatusText(`Uploading image ${i + 1} of ${newImageFiles.length} to ImgBB...`);
        const url = await processAndUploadImage(file, uploaderId, (status) => setUploadStatusText(status));
        uploadedUrls.push(url);
      }

      setUploadStatusText('Saving project listing to database...');

      const currentUser = auth.currentUser;
      const effectiveSellerId = initialProject?.sellerId || currentUser?.uid || user?.uid || '';
      const effectiveSellerName = initialProject?.sellerName || currentUser?.displayName || user?.name || 'Anonymous Student';
      const effectiveSellerPhoto = initialProject?.sellerPhotoURL || currentUser?.photoURL || user?.photoURL || '';
      const effectiveSellerEmail = (sellerEmail && sellerEmail.trim()) ? sellerEmail.trim() : '';
      const effectiveWhatsapp = (whatsappNumber && whatsappNumber.trim()) || '';
      const imageURLsArray = uploadedUrls.length > 0 ? uploadedUrls : (initialProject?.images || []);

      const sanitizedPayload = sanitizeFirestorePayload({
        sellerId: effectiveSellerId,
        sellerName: effectiveSellerName,
        sellerPhotoURL: effectiveSellerPhoto,
        sellerEmail: effectiveSellerEmail,
        sellerWhatsapp: effectiveWhatsapp,
        whatsappNumber: effectiveWhatsapp,
        sellerContact: effectiveWhatsapp,
        university: university.trim() || 'UET Lahore',
        title: title.trim(),
        description: description.trim(),
        price: Number(price) || 0,
        isNegotiable: Boolean(isNegotiable),
        components: Array.isArray(components) ? components : [],
        images: imageURLsArray,
        imageURLs: imageURLsArray,
        status: (initialProject ? initialProject.status : 'active') as 'active' | 'sold',
      });

      await onSubmit(sanitizedPayload as any, initialProject?.id);

      onClose();
    } catch (err: any) {
      console.error('Error submitting project:', err);
      setErrorMsg(err.message || 'Failed to save project. Please try again.');
    } finally {
      setIsSubmitting(false);
      setUploadStatusText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
      <div
        className="rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--app-card-bg)',
          borderColor: 'var(--app-card-border)',
          color: 'var(--app-text-primary)',
        }}
      >
        {/* Modal Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--app-card-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--app-text-primary)' }}>
              {initialProject ? 'Edit DLD Project Listing' : 'Post a DLD Project'}
            </h2>
          </div>
          <button
            id="btn-close-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        {!user ? (
          <div className="p-8 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Cpu className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              Sign In to Post Projects
            </h3>
            <p className="text-sm text-slate-600 max-w-sm mb-6">
              Sign in with your Google account to post, edit, and manage your Digital Logic Design hardware projects.
            </p>
            <button
              id="modal-login-btn"
              onClick={onPromptLogin}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl shadow-sm transition-colors"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Project Title *
              </label>
              <input
                id="input-project-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 4-Bit ALU with 74LS181 or Digital Clock with 7490 ICs"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            {/* University Name Dropdown (Mandatory) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-blue-600" />
                  University Name (Mandatory) *
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  Public seller identity
                </span>
              </label>
              <div className="relative">
                <select
                  id="select-university-name"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 appearance-none font-medium cursor-pointer"
                >
                  {PAKISTANI_UNIVERSITIES.map((uni) => (
                    <option key={uni} value={uni}>
                      {uni}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                For student privacy, your public seller identity will appear exclusively as "Student at {university}". Personal Google names and emails are never shared publicly.
              </p>
            </div>

            {/* Price in PKR Rupees & Negotiable Tickbox */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Price in PKR (Rupees) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-500 text-xs font-bold font-mono">
                      Rs.
                    </span>
                    <input
                      id="input-project-price"
                      type="number"
                      min="0"
                      step="50"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="2500"
                      className="w-full pl-11 pr-14 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 text-xs font-semibold">
                      PKR
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Enter amount in Pakistani Rupees (e.g. 2500)
                  </p>
                </div>

                {/* Separated Contact Fields */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      WhatsApp Number (Mandatory) *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <input
                        id="input-whatsapp-number"
                        type="text"
                        required
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="e.g. 0300 1234567 or +92 300 1234567"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Mandatory: Buyers will initiate direct campus chat via this WhatsApp number.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address (Optional)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        id="input-seller-email"
                        type="email"
                        value={sellerEmail}
                        onChange={(e) => setSellerEmail(e.target.value)}
                        placeholder="e.g. student@university.edu (optional)"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Optional: Alternative email for university inquiries.
                    </p>
                  </div>
                </div>
              </div>

              {/* Negotiable Tickbox / Checkbox */}
              <div className="pt-2 border-t border-slate-200/80">
                <label
                  htmlFor="checkbox-is-negotiable"
                  className="flex items-center gap-3 cursor-pointer select-none group"
                >
                  <input
                    type="checkbox"
                    id="checkbox-is-negotiable"
                    checked={isNegotiable}
                    onChange={(e) => setIsNegotiable(e.target.checked)}
                    className="hidden"
                  />
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                      isNegotiable
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 bg-white text-transparent group-hover:border-blue-400'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                      Price is Negotiable (Tickbox)
                    </span>
                    <p className="text-[11px] text-slate-500">
                      {isNegotiable
                        ? 'Checked: Buyers know you are open to reasonable offers.'
                        : 'Unchecked: Price is fixed (non-negotiable).'}
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Description (What the project does) *
              </label>
              <textarea
                id="textarea-project-description"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the circuit functionality, inputs/outputs, truth table or state machine logic, testing status, and what is included (breadboard, power supply, jumper wires, etc.)."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            {/* Components Used - Extensive DLD Catalog */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Components & ICs Used *
                </label>
                <span className="text-xs text-blue-600 font-medium">
                  {components.length} components selected
                </span>
              </div>

              {/* Custom input */}
              <div className="flex gap-2 mb-2">
                <input
                  id="input-component-tag"
                  type="text"
                  value={componentInput}
                  onChange={(e) => setComponentInput(e.target.value)}
                  onKeyDown={handleKeyDownComponent}
                  placeholder="Type custom component (e.g. 74LS86, LM7805) and press Enter"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <button
                  type="button"
                  id="btn-add-component-tag"
                  onClick={() => handleAddComponent(componentInput)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Selected components chips */}
              <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2.5 bg-slate-50 rounded-xl border border-slate-200 mb-3">
                {components.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">
                    No components added yet. Click from categories below or type above.
                  </span>
                ) : (
                  components.map((comp, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-900 text-xs font-mono font-medium px-2.5 py-1 rounded-md"
                    >
                      <span>{comp}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveComponent(idx)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>

              {/* Extensive DLD Category Catalog */}
              <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200">
                <div className="flex items-center gap-2 mb-2 overflow-x-auto pb-1 text-xs">
                  {COMMON_DLD_COMPONENTS.map((cat, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveCategoryIndex(idx)}
                      className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                        activeCategoryIndex === idx
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {cat.category}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COMMON_DLD_COMPONENTS[activeCategoryIndex].items.map((chip, idx) => {
                    const isAlreadyAdded = components.includes(chip);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddComponent(chip)}
                        disabled={isAlreadyAdded}
                        className={`text-[11px] px-2.5 py-1 rounded-md transition-colors ${
                          isAlreadyAdded
                            ? 'bg-blue-100 text-blue-700 opacity-60 cursor-default'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-400 hover:text-blue-600'
                        }`}
                      >
                        {isAlreadyAdded ? '✓ ' : '+ '}
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ImgBB Image Upload */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Circuit Images (ImgBB API Upload) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowImgbbSettings(!showImgbbSettings)}
                    className="text-[11px] text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 font-medium"
                  >
                    <Settings className="w-3 h-3" />
                    <span>ImgBB API Key</span>
                  </button>
                </div>
                <span className="text-xs text-slate-500">
                  {imagePreviews.length} of 8 photos (1st photo is main thumbnail)
                </span>
              </div>

              {/* ImgBB API Key Setting (Collapsible) */}
              {showImgbbSettings && (
                <div className="p-3 mb-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-900 flex items-center gap-1">
                      <Key className="w-3.5 h-3.5" />
                      ImgBB API Key (Default: 0ed362f7b26c6543842d623509ae8c64)
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customImgbbKey}
                      onChange={(e) => setCustomImgbbKey(e.target.value)}
                      placeholder="Paste your free key from https://api.imgbb.com"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleSaveImgbbKey}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700"
                    >
                      Save Key
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    ImgBB uploads photos directly to ImgBB cloud. The preconfigured master key is bound and ready to use.
                  </p>
                </div>
              )}

              {/* Image Previews */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 mb-3">
                {imagePreviews.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 group bg-slate-100"
                  >
                    <img src={url} alt={`Circuit photo ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1.5 right-1.5 bg-red-600 text-white p-1 rounded-md opacity-90 hover:opacity-100 shadow-sm transition-opacity"
                      title="Remove photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div
                      className={`absolute bottom-1.5 left-1.5 text-white text-[10px] px-1.5 py-0.5 rounded font-medium backdrop-blur-xs ${
                        idx === 0 ? 'bg-blue-600/90' : 'bg-black/60'
                      }`}
                    >
                      {idx === 0 ? '★ Thumbnail' : `Photo ${idx + 1}`}
                    </div>
                  </div>
                ))}

                {imagePreviews.length < 8 && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-video rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/50 flex flex-col items-center justify-center cursor-pointer transition-colors p-2 text-center"
                  >
                    <Upload className="w-5 h-5 text-blue-600 mb-1" />
                    <span className="text-xs font-medium text-slate-700">Add Photos</span>
                    <span className="text-[10px] text-slate-400">Via ImgBB</span>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                id="input-file-circuit-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageFileChange}
                className="hidden"
              />
            </div>

            {/* Submission Status if uploading */}
            {uploadStatusText && (
              <div className="flex items-center gap-2 p-2.5 bg-blue-50 text-blue-800 text-xs rounded-lg border border-blue-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>{uploadStatusText}</span>
              </div>
            )}

            {/* Modal Actions */}
            <div
              className="sticky bottom-0 pt-4 pb-2 border-t flex items-center justify-end gap-3 -mx-6 px-6 z-10"
              style={{
                backgroundColor: 'var(--app-card-bg)',
                borderColor: 'var(--app-card-border)',
              }}
            >
              <button
                type="button"
                id="btn-cancel-post"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-98"
                style={{
                  backgroundColor: 'var(--app-bg)',
                  borderColor: 'var(--app-card-border)',
                  color: 'var(--app-text-primary)',
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                id="btn-submit-post"
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isSubmitting
                    ? 'Saving Project...'
                    : initialProject
                    ? 'Save Changes'
                    : 'Publish Listing (PKR)'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
