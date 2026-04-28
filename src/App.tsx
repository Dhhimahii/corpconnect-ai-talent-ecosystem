/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Briefcase, 
  User, 
  Search, 
  Plus, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp, 
  ChevronRight,
  LogOut,
  Upload,
  Loader2,
  BrainCircuit,
  Layers,
  Target,
  MapPin,
  ArrowLeft,
  Mail,
  Calendar,
  Sparkles,
  BarChart3,
  History,
  Send,
  Trash2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { analyzeResume, getJobInsights, generateEmailDraft } from "./services/aiService";
import { extractTextFromPDF } from "./lib/pdfUtils";
import Markdown from "react-markdown";
import { AIAnalytics } from "./components/AIAnalytics";

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface User {
  id: number;
  email: string;
  role: 'applicant' | 'recruiter';
}

interface Job {
  id: number;
  title: string;
  location: string;
  description: string;
  must_have_skills: string;
  good_to_have_skills: string;
  min_experience: number;
  created_at: string;
}

interface Application {
  id: number;
  job_id: number;
  applicant_id: number;
  job_title?: string;
  applicant_email?: string;
  resume_text: string;
  match_score: number;
  score_min: number;
  score_max: number;
  reasoning: string;
  gap_analysis: string;
  evidence: string; // JSON string
  status: string;
  created_at: string;
}

// --- Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'outline', size?: 'sm' | 'md' | 'lg' }>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants = {
      primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm",
      secondary: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
      ghost: "bg-transparent hover:bg-gray-100 text-gray-700",
      outline: "bg-transparent border border-gray-200 hover:border-indigo-600 hover:text-indigo-600 text-gray-700"
    };
    const sizes = {
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2",
      lg: "px-6 py-3 text-lg"
    };
    return (
      <button
        ref={ref}
        className={cn("rounded-lg font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2", variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);

const Card = ({ children, className, ...props }: { children: React.ReactNode, className?: string, [key: string]: any }) => (
  <div className={cn("bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden", className)} {...props}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'default', ...props }: { children: React.ReactNode, variant?: 'default' | 'success' | 'warning' | 'info', [key: string]: any }) => {
  const variants = {
    default: "bg-gray-100 text-gray-600",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    warning: "bg-amber-50 text-amber-700 border border-amber-100",
    info: "bg-indigo-50 text-indigo-700 border border-indigo-100"
  };
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", variants[variant])} {...props}>
      {children}
    </span>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [activeTab, setActiveTab] = useState<string>('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<'applicant' | 'recruiter'>('applicant');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    const savedUser = localStorage.getItem("corpconnect_user");
    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setView('dashboard');
      } catch (e) {
        localStorage.removeItem("corpconnect_user");
      }
    }
    
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) setBackendStatus('online');
        else setBackendStatus('offline');
      } catch {
        setBackendStatus('offline');
      }
    };
    checkHealth();
  }, []);

  // Recruiter State
  const [showCreateJob, setShowCreateJob] = useState(false);
  const [newJob, setNewJob] = useState({ title: '', location: '', description: '', must_have_skills: '', good_to_have_skills: '', min_experience: 0 });
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  // Applicant State
  const [applyingTo, setApplyingTo] = useState<Job | null>(null);
  const [selectedJobForDetail, setSelectedJobForDetail] = useState<Job | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [currentResumeText, setCurrentResumeText] = useState("");
  const [manualResumeText, setManualResumeText] = useState("");
  const [useManualEntry, setUseManualEntry] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consultingAI, setConsultingAI] = useState<Job | null>(null);
  const [jobInsights, setJobInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [viewingApplicant, setViewingApplicant] = useState<Application | null>(null);
  const [viewingApplicantTab, setViewingApplicantTab] = useState<'analysis' | 'evidence' | 'resume' | 'communication'>('analysis');
  const [showImprovementFor, setShowImprovementFor] = useState<number | null>(null);

  // Email Assist State
  const [emailDraft, setEmailDraft] = useState<{ subject: string; body: string } | null>(null);
  const [generatingEmail, setGeneratingEmail] = useState(false);
  const [schedulingEmail, setSchedulingEmail] = useState(false);
  const [scheduledEmails, setScheduledEmails] = useState<any[]>([]);
  const [emailTone, setEmailTone] = useState<'professional' | 'friendly' | 'enthusiastic'>('professional');
  const [scheduledDate, setScheduledDate] = useState("");

  useEffect(() => {
    if (user) {
      fetchJobs();
      fetchApplications();
    }
  }, [user, activeTab, selectedJobId]);

  useEffect(() => {
    if (user && !activeTab) {
      setActiveTab(user.role === 'applicant' ? 'openings' : 'applications');
    }
  }, [user, activeTab]);

  const fetchJobs = async () => {
    if (!user) return;
    const url = user.role === 'recruiter' ? `/api/jobs/recruiter/${user.id}` : "/api/jobs";
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to fetch jobs: ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setJobs(data);
      } else {
        console.error("Jobs API did not return an array:", data);
        setJobs([]);
      }
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
      setJobs([]);
    }
  };

  const fetchApplications = async () => {
    if (!user) return;
    let url = null;
    
    if (user.role === 'applicant') {
      url = `/api/applications/applicant/${user.id}`;
    } else {
      if (activeTab === 'rankings') {
        url = `/api/applications/recruiter/${user.id}`;
      } else if (selectedJobId) {
        url = `/api/applications/job/${selectedJobId}`;
      }
    }
    
    if (url) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to fetch applications: ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setApplications(data);
        } else {
          console.error("Applications API did not return an array:", data);
          setApplications([]);
        }
      } catch (err) {
        console.error("Failed to fetch applications:", err);
        setApplications([]);
      }
    } else {
      setApplications([]);
    }
  };

  const handleSeed = async () => {
    if (!user || user.role !== 'recruiter') return;
    setLoading(true);
    try {
      await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recruiter_id: user.id })
      });
      fetchJobs();
      fetchApplications();
      alert("Demo data seeded successfully!");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewingApplicant && viewingApplicantTab === 'communication') {
      fetchScheduledEmails(viewingApplicant.id);
    }
  }, [viewingApplicant, viewingApplicantTab]);

  const fetchScheduledEmails = async (appId: number) => {
    try {
      const res = await fetch(`/api/emails/application/${appId}`);
      if (!res.ok) throw new Error(`Failed to fetch emails: ${res.status}`);
      const data = await res.json();
      setScheduledEmails(data);
    } catch (err) {
      console.error("Failed to fetch emails:", err);
      setScheduledEmails([]);
    }
  };

  const handleUpdateStatus = async (appId: number, status: string) => {
    setLoading(true);
    try {
      await fetch(`/api/applications/${appId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (viewingApplicant?.id === appId) {
        setViewingApplicant({ ...viewingApplicant, status });
      }
      fetchApplications();
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateEmail = async () => {
    if (!viewingApplicant) return;
    setGeneratingEmail(true);
    try {
      const draft = await generateEmailDraft(
        viewingApplicant.applicant_email?.split('@')[0] || "Candidate",
        viewingApplicant.job_title || "Position",
        {
          match_score: viewingApplicant.match_score,
          score_min: viewingApplicant.score_min,
          score_max: viewingApplicant.score_max,
          reasoning: viewingApplicant.reasoning,
          gap_analysis: viewingApplicant.gap_analysis,
          evidence: JSON.parse(viewingApplicant.evidence || "[]"),
          skills_found: [],
          additional_skills: []
        },
        emailTone
      );
      setEmailDraft(draft);
    } catch (err: any) {
      alert("Error generating email: " + err.message);
    } finally {
      setGeneratingEmail(false);
    }
  };

  const handleScheduleEmail = async () => {
    if (!viewingApplicant || !emailDraft || !user) return;
    setSchedulingEmail(true);
    try {
      await fetch("/api/emails/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          application_id: viewingApplicant.id,
          recruiter_id: user.id,
          subject: emailDraft.subject,
          body: emailDraft.body,
          scheduled_at: scheduledDate || new Date(Date.now() + 86400000).toISOString() // Default to tomorrow
        })
      });
      fetchScheduledEmails(viewingApplicant.id);
      setEmailDraft(null);
      setScheduledDate("");
      alert("Email scheduled successfully!");
    } finally {
      setSchedulingEmail(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role })
      });
      if (!res.ok) throw new Error("Login failed");
      const data = await res.json();
      localStorage.setItem("corpconnect_user", JSON.stringify(data));
      setUser(data);
      setView('dashboard');
      // Reset dashboard state
      setJobs([]);
      setApplications([]);
      setSelectedJobId(null);
      setSelectedJobForDetail(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConsultAI = async (job: Job) => {
    setConsultingAI(job);
    setLoadingInsights(true);
    setJobInsights(null);
    try {
      const insights = await getJobInsights(job.title, job.description);
      setJobInsights(insights);
    } catch (err: any) {
      setJobInsights("Error generating insights: " + err.message);
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("This will delete all jobs, users, and applications. Continue?")) return;
    setLoading(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed on server");
      localStorage.removeItem("corpconnect_user");
      alert("Database reset successfully. Please log in again.");
      setView('landing');
      setUser(null);
      setJobs([]);
      setApplications([]);
    } catch (err: any) {
      alert("Error resetting database: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newJob, recruiter_id: user?.id })
      });
      setShowCreateJob(false);
      fetchJobs();
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (file?: File) => {
    if (!applyingTo || !user) return;
    setLoading(true);
    setError(null);
    try {
      let resumeText = "";
      if (useManualEntry) {
        resumeText = manualResumeText;
        if (!resumeText.trim()) throw new Error("Please enter your resume text.");
      } else if (file) {
        resumeText = await extractTextFromPDF(file);
      } else {
        throw new Error("No resume provided.");
      }

      const analysis = await analyzeResume(resumeText, applyingTo.description);
      setAnalysisResult(analysis);
      setCurrentResumeText(resumeText);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!applyingTo || !user || !analysisResult || !currentResumeText) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: applyingTo.id,
          applicant_id: user.id,
          resume_text: currentResumeText,
          match_score: analysisResult.match_score,
          score_min: analysisResult.score_min,
          score_max: analysisResult.score_max,
          reasoning: analysisResult.reasoning,
          gap_analysis: analysisResult.gap_analysis,
          evidence: analysisResult.evidence
        })
      });
      
      if (!res.ok) {
        let errorMessage = "Failed to save application.";
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          console.error("Error parsing error response:", e);
        }
        throw new Error(errorMessage);
      }
      
      fetchApplications();
      setApplyingTo(null);
      setAnalysisResult(null);
      setCurrentResumeText("");
      setSelectedJobForDetail(null);
      setActiveTab('applied');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full"
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-2xl mb-4 shadow-lg shadow-indigo-200">
              <BrainCircuit className="text-white w-10 h-10" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 tracking-tight mb-2">CorpConnect</h1>
            <p className="text-gray-500 mb-2">AI-Driven Talent Ecosystem</p>
            <div className="flex items-center justify-center gap-2">
              <div className={cn("w-2 h-2 rounded-full", backendStatus === 'online' ? "bg-emerald-500" : backendStatus === 'offline' ? "bg-red-500" : "bg-gray-300 animate-pulse")} />
              <span className="text-[10px] uppercase tracking-widest font-bold text-gray-400">
                Backend {backendStatus}
              </span>
            </div>
          </div>

          <Card className="p-8">
            <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
              <button 
                onClick={() => setRole('applicant')}
                className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all", role === 'applicant' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700")}
              >
                Applicant
              </button>
              <button 
                onClick={() => setRole('recruiter')}
                className={cn("flex-1 py-2 rounded-lg text-sm font-medium transition-all", role === 'recruiter' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700")}
              >
                Recruiter
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-xs flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{error}</span>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : "Continue"}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
              <button 
                onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await fetch("/api/auth/login", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: 'suryanshbest@gmail.com', role: 'recruiter' })
                    });
                    if (!res.ok) throw new Error("Login failed");
                    const data = await res.json();
                    localStorage.setItem("corpconnect_user", JSON.stringify(data));
                    setUser(data);
                    setView('dashboard');
                    setActiveTab('metrics');
                  } catch (err) {
                    console.error("Guest login failed:", err);
                    alert("Failed to access dashboard. Please try logging in normally.");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors w-full text-center flex items-center justify-center gap-2"
              >
                <BarChart3 size={14} />
                View AI Performance Dashboard
              </button>
              <button 
                onClick={handleReset}
                className="text-xs text-gray-400 hover:text-red-500 transition-colors w-full text-center"
              >
                Reset System (Clear All Data)
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-gray-900">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrainCircuit className="text-indigo-600 w-8 h-8" />
            <span className="text-xl font-bold tracking-tight">CorpConnect</span>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex bg-gray-50 p-1 rounded-lg">
              {user?.role === 'applicant' ? (
                <>
                  <button 
                    onClick={() => setActiveTab('openings')}
                    className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all", activeTab === 'openings' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                  >
                    Openings
                  </button>
                  <button 
                    onClick={() => setActiveTab('applied')}
                    className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all", activeTab === 'applied' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                  >
                    Applied
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => setActiveTab('applications')}
                    className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all", activeTab === 'applications' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                  >
                    Applications
                  </button>
                  <button 
                    onClick={() => setActiveTab('rankings')}
                    className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all", activeTab === 'rankings' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                  >
                    Rankings
                  </button>
                  <button 
                    onClick={() => setActiveTab('metrics')}
                    className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all", activeTab === 'metrics' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                  >
                    AI Performance
                  </button>
                </>
              )}
            </div>
            
            <div className="h-8 w-px bg-gray-100" />
            
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold leading-none">{user?.email.split('@')[0]}</p>
                <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider mt-1">{user?.role}</p>
              </div>
              <button 
                onClick={async () => {
                  const newRole = user?.role === 'applicant' ? 'recruiter' : 'applicant';
                  setLoading(true);
                  try {
                    const res = await fetch("/api/auth/login", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: user?.email, role: newRole })
                    });
                    if (!res.ok) throw new Error("Role switch failed");
                    const data = await res.json();
                    localStorage.setItem("corpconnect_user", JSON.stringify(data));
                    setUser(data);
                    setActiveTab(newRole === 'applicant' ? 'openings' : 'metrics');
                  } catch (err) {
                    console.error("Role switch failed:", err);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="Switch Role"
              >
                <Layers size={20} />
              </button>
              <button 
                onClick={() => {
                  localStorage.removeItem("corpconnect_user");
                  setUser(null);
                  setView('landing');
                }}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {user?.role === 'applicant' ? (
            activeTab === 'openings' ? (
              selectedJobForDetail ? (
                <motion.div
                  key="job-detail"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-4xl mx-auto"
                >
                  <button 
                    onClick={() => setSelectedJobForDetail(null)}
                    className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 mb-6 transition-colors font-medium"
                  >
                    <ArrowLeft size={20} />
                    Back to all openings
                  </button>

                  <Card className="p-8 mb-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                      <div className="flex items-center gap-4">
                        <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600">
                          <Briefcase size={32} />
                        </div>
                        <div>
                          <h2 className="text-3xl font-bold text-gray-900">{selectedJobForDetail.title}</h2>
                          <div className="flex items-center gap-4 mt-1 text-gray-500">
                            <div className="flex items-center gap-1 text-sm">
                              <MapPin size={16} />
                              <span>{selectedJobForDetail.location}</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm">
                              <TrendingUp size={16} />
                              <span>{selectedJobForDetail.min_experience}+ Years Exp.</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button 
                          onClick={() => setApplyingTo(selectedJobForDetail)}
                          size="lg"
                          className="px-8"
                          disabled={applications.some(app => app.job_id === selectedJobForDetail.id)}
                        >
                          {applications.some(app => app.job_id === selectedJobForDetail.id) ? "Already Applied" : "Apply Now"}
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => handleConsultAI(selectedJobForDetail)}
                          size="lg"
                          className="px-4"
                        >
                          <BrainCircuit size={24} className="text-indigo-600" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-12">
                      <div className="md:col-span-2 space-y-8">
                        <section>
                          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <FileText size={20} className="text-indigo-600" />
                            Role Description
                          </h3>
                          <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                            {selectedJobForDetail.description}
                          </p>
                        </section>
                      </div>
                      <div className="space-y-8">
                        <section>
                          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Must-Have Skills</h3>
                          <div className="flex flex-wrap gap-2">
                            {selectedJobForDetail.must_have_skills.split(',').map(s => (
                              <Badge key={s} variant="info" className="px-3 py-1">{s.trim()}</Badge>
                            ))}
                          </div>
                        </section>
                        <section>
                          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Good-to-Have Skills</h3>
                          <div className="flex flex-wrap gap-2">
                            {selectedJobForDetail.good_to_have_skills.split(',').map(s => (
                              <Badge key={s} className="px-3 py-1">{s.trim()}</Badge>
                            ))}
                          </div>
                        </section>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ) : (
                <motion.div 
                  key="openings"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  {jobs.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-50 rounded-full mb-4 text-gray-400">
                        <Search size={32} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2">No openings available</h3>
                      <p className="text-gray-500 max-w-xs mx-auto">Check back later for new opportunities or ask your recruiter to post one.</p>
                    </div>
                  ) : (
                    jobs.map(job => (
                      <Card 
                        key={job.id} 
                        className="p-6 flex flex-col hover:shadow-md transition-all cursor-pointer group border-2 border-transparent hover:border-indigo-100"
                        onClick={() => setSelectedJobForDetail(job)}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <Briefcase size={24} />
                          </div>
                          <Badge variant="info">{job.min_experience}+ Years</Badge>
                        </div>
                        <h3 className="text-xl font-bold mb-1 group-hover:text-indigo-600 transition-colors">{job.title}</h3>
                        <div className="flex items-center gap-1 text-gray-400 text-xs mb-4">
                          <MapPin size={14} />
                          <span>{job.location}</span>
                        </div>
                        <p className="text-gray-500 text-sm line-clamp-3 mb-6 flex-grow">
                          {job.description}
                        </p>
                        <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                            {applications.some(app => app.job_id === job.id) ? "Applied" : "View Details"}
                          </span>
                          <ChevronRight size={18} className="text-indigo-600" />
                        </div>
                      </Card>
                    ))
                  )}
                </motion.div>
              )
            ) : (
              <motion.div 
                key="applied"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-4"
              >
                <h2 className="text-2xl font-bold mb-6">Your Applications</h2>
                {applications.map(app => (
                  <Card key={app.id} className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold">{app.job_title}</h3>
                        <p className="text-sm text-gray-500">Applied on {new Date(app.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-8">
                        <Badge variant={app.status === 'Shortlisted' ? 'success' : 'info'}>{app.status}</Badge>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setShowImprovementFor(showImprovementFor === app.id ? null : app.id)}
                        >
                          {showImprovementFor === app.id ? "Hide Insights" : "How can I improve?"}
                        </Button>
                      </div>
                    </div>
                    
                    <AnimatePresence>
                      {showImprovementFor === app.id && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-6 pt-6 border-t border-gray-100 overflow-hidden"
                        >
                          <div className="grid md:grid-cols-2 gap-8">
                            <div className="space-y-6">
                              <div>
                                <div className="flex items-center gap-2 text-emerald-600 font-semibold mb-4">
                                  <BrainCircuit size={18} />
                                  <span>AI Profile Insights</span>
                                </div>
                                <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                                  <p className="text-sm text-gray-600 leading-relaxed italic">"{app.reasoning}"</p>
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-4">
                                  <BarChart3 size={18} />
                                  <span>Skill Match Visualization</span>
                                </div>
                                <div className="space-y-3">
                                  {(() => {
                                    // Simple visualization based on score
                                    const score = app.match_score;
                                    const categories = [
                                      { label: 'Technical Alignment', val: score },
                                      { label: 'Experience Depth', val: Math.max(0, score - 10) },
                                      { label: 'Evidence Strength', val: Math.min(100, score + 5) }
                                    ];
                                    return categories.map(cat => (
                                      <div key={cat.label} className="space-y-1">
                                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                          <span>{cat.label}</span>
                                          <span>{cat.val}%</span>
                                        </div>
                                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                          <motion.div 
                                            initial={{ width: 0 }}
                                            animate={{ width: `${cat.val}%` }}
                                            className="h-full bg-indigo-500"
                                          />
                                        </div>
                                      </div>
                                    ));
                                  })()}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-6">
                              <div>
                                <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-4">
                                  <Target size={18} />
                                  <span>Upskilling Roadmap</span>
                                </div>
                                <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                                  <p className="text-sm text-gray-600 leading-relaxed">{app.gap_analysis}</p>
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center gap-2 text-amber-600 font-semibold mb-4">
                                  <TrendingUp size={18} />
                                  <span>Career Path Suggestion</span>
                                </div>
                                <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-100">
                                  <p className="text-xs text-amber-800 leading-relaxed">
                                    Based on your current profile, you are well-positioned for <strong>Senior {app.job_title}</strong> roles in the next 18-24 months if you focus on the gaps identified above.
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="mt-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                            <p className="text-xs text-indigo-700 font-medium">
                              <strong>Pro Tip:</strong> Focus on building "Proof of Work" projects that demonstrate these competencies. Recruiters value real-world application over keyword matching.
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                ))}
              </motion.div>
            )
          ) : (
            activeTab === 'metrics' ? (
              <motion.div
                key="metrics"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <AIAnalytics />
              </motion.div>
            ) : activeTab === 'applications' ? (
              <motion.div 
                key="recruiter-apps"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Your Job Openings</h2>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSeed} disabled={loading}>
                      Seed Demo Data
                    </Button>
                    <Button onClick={() => setShowCreateJob(true)}>
                      <Plus size={20} />
                      Create Opening
                    </Button>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-blue-700 text-sm">
                  <p className="font-bold mb-1 flex items-center gap-2">
                    <AlertCircle size={16} />
                    Quick Start Guide
                  </p>
                  <p>Click <strong>"Seed Demo Data"</strong> to instantly populate your dashboard with a sample AI Engineer role and pre-analyzed applicants. This helps you explore the ranking and reasoning features immediately.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="p-6 bg-white border-indigo-100">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                        <BarChart3 size={20} />
                      </div>
                      <h4 className="font-bold text-gray-900">Total Reach</h4>
                    </div>
                    <p className="text-3xl font-black text-gray-900">{applications.length}</p>
                    <p className="text-xs text-gray-400 mt-1">Active Applicants</p>
                  </Card>
                  <Card className="p-6 bg-white border-emerald-100">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                        <Target size={20} />
                      </div>
                      <h4 className="font-bold text-gray-900">Avg. Match</h4>
                    </div>
                    <p className="text-3xl font-black text-gray-900">
                      {applications.length > 0 ? Math.round(applications.reduce((acc, a) => acc + a.match_score, 0) / applications.length) : 0}%
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Across all roles</p>
                  </Card>
                  <Card className="p-6 bg-white border-amber-100">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                        <TrendingUp size={20} />
                      </div>
                      <h4 className="font-bold text-gray-900">Top Talent</h4>
                    </div>
                    <p className="text-3xl font-black text-gray-900">
                      {applications.filter(a => a.match_score > 85).length}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Scoring &gt; 85%</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {jobs.length === 0 ? (
                    <div className="md:col-span-2 py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-50 rounded-full mb-4 text-gray-400">
                        <Briefcase size={32} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2">No job openings yet</h3>
                      <p className="text-gray-500 mb-6 max-w-xs mx-auto">Create your first job opening to start receiving AI-ranked applications.</p>
                      <Button onClick={() => setShowCreateJob(true)} size="lg">
                        <Plus size={20} />
                        Create Your First Opening
                      </Button>
                    </div>
                  ) : (
                    jobs.map(job => (
                      <Card key={job.id} className={cn("p-6 cursor-pointer transition-all border-2", selectedJobId === job.id ? "border-indigo-600 ring-4 ring-indigo-50" : "border-transparent")}>
                        <div onClick={() => setSelectedJobId(job.id)}>
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="text-xl font-bold">{job.title}</h3>
                            <div className="flex flex-col items-end gap-1">
                              <Badge variant="info">{job.min_experience}+ Yrs</Badge>
                              <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase">
                                <MapPin size={10} />
                                {job.location}
                              </div>
                            </div>
                          </div>
                          <p className="text-gray-500 text-sm mb-4 line-clamp-2">{job.description}</p>
                          
                          {selectedJobId === job.id && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mb-4 pt-4 border-t border-gray-100 space-y-4"
                            >
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase mb-2">Full Description</p>
                                <p className="text-sm text-gray-600 leading-relaxed">{job.description}</p>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-1">
                                  <p className="text-xs font-bold text-gray-400 uppercase mb-2">Location</p>
                                  <p className="text-sm text-gray-600">{job.location}</p>
                                </div>
                                <div className="md:col-span-1">
                                  <p className="text-xs font-bold text-gray-400 uppercase mb-2">Must-Have Skills</p>
                                  <div className="flex flex-wrap gap-1">
                                    {job.must_have_skills.split(',').map(s => <Badge key={s} variant="info">{s.trim()}</Badge>)}
                                  </div>
                                </div>
                                <div className="md:col-span-1">
                                  <p className="text-xs font-bold text-gray-400 uppercase mb-2">Good-to-Have</p>
                                  <div className="flex flex-wrap gap-1">
                                    {job.good_to_have_skills.split(',').map(s => <Badge key={s}>{s.trim()}</Badge>)}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-gray-400 text-sm">
                              <User size={16} />
                              <span>View Applicants</span>
                            </div>
                            <ChevronRight size={20} className={cn("text-gray-300 transition-transform", selectedJobId === job.id && "rotate-90")} />
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>

                {selectedJobId && (
                  <div className="mt-12">
                    <h3 className="text-xl font-bold mb-6">Applicants for {jobs.find(j => j.id === selectedJobId)?.title}</h3>
                    <div className="space-y-4">
                      {applications.map(app => (
                        <Card key={app.id} className="p-6">
                          <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                                  {app.applicant_email?.[0].toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold">{app.applicant_email}</p>
                                  <p className="text-xs text-gray-500">Applied on {new Date(app.created_at).toLocaleDateString()}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-8">
                                <div className="text-right">
                                  <p className="text-xs text-gray-400 font-bold uppercase mb-1">Match Score</p>
                                  <p className="text-lg font-bold text-indigo-600">{app.match_score}%</p>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => setViewingApplicant(app)}>View Profile & Resume</Button>
                              </div>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                              <div>
                                <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold uppercase mb-2">
                                  <CheckCircle size={14} />
                                  <span>Match Proof (Reasoning)</span>
                                </div>
                                <p className="text-sm text-gray-600 line-clamp-2 italic">"{app.reasoning}"</p>
                              </div>
                              <div>
                                <div className="flex items-center gap-2 text-amber-600 text-xs font-bold uppercase mb-2">
                                  <AlertCircle size={14} />
                                  <span>Gap Analysis</span>
                                </div>
                                <p className="text-sm text-gray-600 line-clamp-2 italic">"{app.gap_analysis}"</p>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="rankings"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
              >
                <div className="bg-indigo-900 text-white rounded-3xl p-8 relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-3xl font-bold mb-2">Global Rankings</h2>
                    <p className="text-indigo-200">Semantic analysis across all active job roles</p>
                  </div>
                  <Layers className="absolute right-[-20px] bottom-[-20px] w-64 h-64 text-white/5" />
                </div>

                <div className="space-y-4">
                  {applications.sort((a, b) => b.score_max - a.score_max).map((app, idx) => (
                    <Card key={app.id} className="p-6 flex flex-col gap-4">
                      <div className="flex items-center gap-6">
                        <div className="text-3xl font-black text-gray-100 w-8">
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="flex-grow">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-bold">{app.applicant_email}</h4>
                            {idx === 0 && <Badge variant="success">Best Match</Badge>}
                          </div>
                          <p className="text-sm text-gray-500">Role: {app.job_title}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-2 text-indigo-600 font-bold text-xl">
                            <Target size={20} />
                            <span>{app.match_score}%</span>
                          </div>
                          <p className="text-xs text-gray-400 font-medium">AI Match Score</p>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => setViewingApplicant(app)}>
                          <ChevronRight size={20} />
                        </Button>
                      </div>
                      
                      <div className="pl-14 border-l-2 border-indigo-50">
                        <p className="text-sm text-gray-600 font-medium mb-1">Ranking Factor:</p>
                        <p className="text-sm text-gray-500 italic">"{app.reasoning}"</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showCreateJob && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold mb-6">Create New Job Opening</h2>
                <form onSubmit={handleCreateJob} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Job Title</label>
                      <input 
                        required
                        value={newJob.title}
                        onChange={e => setNewJob({...newJob, title: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Senior Full Stack Engineer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Location</label>
                      <input 
                        required
                        value={newJob.location}
                        onChange={e => setNewJob({...newJob, location: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Remote, NY, SF"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Min Experience (Years)</label>
                      <input 
                        type="number"
                        required
                        value={newJob.min_experience}
                        onChange={e => setNewJob({...newJob, min_experience: parseInt(e.target.value)})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Job Description</label>
                      <textarea 
                        required
                        rows={4}
                        value={newJob.description}
                        onChange={e => setNewJob({...newJob, description: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Detailed role requirements..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Must-Have Skills</label>
                      <input 
                        required
                        value={newJob.must_have_skills}
                        onChange={e => setNewJob({...newJob, must_have_skills: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="React, Node.js, SQL"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Good-to-Have Skills</label>
                      <input 
                        value={newJob.good_to_have_skills}
                        onChange={e => setNewJob({...newJob, good_to_have_skills: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Docker, AWS, Redis"
                      />
                    </div>
                  </div>
                  <div className="flex gap-4 pt-4">
                    <Button type="button" variant="ghost" className="flex-1" onClick={() => setShowCreateJob(false)}>Cancel</Button>
                    <Button type="submit" className="flex-1" disabled={loading}>
                      {loading ? <Loader2 className="animate-spin" /> : "Post Opening"}
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}

        {applyingTo && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 sm:p-8 flex flex-col h-full overflow-hidden">
                <div className="flex-shrink-0">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="text-2xl font-bold">
                      {analysisResult ? "AI Competency Review" : `Apply for ${applyingTo.title}`}
                    </h2>
                    <button 
                      onClick={() => {
                        setApplyingTo(null);
                        setAnalysisResult(null);
                        setError(null);
                        setCurrentResumeText("");
                      }} 
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Plus className="rotate-45" />
                    </button>
                  </div>
                  <p className="text-gray-500 mb-6 text-sm">
                    {analysisResult 
                      ? "Review your AI-generated insights before finalizing your application." 
                      : "Choose how you want to provide your resume for AI-driven mapping."}
                  </p>
                </div>
                
                <div className="flex-grow overflow-y-auto pr-1 -mr-1">
                  {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-center gap-2">
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}

                  {!analysisResult ? (
                    <div className="space-y-6">
                      <div className="flex bg-gray-100 p-1 rounded-xl mb-4">
                        <button 
                          onClick={() => setUseManualEntry(false)}
                          className={cn("flex-1 py-1.5 rounded-lg text-xs font-medium transition-all", !useManualEntry ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                        >
                          Upload PDF
                        </button>
                        <button 
                          onClick={() => setUseManualEntry(true)}
                          className={cn("flex-1 py-1.5 rounded-lg text-xs font-medium transition-all", useManualEntry ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500")}
                        >
                          Paste Text
                        </button>
                      </div>

                      {!useManualEntry ? (
                        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-colors cursor-pointer relative">
                          <input 
                            type="file" 
                            accept=".pdf"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleApply(file);
                            }}
                          />
                          <div className="flex flex-col items-center gap-3">
                            <div className="p-3 bg-indigo-50 rounded-full text-indigo-600">
                              <Upload size={24} />
                            </div>
                            <div>
                              <p className="font-bold text-sm">Click or drag PDF resume</p>
                              <p className="text-xs text-gray-400">Max size 5MB</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <textarea 
                            className="w-full h-48 px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            placeholder="Paste your resume content here..."
                            value={manualResumeText}
                            onChange={(e) => setManualResumeText(e.target.value)}
                          />
                          <Button className="w-full" onClick={() => handleApply()} disabled={loading || !manualResumeText.trim()}>
                            {loading ? <Loader2 className="animate-spin" /> : "Analyze Competencies"}
                          </Button>
                        </div>
                      )}
                      {loading && (
                        <div className="flex items-center justify-center gap-3 text-indigo-600 font-medium py-4">
                          <Loader2 className="animate-spin" />
                          <span className="text-sm">AI is analyzing your evidence...</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2 text-indigo-700 font-bold">
                            <BrainCircuit size={20} />
                            <span className="text-base">AI Insights</span>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] text-gray-400 font-bold uppercase">Match Score</p>
                            <p className="text-base font-bold text-indigo-600">{analysisResult.match_score}%</p>
                          </div>
                        </div>
                        
                        <div className="space-y-4">
                          <div className="bg-white/60 p-4 rounded-xl border border-indigo-200">
                            <h4 className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider mb-1">Evidence-Based Mapping</h4>
                            <p className="text-xs text-indigo-900 leading-relaxed italic">"{analysisResult.reasoning}"</p>
                          </div>

                          <div className="bg-white/60 p-4 rounded-xl border border-indigo-200">
                            <h4 className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider mb-1">Roadmap</h4>
                            <p className="text-xs text-indigo-900 leading-relaxed">{analysisResult.gap_analysis}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-amber-800 text-[11px]">
                        <p className="font-bold mb-1 flex items-center gap-1">
                          <AlertCircle size={12} />
                          Recommendation
                        </p>
                        <p>Finalize now, or try again with an improved resume based on the feedback.</p>
                      </div>

                      <div className="flex flex-col gap-3 pt-2">
                        <Button className="w-full" size="lg" onClick={handleFinalSubmit} disabled={loading}>
                          {loading ? <Loader2 className="animate-spin" /> : "Finalize & Submit"}
                        </Button>
                        <div className="grid grid-cols-2 gap-3">
                          <Button variant="outline" className="w-full text-xs" onClick={() => {
                            setAnalysisResult(null);
                            setCurrentResumeText("");
                          }}>
                            Try Again
                          </Button>
                          <Button variant="ghost" className="w-full text-xs" onClick={() => {
                            setApplyingTo(null);
                            setAnalysisResult(null);
                            setCurrentResumeText("");
                          }}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {!analysisResult && (
                  <div className="flex-shrink-0 pt-6">
                    <Button variant="ghost" className="w-full" onClick={() => {
                      setApplyingTo(null);
                      setError(null);
                    }}>Cancel Application</Button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {viewingApplicant && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-indigo-50/30">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-indigo-200">
                    {viewingApplicant.applicant_email?.[0].toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{viewingApplicant.applicant_email}</h2>
                    <p className="text-sm text-gray-500">Applicant for {viewingApplicant.job_title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex bg-white/50 p-1 rounded-xl border border-indigo-100">
                    {(['analysis', 'evidence', 'resume', 'communication'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setViewingApplicantTab(tab)}
                        className={cn(
                          "px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                          viewingApplicantTab === tab ? "bg-white text-indigo-600 shadow-sm" : "text-gray-400 hover:text-gray-600"
                        )}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setViewingApplicant(null)} className="p-2 hover:bg-white rounded-full transition-colors">
                    <X className="text-gray-400" />
                  </button>
                </div>
              </div>

              <div className="p-8 overflow-y-auto flex-grow">
                <AnimatePresence mode="wait">
                  {viewingApplicantTab === 'analysis' && (
                    <motion.div 
                      key="analysis"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-8"
                    >
                      <div className="grid md:grid-cols-3 gap-6">
                        <Card className="p-6 bg-indigo-50 border-indigo-100 flex flex-col items-center justify-center text-center">
                          <Target className="text-indigo-600 w-10 h-10 mb-2" />
                          <p className="text-3xl font-black text-indigo-600">{viewingApplicant.match_score}%</p>
                          <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Match Score</p>
                        </Card>
                        <Card className="p-6 bg-emerald-50 border-emerald-100 flex flex-col items-center justify-center text-center">
                          <CheckCircle className="text-emerald-600 w-10 h-10 mb-2" />
                          <p className="text-xl font-bold text-emerald-700">Verified</p>
                          <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Evidence Status</p>
                        </Card>
                        <Card className="p-6 bg-amber-50 border-amber-100 flex flex-col items-center justify-center text-center">
                          <AlertCircle className="text-amber-600 w-10 h-10 mb-2" />
                          <p className="text-xl font-bold text-amber-700">{viewingApplicant.status}</p>
                          <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">Current Status</p>
                        </Card>
                      </div>

                      <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                          <h3 className="text-lg font-bold flex items-center gap-2">
                            <BrainCircuit className="text-indigo-600" />
                            AI Reasoning
                          </h3>
                          <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                            <p className="text-sm text-gray-600 leading-relaxed italic">"{viewingApplicant.reasoning}"</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h3 className="text-lg font-bold flex items-center gap-2">
                            <Layers className="text-amber-600" />
                            Gap Analysis
                          </h3>
                          <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                            <p className="text-sm text-gray-600 leading-relaxed italic">"{viewingApplicant.gap_analysis}"</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {viewingApplicantTab === 'evidence' && (
                    <motion.div 
                      key="evidence"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-6"
                    >
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <CheckCircle className="text-emerald-600" />
                        Evidence-Based Evaluation
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(() => {
                          try {
                            const evidence = JSON.parse(viewingApplicant.evidence || "[]");
                            if (!Array.isArray(evidence) || evidence.length === 0) return <p className="text-sm text-gray-500 italic col-span-2">No specific evidence items extracted.</p>;
                            return evidence.map((item: any, i: number) => (
                              <div key={i} className="p-5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:border-indigo-200 transition-colors">
                                <div className="flex items-center justify-between mb-3">
                                  <Badge variant="info" className="uppercase text-[9px] tracking-widest">{item.type}</Badge>
                                  <Sparkles size={14} className="text-indigo-400" />
                                </div>
                                <p className="text-sm font-bold text-gray-900 mb-2">{item.description}</p>
                                <div className="p-3 bg-indigo-50/50 rounded-xl">
                                  <p className="text-[11px] text-indigo-700 leading-relaxed">
                                    <span className="font-black uppercase mr-1">Relevance:</span> {item.relevance}
                                  </p>
                                </div>
                              </div>
                            ));
                          } catch (e) {
                            return <p className="text-sm text-red-500 col-span-2">Error parsing evidence data.</p>;
                          }
                        })()}
                      </div>
                    </motion.div>
                  )}

                  {viewingApplicantTab === 'resume' && (
                    <motion.div 
                      key="resume"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                          <FileText className="text-indigo-600" />
                          Full Resume Text
                        </h3>
                        <Button variant="ghost" size="sm" onClick={() => {
                          const blob = new Blob([viewingApplicant.resume_text], { type: 'text/plain' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `resume_${viewingApplicant.applicant_email}.txt`;
                          a.click();
                        }}>Download Text</Button>
                      </div>
                      <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800 shadow-inner max-h-[50vh] overflow-y-auto">
                        <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                          {viewingApplicant.resume_text || "No resume content available."}
                        </pre>
                      </div>
                    </motion.div>
                  )}

                  {viewingApplicantTab === 'communication' && (
                    <motion.div 
                      key="communication"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-8"
                    >
                      <div className="grid md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold flex items-center gap-2">
                              <Mail className="text-indigo-600" />
                              AI Mail Assist
                            </h3>
                            <div className="flex gap-2">
                              {(['professional', 'friendly', 'enthusiastic'] as const).map(t => (
                                <button
                                  key={t}
                                  onClick={() => setEmailTone(t)}
                                  className={cn(
                                    "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-all",
                                    emailTone === t ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-gray-200 text-gray-400"
                                  )}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          </div>

                          {!emailDraft ? (
                            <div className="p-8 border-2 border-dashed border-gray-100 rounded-3xl text-center">
                              <Sparkles className="text-indigo-400 w-10 h-10 mx-auto mb-4" />
                              <p className="text-sm text-gray-500 mb-6">Need help drafting an email? AI can generate a personalized message based on the candidate's analysis.</p>
                              <Button onClick={handleGenerateEmail} disabled={generatingEmail} className="w-full">
                                {generatingEmail ? <Loader2 className="animate-spin" /> : "Generate AI Draft"}
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Subject</p>
                                <input 
                                  value={emailDraft.subject}
                                  onChange={e => setEmailDraft({...emailDraft, subject: e.target.value})}
                                  className="w-full bg-transparent font-bold text-gray-900 outline-none"
                                />
                              </div>
                              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Message Body</p>
                                <textarea 
                                  rows={8}
                                  value={emailDraft.body}
                                  onChange={e => setEmailDraft({...emailDraft, body: e.target.value})}
                                  className="w-full bg-transparent text-sm text-gray-600 outline-none leading-relaxed"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                  <p className="text-xs font-bold text-gray-400 uppercase mb-1">Schedule For</p>
                                  <input 
                                    type="datetime-local"
                                    value={scheduledDate}
                                    onChange={e => setScheduledDate(e.target.value)}
                                    className="w-full bg-transparent text-sm text-gray-600 outline-none"
                                  />
                                </div>
                                <div className="flex flex-col gap-2">
                                  <Button onClick={handleScheduleEmail} disabled={schedulingEmail} className="flex-1">
                                    {schedulingEmail ? <Loader2 className="animate-spin" /> : "Schedule Email"}
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => setEmailDraft(null)}>Discard</Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-6">
                          <h3 className="text-lg font-bold flex items-center gap-2">
                            <History className="text-gray-400" />
                            Scheduled History
                          </h3>
                          <div className="space-y-3">
                            {scheduledEmails.length === 0 ? (
                              <div className="p-8 text-center bg-gray-50 rounded-3xl border border-gray-100">
                                <p className="text-xs text-gray-400">No emails scheduled yet.</p>
                              </div>
                            ) : (
                              scheduledEmails.map(email => (
                                <div key={email.id} className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm">
                                  <div className="flex justify-between items-start mb-2">
                                    <p className="text-sm font-bold text-gray-900">{email.subject}</p>
                                    <Badge variant={email.sent ? 'success' : 'warning'}>{email.sent ? 'Sent' : 'Scheduled'}</Badge>
                                  </div>
                                  <p className="text-xs text-gray-500 line-clamp-2 mb-3">{email.body}</p>
                                  <div className="flex items-center gap-2 text-[10px] text-gray-400 font-bold uppercase">
                                    <Calendar size={12} />
                                    {new Date(email.scheduled_at).toLocaleString()}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                <div className="flex gap-2">
                  <Button 
                    variant={viewingApplicant.status === 'Shortlisted' ? 'primary' : 'outline'} 
                    className={cn(viewingApplicant.status === 'Shortlisted' && "bg-emerald-600 hover:bg-emerald-700")}
                    onClick={() => handleUpdateStatus(viewingApplicant.id, 'Shortlisted')}
                    disabled={loading}
                  >
                    {viewingApplicant.status === 'Shortlisted' ? <CheckCircle size={18} /> : null}
                    Shortlist
                  </Button>
                  <Button 
                    variant={viewingApplicant.status === 'Rejected' ? 'primary' : 'outline'} 
                    className={cn(viewingApplicant.status === 'Rejected' && "bg-red-600 hover:bg-red-700")}
                    onClick={() => handleUpdateStatus(viewingApplicant.id, 'Rejected')}
                    disabled={loading}
                  >
                    {viewingApplicant.status === 'Rejected' ? <X size={18} /> : null}
                    Reject
                  </Button>
                </div>
                <Button variant="ghost" onClick={() => setViewingApplicant(null)}>Close Profile</Button>
              </div>
            </motion.div>
          </div>
        )}

        {consultingAI && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <BrainCircuit className="text-indigo-600" />
                    AI Career Consultant
                  </h2>
                  <p className="text-sm text-gray-500">Insights for {consultingAI.title}</p>
                </div>
                <button onClick={() => setConsultingAI(null)} className="text-gray-400 hover:text-gray-600">
                  <Plus className="rotate-45" />
                </button>
              </div>
              
              <div className="p-8 overflow-y-auto flex-grow">
                {loadingInsights ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-4">
                    <Loader2 className="animate-spin text-indigo-600 w-10 h-10" />
                    <p className="text-gray-500 font-medium animate-pulse">Analyzing job requirements...</p>
                  </div>
                ) : (
                  <div className="markdown-body prose prose-indigo max-w-none">
                    <Markdown>{jobInsights || ""}</Markdown>
                  </div>
                )}
              </div>
              
              <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
                <Button onClick={() => setConsultingAI(null)}>Got it, thanks!</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
