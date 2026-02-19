import React, { useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp,
  deleteDoc,
  doc 
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';
import { generateAttendanceReport, AttendanceRecord } from '../services/gemini';
import { 
  LogOut, 
  Plus, 
  Users, 
  BrainCircuit, 
  Trash2, 
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

export default function Dashboard() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [name, setName] = useState('');
  const [percent, setPercent] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'attendance'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AttendanceRecord[];
      setRecords(data);
    });
    return () => unsubscribe();
  }, []);

  const handleAddAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !percent) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'attendance'), {
        name,
        percent: parseFloat(percent),
        timestamp: serverTimestamp()
      });
      setName('');
      setPercent('');
    } catch (error) {
      console.error("Error adding document: ", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'attendance', id));
    } catch (error) {
      console.error("Error deleting document: ", error);
    }
  };

  const handleGenerateAIReport = async () => {
    if (records.length === 0) return;
    setGeneratingReport(true);
    try {
      const report = await generateAttendanceReport(records);
      setAiReport(report || "Failed to generate report.");
    } catch (error) {
      console.error("AI Report Error:", error);
      setAiReport("Error generating AI report. Please check your Gemini API key.");
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleLogout = () => signOut(auth);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Users className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Attendance Pro</h1>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-medium"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Form & List */}
          <div className="lg:col-span-2 space-y-8">
            {/* Add Record Card */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Plus size={20} className="text-indigo-600" />
                Add Attendance Record
              </h2>
              <form onSubmit={handleAddAttendance} className="flex flex-col sm:flex-row gap-4">
                <input
                  type="text"
                  placeholder="Student Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  required
                />
                <input
                  type="number"
                  placeholder="Attendance %"
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  max="100"
                  min="0"
                  className="w-full sm:w-32 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Add'}
                </button>
              </form>
            </section>

            {/* Attendance List */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Student Records</h2>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                  {records.length} Students
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                      <th className="px-6 py-3 font-semibold">Name</th>
                      <th className="px-6 py-3 font-semibold">Attendance</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="px-6 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <AnimatePresence mode="popLayout">
                      {records.map((record) => (
                        <motion.tr 
                          key={record.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-medium text-slate-900">{record.name}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2 w-24 bg-slate-100 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    record.percent >= 75 ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${record.percent}%` }}
                                />
                              </div>
                              <span className="text-sm font-mono font-medium">{record.percent}%</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {record.percent >= 75 ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                                <CheckCircle2 size={12} /> Good
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 bg-rose-50 px-2 py-1 rounded-full">
                                <AlertCircle size={12} /> At Risk
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              onClick={() => record.id && handleDelete(record.id)}
                              className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                    {records.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">
                          No records found. Add your first student above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right Column: AI Insights */}
          <div className="space-y-6">
            <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <BrainCircuit className="text-indigo-600" />
                  AI Insights
                </h2>
                <button
                  onClick={handleGenerateAIReport}
                  disabled={generatingReport || records.length === 0}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {generatingReport ? 'Analyzing...' : 'Refresh'}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto min-h-[300px]">
                {generatingReport ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4">
                    <Loader2 className="animate-spin text-indigo-600" size={32} />
                    <p className="text-sm animate-pulse">Gemini is analyzing records...</p>
                  </div>
                ) : aiReport ? (
                  <div className="prose prose-slate prose-sm max-w-none">
                    <ReactMarkdown>{aiReport}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                    <div className="bg-indigo-50 p-4 rounded-full">
                      <BrainCircuit size={40} className="text-indigo-200" />
                    </div>
                    <div>
                      <h3 className="text-slate-900 font-medium">No Report Generated</h3>
                      <p className="text-slate-500 text-sm mt-1">
                        Click the button below to generate an AI-powered attendance summary.
                      </p>
                    </div>
                    <button
                      onClick={handleGenerateAIReport}
                      disabled={records.length === 0}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl font-medium transition-all disabled:opacity-50"
                    >
                      Generate Report
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>

        </div>
      </main>
    </div>
  );
}
