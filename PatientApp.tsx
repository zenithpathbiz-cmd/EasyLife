import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, query, where, onSnapshot, addDoc, doc, updateDoc } from "firebase/firestore";
import { toast } from "react-hot-toast";
import { 
  Stethoscope, 
  UserPlus, 
  AlertCircle, 
  Pill, 
  Plus, 
  Clock, 
  History, 
  FileText,
  ChevronRight,
  MapPin,
  Star,
  ShieldCheck,
  Zap,
  X,
  User,
  Activity,
  Upload,
  Check,
  ArrowLeft,
  ArrowRight,
  Map as MapIcon,
  Phone
} from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const PLANS = [
  {
    id: "basic",
    name: "Basic",
    price: 0,
    benefits: ["Standard booking", "Health records storage"],
    color: "bg-slate-100 text-slate-600",
    icon: <ShieldCheck size={20} />
  },
  {
    id: "silver",
    name: "Silver",
    price: 199,
    discount: 0.1,
    benefits: ["10% Discount on all services", "Priority support", "Monthly health tips"],
    color: "bg-blue-100 text-blue-600",
    icon: <Zap size={20} />
  },
  {
    id: "gold",
    name: "Gold",
    price: 499,
    discount: 0.25,
    benefits: ["25% Discount on all services", "Priority booking", "Free video consultations (2/mo)", "Family health tracking"],
    color: "bg-amber-100 text-amber-600",
    icon: <Star size={20} />
  }
];

export default function PatientApp() {
  const { user, userData } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [showBookingWizard, setShowBookingWizard] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Wizard State
  const [wizardStep, setWizardStep] = useState(1);
  const [bookingData, setBookingData] = useState({
    serviceType: "",
    location: { address: "", latitude: 0, longitude: 0 },
    patientDetails: {
      name: "",
      age: "",
      gender: "male",
      condition: "",
      medicalReportUrl: ""
    },
    scheduledAt: new Date(Date.now() + 3600000).toISOString()
  });

  const currentPlan = PLANS.find(p => p.id === userData?.subscription?.planId) || PLANS[0];

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "bookings"), where("patientId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBookings(data.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    });
    return () => unsubscribe();
  }, [user]);

  const fetchLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    toast.loading("Fetching your location...", { id: "geo" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setBookingData(prev => ({
          ...prev,
          location: {
            ...prev.location,
            latitude,
            longitude,
            address: `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)} (Auto-detected)`
          }
        }));
        toast.success("Location detected!", { id: "geo" });
      },
      (error) => {
        toast.error("Could not get location. Please enter manually.", { id: "geo" });
      }
    );
  };

  const calculatePrice = (service: string) => {
    const basePrice = service === "doctor" ? 500 : 300;
    const discount = currentPlan.discount || 0;
    return Math.round(basePrice * (1 - discount));
  };

  const confirmBooking = async () => {
    if (!user || !bookingData.serviceType) return;
    setLoading(true);
    try {
      const amount = calculatePrice(bookingData.serviceType);
      await addDoc(collection(db, "bookings"), {
        patientId: user.uid,
        patientName: bookingData.patientDetails.name || user.displayName || "Patient",
        serviceType: bookingData.serviceType,
        status: "pending",
        scheduledAt: bookingData.scheduledAt,
        amount,
        isPriority: currentPlan.id === "gold",
        paymentStatus: "pending",
        createdAt: new Date().toISOString(),
        location: bookingData.location,
        patientDetails: {
          ...bookingData.patientDetails,
          age: Number(bookingData.patientDetails.age)
        }
      });
      toast.success("Booking requested successfully!");
      setShowBookingWizard(false);
      setWizardStep(1);
    } catch (error: any) {
      toast.error("Failed to book service: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (!user) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        subscription: {
          planId,
          status: "active",
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
        }
      });
      toast.success(`Upgraded to ${planId.toUpperCase()} plan!`);
      setShowPlansModal(false);
    } catch (error: any) {
      toast.error("Failed to upgrade: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => setWizardStep(s => s + 1);
  const prevStep = () => setWizardStep(s => s - 1);

  const renderWizardStep = () => {
    switch (wizardStep) {
      case 1: // Select Service
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-slate-900 text-center">What do you need?</h3>
            <div className="grid grid-cols-2 gap-4">
              <ServiceCard 
                icon={<UserPlus className="text-blue-600" size={32} />} 
                label="Nurse" 
                selected={bookingData.serviceType === "nurse"}
                onClick={() => { setBookingData(d => ({ ...d, serviceType: "nurse" })); nextStep(); }}
              />
              <ServiceCard 
                icon={<Stethoscope className="text-green-600" size={32} />} 
                label="Doctor" 
                selected={bookingData.serviceType === "doctor"}
                onClick={() => { setBookingData(d => ({ ...d, serviceType: "doctor" })); nextStep(); }}
              />
              <ServiceCard 
                icon={<Activity className="text-amber-600" size={32} />} 
                label="Caregiver" 
                selected={bookingData.serviceType === "caregiver"}
                onClick={() => { setBookingData(d => ({ ...d, serviceType: "caregiver" })); nextStep(); }}
              />
              <ServiceCard 
                icon={<Pill className="text-orange-600" size={32} />} 
                label="Medicine" 
                selected={bookingData.serviceType === "medicine"}
                onClick={() => { setBookingData(d => ({ ...d, serviceType: "medicine" })); nextStep(); }}
              />
            </div>
          </div>
        );
      case 2: // Location
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-900 text-center">Where should we come?</h3>
            <div className="flex flex-col items-center gap-4">
              <button 
                onClick={fetchLocation}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-green-600 p-6 text-white shadow-lg shadow-green-100 transition-all active:scale-95"
              >
                <MapPin size={32} />
                <span className="text-lg font-bold">Auto-Detect My Location</span>
              </button>
              
              <div className="w-full space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase">Or Enter Address Manually</label>
                <textarea 
                  className="w-full rounded-xl border border-slate-200 p-4 outline-none focus:border-green-500"
                  rows={3}
                  placeholder="House No, Street, Village Name..."
                  value={bookingData.location.address}
                  onChange={(e) => setBookingData(d => ({ ...d, location: { ...d.location, address: e.target.value } }))}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={prevStep} className="flex-1 rounded-xl bg-slate-100 py-4 font-bold text-slate-600">Back</button>
              <button 
                onClick={nextStep} 
                disabled={!bookingData.location.address}
                className="flex-1 rounded-xl bg-green-600 py-4 font-bold text-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        );
      case 3: // Patient Details
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-900 text-center">Who is the patient?</h3>
            <div className="space-y-4">
              <div className="relative">
                <User className="absolute left-4 top-4 text-slate-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Patient Name"
                  className="w-full rounded-xl border border-slate-200 py-4 pl-12 pr-4 outline-none focus:border-green-500"
                  value={bookingData.patientDetails.name}
                  onChange={(e) => setBookingData(d => ({ ...d, patientDetails: { ...d.patientDetails, name: e.target.value } }))}
                />
              </div>
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Clock className="absolute left-4 top-4 text-slate-400" size={20} />
                  <input 
                    type="number" 
                    placeholder="Age"
                    className="w-full rounded-xl border border-slate-200 py-4 pl-12 pr-4 outline-none focus:border-green-500"
                    value={bookingData.patientDetails.age}
                    onChange={(e) => setBookingData(d => ({ ...d, patientDetails: { ...d.patientDetails, age: e.target.value } }))}
                  />
                </div>
                <select 
                  className="flex-1 rounded-xl border border-slate-200 p-4 outline-none focus:border-green-500"
                  value={bookingData.patientDetails.gender}
                  onChange={(e) => setBookingData(d => ({ ...d, patientDetails: { ...d.patientDetails, gender: e.target.value } }))}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="relative">
                <AlertCircle className="absolute left-4 top-4 text-slate-400" size={20} />
                <textarea 
                  placeholder="Current Condition (e.g. Fever, Pain, Injury)"
                  className="w-full rounded-xl border border-slate-200 py-4 pl-12 pr-4 outline-none focus:border-green-500"
                  rows={2}
                  value={bookingData.patientDetails.condition}
                  onChange={(e) => setBookingData(d => ({ ...d, patientDetails: { ...d.patientDetails, condition: e.target.value } }))}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={prevStep} className="flex-1 rounded-xl bg-slate-100 py-4 font-bold text-slate-600">Back</button>
              <button 
                onClick={nextStep}
                disabled={!bookingData.patientDetails.name || !bookingData.patientDetails.age}
                className="flex-1 rounded-xl bg-green-600 py-4 font-bold text-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        );
      case 4: // Medical Report
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-900 text-center">Upload Medical Report</h3>
            <p className="text-center text-sm text-slate-500">Take a photo of your recent report or prescription (Optional)</p>
            
            <div className="flex flex-col items-center gap-4">
              <label className="flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-10 transition-colors hover:bg-slate-100">
                <Upload size={48} className="mb-2 text-slate-400" />
                <span className="font-bold text-slate-600">Click to Take Photo</span>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                  // Simulate upload
                  toast.success("Report attached!");
                  setBookingData(d => ({ ...d, patientDetails: { ...d.patientDetails, medicalReportUrl: "simulated_url" } }));
                }} />
              </label>
              
              {bookingData.patientDetails.medicalReportUrl && (
                <div className="flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-green-700">
                  <Check size={16} />
                  <span className="text-sm font-bold">Report Attached</span>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={prevStep} className="flex-1 rounded-xl bg-slate-100 py-4 font-bold text-slate-600">Back</button>
              <button onClick={nextStep} className="flex-1 rounded-xl bg-green-600 py-4 font-bold text-white">Next</button>
            </div>
          </div>
        );
      case 5: // Summary & Confirm
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-slate-900 text-center">Confirm Booking</h3>
            <div className="rounded-2xl bg-slate-50 p-4 space-y-3">
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Service</span>
                <span className="font-bold capitalize">{bookingData.serviceType}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Patient</span>
                <span className="font-bold">{bookingData.patientDetails.name}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Location</span>
                <span className="font-bold text-xs truncate max-w-[150px]">{bookingData.location.address}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-lg font-bold">Total Amount</span>
                <span className="text-lg font-bold text-green-600">₹{calculatePrice(bookingData.serviceType)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={prevStep} className="flex-1 rounded-xl bg-slate-100 py-4 font-bold text-slate-600">Back</button>
              <button 
                onClick={() => setShowConfirmDialog(true)} 
                disabled={loading}
                className="flex-1 rounded-xl bg-green-600 py-4 font-bold text-white shadow-lg shadow-green-200 disabled:opacity-50"
              >
                {loading ? "Booking..." : "Confirm & Pay"}
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Subscription Status */}
      <div className="rounded-2xl bg-gradient-to-br from-green-600 to-emerald-700 p-6 text-white shadow-lg shadow-green-200">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">Namaste, {user?.displayName || "User"}!</h2>
            <p className="mt-1 opacity-90">How can we help you today?</p>
          </div>
          <button 
            onClick={() => setShowPlansModal(true)}
            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold uppercase ${currentPlan.color}`}
          >
            {currentPlan.icon}
            {currentPlan.name}
          </button>
        </div>
      </div>

      {/* Main Actions - Simplified for accessibility */}
      <div className="grid grid-cols-1 gap-4">
        <button 
          onClick={() => setShowBookingWizard(true)}
          className="flex items-center gap-6 rounded-3xl bg-white p-6 shadow-md border-2 border-green-500 transition-all active:scale-95"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-green-50 text-green-600">
            <Plus size={48} />
          </div>
          <div className="text-left">
            <h3 className="text-2xl font-black text-slate-900">BOOK NOW</h3>
            <p className="text-slate-500 font-bold">Home Care Service</p>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ActionButton 
          icon={<History className="text-blue-600" />} 
          label="My Bookings" 
          sub="Check status"
          onClick={() => {}}
        />
        <ActionButton 
          icon={<FileText className="text-orange-600" />} 
          label="Reports" 
          sub="Medical files"
          onClick={() => {}}
        />
      </div>

      {/* Recent Bookings */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Your Bookings</h3>
        </div>
        
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12 text-slate-400">
              <Clock size={40} className="mb-2 opacity-20" />
              <p>No active bookings</p>
            </div>
          ) : (
            bookings.slice(0, 3).map((booking) => (
              <div key={booking.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    booking.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {booking.serviceType === 'nurse' ? <UserPlus size={20} /> : <Stethoscope size={20} />}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 capitalize">{booking.serviceType}</h4>
                    <p className="text-xs text-slate-500">{format(new Date(booking.scheduledAt), "MMM d, h:mm a")}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    booking.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {booking.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Booking Wizard Modal */}
      <AnimatePresence>
        {showBookingWizard && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl overflow-hidden"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className={`h-1.5 w-8 rounded-full transition-all ${wizardStep >= i ? 'bg-green-600' : 'bg-slate-100'}`} />
                  ))}
                </div>
                <button onClick={() => setShowBookingWizard(false)} className="rounded-full bg-slate-100 p-2 text-slate-400">
                  <X size={20} />
                </button>
              </div>

              <div className="min-h-[400px]">
                {renderWizardStep()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmDialog && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 mx-auto">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 text-center mb-2">Final Confirmation</h3>
              <p className="text-slate-500 text-center mb-6">
                Are you sure you want to book a <span className="font-bold text-slate-900 capitalize">{bookingData.serviceType}</span> for <span className="font-bold text-green-600">₹{calculatePrice(bookingData.serviceType)}</span>?
              </p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowConfirmDialog(false)}
                  className="flex-1 rounded-xl bg-slate-100 py-3 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    setShowConfirmDialog(false);
                    confirmBooking();
                  }}
                  className="flex-1 rounded-xl bg-green-600 py-3 font-bold text-white shadow-lg shadow-green-100"
                >
                  Yes, Book Now
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Plans Modal */}
      {showPlansModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Subscription Plans</h3>
              <button onClick={() => setShowPlansModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              {PLANS.map((plan) => (
                <div 
                  key={plan.id} 
                  className={`relative rounded-2xl border-2 p-5 transition-all ${
                    currentPlan.id === plan.id 
                      ? 'border-green-600 bg-green-50/30' 
                      : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  {currentPlan.id === plan.id && (
                    <span className="absolute -top-3 right-4 rounded-full bg-green-600 px-3 py-1 text-[10px] font-bold text-white uppercase">
                      Current Plan
                    </span>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${plan.color}`}>
                        {plan.icon}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{plan.name}</h4>
                        <p className="text-xs text-slate-500">₹{plan.price}/month</p>
                      </div>
                    </div>
                    {currentPlan.id !== plan.id && (
                      <button 
                        onClick={() => handleUpgrade(plan.id)}
                        disabled={loading}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-green-100 disabled:opacity-50"
                      >
                        {plan.price === 0 ? "Select" : "Upgrade"}
                      </button>
                    )}
                  </div>

                  <ul className="mt-4 space-y-2">
                    {plan.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                        <ShieldCheck size={16} className="text-green-500" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">
              Payments are processed securely via UPI. Cancel anytime.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceCard({ icon, label, selected, onClick }: { icon: React.ReactNode, label: string, selected: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-3 rounded-3xl p-6 transition-all active:scale-95 ${
        selected ? 'bg-green-600 text-white shadow-lg shadow-green-200' : 'bg-slate-50 text-slate-600 border-2 border-transparent'
      }`}
    >
      <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${selected ? 'bg-white/20' : 'bg-white'}`}>
        {icon}
      </div>
      <span className="text-lg font-black">{label}</span>
    </button>
  );
}

function ActionButton({ icon, label, sub, onClick }: { icon: React.ReactNode, label: string, sub: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-start rounded-2xl bg-white p-4 text-left shadow-sm border border-slate-100 transition-all hover:shadow-md active:scale-95"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50">
        {icon}
      </div>
      <h4 className="font-bold text-slate-900">{label}</h4>
      <p className="text-[10px] text-slate-500">{sub}</p>
    </button>
  );
}
