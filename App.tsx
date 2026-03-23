/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import PatientApp from "./pages/PatientApp";
import StaffApp from "./pages/StaffApp";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";
import Layout from "./components/Layout";

function AppRoutes() {
  const { user, loading, role } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-white">
        <img src="/logo.png" alt="EasyLife" className="h-16 w-auto mb-4 animate-pulse" />
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-green-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
      
      <Route element={<Layout />}>
        <Route
          path="/"
          element={
            user ? (
              role === "admin" ? (
                <Navigate to="/admin" />
              ) : role === "staff" ? (
                <Navigate to="/staff" />
              ) : role === "patient" ? (
                <Navigate to="/patient" />
              ) : (
                <div className="flex h-screen flex-col items-center justify-center bg-white">
                  <img src="/logo.png" alt="EasyLife" className="h-16 w-auto mb-4 animate-pulse" />
                  <p className="text-slate-500">Setting up your profile...</p>
                </div>
              )
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        
        <Route path="/patient/*" element={role === "patient" ? <PatientApp /> : <Navigate to="/" />} />
        <Route path="/staff/*" element={role === "staff" ? <StaffApp /> : <Navigate to="/" />} />
        <Route path="/admin/*" element={role === "admin" ? <AdminDashboard /> : <Navigate to="/" />} />
        <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
        <Route path="/bookings" element={user ? (role === "patient" ? <Navigate to="/patient" /> : <Navigate to="/staff" />) : <Navigate to="/login" />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-center" />
      </AuthProvider>
    </BrowserRouter>
  );
}

