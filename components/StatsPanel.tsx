"use client";
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, Fingerprint, Zap } from 'lucide-react';

interface StatsPanelProps {
    stats: {
        population: number;
        speciesCount: number;
        extinctionCount: number;
        fps: number;
    };
    history: { time: number, population: number }[];
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ stats, history }) => {
    return (
        <aside className="w-80 flex flex-col gap-4 p-5 glass-panel z-20 h-screen overflow-y-auto">
            {/* Stat Cards */}
            <StatSection 
                icon={<Users size={16} />} 
                label="Population" 
                value={stats.population} 
                gradient="from-emerald-500/20 to-transparent"
            />
            
            <StatSection 
                icon={<Fingerprint size={16} />} 
                label="Species Count" 
                value={stats.speciesCount} 
                gradient="from-blue-500/20 to-transparent"
            />

            <StatSection 
                icon={<Fingerprint size={16} className="opacity-50 grayscale" />} 
                label="Extinctions" 
                value={stats.extinctionCount} 
                gradient="from-red-500/20 to-transparent"
            />

            <StatSection 
                icon={<Zap size={16} />} 
                label="Simulation FPS" 
                value={stats.fps.toFixed(1)} 
                gradient="from-cyan-500/20 to-transparent"
            />

            {/* Chart Section */}
            <div className="flex flex-col flex-1 mt-4 gap-3">
                <div className="flex justify-between items-center text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                    <span>Population over Time</span>
                </div>
                
                <div className="flex-1 w-full min-h-[220px] bg-black/40 rounded-xl border border-white/5 p-4 relative overflow-hidden">
                    {/* Background Grid simulated */}
                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                         style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                    
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={history}>
                            <CartesianGrid vertical={false} strokeOpacity={0.05} stroke="#fff" />
                            <XAxis dataKey="time" hide />
                            <YAxis hide domain={['auto', 'auto']} />
                            <Tooltip 
                                contentStyle={{ backgroundColor: '#000', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', fontSize: '10px' }}
                                itemStyle={{ color: '#10b981' }}
                                labelStyle={{ display: 'none' }}
                                formatter={(val: any) => [val, 'Pop']}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="population" 
                                stroke="#10b981" 
                                fill="url(#colorPop)" 
                                fillOpacity={1} 
                                strokeWidth={2}
                                isAnimationActive={false}
                            />
                            <defs>
                                <linearGradient id="colorPop" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                        </AreaChart>
                    </ResponsiveContainer>
                    
                    <div className="absolute bottom-2 left-0 right-0 text-center text-[8px] text-zinc-600 font-mono tracking-tighter uppercase">
                        Last 100 generations
                    </div>
                </div>
            </div>
        </aside>
    );
};

const StatSection: React.FC<{ 
    icon: React.ReactNode; 
    label: string; 
    value: string | number; 
    gradient: string 
}> = ({ icon, label, value, gradient }) => (
    <div className={`relative bg-zinc-900/40 border border-white/5 p-4 rounded-xl overflow-hidden group hover:border-white/10 transition-colors cursor-pointer`}>
        {/* Glow Background */}
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-50 group-hover:opacity-100 transition-opacity`} />
        
        <div className="relative flex flex-col gap-1">
            <div className="flex items-center gap-2 text-zinc-500 font-bold text-[10px] uppercase tracking-widest">
                {icon}
                {label}
            </div>
            <div className="text-4xl font-light tracking-tight text-white font-sans">
                {value}
            </div>
        </div>
    </div>
);
