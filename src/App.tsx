import React, { useState, useEffect, useRef } from "react";
import { 
  Stethoscope, 
  User, 
  Activity, 
  Pill, 
  FileText, 
  Send, 
  MessageSquare, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Copy,
  Menu,
  X,
  Plus,
  Search,
  Settings,
  Bell,
  ArrowLeft,
  Calendar,
  Clock,
  Trash2,
  Camera,
  Upload
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer 
} from 'recharts';
import { chat, callTool } from "./lib/gemini";

// Simulated FHIR Patient Data for Context
const SHARP_CONTEXT = {
  patientId: "p123",
  patientName: "John Smith",
  fhirToken: "eyJhY2Nlc3NfdG9rZW4iOiAiZmhpcl90b2tlbl8xMjM0NSJ9"
};

// --- Types ---

interface Patient {
  id: string;
  name: { family: string; given: string[] }[];
  birthDate: string;
  gender: string;
  conditions: any[];
  medications: any[];
  labs: any[];
}

// --- Utils ---

const fhirFetch = async (url: string, options: RequestInit = {}) => {
  const headers = {
    ...options.headers,
    "Authorization": `Bearer ${SHARP_CONTEXT.fhirToken}`,
    "Content-Type": "application/json"
  };
  return fetch(url, { ...options, headers });
};

// --- Components ---

const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string; setActiveTab: (tab: string) => void }) => {
  const [userProfile, setUserProfile] = useState<{ name: string; specialty: string; profilePicture: string | null }>({
    name: "Dr. Tanoli",
    specialty: "Cardiologist",
    profilePicture: null
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProfile = async () => {
    try {
      const res = await fhirFetch("/api/user/profile");
      const data = await res.json();
      setUserProfile(data);
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        await fhirFetch("/api/user/profile-picture", {
          method: "POST",
          body: JSON.stringify({ profilePicture: base64String })
        });
        setUserProfile(prev => ({ ...prev, profilePicture: base64String }));
      } catch (error) {
        console.error("Error uploading profile picture:", error);
      }
    };
    reader.readAsDataURL(file);
  };

  const menuItems = [
    { id: "dashboard", icon: Activity, label: "Dashboard" },
    { id: "patients", icon: User, label: "Patients" },
    { id: "conditions", icon: Stethoscope, label: "Conditions" },
    { id: "medications", icon: Pill, label: "Medications" },
    { id: "reports", icon: FileText, label: "Lab Results" },
  ];

  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Stethoscope className="text-white w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">Agents Assemble</h1>
      </div>
      
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              activeTab === item.id 
                ? "bg-blue-600/10 text-blue-400 border border-blue-600/20" 
                : "hover:bg-slate-800 text-slate-400"
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 border-t border-slate-800">
        <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl group relative">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden relative">
            {userProfile.profilePicture ? (
              <img src={userProfile.profilePicture} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-6 h-6 text-slate-400" />
            )}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              title="Upload Profile Picture"
            >
              <Camera className="w-4 h-4 text-white" />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{userProfile.name}</p>
            <p className="text-xs text-slate-500 truncate">{userProfile.specialty}</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileUpload}
          />
        </div>
      </div>
    </div>
  );
};

const PatientHeader = ({ activePatient }: { activePatient?: Patient | null }) => {
  const displayPatient = activePatient || {
    id: SHARP_CONTEXT.patientId,
    name: [{ family: "Smith", given: ["John"] }],
    birthDate: "1980-05-15",
    gender: "male"
  };

  const fullName = `${displayPatient.name[0].given.join(" ")} ${displayPatient.name[0].family}`;

  return (
    <div className="bg-white border-b border-slate-200 p-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
          <User className="w-7 h-7 text-blue-600" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">{fullName}</h2>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs font-medium rounded-full border border-slate-200">ID: {displayPatient.id}</span>
          </div>
          <p className="text-sm text-slate-500 capitalize">{displayPatient.gender}, {displayPatient.birthDate}</p>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-100">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          SHARP Context Active
        </div>
        <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
          <Settings className="w-5 h-5" />
        </button>
        <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </button>
      </div>
    </div>
  );
};

const ChatInterface = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string; type?: "tool" | "text" }[]>([
    { role: "assistant", content: `Hello Dr. Tanoli. I've loaded the patient context for ${SHARP_CONTEXT.patientName}. How can I assist you today?` }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const quickActions = [
    { label: "Summarize Patient", prompt: "Give me a clinical summary of John Smith." },
    { label: "Check Interactions", prompt: "Check for any drug interactions for the current medications." },
    { label: "Analyze HbA1c", prompt: "Analyze the latest HbA1c results and suggest next steps." }
  ];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (customMessage?: string) => {
    const userMessage = customMessage || input;
    if (!userMessage.trim()) return;

    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setInput("");
    setIsTyping(true);

    try {
      let response = await chat.sendMessage({ message: userMessage });
      
      // Handle function calls
      while (response.functionCalls) {
        const calls = response.functionCalls;
        const results = [];

        for (const call of calls) {
          setMessages(prev => [...prev, { role: "assistant", content: `Calling tool: ${call.name}...`, type: "tool" }]);
          const result = await callTool(call.name, call.args, SHARP_CONTEXT.fhirToken);
          results.push({
            functionResponse: {
              name: call.name,
              response: result,
              id: call.id
            }
          });
        }

        const toolSummary = results.map(r => JSON.stringify(r.functionResponse.response)).join("\n");
        response = await chat.sendMessage({ message: `Tool results: ${toolSummary}. Please provide a final clinical summary.` });
      }

      setMessages(prev => [...prev, { role: "assistant", content: response.text || "I've processed your request." }]);
    } catch (error) {
      console.error("Gemini Error:", error);
      setMessages(prev => [...prev, { role: "assistant", content: "Error connecting to AI service. Please check your API key." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-4 border-b border-slate-200 bg-white flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-blue-600" />
        <h3 className="font-bold text-slate-800">Clinical Assistant Agent</h3>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
        {messages.map((msg, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
              msg.role === "user" 
                ? "bg-blue-600 text-white rounded-tr-none" 
                : msg.type === "tool"
                  ? "bg-slate-100 text-slate-600 border border-slate-200 italic text-xs"
                  : "bg-white text-slate-800 border border-slate-200 rounded-tl-none"
            }`}>
              {msg.type === "tool" && <Activity className="w-3 h-3 inline mr-2" />}
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            </div>
          </motion.div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 rounded-tl-none">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-slate-200 space-y-4">
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={() => handleSend(action.prompt)}
              className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-colors border border-slate-200"
            >
              {action.label}
            </button>
          ))}
        </div>
        <div className="relative flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask about patient data..."
            className="flex-1 bg-slate-100 border-none rounded-xl px-5 py-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
          />
          <button 
            onClick={() => handleSend()}
            disabled={!input.trim() || isTyping}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white p-4 rounded-xl transition-all shadow-lg shadow-blue-600/20"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest font-bold">
          Powered by Prompt Opinion A2A & SHARP Standards
        </p>
      </div>
    </div>
  );
};

const PatientDetailView = ({ patientId, onBack }: { patientId: string; onBack: () => void }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const res = await fhirFetch(`/api/patients/${patientId}`);
        const data = await res.json();
        setPatient(data);
      } catch (error) {
        console.error("Error fetching patient details:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [patientId]);

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading clinical record...</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-12 text-center text-slate-500">
        <p>Patient record not found.</p>
        <button onClick={onBack} className="mt-4 text-blue-600 font-bold hover:underline">Go Back</button>
      </div>
    );
  }

  const patientName = `${patient.name[0].given.join(" ")} ${patient.name[0].family}`;

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full bg-slate-50/50">
      <div className="flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{patientName}</h2>
          <p className="text-slate-500">Clinical Summary & History</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient Info Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
              {patient.name[0].given[0][0]}{patient.name[0].family[0]}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{patientName}</p>
              <p className="text-xs text-slate-500">ID: {patient.id}</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-slate-600">DOB: {patient.birthDate}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <User className="w-4 h-4 text-slate-400" />
              <span className="text-slate-600 capitalize">Gender: {patient.gender}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="text-slate-600">Last Encounter: Mar 15, 2026</span>
            </div>
          </div>
        </div>

        {/* Conditions Card */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h4 className="font-bold text-slate-800">Active Conditions</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patient.conditions.length > 0 ? (
              patient.conditions.map((condition, i) => (
                <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-900">{condition.code.text}</p>
                  <p className="text-xs text-slate-500 mt-1">Onset: {condition.onsetDateTime}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400 italic">No active conditions recorded.</p>
            )}
          </div>
        </div>

        {/* Medications Card */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Pill className="w-5 h-5 text-blue-600" />
            </div>
            <h4 className="font-bold text-slate-800">Current Medications</h4>
          </div>
          <div className="space-y-3">
            {patient.medications.length > 0 ? (
              patient.medications.map((med, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-slate-200">
                      <Pill className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{med.code.text}</p>
                      <p className="text-xs text-slate-500">Status: {med.status}</p>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400 italic">No active medications recorded.</p>
            )}
          </div>
        </div>

        {/* Labs Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Activity className="w-5 h-5 text-purple-600" />
            </div>
            <h4 className="font-bold text-slate-800">Recent Lab Results</h4>
          </div>
          <div className="space-y-4">
            {patient.labs.length > 0 ? (
              patient.labs.map((lab, i) => (
                <div key={i} className="pb-4 border-b border-slate-100 last:border-0">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-bold text-slate-800">{lab.code.text}</p>
                    <p className="text-xs text-slate-400">{lab.effectiveDateTime}</p>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold text-slate-900">{lab.valueQuantity.value}</span>
                    <span className="text-xs text-slate-500">{lab.valueQuantity.unit}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400 italic">No lab results recorded.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await fhirFetch(`/api/patients/${SHARP_CONTEXT.patientId}`);
        const data = await res.json();
        setPatient(data);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading clinical dashboard...</p>
      </div>
    );
  }

  if (!patient) return null;

  const hba1cData = patient.labs
    .filter(l => l.code.text === "HbA1c")
    .map(l => ({ name: new Date(l.effectiveDateTime).toLocaleDateString('en-US', { month: 'short' }), val: l.valueQuantity.value }));

  const latestHbA1c = patient.labs.find(l => l.code.text === "HbA1c");
  const latestBP = patient.labs.find(l => l.code.text === "Blood Pressure");

  return (
    <div className="p-8 space-y-8 overflow-y-auto h-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-red-50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h4 className="font-bold text-slate-800">Critical Alerts</h4>
          </div>
          <div className="space-y-3">
            {latestBP && latestBP.valueQuantity.value > 140 && (
              <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl">
                <p className="text-xs font-bold text-red-700 uppercase tracking-wider mb-1">Hypertension</p>
                <p className="text-sm text-red-900">Latest BP reading ({latestBP.valueQuantity.value} {latestBP.valueQuantity.unit}) is above target threshold.</p>
              </div>
            )}
            {patient.conditions.map((c, i) => (
              <div key={i} className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Condition</p>
                <p className="text-sm text-slate-800">{c.code.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Pill className="w-5 h-5 text-blue-600" />
            </div>
            <h4 className="font-bold text-slate-800">Active Medications</h4>
          </div>
          <div className="space-y-2">
            {patient.medications.map((med, i) => (
              <div key={i} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition-colors">
                <span className="text-sm text-slate-700">{med.code.text}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
            ))}
            {patient.medications.length === 0 && (
              <p className="text-sm text-slate-400 italic">No active medications.</p>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Activity className="w-5 h-5 text-purple-600" />
            </div>
            <h4 className="font-bold text-slate-800">Recent Labs</h4>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-xs text-slate-500 uppercase font-bold">HbA1c Trend</p>
                <p className="text-2xl font-bold text-slate-900">{latestHbA1c?.valueQuantity.value}%</p>
              </div>
              {latestHbA1c && latestHbA1c.valueQuantity.value > 7.0 && (
                <span className="text-xs text-red-500 font-medium pb-1">Above Target</span>
              )}
            </div>
            <div className="h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hba1cData.length > 0 ? hba1cData : [{ name: 'N/A', val: 0 }]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <Line 
                    type="monotone" 
                    dataKey="val" 
                    stroke="#9333ea" 
                    strokeWidth={3} 
                    dot={{ fill: '#9333ea', strokeWidth: 2, r: 4 }} 
                    activeDot={{ r: 6 }}
                  />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h4 className="font-bold text-slate-800">Clinical Timeline</h4>
          <button className="text-blue-600 text-sm font-semibold hover:underline">View All</button>
        </div>
        <div className="p-6 space-y-6">
          {patient.labs.sort((a, b) => new Date(b.effectiveDateTime).getTime() - new Date(a.effectiveDateTime).getTime()).map((lab, i) => (
            <div key={i} className="flex gap-4 relative">
              {i !== patient.labs.length - 1 && <div className="absolute left-6 top-10 bottom-0 w-px bg-slate-200" />}
              <div className={`w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 z-10`}>
                <Activity className={`w-6 h-6 text-blue-600`} />
              </div>
              <div className="pt-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{new Date(lab.effectiveDateTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                <p className="font-bold text-slate-900">{lab.code.text}</p>
                <p className="text-sm text-slate-500">{lab.valueQuantity.value} {lab.valueQuantity.unit}</p>
              </div>
            </div>
          ))}
          {patient.labs.length === 0 && (
            <p className="text-sm text-slate-400 italic text-center py-4">No recent clinical events.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const PatientsView = ({ onSelectPatient }: { onSelectPatient: (patient: Patient) => void }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [formData, setFormData] = useState({
    given: "",
    family: "",
    birthDate: "",
    gender: "male"
  });

  const fetchPatients = async () => {
    const res = await fhirFetch("/api/patients");
    const data = await res.json();
    setPatients(data);
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const copyToClipboard = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setSuccessMessage(`Copied ID: ${text}`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const filteredPatients = patients
    .filter(p => 
      `${p.name[0].given.join(" ")} ${p.name[0].family}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortConfig) return 0;
      const { key, direction } = sortConfig;
      let valA: any = "";
      let valB: any = "";

      if (key === "name") {
        valA = `${a.name[0].given.join(" ")} ${a.name[0].family}`.toLowerCase();
        valB = `${b.name[0].given.join(" ")} ${b.name[0].family}`.toLowerCase();
      } else if (key === "id") {
        valA = a.id.toLowerCase();
        valB = b.id.toLowerCase();
      } else if (key === "gender") {
        valA = a.gender.toLowerCase();
        valB = b.gender.toLowerCase();
      } else if (key === "birthDate") {
        valA = a.birthDate;
        valB = b.birthDate;
      }

      if (valA < valB) return direction === 'asc' ? -1 : 1;
      if (valA > valB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: [{ given: [formData.given], family: formData.family }],
      birthDate: formData.birthDate,
      gender: formData.gender
    };

    if (editingPatient) {
      await fhirFetch(`/api/patients/${editingPatient.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      setSuccessMessage("Patient record updated successfully!");
    } else {
      await fhirFetch("/api/patients", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setSuccessMessage("New patient registered successfully!");
    }

    setTimeout(() => setSuccessMessage(null), 3000);
    setIsModalOpen(false);
    setEditingPatient(null);
    setFormData({ given: "", family: "", birthDate: "", gender: "male" });
    fetchPatients();
  };

  const handleDelete = async () => {
    if (!patientToDelete) return;
    try {
      await fhirFetch(`/api/patients/${patientToDelete.id}`, {
        method: "DELETE"
      });
      setIsDeleteModalOpen(false);
      setPatientToDelete(null);
      fetchPatients();
    } catch (error) {
      console.error("Error deleting patient:", error);
    }
  };

  const openEdit = (e: React.MouseEvent, patient: Patient) => {
    e.stopPropagation();
    setEditingPatient(patient);
    setFormData({
      given: patient.name[0].given[0],
      family: patient.name[0].family,
      birthDate: patient.birthDate,
      gender: patient.gender
    });
    setIsModalOpen(true);
  };

  const openDelete = (e: React.MouseEvent, patient: Patient) => {
    e.stopPropagation();
    setPatientToDelete(patient);
    setIsDeleteModalOpen(true);
  };

  return (
    <div className="p-8 space-y-6 overflow-y-auto h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Patient Records</h2>
          <p className="text-slate-500">Manage and view all registered patients in the system.</p>
        </div>
        <div className="flex items-center gap-3">
          <AnimatePresence>
            {successMessage && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-green-50 text-green-700 px-4 py-2 rounded-xl border border-green-100 text-sm font-medium flex items-center gap-2"
              >
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                {successMessage}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all w-64"
            />
          </div>
          <button 
            onClick={() => { setEditingPatient(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/20 whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            <span className="font-semibold text-sm">Add Patient</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th 
                onClick={() => handleSort("name")}
                className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Patient Name
                  {sortConfig?.key === "name" && (
                    sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                  )}
                </div>
              </th>
              <th 
                onClick={() => handleSort("id")}
                className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  ID
                  {sortConfig?.key === "id" && (
                    sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                  )}
                </div>
              </th>
              <th 
                onClick={() => handleSort("gender")}
                className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Gender
                  {sortConfig?.key === "gender" && (
                    sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                  )}
                </div>
              </th>
              <th 
                onClick={() => handleSort("birthDate")}
                className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  DOB
                  {sortConfig?.key === "birthDate" && (
                    sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                  )}
                </div>
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPatients.map((patient) => (
              <tr 
                key={patient.id} 
                onClick={() => onSelectPatient(patient)}
                className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs uppercase">
                      {patient.name[0].given[0][0]}{patient.name[0].family[0]}
                    </div>
                    <span className="font-medium text-slate-900">{patient.name[0].given.join(" ")} {patient.name[0].family}</span>
                  </div>
                </td>
                <td className="p-4 text-sm text-slate-500 font-mono">
                  <div className="flex items-center gap-2">
                    {patient.id}
                    <button 
                      onClick={(e) => copyToClipboard(e, patient.id)}
                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-600 transition-all opacity-0 group-hover:opacity-100"
                      title="Copy ID"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border capitalize ${
                    patient.gender === 'male' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                    patient.gender === 'female' ? 'bg-pink-50 text-pink-600 border-pink-100' : 
                    'bg-slate-50 text-slate-600 border-slate-100'
                  }`}>
                    {patient.gender}
                  </span>
                </td>
                <td className="p-4 text-sm text-slate-600">{patient.birthDate}</td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={(e) => openEdit(e, patient)}
                      className="text-blue-600 hover:text-blue-800 font-semibold text-sm"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={(e) => openDelete(e, patient)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  </div>
                </td>
              </tr>
            ))}
            {filteredPatients.length === 0 && (
              <tr>
                <td colSpan={5} className="p-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Search className="w-8 h-8 opacity-20" />
                    <p className="text-sm">No patients found matching your search.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">{editingPatient ? "Edit Patient" : "Add New Patient"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Given Name</label>
                    <input 
                      required
                      value={formData.given}
                      onChange={(e) => setFormData({ ...formData, given: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Family Name</label>
                    <input 
                      required
                      value={formData.family}
                      onChange={(e) => setFormData({ ...formData, family: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Birth Date</label>
                  <input 
                    required
                    type="date"
                    value={formData.birthDate}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gender</label>
                  <select 
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="unknown">Unknown</option>
                  </select>
                </div>
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20"
                  >
                    {editingPatient ? "Save Changes" : "Register Patient"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Patient?</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to delete <span className="font-bold text-slate-900">{patientToDelete?.name[0].given[0]} {patientToDelete?.name[0].family}</span>? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-600/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MedicationsView = ({ patientId }: { patientId: string }) => {
  const [medications, setMedications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [medToDelete, setMedToDelete] = useState<any | null>(null);
  const [editingMed, setEditingMed] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    status: "active"
  });

  const fetchMedications = async () => {
    try {
      const res = await fhirFetch(`/api/patients/${patientId}/medications`);
      const data = await res.json();
      setMedications(data);
    } catch (error) {
      console.error("Error fetching medications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedications();
  }, [patientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: { text: formData.name },
      status: formData.status
    };

    if (editingMed) {
      await fhirFetch(`/api/patients/${patientId}/medications/${editingMed.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    } else {
      await fhirFetch(`/api/patients/${patientId}/medications`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    }

    setIsModalOpen(false);
    setEditingMed(null);
    setFormData({ name: "", status: "active" });
    fetchMedications();
  };

  const handleDelete = async () => {
    if (!medToDelete) return;
    try {
      await fhirFetch(`/api/patients/${patientId}/medications/${medToDelete.id}`, {
        method: "DELETE"
      });
      setIsDeleteModalOpen(false);
      setMedToDelete(null);
      fetchMedications();
    } catch (error) {
      console.error("Error deleting medication:", error);
    }
  };

  const openEdit = (med: any) => {
    setEditingMed(med);
    setFormData({
      name: med.code.text,
      status: med.status
    });
    setIsModalOpen(true);
  };

  const openDelete = (med: any) => {
    setMedToDelete(med);
    setIsDeleteModalOpen(true);
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading medications...</p>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medication Management</h2>
          <p className="text-slate-500">Manage active and past medications for the current patient context.</p>
        </div>
        <button 
          onClick={() => { setEditingMed(null); setFormData({ name: "", status: "active" }); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/20"
        >
          <Plus className="w-5 h-5" />
          <span className="font-semibold text-sm">Add Medication</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {medications.map((med) => (
          <motion.div 
            layout
            key={med.id}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-blue-50 rounded-xl">
                <Pill className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => openEdit(med)}
                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => openDelete(med)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h4 className="font-bold text-slate-900 text-lg mb-1">{med.code.text}</h4>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                med.status === 'active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}>
                {med.status}
              </span>
            </div>
          </motion.div>
        ))}
        {medications.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-slate-200 rounded-3xl">
            <Pill className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-400">No medications found for this patient.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">{editingMed ? "Edit Medication" : "Add Medication"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Medication Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Metformin 500mg"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  >
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="discontinued">Discontinued</option>
                    <option value="on-hold">On Hold</option>
                  </select>
                </div>
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20"
                  >
                    {editingMed ? "Update Medication" : "Add to Record"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Remove Medication?</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to remove <span className="font-bold text-slate-900">{medToDelete?.code.text}</span> from the patient's record?
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-600/20"
                >
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ConditionsView = ({ patientId }: { patientId: string }) => {
  const [conditions, setConditions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [conditionToDelete, setConditionToDelete] = useState<any | null>(null);
  const [editingCondition, setEditingCondition] = useState<any | null>(null);
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    onsetDate: new Date().toISOString().split('T')[0],
    status: "active"
  });

  const fetchConditions = async () => {
    try {
      const res = await fhirFetch(`/api/patients/${patientId}/conditions`);
      const data = await res.json();
      setConditions(data);
    } catch (error) {
      console.error("Error fetching conditions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConditions();
  }, [patientId]);

  const filteredConditions = showOnlyActive 
    ? conditions.filter(c => c.clinicalStatus?.coding?.[0]?.code === 'active')
    : conditions;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: { text: formData.name },
      onsetDateTime: formData.onsetDate,
      clinicalStatus: { coding: [{ code: formData.status }] }
    };

    if (editingCondition) {
      await fhirFetch(`/api/patients/${patientId}/conditions/${editingCondition.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    } else {
      await fhirFetch(`/api/patients/${patientId}/conditions`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    }

    setIsModalOpen(false);
    setEditingCondition(null);
    setFormData({ name: "", onsetDate: new Date().toISOString().split('T')[0], status: "active" });
    fetchConditions();
  };

  const handleDelete = async () => {
    if (!conditionToDelete) return;
    try {
      await fhirFetch(`/api/patients/${patientId}/conditions/${conditionToDelete.id}`, {
        method: "DELETE"
      });
      setIsDeleteModalOpen(false);
      setConditionToDelete(null);
      fetchConditions();
    } catch (error) {
      console.error("Error deleting condition:", error);
    }
  };

  const openEdit = (condition: any) => {
    setEditingCondition(condition);
    setFormData({
      name: condition.code.text,
      onsetDate: condition.onsetDateTime || new Date().toISOString().split('T')[0],
      status: condition.clinicalStatus?.coding?.[0]?.code || "active"
    });
    setIsModalOpen(true);
  };

  const openDelete = (condition: any) => {
    setConditionToDelete(condition);
    setIsDeleteModalOpen(true);
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading conditions...</p>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Condition Management</h2>
          <p className="text-slate-500">Track and manage patient diagnoses and clinical conditions.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2">
            <label className="text-sm font-medium text-slate-600 flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={showOnlyActive}
                onChange={(e) => setShowOnlyActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Active Only
            </label>
          </div>
          <button 
            onClick={() => { setEditingCondition(null); setFormData({ name: "", onsetDate: new Date().toISOString().split('T')[0], status: "active" }); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus className="w-5 h-5" />
            <span className="font-semibold text-sm">Add Condition</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredConditions.map((condition) => (
          <motion.div 
            layout
            key={condition.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                condition.clinicalStatus?.coding?.[0]?.code === 'active' 
                  ? 'bg-green-50 text-green-600' 
                  : 'bg-slate-100 text-slate-500'
              }`}>
                {condition.clinicalStatus?.coding?.[0]?.code || 'unknown'}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => openEdit(condition)}
                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => openDelete(condition)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{condition.code.text}</h3>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Calendar className="w-4 h-4" />
              <span>Onset: {condition.onsetDateTime || 'Not recorded'}</span>
            </div>
          </motion.div>
        ))}
        {filteredConditions.length === 0 && (
          <div className="col-span-full p-12 text-center text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
            {showOnlyActive ? "No active conditions found." : "No conditions found for this patient."}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">{editingCondition ? "Edit Condition" : "Add Condition"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Condition Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Type 2 Diabetes"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Onset Date</label>
                  <input 
                    required
                    type="date"
                    value={formData.onsetDate}
                    onChange={(e) => setFormData({ ...formData, onsetDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  >
                    <option value="active">Active</option>
                    <option value="resolved">Resolved</option>
                    <option value="remission">Remission</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20"
                  >
                    {editingCondition ? "Update Condition" : "Add to Record"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Remove Condition?</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to remove <span className="font-bold text-slate-900">{conditionToDelete?.code.text}</span> from the patient's record?
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-600/20"
                >
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const LabsView = ({ patientId }: { patientId: string }) => {
  const [labs, setLabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [labToDelete, setLabToDelete] = useState<any | null>(null);
  const [editingLab, setEditingLab] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    value: "",
    unit: "",
    date: new Date().toISOString().split('T')[0]
  });

  const fetchLabs = async () => {
    try {
      const res = await fhirFetch(`/api/patients/${patientId}/labs`);
      const data = await res.json();
      setLabs(data);
    } catch (error) {
      console.error("Error fetching labs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
  }, [patientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: { text: formData.name },
      valueQuantity: { value: parseFloat(formData.value), unit: formData.unit },
      effectiveDateTime: formData.date
    };

    if (editingLab) {
      await fhirFetch(`/api/patients/${patientId}/labs/${editingLab.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    } else {
      await fhirFetch(`/api/patients/${patientId}/labs`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    }

    setIsModalOpen(false);
    setEditingLab(null);
    setFormData({ name: "", value: "", unit: "", date: new Date().toISOString().split('T')[0] });
    fetchLabs();
  };

  const handleDelete = async () => {
    if (!labToDelete) return;
    try {
      await fhirFetch(`/api/patients/${patientId}/labs/${labToDelete.id}`, {
        method: "DELETE"
      });
      setIsDeleteModalOpen(false);
      setLabToDelete(null);
      fetchLabs();
    } catch (error) {
      console.error("Error deleting lab:", error);
    }
  };

  const openEdit = (lab: any) => {
    setEditingLab(lab);
    setFormData({
      name: lab.code.text,
      value: lab.valueQuantity.value.toString(),
      unit: lab.valueQuantity.unit,
      date: lab.effectiveDateTime
    });
    setIsModalOpen(true);
  };

  const openDelete = (lab: any) => {
    setLabToDelete(lab);
    setIsDeleteModalOpen(true);
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading lab results...</p>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Lab Results Management</h2>
          <p className="text-slate-500">Add and manage clinical laboratory observations.</p>
        </div>
        <button 
          onClick={() => { setEditingLab(null); setFormData({ name: "", value: "", unit: "", date: new Date().toISOString().split('T')[0] }); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/20"
        >
          <Plus className="w-5 h-5" />
          <span className="font-semibold text-sm">Add Lab Result</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Test Name</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Result</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {labs.map((lab) => (
              <tr key={lab.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="p-4">
                  <span className="font-medium text-slate-900">{lab.code.text}</span>
                </td>
                <td className="p-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold text-slate-900">{lab.valueQuantity.value}</span>
                    <span className="text-xs text-slate-500">{lab.valueQuantity.unit}</span>
                  </div>
                </td>
                <td className="p-4 text-sm text-slate-600">{lab.effectiveDateTime}</td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={() => openEdit(lab)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => openDelete(lab)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {labs.length === 0 && (
              <tr>
                <td colSpan={4} className="p-12 text-center text-slate-400">
                  No lab results found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">{editingLab ? "Edit Lab Result" : "Add Lab Result"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Test Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. HbA1c"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Value</label>
                    <input 
                      required
                      type="number"
                      step="0.1"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      placeholder="7.5"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unit</label>
                    <input 
                      required
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      placeholder="%"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Effective Date</label>
                  <input 
                    required
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20"
                  >
                    {editingLab ? "Update Result" : "Add Result"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Lab Result?</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to delete the <span className="font-bold text-slate-900">{labToDelete?.code.text}</span> result?
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-600/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === "patients") {
      setSelectedPatient(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Sidebar activeTab={activeTab} setActiveTab={handleTabChange} />
      <div className="flex-1 flex flex-col min-w-0">
        <PatientHeader activePatient={selectedPatient} />
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-hidden">
            {activeTab === "dashboard" ? (
              <Dashboard />
            ) : activeTab === "patients" ? (
              selectedPatient ? (
                <PatientDetailView 
                  patientId={selectedPatient.id} 
                  onBack={() => setSelectedPatient(null)} 
                />
              ) : (
                <PatientsView onSelectPatient={setSelectedPatient} />
              )
            ) : activeTab === "conditions" ? (
              <ConditionsView patientId={selectedPatient?.id || SHARP_CONTEXT.patientId} />
            ) : activeTab === "medications" ? (
              <MedicationsView patientId={selectedPatient?.id || SHARP_CONTEXT.patientId} />
            ) : activeTab === "reports" ? (
              <LabsView patientId={selectedPatient?.id || SHARP_CONTEXT.patientId} />
            ) : (
              <div className="p-12 text-center text-slate-400">
                <p>Module coming soon...</p>
              </div>
            )}
          </div>
          <div className="w-[450px] border-l border-slate-200 bg-white shadow-2xl z-10">
            <ChatInterface />
          </div>
        </div>
      </div>
    </div>
  );
}
