import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, onSnapshot, doc, updateDoc, getDocs, where } from "firebase/firestore";
import { 
  Users, 
  Calendar, 
  IndianRupee, 
  Activity, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Search,
  Filter,
  UserCheck,
  MoreVertical
} from "lucide-react";
import { toast } from "react-hot-toast";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeBookings: 0,
    totalRevenue: 0,
    pendingStaff: 0
  });
  const [bookings, setBookings] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Listen to all bookings
    const unsubscribeBookings = onSnapshot(collection(db, "bookings"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBookings(data.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      
      const revenue = data.reduce((acc, curr: any) => curr.status === 'completed' ? acc + curr.amount : acc, 0);
      const active = data.filter((b: any) => b.status === 'pending' || b.status === 'assigned').length;
      
      setStats(prev => ({ ...prev, activeBookings: active, totalRevenue: revenue }));
    });

    // Listen to users for stats
    const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const staff = data.filter((u: any) => u.role === 'staff');
      const pending = staff.filter((u: any) => !u.isVerified).length;
      
      setStaffList(staff);
      setStats(prev => ({ ...prev, totalUsers: data.length, pendingStaff: pending }));
    });

    return () => {
      unsubscribeBookings();
      unsubscribeUsers();
    };
  }, []);

  const assignStaff = async (bookingId: string, staffId: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, "bookings", bookingId), {
        staffId,
        status: "assigned",
        assignedAt: new Date().toISOString()
      });
      toast.success("Staff assigned successfully!");
    } catch (error: any) {
      toast.error("Failed to assign staff: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyStaff = async (userId: string) => {
    try {
      await updateDoc(doc(db, "users", userId), { isVerified: true });
      toast.success("Staff verified!");
    } catch (error: any) {
      toast.error("Failed to verify staff");
    }
  };

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users className="text-blue-600" />} label="Total Users" value={stats.totalUsers} color="blue" />
        <StatCard icon={<Calendar className="text-green-600" />} label="Active Bookings" value={stats.activeBookings} color="green" />
        <StatCard icon={<IndianRupee className="text-emerald-600" />} label="Total Revenue" value={`₹${stats.totalRevenue}`} color="emerald" />
        <StatCard icon={<UserCheck className="text-orange-600" />} label="Pending Staff" value={stats.pendingStaff} color="orange" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Bookings Control */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Recent Bookings</h3>
            <div className="flex gap-2">
              <button className="rounded-lg bg-white p-2 shadow-sm border border-slate-200"><Search size={18} /></button>
              <button className="rounded-lg bg-white p-2 shadow-sm border border-slate-200"><Filter size={18} /></button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="px-6 py-4">Patient</th>
                  <th className="px-6 py-4">Service</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Staff</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{booking.patientName}</td>
                    <td className="px-6 py-4 capitalize">{booking.serviceType}</td>
                    <td className="px-6 py-4">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        booking.status === 'completed' ? 'bg-green-100 text-green-700' : 
                        booking.status === 'assigned' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {booking.status === 'pending' ? (
                        <select 
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs outline-none"
                          onChange={(e) => assignStaff(booking.id, e.target.value)}
                          defaultValue=""
                        >
                          <option value="" disabled>Assign Staff</option>
                          {staffList.filter(s => s.isVerified).map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {staffList.find(s => s.id === booking.staffId)?.name || "Assigned"}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-slate-400 hover:text-slate-600"><MoreVertical size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Staff Verification */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-slate-900">Staff Verification</h3>
          <div className="space-y-3">
            {staffList.filter(s => !s.isVerified).length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center border border-dashed border-slate-200">
                <UserCheck size={32} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm text-slate-500">No pending verifications</p>
              </div>
            ) : (
              staffList.filter(s => !s.isVerified).map((staff) => (
                <div key={staff.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm border border-slate-100">
                  <div>
                    <h4 className="font-bold text-slate-900">{staff.name}</h4>
                    <p className="text-xs text-slate-500">{staff.phone}</p>
                  </div>
                  <button 
                    onClick={() => verifyStaff(staff.id)}
                    className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-700"
                  >
                    Verify
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: any, color: string }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-${color}-50`}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
