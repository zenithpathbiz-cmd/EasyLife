import React, { useState } from "react";
import { auth, db } from "../firebase";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider 
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { toast } from "react-hot-toast";
import { Phone, Mail, Lock, ArrowRight, User, Globe } from "lucide-react";

export default function Login() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"patient" | "staff">("patient");
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegistering) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        const defaultSubscription = {
          planId: "basic",
          status: "active",
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year
        };

        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name,
          email,
          phone,
          role,
          createdAt: new Date().toISOString(),
          isVerified: role === "staff" ? false : true,
          walletBalance: 0,
          subscription: defaultSubscription
        });
        
        toast.success("Account created successfully!");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Welcome back!");
      }
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed') {
        toast.error("Email/Password login is not enabled in Firebase Console. Please enable it in the Authentication tab.");
      } else {
        toast.error(error.message || "Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (!userDoc.exists()) {
        const defaultSubscription = {
          planId: "basic",
          status: "active",
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year
        };

        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name: user.displayName || "New User",
          email: user.email,
          phone: user.phoneNumber || "",
          role: "patient", // Default role for Google sign-in
          createdAt: new Date().toISOString(),
          isVerified: true,
          walletBalance: 0,
          subscription: defaultSubscription
        });
      }
      toast.success("Logged in with Google!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoRole: "patient" | "staff" | "admin") => {
    setLoading(true);
    try {
      // For demo purposes, we'll use a fixed email/password or create a dummy one
      const demoEmail = `${demoRole}@easylife.com`;
      const demoPass = "password123";
      
      try {
        await signInWithEmailAndPassword(auth, demoEmail, demoPass);
      } catch (e) {
        // If demo user doesn't exist, create it
        const userCredential = await createUserWithEmailAndPassword(auth, demoEmail, demoPass);
        await setDoc(doc(db, "users", userCredential.user.uid), {
          uid: userCredential.user.uid,
          name: `Demo ${demoRole.charAt(0).toUpperCase() + demoRole.slice(1)}`,
          email: demoEmail,
          phone: "9999999999",
          role: demoRole,
          createdAt: new Date().toISOString(),
          isVerified: true,
          walletBalance: 1000
        });
      }
      toast.success(`Logged in as Demo ${demoRole}`);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/50">
        <div className="text-center">
          <img 
            src="/logo.png" 
            alt="EasyLife Logo" 
            className="mx-auto h-24 w-auto mb-4"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement?.insertAdjacentHTML('afterbegin', '<div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-2xl font-bold text-white">E</div>');
            }}
          />
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            {isRegistering ? "Create Account" : "Welcome Back"}
          </h2>
          <p className="mt-2 text-slate-500">
            {isRegistering ? "Join EasyLife for better healthcare" : "Login to your EasyLife account"}
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleAuth}>
          {isRegistering && (
            <>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="tel"
                  placeholder="Mobile Number"
                  required
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setRole("patient")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                    role === "patient" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  I'm a Patient
                </button>
                <button
                  type="button"
                  onClick={() => setRole("staff")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                    role === "staff" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  I'm a Nurse/Staff
                </button>
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
            <input
              type="email"
              placeholder="Email Address"
              required
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
            <input
              type="password"
              placeholder="Password"
              required
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 py-3 font-semibold text-white transition-all hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? "Processing..." : isRegistering ? "Sign Up" : "Sign In"}
            <ArrowRight size={18} />
          </button>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-3 font-semibold text-slate-700 transition-all hover:bg-slate-50 disabled:opacity-50"
          >
            <Globe size={18} className="text-blue-500" />
            Continue with Google
          </button>
        </form>

        <div className="text-center">
          <button
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-sm font-medium text-green-600 hover:underline"
          >
            {isRegistering ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
          </button>
        </div>

        <div className="relative py-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-500">Demo Access</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => handleDemoLogin("patient")} className="rounded-lg bg-slate-100 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-200">PATIENT</button>
          <button onClick={() => handleDemoLogin("staff")} className="rounded-lg bg-slate-100 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-200">STAFF</button>
          <button onClick={() => handleDemoLogin("admin")} className="rounded-lg bg-slate-100 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-200">ADMIN</button>
        </div>
      </div>
    </div>
  );
}
