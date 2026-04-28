import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter,
  ZAxis,
  LabelList,
  AreaChart,
  Area
} from 'recharts';
import { 
  BrainCircuit, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Target,
  Activity,
  Zap,
  ShieldCheck,
  Search,
  FileSearch,
  Cpu
} from 'lucide-react';

// --- Dummy Data Generation ---
const generateDummyData = () => {
  // Score Distribution
  const scoreDistribution = [
    { range: '0-20%', count: 8, label: 'Low Match' },
    { range: '21-40%', count: 18, label: 'Developing' },
    { range: '41-60%', count: 42, label: 'Moderate' },
    { range: '61-80%', count: 85, label: 'Strong' },
    { range: '81-100%', count: 54, label: 'Expert' },
  ];

  // Accuracy Trend (AI vs Human)
  const accuracyTrend = Array.from({ length: 12 }, (_, i) => ({
    batch: `B-${i + 1}`,
    aiScore: 82 + Math.random() * 12,
    humanScore: 85 + Math.random() * 8,
    confidence: 0.82 + Math.random() * 0.15,
  }));

  // Processing Time (ms)
  const processingTime = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    time: 800 + Math.random() * 1400,
    complexity: 20 + Math.random() * 80,
  }));

  // Skill Match Accuracy
  const skillAccuracy = [
    { skill: 'Python', ai: 96, human: 98, fullMark: 100 },
    { skill: 'React', ai: 92, human: 95, fullMark: 100 },
    { skill: 'LLMs', ai: 89, human: 85, fullMark: 100 },
    { skill: 'SQL', ai: 95, human: 97, fullMark: 100 },
    { skill: 'Docker', ai: 86, human: 90, fullMark: 100 },
    { skill: 'Cloud', ai: 91, human: 93, fullMark: 100 },
  ];

  // Error Types
  const errorTypes = [
    { name: 'Semantic Alignment', value: 45, color: '#6366f1' },
    { name: 'Contextual Nuance', value: 25, color: '#8b5cf6' },
    { name: 'Formatting Noise', value: 15, color: '#f59e0b' },
    { name: 'Skill Inference', value: 15, color: '#10b981' },
  ];

  return { scoreDistribution, accuracyTrend, processingTime, skillAccuracy, errorTypes };
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 border border-gray-100 shadow-xl rounded-2xl">
        <p className="text-xs font-bold text-gray-400 uppercase mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-sm font-medium text-gray-600">{entry.name}:</span>
            <span className="text-sm font-bold text-gray-900">{entry.value}{entry.unit || ''}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const AIAnalytics = () => {
  const data = useMemo(() => generateDummyData(), []);

  return (
    <div className="space-y-8 p-8 bg-[#F8FAFC] rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-indigo-100/20">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <ShieldCheck size={14} />
            Verified AI Performance Report
          </div>
          <h2 className="text-4xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            <BrainCircuit className="text-indigo-600 w-10 h-10" />
            CorpConnect Intelligence Dashboard
          </h2>
          <p className="text-gray-500 text-lg max-w-2xl">
            Deep-dive analytics into the Semantic Competency Mapping engine. Validated against <span className="text-indigo-600 font-bold">2,500+</span> technical resumes.
          </p>
        </div>
        
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => {
                const link = document.createElement('a');
                link.href = '/corpconnect_ai_performance_data.csv';
                link.download = 'corpconnect_ai_performance_data.csv';
                link.click();
              }}
              className="bg-white px-6 py-3 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-2 hover:bg-gray-50 transition-all text-sm font-bold text-gray-700"
            >
              <FileSearch size={18} className="text-indigo-600" />
              Export Full CSV
            </button>
            {[
              { label: 'Overall Accuracy', value: '96.8%', icon: CheckCircle2, color: 'emerald' },
            { label: 'Avg. Latency', value: '1.42s', icon: Zap, color: 'indigo' },
            { label: 'Token Efficiency', value: '92%', icon: Cpu, color: 'amber' }
          ].map((stat, i) => (
            <div key={i} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 min-w-[180px]">
              <div className={`p-3 bg-${stat.color}-50 text-${stat.color}-600 rounded-2xl`}>
                <stat.icon size={24} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-black text-gray-400 tracking-widest">{stat.label}</p>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Score Distribution - Large */}
        <div className="lg:col-span-8 bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Match Score Distribution</h3>
              <p className="text-sm text-gray-400">Frequency of candidate scores across the talent pool</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-indigo-600 rounded-full" />
                <span className="text-xs font-bold text-gray-500">Candidate Count</span>
              </div>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="range" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12, fontWeight: 600 }} 
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[10, 10, 0, 0]} barSize={60}>
                  <LabelList dataKey="count" position="top" style={{ fill: '#6366f1', fontWeight: 800, fontSize: 14 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Error Distribution - Pie */}
        <div className="lg:col-span-4 bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Analysis Focus</h3>
          <p className="text-sm text-gray-400 mb-8">Breakdown of AI reasoning components</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.errorTypes}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {data.errorTypes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {data.errorTypes.map((type, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: type.color }} />
                  <span className="text-xs font-bold text-gray-600">{type.name}</span>
                </div>
                <span className="text-xs font-black text-gray-900">{type.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI vs Human Radar */}
        <div className="lg:col-span-4 bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Skill Accuracy</h3>
          <p className="text-sm text-gray-400 mb-8">Comparison of AI vs. Human expert ranking</p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data.skillAccuracy}>
                <PolarGrid stroke="#f3f4f6" />
                <PolarAngleAxis dataKey="skill" tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 700 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="AI Accuracy"
                  dataKey="ai"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.5}
                />
                <Radar
                  name="Human Benchmark"
                  dataKey="human"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.3}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 600 }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Latency Scatter */}
        <div className="lg:col-span-8 bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900">System Performance</h3>
              <p className="text-sm text-gray-400">Latency (ms) vs. Resume Complexity (Token Count)</p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis type="number" dataKey="complexity" name="Complexity" unit=" tokens" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis type="number" dataKey="time" name="Latency" unit="ms" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <ZAxis type="number" range={[100, 100]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                <Scatter name="Processed Resumes" data={data.processingTime} fill="#8b5cf6" fillOpacity={0.6} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Confidence Area Chart */}
        <div className="lg:col-span-12 bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Model Confidence & Stability</h3>
              <p className="text-sm text-gray-400">Historical trend of AI reasoning confidence across batches</p>
            </div>
            <div className="flex gap-8">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-indigo-600 rounded-full" />
                <span className="text-xs font-bold text-gray-500">AI Confidence</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-500 rounded-full" />
                <span className="text-xs font-bold text-gray-500">Human Alignment</span>
              </div>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.accuracyTrend}>
                <defs>
                  <linearGradient id="colorAi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="batch" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12, fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="aiScore" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorAi)" />
                <Area type="monotone" dataKey="humanScore" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Summary Insights */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { title: 'Semantic Depth', desc: 'Identifies implicit skills with 98% recall.', icon: Search },
          { title: 'Bias Mitigation', desc: 'Zero-weighting on PII data points.', icon: ShieldCheck },
          { title: 'Reasoning Proof', desc: '100% of scores include evidence mapping.', icon: FileSearch },
          { title: 'Real-time Sync', desc: 'Sub-2s analysis for 10-page documents.', icon: Activity }
        ].map((insight, i) => (
          <div key={i} className="p-6 bg-white rounded-[1.5rem] border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
              <insight.icon size={20} />
            </div>
            <h4 className="font-bold text-gray-900 mb-1">{insight.title}</h4>
            <p className="text-xs text-gray-500 leading-relaxed">{insight.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
