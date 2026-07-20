import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid, AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import { motion } from "framer-motion";
import {
  MessageSquare, MessagesSquare, Star, Ticket, UserCheck,
  TrendingUp, AlertCircle, Info, CheckCircle2, Clock, Users, Database,
} from "lucide-react";
import * as api from "../services/api";
import ActivityHeatmap from "../components/ActivityHeatmap";

const SENTIMENT_COLORS = {
  very_negative: "#D64545",
  negative: "#E8A33D",
  neutral: "#9AA3AE",
  positive: "#5FBF9F",
  very_positive: "#17A398",
};

function KpiCard({ icon: Icon, label, value, accent, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm"
    >
      <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-10 ${accent}`} />
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</span>
        <div className={`p-1.5 rounded-lg ${accent} bg-opacity-15`}>
          <Icon size={14} className="text-white" style={{ opacity: 0.9 }} />
        </div>
      </div>
      <div className="mt-2 text-3xl font-bold text-slate-800 dark:text-slate-100" style={{ fontFamily: "var(--font-display)" }}>
        {value}
      </div>
    </motion.div>
  );
}

function SkeletonCard() {
  return <div className="h-[104px] rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse-soft" />;
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.analyticsSummary().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="content-scroll">
        <div className="max-w-md mx-auto mt-20 text-center rounded-2xl border border-signal-red dark:border-signal-red bg-signal-red-soft dark:bg-signal-red-soft p-6">
          <AlertCircle className="mx-auto text-signal-red mb-2" size={28} />
          <p className="text-sm text-signal-red dark:text-signal-red">Couldn't load analytics: {error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="content-scroll">
        <h2 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Analytics Dashboard</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          {Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const agentData = Object.entries(data.agent_usage).map(([name, value]) => ({ name, value }));
  const sentimentData = Object.entries(data.sentiment_breakdown)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);
  const intentData = Object.entries(data.intent_breakdown || {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const escalationRate = data.total_conversations
    ? Math.round((data.escalated_sessions / data.total_conversations) * 100)
    : 0;

  const volumeData = (data.conversation_volume || []).map((d) => ({
    date: d.date.slice(5), // MM-DD
    count: d.count,
  }));

  const kbData = (data.kb_coverage || []).slice(0, 8);

  return (
    <div className="content-scroll">
      <h2 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Analytics Dashboard</h2>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <KpiCard icon={MessageSquare} label="Conversations" value={data.total_conversations} accent="bg-signal-blue" delay={0} />
        <KpiCard icon={MessagesSquare} label="Messages handled" value={data.total_messages} accent="bg-signal-blue" delay={0.02} />
        <KpiCard icon={Star} label="Avg. satisfaction" value={data.avg_satisfaction ? `${data.avg_satisfaction} ★` : "—"} accent="bg-signal-amber" delay={0.04} />
        <KpiCard icon={Ticket} label="Open tickets" value={data.open_tickets} accent="bg-signal-purple" delay={0.06} />
        <KpiCard icon={UserCheck} label="Escalated to human" value={data.escalated_sessions} accent="bg-signal-red" delay={0.08} />
        <KpiCard icon={TrendingUp} label="Escalation rate" value={`${escalationRate}%`} accent="bg-signal-teal" delay={0.1} />
        <KpiCard icon={CheckCircle2} label="Resolution rate" value={data.resolution_rate != null ? `${data.resolution_rate}%` : "—"} accent="bg-signal-teal" delay={0.12} />
        <KpiCard icon={Clock} label="Avg. response time" value={data.avg_response_time_ms != null ? `${Math.round(data.avg_response_time_ms)}ms` : "—"} accent="bg-signal-teal" delay={0.14} />
        <KpiCard icon={Users} label="Active users (7d)" value={data.active_users_7d} accent="bg-signal-purple" delay={0.16} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Conversation volume (14 days)</h3>
          {volumeData.some((d) => d.count > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={volumeData}>
                <defs>
                  <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3E6AE1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3E6AE1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#3E6AE1" fill="url(#volGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400 mt-4">No conversations in the last 14 days yet.</p>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Sentiment breakdown</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={sentimentData} dataKey="value" nameKey="name" outerRadius={80} label>
                {sentimentData.map((entry) => (
                  <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name] || "#ccc"} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Agent usage</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={agentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#3E6AE1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Top intents</h3>
          {intentData.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={intentData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" fontSize={11} width={80} />
                <Tooltip />
                <Bar dataKey="value" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400 mt-4">No intent data yet — chat a bit and refresh.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Most asked questions</h3>
          {data.top_questions?.length ? (
            <ul className="mt-2 space-y-2">
              {data.top_questions.map((q, i) => (
                <li key={i} className="flex items-start justify-between gap-3 text-[13px] py-1.5 border-b border-slate-100 dark:border-slate-700 last:border-0">
                  <span className="text-slate-600 dark:text-slate-300 line-clamp-2">{q.question}</span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-signal-blue-soft dark:bg-signal-blue-soft text-signal-blue dark:text-signal-blue font-mono text-[11px]">{q.count}×</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 mt-4">Not enough repeated questions yet.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-1">
            <Database size={14} className="text-slate-400" />
            <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Knowledge base coverage</h3>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">Chunks indexed per document (not per-conversation usage — see note below)</p>
          {kbData.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={kbData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="document" fontSize={10} width={110} />
                <Tooltip />
                <Bar dataKey="chunks" fill="#3E6AE1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400 mt-4">No documents indexed yet.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Activity heatmap (30 days)</h3>
          <p className="text-[11px] text-slate-400 mb-2">Conversations started, by day of week and hour of day</p>
          <ActivityHeatmap cells={data.hourly_heatmap} />
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Agent comparison</h3>
          <p className="text-[11px] text-slate-400 mb-2">Relative volume vs. sentiment of customers each agent handled</p>
          {data.agent_radar?.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={data.agent_radar}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="agent" fontSize={10} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} fontSize={9} />
                <Radar name="Volume" dataKey="volume_score" stroke="#3E6AE1" fill="#3E6AE1" fillOpacity={0.35} />
                <Radar name="Sentiment" dataKey="sentiment_score" stroke="#17A398" fill="#17A398" fillOpacity={0.25} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-400 mt-4">No agent activity yet.</p>
          )}
          <p className="text-[10.5px] text-slate-400 mt-1">
            Sentiment score: 0 = very negative customers, 100 = very positive — based on the
            user message immediately preceding each of that agent's replies.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-600 p-4 flex items-start gap-2 bg-slate-50/60 dark:bg-slate-800/40">
        <Info size={15} className="text-slate-400 mt-0.5 shrink-0" />
        <p className="text-[12px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Response time is a rolling average of the last 200 requests (in-memory, resets on
          server restart). Knowledge base coverage shows indexed chunk counts per document, not
          per-conversation citation frequency — that would need a new column on the message table
          to persist which sources were cited on each reply.
        </p>
      </div>
    </div>
  );
}