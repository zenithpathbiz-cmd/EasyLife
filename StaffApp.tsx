import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, increment } from "firebase/firestore";
import { toast } from "react-hot-toast";
import { 
  ClipboardList, 
  Wallet, 
  MapPin, 
  Phone, 
  CheckCircle2, 
  Clock,
  IndianRupee,
  TrendingUp,
  Navigation
} from "lucide-react";

export default function StaffApp() {
  const { user, userData } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    // Listen to assigned bookings
    const q = query(collection(db, "bookings"), where("staffId", "==", user.uid), where("status", "==", "assigned"));
    const unsubscribeTasks = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeTasks();
    };
  }, [user]);

  const completeTask = async (taskId: string, amount: number) => {
    if (!user) return;
    setLoading(true);
    try {
      // Update booking status
      await updateDoc(doc(db, "bookings", taskId), {
        status: "completed",
        paymentStatus: "paid",
        completedAt: new Date().toISOString()
      });

      // Update staff wallet
      await updateDoc(doc(db, "users", user.uid), {
        walletBalance: increment(amount * 0.8) // 80% commission to staff
      });

      toast.success("Task completed! Earnings added to wallet.");
    } catch (error: any) {
      toast.error("Error completing task: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Earnings Overview */}
      <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Earnings</p>
            <h2 className="mt-1 text-3xl font-bold">₹{userData?.walletBalance || 0}</h2>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20 text-green-400">
            <TrendingUp size={24} />
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <button className="flex-1 rounded-xl bg-white/10 py-2.5 text-sm font-bold backdrop-blur-md transition-colors hover:bg-white/20">
            Withdraw
          </button>
          <button className="flex-1 rounded-xl bg-green-600 py-2.5 text-sm font-bold transition-colors hover:bg-green-700">
            History
          </button>
        </div>
      </div>

      {/* Today's Tasks */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Today's Tasks</h3>
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700">{tasks.length} Assigned</span>
        </div>

        <div className="space-y-4">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12 text-slate-400">
              <ClipboardList size={40} className="mb-2 opacity-20" />
              <p>No tasks assigned for today</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-100">
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">{task.patientName}</h4>
                      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin size={12} />
                        <span>{task.location?.address}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-600">₹{task.amount}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{task.serviceType}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-4 border-t pt-4">
                    <button className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100">
                      <Phone size={20} />
                    </button>
                    <button className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100">
                      <Navigation size={20} />
                    </button>
                    <button 
                      onClick={() => completeTask(task.id, task.amount)}
                      disabled={loading}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 h-10 font-bold text-white transition-all hover:bg-green-700 disabled:opacity-50"
                    >
                      <CheckCircle2 size={18} />
                      Complete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Wallet History Shortcut */}
      <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm border border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Wallet size={20} />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900">Wallet Details</h4>
            <p className="text-xs text-slate-500">View all transactions</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-green-600 font-bold">
          <IndianRupee size={14} />
          <span>{userData?.walletBalance || 0}</span>
        </div>
      </div>
    </div>
  );
}
