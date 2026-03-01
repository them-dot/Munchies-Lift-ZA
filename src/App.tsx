/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  MapPin, 
  Navigation, 
  ShoppingBag, 
  Clock, 
  User, 
  LogOut, 
  Search, 
  Plus, 
  Bike, 
  GraduationCap,
  MessageSquare,
  X,
  Send,
  Heart,
  Car,
  Truck,
  ClipboardList,
  CheckCircle2,
  PackageCheck,
  Store,
  Camera,
  Upload,
  AlertTriangle,
  Wallet,
  FileText,
  Info
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// Mock User for Demo
const MOCK_MERCHANT_ID = 1;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [userRole, setUserRole] = useState<'customer' | 'driver' | 'merchant' | null>(null);
  const [view, setView] = useState<'main' | 'orders' | 'tracking' | 'profile'>('main');
  const [merchantStatus, setMerchantStatus] = useState<any>(null);
  const [loadsheddingStage, setLoadsheddingStage] = useState(0);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [showAI, setShowAI] = useState(false);
  const [aiMessages, setAiMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isBicycleMode, setIsBicycleMode] = useState(false);
  const [commute, setCommute] = useState({
    work: "Hatfield, Pretoria",
    home: "Sunnyside, Pretoria"
  });

  // Registration & Info States
  const [showInfo, setShowInfo] = useState(false);
  const [showTC, setShowTC] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [merchantId, setMerchantId] = useState<number | null>(null);
  const [isMerchantVerified, setIsMerchantVerified] = useState(false);

  // Customer Registration State
  const [customerReg, setCustomerReg] = useState({
    fullName: '',
    phone: '',
    address: '',
    email: 'customer@test.com'
  });

  // Driver Registration State
  const [driverReg, setDriverReg] = useState({
    fullName: '',
    phone: '',
    vehicleType: 'car' as 'car' | 'motorbike' | 'bicycle',
    vehiclePlate: '',
    bankingDetails: '',
    acceptedTC: false,
    email: 'driver@test.com'
  });

  // Merchant Registration State
  const [merchantReg, setMerchantReg] = useState({
    name: '',
    suburb: 'Hatfield',
    email: 'merchant@test.com',
    logo: null as File | null
  });

  // Menu Management State
  const [newMenuItem, setNewMenuItem] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Mains',
    image: null as File | null
  });
  const [isParsingMenu, setIsParsingMenu] = useState(false);

  // Merchant Orders State
  const [merchantOrders, setMerchantOrders] = useState<any[]>([]);

  const fetchMerchantOrders = async () => {
    try {
      const res = await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/orders`);
      const data = await res.json();
      setMerchantOrders(data);
    } catch (err) {
      console.error("Failed to fetch merchant orders", err);
    }
  };

  useEffect(() => {
    if (userRole) {
      fetchMerchantStatus();
      fetchMerchants();
      if (userRole === 'merchant') {
        fetchMerchantOrders();
      }
    }
  }, [userRole]);

  const fetchMerchants = async () => {
    try {
      const res = await fetch('/api/merchants');
      const data = await res.json();
      setMerchants(data);
    } catch (err) {
      console.error("Failed to fetch merchants", err);
    }
  };

  const fetchMerchantStatus = async () => {
    try {
      const res = await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/status`);
      const data = await res.json();
      setMerchantStatus(data);
      setLoadsheddingStage(data.loadshedding_stage);
    } catch (err) {
      console.error("Failed to fetch merchant status", err);
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/customers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customerReg.email,
          full_name: customerReg.fullName,
          phone: customerReg.phone,
          address: customerReg.address
        })
      });
      if (res.ok) setIsRegistered(true);
    } catch (err) {
      console.error("Registration failed", err);
    }
  };

  const handleDriverRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverReg.acceptedTC) {
      alert("Please accept the Terms and Conditions first.");
      return;
    }
    try {
      const res = await fetch('/api/drivers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: driverReg.email,
          full_name: driverReg.fullName,
          phone: driverReg.phone,
          vehicle_type: driverReg.vehicleType,
          vehicle_plate: driverReg.vehiclePlate,
          banking_details: driverReg.bankingDetails,
          accepted_tc: driverReg.acceptedTC
        })
      });
      if (res.ok) setIsRegistered(true);
    } catch (err) {
      console.error("Registration failed", err);
    }
  };

  const handleMerchantRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', merchantReg.name);
    formData.append('suburb', merchantReg.suburb);
    formData.append('email', merchantReg.email);
    if (merchantReg.logo) formData.append('logo', merchantReg.logo);

    try {
      const res = await fetch('/api/merchants/register', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setMerchantId(data.id);
        setIsRegistered(true);
        // Merchants need verification for live dashboard
        setIsMerchantVerified(false); 
        fetchMerchants();
      }
    } catch (err) {
      console.error("Registration failed", err);
    }
  };

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', newMenuItem.name);
    formData.append('description', newMenuItem.description);
    formData.append('price', newMenuItem.price);
    formData.append('category', newMenuItem.category);
    if (newMenuItem.image) formData.append('image', newMenuItem.image);

    try {
      const res = await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/menu`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setNewMenuItem({ name: '', description: '', price: '', category: 'Mains', image: null });
        fetchMerchants(); // Refresh
      }
    } catch (err) {
      console.error("Failed to add menu item", err);
    }
  };

  const handleMenuParse = async (file: File) => {
    setIsParsingMenu(true);
    const formData = new FormData();
    formData.append('menu_photo', file);

    try {
      const res = await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/menu/parse`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        fetchMerchants();
        alert("Menu parsed and items added successfully!");
      }
    } catch (err) {
      console.error("Menu parsing failed", err);
    } finally {
      setIsParsingMenu(false);
    }
  };

  const toggleStock = async (itemId: number, currentStatus: boolean) => {
    try {
      await fetch(`/api/menu-items/${itemId}/toggle-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_out_of_stock: !currentStatus })
      });
      fetchMerchants();
    } catch (err) {
      console.error("Failed to toggle stock", err);
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchMerchantOrders();
  };

  const toggleMerchantOnline = async () => {
    const newStatus = !merchantStatus.is_online;
    await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_online: newStatus })
    });
    fetchMerchantStatus();
  };

  const updateLoadshedding = async (stage: number) => {
    await fetch(`/api/merchants/${merchantId || MOCK_MERCHANT_ID}/loadshedding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage })
    });
    setLoadsheddingStage(stage);
    fetchMerchantStatus();
  };

  const toggleFavorite = (id: number) => {
    setFavorites(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userMsg = { role: 'user' as const, text: aiInput };
    setAiMessages(prev => [...prev, userMsg]);
    setAiInput('');
    setIsAiLoading(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: aiInput,
        config: {
          systemInstruction: "You are MUNCHIESASSIST, the official AI assistant for Munchies Lift ZA. Help users with food delivery, commute earnings, loadshedding status, and registration. Explain that drivers earn 15% per order, merchants get 80%, and the platform takes 5%. Mention that merchants pay a 20% commission. Be professional, helpful, and use South African English/slang where appropriate (e.g., 'lekker', 'sharp', 'howzit')."
        }
      });
      const modelMsg = { role: 'model' as const, text: response.text || "Sorry, I couldn't process that." };
      setAiMessages(prev => [...prev, modelMsg]);
    } catch (err) {
      console.error("AI Error:", err);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (!userRole) {
    return (
      <div className="min-h-screen bg-asphalt flex flex-col items-center justify-center p-6 space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-springbok" />
        <div className="absolute top-1 left-0 w-full h-1 bg-protea" />
        
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center z-10"
        >
          <h1 className="text-5xl font-black tracking-tighter italic text-white mb-2">
            MUNCHIES<span className="text-protea">LIFT</span><span className="text-springbok"> ZA</span>
          </h1>
          <p className="text-gray-400 font-medium italic">Giving your food a lift home.</p>
        </motion.div>

        <div className="w-full max-w-xs space-y-4 z-10">
          <button 
            onClick={() => setUserRole('customer')}
            className="group w-full py-4 bg-white text-asphalt rounded-2xl font-black text-lg shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-3"
          >
            <ShoppingBag size={24} className="group-hover:text-springbok transition-colors" />
            I GOT THE MUNCHIES
          </button>
          
          <div className="flex gap-4">
            <button 
              onClick={() => setUserRole('driver')}
              className="group flex-1 py-4 bg-springbok text-white rounded-2xl font-black text-sm shadow-xl hover:scale-105 transition-transform flex flex-col items-center gap-2 relative overflow-hidden"
            >
              <Navigation size={20} />
              DRIVER
              <div className="absolute top-0 right-0 p-1 bg-protea text-asphalt rounded-bl-lg">
                <GraduationCap size={12} />
              </div>
            </button>
            <button 
              onClick={() => setUserRole('merchant')}
              className="group flex-1 py-4 bg-protea text-asphalt rounded-2xl font-black text-sm shadow-xl hover:scale-105 transition-transform flex flex-col items-center gap-2"
            >
              <Store size={20} />
              MERCHANT
            </button>
          </div>

          <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Student Special</p>
            <p className="text-xs text-white font-medium">Have a bicycle? Earn extra between classes in Hatfield & Sunnyside!</p>
          </div>
        </div>

        <p className="text-gray-500 text-[10px] uppercase tracking-widest font-bold z-10">
          Serving Hatfield • Arcadia • Sunnyside
        </p>
      </div>
    );
  }

  // Info Page Modal
  const InfoModal = () => (
    <div className="fixed inset-0 z-[100] bg-asphalt/95 p-6 overflow-y-auto">
      <div className="max-w-md mx-auto space-y-6 text-white">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-black italic">DRIVER <span className="text-springbok">INFO</span></h2>
          <button onClick={() => setShowInfo(false)} className="p-2 bg-white/10 rounded-full"><X size={20} /></button>
        </div>
        
        <div className="space-y-4">
          <section className="p-4 bg-white/5 rounded-2xl border border-white/10">
            <h3 className="font-black text-springbok mb-2 flex items-center gap-2"><Wallet size={18} /> HOW YOU EARN</h3>
            <p className="text-sm text-gray-300">You earn 15% of every order you deliver. Payments are made weekly directly to your provided banking details.</p>
          </section>

          <section className="p-4 bg-white/5 rounded-2xl border border-white/10">
            <h3 className="font-black text-protea mb-2 flex items-center gap-2"><Info size={18} /> VEHICLE & LIABILITY</h3>
            <p className="text-sm text-gray-300">Munchies Lift ZA is not liable for any vehicle damages or accidents. We strongly recommend having comprehensive vehicle insurance, though it is optional for registration.</p>
          </section>

          <section className="p-4 bg-white/5 rounded-2xl border border-white/10">
            <h3 className="font-black text-white mb-2 flex items-center gap-2"><GraduationCap size={18} /> STUDENT DRIVERS</h3>
            <p className="text-sm text-gray-300">Students with bicycles are welcome! Earn extra cash during your commute between campus and home in Hatfield, Arcadia, and Sunnyside.</p>
          </section>
        </div>
      </div>
    </div>
  );

  // T&C Modal
  const TCModal = () => (
    <div className="fixed inset-0 z-[100] bg-asphalt/95 p-6 overflow-y-auto">
      <div className="max-w-md mx-auto space-y-6 text-white">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-black italic">TERMS & <span className="text-springbok">CONDITIONS</span></h2>
          <button onClick={() => setShowTC(false)} className="p-2 bg-white/10 rounded-full"><X size={20} /></button>
        </div>
        
        <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-sm text-gray-300 space-y-4">
          <p>1. You agree to deliver food promptly and safely.</p>
          <p>2. You confirm that you are legally allowed to work and operate your chosen vehicle.</p>
          <p>3. Munchies Lift ZA takes a 5% platform fee, 80% goes to the merchant, and 15% to you.</p>
          <p>4. You are an independent contractor, not an employee.</p>
          <p>5. Safety is priority. Avoid designated 'No-Go' zones during high-risk hours.</p>
        </div>
        
        <button 
          onClick={() => {
            setDriverReg({...driverReg, acceptedTC: true});
            setShowTC(false);
          }}
          className="w-full py-4 bg-springbok text-white rounded-2xl font-black"
        >
          I AGREE TO THE TERMS
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans bg-gray-50 pb-24">
      <header className="bg-gradient-to-r from-springbok via-asphalt to-springbok text-white p-6 sticky top-0 z-50 shadow-xl border-b-4 border-protea">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-protea rounded-lg flex items-center justify-center">
              <Navigation size={18} className="text-asphalt" />
            </div>
            <h1 className="text-xl font-black tracking-tighter italic">
              MUNCHIES<span className="text-protea">LIFT</span>
            </h1>
          </div>
          <button 
            onClick={() => {
              setUserRole(null);
              setIsRegistered(false);
            }}
            className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-6">
        <AnimatePresence mode="wait">
          {showInfo && <InfoModal />}
          {showTC && <TCModal />}

          {!isRegistered ? (
            <motion.div 
              key="registration"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card"
            >
              {userRole === 'customer' && (
                <form onSubmit={handleCustomerRegister} className="space-y-4">
                  <h2 className="text-2xl font-black italic mb-4">CUSTOMER <span className="text-springbok">SIGNUP</span></h2>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Full Name</label>
                    <input required type="text" value={customerReg.fullName} onChange={e => setCustomerReg({...customerReg, fullName: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" placeholder="e.g. Thandi Zulu" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Phone</label>
                    <input required type="tel" value={customerReg.phone} onChange={e => setCustomerReg({...customerReg, phone: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" placeholder="082 123 4567" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Delivery Address</label>
                    <textarea required value={customerReg.address} onChange={e => setCustomerReg({...customerReg, address: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" placeholder="123 Burnett St, Hatfield" />
                  </div>
                  <button type="submit" className="w-full py-4 bg-springbok text-white rounded-2xl font-black text-lg shadow-lg">JOIN MUNCHIES LIFT</button>
                </form>
              )}

              {userRole === 'driver' && (
                <form onSubmit={handleDriverRegister} className="space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-black italic">DRIVER <span className="text-springbok">SIGNUP</span></h2>
                    <button type="button" onClick={() => setShowInfo(true)} className="text-springbok flex items-center gap-1 text-xs font-bold"><Info size={14} /> HOW IT WORKS</button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black uppercase text-gray-400">Full Name</label>
                      <input required type="text" value={driverReg.fullName} onChange={e => setDriverReg({...driverReg, fullName: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-gray-400">Phone</label>
                      <input required type="tel" value={driverReg.phone} onChange={e => setDriverReg({...driverReg, phone: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Vehicle Type</label>
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      {['car', 'motorbike', 'bicycle'].map(v => (
                        <button key={v} type="button" onClick={() => setDriverReg({...driverReg, vehicleType: v as any})} className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 ${driverReg.vehicleType === v ? 'border-springbok bg-springbok/5 text-springbok' : 'border-gray-100 text-gray-400'}`}>
                          {v === 'car' ? <Car size={20} /> : v === 'motorbike' ? <Truck size={20} /> : <Bike size={20} />}
                          <span className="text-[10px] font-black uppercase">{v}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {driverReg.vehicleType !== 'bicycle' && (
                    <div>
                      <label className="text-[10px] font-black uppercase text-gray-400">License Plate</label>
                      <input required type="text" value={driverReg.vehiclePlate} onChange={e => setDriverReg({...driverReg, vehiclePlate: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" placeholder="GP 123 456" />
                    </div>
                  )}
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Banking Details (for weekly pay)</label>
                    <input required type="text" value={driverReg.bankingDetails} onChange={e => setDriverReg({...driverReg, bankingDetails: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" placeholder="Bank, Acc No, Branch" />
                  </div>
                  <div className="flex items-center gap-2 py-2">
                    <input type="checkbox" checked={driverReg.acceptedTC} onChange={e => setDriverReg({...driverReg, acceptedTC: e.target.checked})} className="w-5 h-5 accent-springbok" />
                    <button type="button" onClick={() => setShowTC(true)} className="text-xs font-bold text-gray-500 underline">I accept the Terms & Conditions</button>
                  </div>
                  <button type="submit" className="w-full py-4 bg-springbok text-white rounded-2xl font-black text-lg shadow-lg">START EARNING</button>
                </form>
              )}

              {userRole === 'merchant' && (
                <form onSubmit={handleMerchantRegister} className="space-y-4">
                  <h2 className="text-2xl font-black italic mb-4">MERCHANT <span className="text-protea">SIGNUP</span></h2>
                  <div className="p-4 bg-protea/10 rounded-2xl border border-protea/20 mb-4">
                    <p className="text-xs font-bold text-asphalt">Note: Munchies Lift ZA charges a 20% commission on all orders. You receive 80% of the order value.</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Restaurant Name</label>
                    <input required type="text" value={merchantReg.name} onChange={e => setMerchantReg({...merchantReg, name: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Suburb</label>
                    <select value={merchantReg.suburb} onChange={e => setMerchantReg({...merchantReg, suburb: e.target.value})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl">
                      <option>Hatfield</option>
                      <option>Arcadia</option>
                      <option>Sunnyside</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Restaurant Logo</label>
                    <input type="file" accept="image/*" onChange={e => setMerchantReg({...merchantReg, logo: e.target.files?.[0] || null})} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs" />
                  </div>
                  <button type="submit" className="w-full py-4 bg-protea text-asphalt rounded-2xl font-black text-lg shadow-lg">REGISTER RESTAURANT</button>
                </form>
              )}
            </motion.div>
          ) : (
            <>
              {userRole === 'customer' && (
                <motion.div key="customer" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                  {view === 'main' ? (
                    <>
                      <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input type="text" placeholder="Search local restaurants..." className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl shadow-sm border border-gray-100 focus:outline-none focus:ring-2 focus:ring-springbok" />
                      </div>

                      <div className="space-y-4">
                        <h2 className="font-black text-xl flex items-center gap-2">
                          <ShoppingBag className="text-springbok" size={20} />
                          Local Favorites
                        </h2>
                        {merchants.map(merchant => {
                          const isLoadshedding = merchant.loadshedding_stage >= merchant.auto_offline_stage;
                          return (
                            <div key={merchant.id} className={`card overflow-hidden !p-0 transition-opacity ${isLoadshedding ? 'opacity-50 grayscale' : ''}`}>
                              <div className="h-32 bg-gray-200 relative">
                                <img src={merchant.logo_url || `https://picsum.photos/seed/${merchant.name}/400/200`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                <button onClick={() => toggleFavorite(merchant.id)} className="absolute top-3 left-3 p-2 bg-white/90 backdrop-blur rounded-full shadow-lg">
                                  <Heart size={16} className={favorites.includes(merchant.id) ? "fill-red-500 text-red-500" : "text-gray-400"} />
                                </button>
                                {isLoadshedding && (
                                  <div className="absolute top-3 right-3 bg-red-500 text-white px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 animate-pulse">
                                    <AlertTriangle size={10} /> POSSIBLE DELAY
                                  </div>
                                )}
                              </div>
                              <div className="p-4">
                                <div className="flex justify-between items-start mb-2">
                                  <div>
                                    <h3 className="font-black text-lg">{merchant.name}</h3>
                                    <p className="text-xs text-gray-500 font-bold uppercase">{merchant.suburb}</p>
                                  </div>
                                  <span className="bg-springbok/10 text-springbok text-[10px] px-2 py-1 rounded-full font-black">R25 DELIVERY</span>
                                </div>
                                <div className="mt-4 space-y-2">
                                  {merchant.menu?.map((item: any) => (
                                    <div key={item.id} className={`flex justify-between items-center p-2 bg-gray-50 rounded-xl border border-gray-100 ${item.is_out_of_stock ? 'opacity-50' : ''}`}>
                                      <div className="flex-1">
                                        <p className="text-sm font-bold">{item.name} {item.is_out_of_stock && <span className="text-[8px] text-red-500 uppercase">(Out of Stock)</span>}</p>
                                        <p className="text-[10px] text-gray-500 line-clamp-1">{item.description}</p>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <p className="text-xs font-black">R{item.price.toFixed(2)}</p>
                                        <button disabled={item.is_out_of_stock || isLoadshedding} className="p-1 bg-springbok text-white rounded-lg disabled:bg-gray-300">
                                          <Plus size={16} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-gray-400 font-bold italic">Coming soon...</div>
                  )}
                </motion.div>
              )}

              {userRole === 'driver' && (
                <motion.div key="driver" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                  <section className="card bg-asphalt text-white border-t-4 border-protea">
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="font-bold text-xl flex items-center gap-2"><Wallet className="text-springbok" /> Earnings</h2>
                      <p className="text-2xl font-black text-springbok">R0.00</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div className="p-3 bg-white/5 rounded-xl">
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Deliveries</p>
                        <p className="text-lg font-black">0</p>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl">
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Rating</p>
                        <p className="text-lg font-black">5.0 ★</p>
                      </div>
                    </div>
                  </section>
                  
                  <section className="card">
                    <div className="flex items-center gap-2 mb-4">
                      <Navigation className="text-springbok" size={20} />
                      <h2 className="font-bold text-lg">Your Commute</h2>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="w-8 h-8 bg-springbok/10 rounded-full flex items-center justify-center">
                          <MapPin size={16} className="text-springbok" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-gray-400">Work Zone</p>
                          <p className="font-semibold text-sm">{commute.work}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="w-8 h-8 bg-protea/20 rounded-full flex items-center justify-center">
                          <MapPin size={16} className="text-asphalt" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-gray-400">Home Zone</p>
                          <p className="font-semibold text-sm">{commute.home}</p>
                        </div>
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {userRole === 'merchant' && (
                <motion.div key="merchant" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                  <section className="card bg-asphalt text-white border-t-4 border-protea">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="font-bold text-xl flex items-center gap-2"><Store className="text-protea" /> Restaurant Dashboard</h2>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Status</span>
                        <div className={`w-3 h-3 rounded-full ${merchantStatus?.is_online ? 'bg-springbok' : 'bg-red-500'}`} />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total Sales</p>
                        <p className="text-2xl font-black text-springbok">R0.00</p>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Commission (20%)</p>
                        <p className="text-lg font-black text-protea">R0.00</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Eskom-Ready Settings</h3>
                      <div className="grid grid-cols-4 gap-2">
                        {[0, 2, 4, 6].map(stage => (
                          <button key={stage} onClick={() => updateLoadshedding(stage)} className={`py-3 rounded-xl font-black text-lg transition-all border-2 ${loadsheddingStage === stage ? 'bg-protea border-protea text-asphalt' : 'bg-white/5 border-white/10 text-gray-400'}`}>
                            {stage}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-gray-500 italic">Auto-offline at Stage 4+</p>
                    </div>
                  </section>

                  <section className="card">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="font-black text-xl italic">MENU <span className="text-springbok">MANAGEMENT</span></h2>
                      <label className="cursor-pointer bg-springbok/10 text-springbok p-2 rounded-full hover:bg-springbok/20 transition-colors">
                        <Camera size={20} />
                        <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleMenuParse(e.target.files[0])} disabled={isParsingMenu} />
                      </label>
                    </div>

                    {isParsingMenu && (
                      <div className="p-4 bg-springbok/5 border border-springbok/20 rounded-2xl mb-6 flex items-center gap-3">
                        <div className="w-5 h-5 border-2 border-springbok border-t-transparent rounded-full animate-spin" />
                        <p className="text-xs font-bold text-springbok">MUNCHIESASSIST is parsing your menu photo...</p>
                      </div>
                    )}

                    <form onSubmit={handleAddMenuItem} className="space-y-4 mb-8 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <h3 className="text-xs font-black uppercase text-gray-400">Add New Item</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <input required type="text" placeholder="Item Name" value={newMenuItem.name} onChange={e => setNewMenuItem({...newMenuItem, name: e.target.value})} className="p-3 bg-white border border-gray-200 rounded-xl text-sm" />
                        <input required type="number" placeholder="Price (R)" value={newMenuItem.price} onChange={e => setNewMenuItem({...newMenuItem, price: e.target.value})} className="p-3 bg-white border border-gray-200 rounded-xl text-sm" />
                      </div>
                      <textarea placeholder="Description" value={newMenuItem.description} onChange={e => setNewMenuItem({...newMenuItem, description: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm" />
                      <div className="flex gap-4">
                        <select value={newMenuItem.category} onChange={e => setNewMenuItem({...newMenuItem, category: e.target.value})} className="flex-1 p-3 bg-white border border-gray-200 rounded-xl text-sm">
                          <option>Mains</option>
                          <option>Drinks</option>
                          <option>Sides</option>
                          <option>Desserts</option>
                        </select>
                        <label className="flex-1 cursor-pointer p-3 bg-white border border-gray-200 rounded-xl text-sm flex items-center justify-center gap-2 text-gray-400">
                          <Upload size={16} /> {newMenuItem.image ? 'Image Selected' : 'Add Photo'}
                          <input type="file" accept="image/*" className="hidden" onChange={e => setNewMenuItem({...newMenuItem, image: e.target.files?.[0] || null})} />
                        </label>
                      </div>
                      <button type="submit" className="w-full py-3 bg-asphalt text-white rounded-xl font-black text-sm">ADD TO MENU</button>
                    </form>

                    <div className="space-y-3">
                      <h3 className="text-xs font-black uppercase text-gray-400">Current Menu</h3>
                      {merchants.find(m => m.id === (merchantId || MOCK_MERCHANT_ID))?.menu?.map((item: any) => (
                        <div key={item.id} className="flex items-center gap-4 p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                            <img src={item.image_url || `https://picsum.photos/seed/${item.name}/100/100`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold">{item.name}</p>
                            <p className="text-[10px] text-gray-500">R{item.price.toFixed(2)} • {item.category}</p>
                          </div>
                          <button onClick={() => toggleStock(item.id, item.is_out_of_stock)} className={`px-3 py-1 rounded-full text-[10px] font-black transition-colors ${item.is_out_of_stock ? 'bg-red-100 text-red-600' : 'bg-springbok/10 text-springbok'}`}>
                            {item.is_out_of_stock ? 'OUT OF STOCK' : 'IN STOCK'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                </motion.div>
              )}
            </>
          )}
        </AnimatePresence>
      </main>

      <button 
        onClick={() => setShowAI(true)}
        className="fixed bottom-28 right-6 w-14 h-14 bg-asphalt text-protea rounded-full shadow-2xl flex items-center justify-center z-50 border-2 border-protea hover:scale-110 transition-transform"
      >
        <MessageSquare size={24} />
      </button>

      <AnimatePresence>
        {showAI && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-[60] bg-asphalt/90 backdrop-blur-sm p-4 flex flex-col"
          >
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-protea rounded-lg flex items-center justify-center">
                  <Zap size={18} className="text-asphalt" />
                </div>
                <h2 className="text-white font-black italic">MUNCHIES<span className="text-protea">ASSIST</span></h2>
              </div>
              <button onClick={() => setShowAI(false)} className="text-white/50 hover:text-white">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 p-2">
              <div className="bg-white/5 p-3 rounded-2xl text-xs text-gray-300 max-w-[80%]">
                Howzit! I'm your Munchies Lift assistant. Ask me about loadshedding, menus, or your commute earnings.
              </div>
              {aiMessages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`p-3 rounded-2xl text-xs max-w-[80%] ${msg.role === 'user' ? 'bg-springbok text-white ml-auto' : 'bg-white/10 text-gray-200'}`}
                >
                  {msg.text}
                </div>
              ))}
              {isAiLoading && (
                <div className="flex gap-1 p-2">
                  <div className="w-1.5 h-1.5 bg-protea rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-protea rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-protea rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              )}
            </div>

            <form onSubmit={handleAiSubmit} className="mt-4 flex gap-2">
              <input 
                type="text" 
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask something..." 
                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-protea"
              />
              <button type="submit" className="bg-protea text-asphalt p-3 rounded-xl font-black">
                <Send size={20} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 flex justify-around items-center z-50">
        <div onClick={() => setView('main')} className={`flex flex-col items-center gap-1 ${view === 'main' ? 'text-springbok' : 'text-gray-400'}`}>
          <MapPin size={20} />
          <span className="text-[10px] font-bold">MAP</span>
        </div>
        <div onClick={() => setView('orders')} className={`flex flex-col items-center gap-1 ${view === 'orders' ? 'text-springbok' : 'text-gray-400'}`}>
          <ShoppingBag size={20} />
          <span className="text-[10px] font-bold">ORDERS</span>
        </div>
        <div onClick={() => setView('tracking')} className={`flex flex-col items-center gap-1 ${view === 'tracking' ? 'text-springbok' : 'text-gray-400'}`}>
          <Navigation size={20} />
          <span className="text-[10px] font-bold">TRACK</span>
        </div>
        <div onClick={() => setView('profile')} className={`flex flex-col items-center gap-1 ${view === 'profile' ? 'text-springbok' : 'text-gray-400'}`}>
          <User size={20} />
          <span className="text-[10px] font-bold">PROFILE</span>
        </div>
      </nav>
    </div>
  );
}
