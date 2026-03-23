import { Outlet, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut, User, Home, Calendar, Settings } from "lucide-react";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";

export default function Layout() {
  const { role } = useAuth();

  const handleLogout = () => {
    signOut(auth);
  };

  const homePath = role === "patient" ? "/patient" : role === "staff" ? "/staff" : "/";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile-friendly bottom nav for patients and staff */}
      {(role === "patient" || role === "staff") && (
        <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t bg-white px-4 pb-safe md:hidden shadow-[0_-1px_10px_rgba(0,0,0,0.05)]">
          <NavLink 
            to={homePath} 
            className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-green-600' : 'text-slate-400'}`}
          >
            <Home size={22} />
            <span className="text-[10px] font-medium">Home</span>
          </NavLink>
          <NavLink 
            to="/bookings" 
            className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-green-600' : 'text-slate-400'}`}
          >
            <Calendar size={22} />
            <span className="text-[10px] font-medium">Bookings</span>
          </NavLink>
          <NavLink 
            to="/profile" 
            className={({ isActive }) => `flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-green-600' : 'text-slate-400'}`}
          >
            <User size={22} />
            <span className="text-[10px] font-medium">Profile</span>
          </NavLink>
        </nav>
      )}

      {/* Desktop sidebar or header */}
      <header className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img 
              src="/logo.png" 
              alt="EasyLife Logo" 
              className="h-10 w-auto"
              referrerPolicy="no-referrer"
              onError={(e) => {
                // Fallback if logo.png is not found
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement?.insertAdjacentHTML('afterbegin', '<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600 text-white font-bold">E</div>');
              }}
            />
            <h1 className="text-xl font-bold tracking-tight text-slate-900">EasyLife</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {role === "admin" && (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">Admin Panel</span>
            )}
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 pb-24 md:pb-8">
        <Outlet />
      </main>
    </div>
  );
}
