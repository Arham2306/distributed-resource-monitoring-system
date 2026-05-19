import React, { useMemo, useState, useEffect } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { Activity, Server, Cpu, HardDrive, MemoryStick, AlertTriangle, CheckCircle2, XCircle, ArrowUpRight, ArrowDownRight, Sun, Moon } from 'lucide-react';
import { AreaChart, Area, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { cn } from './utils';

export default function App() {
  const { nodes, isConnected } = useWebSocket('ws://localhost:8000/ws/dashboard');
  
  const [filter, setFilter] = useState('all'); 
  const [theme, setTheme] = useState('dark');

  // Toggle dark class on root element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      if (filter === 'online') return node.status === 'online';
      if (filter === 'offline') return node.status === 'offline';
      if (filter === 'high-load') {
        if (!node.latest_metrics || node.status !== 'online') return false;
        return node.latest_metrics.cpu > 85 || node.latest_metrics.ram > 90;
      }
      return true;
    });
  }, [nodes, filter]);

  const stats = useMemo(() => {
    const online = nodes.filter(n => n.status === 'online').length;
    const offline = nodes.length - online;
    let highLoad = 0;
    
    nodes.forEach(n => {
      if (n.status === 'online' && n.latest_metrics) {
        if (n.latest_metrics.cpu > 85 || n.latest_metrics.ram > 90) {
          highLoad++;
        }
      }
    });
    
    return { total: nodes.length, online, offline, highLoad };
  }, [nodes]);

  return (
    <div className="min-h-screen bg-bg-base relative overflow-hidden transition-colors duration-500">
      {/* Subtle background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10 p-6 md:p-8 max-w-7xl mx-auto text-text-main">
        <header className="mb-10 pb-6 border-b border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl border border-primary/20">
              <Activity className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Distributed Monitoring</h1>
              <p className="text-sm text-text-muted mt-0.5">Real-time infrastructure analytics</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-full bg-glass border border-border-subtle text-text-muted hover:text-text-main transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            
            <div className="flex items-center gap-2.5 text-sm font-medium bg-glass px-4 py-2 rounded-full border border-border-subtle backdrop-blur-md">
              <span className="relative flex h-2.5 w-2.5">
                {isConnected ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-60"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-success shadow-[0_0_8px_var(--color-success-glow)]"></span>
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-danger shadow-[0_0_8px_var(--color-danger-glow)]"></span>
                )}
              </span>
              <span className={isConnected ? "text-text-main" : "text-text-muted"}>
                {isConnected ? 'System Online' : 'Disconnected'}
              </span>
            </div>
          </div>
        </header>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
          <StatCard title="Total Nodes" value={stats.total} icon={Server} color="text-primary" bgColor="bg-primary/10" borderColor="border-primary/20" />
          <StatCard title="Online" value={stats.online} icon={CheckCircle2} color="text-success" bgColor="bg-success/10" borderColor="border-success/20" />
          <StatCard title="Offline" value={stats.offline} icon={XCircle} color="text-text-muted" bgColor="bg-glass" borderColor="border-border-subtle" />
          <StatCard title="Critical Load" value={stats.highLoad} icon={AlertTriangle} color="text-warning" bgColor="bg-warning/10" borderColor="border-warning/20" />
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-8 overflow-x-auto no-scrollbar pb-2">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>All Nodes</FilterButton>
          <FilterButton active={filter === 'online'} onClick={() => setFilter('online')}>Online</FilterButton>
          <FilterButton active={filter === 'offline'} onClick={() => setFilter('offline')}>Offline</FilterButton>
          <FilterButton active={filter === 'high-load'} onClick={() => setFilter('high-load')}>High Load</FilterButton>
        </div>

        {/* Node Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredNodes.length === 0 ? (
            <div className="col-span-full py-20 text-center">
              <p className="text-text-muted text-sm">No nodes found matching the selected criteria.</p>
            </div>
          ) : (
            filteredNodes.map(node => (
              <NodeCard key={node.node_id} node={node} theme={theme} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bgColor, borderColor }) {
  return (
    <div className="bg-surface backdrop-blur-sm rounded-2xl p-5 border border-border-subtle flex items-center gap-4 transition-all hover:bg-surface-hover shadow-sm">
      <div className={cn("p-3 rounded-xl border", bgColor, color, borderColor)}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-semibold mt-0.5 text-text-main">{value}</p>
      </div>
    </div>
  );
}

function FilterButton({ children, active, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap border",
        active 
          ? "bg-text-main text-bg-base border-border-strong shadow-lg" 
          : "bg-transparent text-text-muted hover:text-text-main border-transparent hover:bg-glass"
      )}
    >
      {children}
    </button>
  );
}

function NodeCard({ node, theme }) {
  const { node_id, status, latest_metrics } = node;
  const isOnline = status === 'online';
  
  const cpu = latest_metrics?.cpu || 0;
  const ram = latest_metrics?.ram || 0;
  const disk = latest_metrics?.disk || 0;
  const net_sent = latest_metrics?.net_sent_mbps || 0;
  const net_recv = latest_metrics?.net_recv_mbps || 0;

  return (
    <div className={cn(
      "bg-surface backdrop-blur-md rounded-2xl p-6 border transition-all duration-500 group flex flex-col h-full shadow-sm",
      isOnline 
        ? "border-border-subtle hover:border-border-strong hover:bg-surface-hover hover:shadow-lg" 
        : "border-danger/20 bg-danger/5 opacity-80 grayscale-[0.5]"
    )}>
      <div className="flex justify-between items-start mb-8">
        <div className="flex items-center gap-4">
          <div className={cn(
            "p-3 rounded-xl border transition-colors duration-300",
            isOnline 
              ? "bg-primary/10 text-primary border-primary/20 group-hover:bg-primary/20" 
              : "bg-glass text-text-muted border-border-subtle"
          )}>
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-text-main tracking-tight">{node_id}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={cn(
                "w-2 h-2 rounded-full", 
                isOnline ? "bg-success shadow-[0_0_8px_var(--color-success-glow)] animate-pulse-subtle" : "bg-danger"
              )}></span>
              <span className="text-xs font-medium text-text-muted tracking-wide">
                {status === 'online' ? 'Active' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
        
        {isOnline && (cpu > 85 || ram > 90) && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-xs font-medium border border-warning/20 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            High Load
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        <MetricGauge label="CPU" value={cpu} icon={Cpu} />
        <MetricGauge label="RAM" value={ram} icon={MemoryStick} />
        <MetricGauge label="Disk" value={disk} icon={HardDrive} />
      </div>
      
      {/* Network Metrics */}
      <div className="flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-text-muted">
            <ArrowUpRight className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium">{net_sent.toFixed(2)} Mbps</span>
          </div>
          <div className="flex items-center gap-1.5 text-text-muted">
            <ArrowDownRight className="w-4 h-4 text-success" />
            <span className="text-xs font-medium">{net_recv.toFixed(2)} Mbps</span>
          </div>
        </div>
      </div>
      
      {/* Real-time Charts */}
      {isOnline && node.history && node.history.length > 0 ? (
        <div className="flex-1 min-h-[120px] -mx-2 -mb-2 mt-auto relative">
          <div className="absolute top-2 left-2 text-[10px] font-medium text-text-muted uppercase tracking-widest z-10">Live Activity</div>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={node.history} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`colorCpu_${node_id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id={`colorRam_${node_id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-success)" stopOpacity={0.25}/>
                  <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: theme === 'dark' ? 'rgba(24, 24, 27, 0.9)' : 'rgba(255, 255, 255, 0.9)', 
                  backdropFilter: 'blur(8px)',
                  borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)', 
                  color: theme === 'dark' ? '#f4f4f5' : '#18181b', 
                  fontSize: '12px',
                  borderRadius: '8px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                }}
                itemStyle={{ color: theme === 'dark' ? '#e4e4e7' : '#18181b' }}
                labelStyle={{ color: theme === 'dark' ? '#a1a1aa' : '#71717a', marginBottom: '4px' }}
                labelFormatter={(timeStr) => format(new Date(timeStr), 'HH:mm:ss')}
                cursor={{ stroke: theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area 
                type="monotone" 
                dataKey="cpu" 
                stroke="var(--color-primary)" 
                strokeWidth={1.5}
                fillOpacity={1} 
                fill={`url(#colorCpu_${node_id})`} 
                isAnimationActive={false}
              />
              <Area 
                type="monotone" 
                dataKey="ram" 
                stroke="var(--color-success)" 
                strokeWidth={1.5}
                fillOpacity={1} 
                fill={`url(#colorRam_${node_id})`} 
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-[120px] rounded-xl border border-border-subtle bg-glass flex items-center justify-center mt-auto">
          <p className="text-text-muted text-xs tracking-wide">Awaiting stream...</p>
        </div>
      )}
    </div>
  );
}

function MetricGauge({ label, value, icon: Icon }) {
  let colorClass = "text-text-main";
  let barClass = "bg-primary shadow-[0_0_10px_var(--color-primary-glow)]";
  
  if (value > 85) {
    colorClass = "text-danger";
    barClass = "bg-danger shadow-[0_0_10px_var(--color-danger-glow)]";
  } else if (value > 70) {
    colorClass = "text-warning";
    barClass = "bg-warning";
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5 text-text-muted">
          <Icon className="w-3.5 h-3.5" />
          <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
        </div>
        <span className={cn("text-sm font-medium", colorClass)}>{value.toFixed(0)}%</span>
      </div>
      <div className="h-1 w-full bg-glass rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500 ease-out rounded-full", barClass)} 
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}
