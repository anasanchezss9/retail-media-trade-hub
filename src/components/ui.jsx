import { useEffect, useState, createContext, useContext, useCallback } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LineChart, Line, AreaChart, Area, Legend,
} from 'recharts';
import { CheckCircle2 } from 'lucide-react';

export function Card({ title, hint, right, children, style, className = '', tour }) {
  return (
    <div className={`card ${className}`} style={style} data-tour={tour}>
      {(title || right) && (
        <div className="card-head">
          <div>
            {title && <h3>{title}</h3>}
            {hint && <div className="hint">{hint}</div>}
          </div>
          {right && <div className="right">{right}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function Kpi({ label, value, delta, deltaUp = true, icon: Icon, color = 'var(--blue)', bg = 'var(--blue-100)' }) {
  return (
    <div className="card kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {delta && <div className={`delta ${deltaUp ? 'up' : 'down'}`}>{delta}</div>}
      {Icon && (
        <div className="icon" style={{ background: bg, color }}>
          <Icon size={18} />
        </div>
      )}
    </div>
  );
}

export function Md({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <span className="md">
      {parts.map((p, i) =>
        p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : <span key={i}>{p}</span>,
      )}
    </span>
  );
}

export const tooltipStyle = {
  contentStyle: { borderRadius: 10, border: '1px solid #e3e8f2', boxShadow: '0 6px 20px rgba(16,32,72,.12)', fontSize: 13 },
  labelStyle: { fontWeight: 700, color: '#14213d' },
};

export function GenieChart({ chart, height = 220 }) {
  if (!chart) return null;
  const fmt = chart.fmt || ((v) => v);
  if (chart.type === 'bar') {
    const horizontal = chart.data.length > 5 || chart.data.some((d) => d.name.length > 10);
    return (
      <ResponsiveContainer width="100%" height={horizontal ? Math.max(height, chart.data.length * 30) : height}>
        {horizontal ? (
          <BarChart data={chart.data} layout="vertical" margin={{ left: 10, right: 30 }}>
            <XAxis type="number" tickFormatter={fmt} fontSize={11} stroke="#8592ad" />
            <YAxis type="category" dataKey="name" width={120} fontSize={12} stroke="#4a5876" />
            <Tooltip formatter={(v) => [fmt(v), chart.label]} {...tooltipStyle} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} animationDuration={700}>
              {chart.data.map((d, i) => <Cell key={i} fill={d.color || (i === 0 ? '#f58220' : '#0b3d91')} />)}
            </Bar>
          </BarChart>
        ) : (
          <BarChart data={chart.data}>
            <CartesianGrid vertical={false} stroke="#eef1f6" />
            <XAxis dataKey="name" fontSize={12} stroke="#4a5876" />
            <YAxis tickFormatter={fmt} fontSize={11} stroke="#8592ad" />
            <Tooltip formatter={(v) => [fmt(v), chart.label]} {...tooltipStyle} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} animationDuration={700}>
              {chart.data.map((d, i) => <Cell key={i} fill={d.color || '#0b3d91'} />)}
            </Bar>
          </BarChart>
        )}
      </ResponsiveContainer>
    );
  }
  if (chart.type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={chart.data}>
          <CartesianGrid vertical={false} stroke="#eef1f6" />
          <XAxis dataKey="name" fontSize={11} stroke="#4a5876" />
          <YAxis tickFormatter={fmt} fontSize={11} stroke="#8592ad" domain={chart.domain || [0, 100]} width={70} />
          <Tooltip formatter={(v) => fmt(v)} {...tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          {chart.series.map((s) => <Line key={s.key} dataKey={s.key} stroke={s.color} strokeWidth={2.5} dot={{ r: 3 }} />)}
        </LineChart>
      </ResponsiveContainer>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chart.data}>
        <defs>
          <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b3d91" stopOpacity={0.35} />
            <stop offset="1" stopColor="#0b3d91" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#eef1f6" />
        <XAxis dataKey="name" fontSize={11} stroke="#4a5876" />
        <YAxis tickFormatter={fmt} fontSize={11} stroke="#8592ad" />
        <Tooltip formatter={(v) => [fmt(v), chart.label]} {...tooltipStyle} />
        <Area dataKey="value" stroke="#0b3d91" strokeWidth={2.5} fill="url(#gArea)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const show = useCallback((m) => setMsg(m), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div className="toast">
          <CheckCircle2 size={18} color="#4ade80" /> {msg}
        </div>
      )}
    </ToastCtx.Provider>
  );
}

export function useTyping(text, speed = 12, active = true) {
  const [out, setOut] = useState('');
  useEffect(() => {
    if (!active) return;
    setOut('');
    let i = 0;
    const id = setInterval(() => {
      i += 3;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, active]);
  return out;
}

export function DatabricksLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 42" fill="none" aria-label="Databricks">
      <path d="M36.6 17.6 20 27 3.4 17.6 0 19.5v3.2l20 11.3 20-11.3v-3.2l-3.4-1.9Z" fill="#FF3621" />
      <path d="M36.6 25.9 20 35.3 3.4 25.9 0 27.8V31l20 11.3L40 31v-3.2l-3.4-1.9Z" fill="#FF3621" />
      <path d="M40 11.3 20 0 0 11.3v3.2l20 11.3 20-11.3v-3.2Z" fill="#FF3621" />
    </svg>
  );
}
