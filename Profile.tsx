import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Phone, MapPin, Shield, CreditCard, ChevronRight, LogOut, Languages, Check } from "lucide-react";
import { auth, db } from "../firebase";
import { signOut } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";

export default function Profile() {
  const { user, userData, role } = useAuth();
  const [updatingLanguage, setUpdatingLanguage] = useState(false);

  const handleLogout = () => {
    signOut(auth);
  };

  const handleLanguageChange = async (lang: string) => {
    if (!user) return;
    setUpdatingLanguage(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        language: lang
      });
      toast.success(`Language updated to ${lang === 'en' ? 'English' : lang === 'hi' ? 'Hindi' : 'Bhojpuri'}`);
    } catch (error) {
      console.error("Error updating language:", error);
      toast.error("Failed to update language");
    } finally {
      setUpdatingLanguage(false);
    }
  };

  if (!user || !userData) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="bg-white px-6 py-10 shadow-sm">
        <div className="mx-auto max-w-md">
          <div className="flex flex-col items-center">
            <div className="relative mb-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-green-100 text-green-600">
                <User size={48} />
              </div>
              <div className="absolute bottom-0 right-0 rounded-full border-4 border-white bg-green-500 p-1.5">
                <Shield size={12} className="text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">{userData.name || "User"}</h2>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{role}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-md px-6 py-8 space-y-6">
        {/* Contact Info */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100">
          <h3 className="mb-4 text-sm font-bold text-slate-400 uppercase tracking-wider">Contact Information</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                <Mail size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Email Address</p>
                <p className="font-medium text-slate-900">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                <Phone size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Phone Number</p>
                <p className="font-medium text-slate-900">{userData.phone || "Not provided"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Account Settings */}
        <div className="rounded-3xl bg-white overflow-hidden shadow-sm border border-slate-100">
          <div className="p-6 pb-2">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Account Settings</h3>
          </div>
          <div className="divide-y divide-slate-50">
            <button className="flex w-full items-center justify-between p-6 hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                  <CreditCard size={20} />
                </div>
                <span className="font-medium text-slate-700">Payment Methods</span>
              </div>
              <ChevronRight size={20} className="text-slate-300" />
            </button>
            <button className="flex w-full items-center justify-between p-6 hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-500">
                  <MapPin size={20} />
                </div>
                <span className="font-medium text-slate-700">Saved Addresses</span>
              </div>
              <ChevronRight size={20} className="text-slate-300" />
            </button>
          </div>
        </div>

        {/* Language Preferences */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100">
          <div className="mb-4 flex items-center gap-2">
            <Languages size={20} className="text-slate-400" />
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Language Preference</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'en', label: 'English', native: 'English' },
              { id: 'hi', label: 'Hindi', native: 'हिन्दी' },
              { id: 'bho', label: 'Bhojpuri', native: 'भोजपुरी' }
            ].map((lang) => (
              <button
                key={lang.id}
                disabled={updatingLanguage}
                onClick={() => handleLanguageChange(lang.id)}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 py-4 transition-all active:scale-95 ${
                  userData.language === lang.id
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200'
                }`}
              >
                {userData.language === lang.id && (
                  <div className="absolute top-2 right-2 rounded-full bg-green-500 p-0.5 text-white">
                    <Check size={10} />
                  </div>
                )}
                <span className="text-xs font-bold">{lang.native}</span>
                <span className="text-[10px] opacity-60">{lang.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Logout */}
        <button 
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-3 rounded-2xl bg-red-50 p-4 font-bold text-red-600 transition-all active:scale-95"
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
