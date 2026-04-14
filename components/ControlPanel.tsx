"use client";
import React, { useState } from 'react';
import { Settings2, Sprout, Maximize, Play, Pause, RotateCcw, Menu, Beaker, ChevronLeft, ChevronRight } from 'lucide-react';
import { SpeciesEditor } from './SpeciesEditor';
import { Genes } from '../lib/Evolution';

interface ControlPanelProps {
    params: {
        mutationRate: number;
        foodSpawnRate: number;
        worldWidth: number;
        worldHeight: number;
        speciationThreshold: number;
    };
    setParams: (p: any) => void;
    timeScale: number;
    setTimeScale: (t: number) => void;
    seed: string;
    setSeed: (s: string) => void;
    paused: boolean;
    setPaused: (p: boolean) => void;
    onReset: () => void;
    onSpawnSpecies: (genes: Genes) => void;
    showVisionRadius: boolean;
    setShowVisionRadius: (s: boolean) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
    params, setParams, timeScale, setTimeScale, seed, setSeed, paused, setPaused, onReset, onSpawnSpecies, showVisionRadius, setShowVisionRadius
}) => {
    const [collapsed, setCollapsed] = useState(false);

    if (collapsed) {
        return (
            <aside className="w-16 flex flex-col items-center gap-8 py-6 glass-panel z-20 transition-all duration-300">
                <button onClick={() => setCollapsed(false)} className="text-zinc-500 hover:text-accent-cyan p-2">
                    <ChevronRight size={24} />
                </button>
                <div className="flex flex-col gap-6 opacity-30 pointer-events-none">
                    <Settings2 size={20} />
                    <Sprout size={20} />
                    <Maximize size={20} />
                    <Beaker size={20} />
                </div>
                <div className="mt-auto flex flex-col gap-6">
                    <button onClick={() => setPaused(!paused)} className="text-accent-cyan">
                        {paused ? <Play size={20} /> : <Pause size={20} />}
                    </button>
                </div>
            </aside>
        );
    }

    return (
        <aside className="w-80 flex flex-col gap-8 p-6 glass-panel z-20 overflow-y-auto h-screen transition-all duration-300 relative group">
            <button 
                onClick={() => setCollapsed(true)} 
                className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-12 bg-zinc-900 border border-white/10 rounded-full flex items-center justify-center text-zinc-500 hover:text-white z-50 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <ChevronLeft size={16} />
            </button>

            {/* Header / Brand */}
            <div className="flex items-center justify-between mb-2">
                <h1 className="text-2xl font-black tracking-tighter text-accent-cyan italic">
                    evo-blobs
                </h1>
                <Menu size={20} className="text-zinc-500 cursor-pointer hover:text-white transition-colors" />
            </div>

            {/* Controls Section */}
            <div className="flex flex-col gap-8">
                {/* Mutation Rate */}
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center text-xs text-zinc-300 font-bold uppercase tracking-widest">
                        <div className="flex items-center gap-2">
                            <Settings2 size={16} className="text-accent-cyan" />
                            Mutation Rate
                        </div>
                        <span className="text-accent-cyan font-mono">{(params.mutationRate * 100).toFixed(1)}%</span>
                    </div>
                    <input 
                        type="range" min={0.01} max={0.5} step={0.01} 
                        value={params.mutationRate} 
                        onChange={(e) => setParams({...params, mutationRate: parseFloat(e.target.value)})} 
                    />
                </div>

                {/* Food Spawn Rate */}
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center text-xs text-zinc-300 font-bold uppercase tracking-widest">
                        <div className="flex items-center gap-2">
                            <Sprout size={16} className="text-accent-emerald" />
                            Food Rate
                        </div>
                        <span className="text-accent-emerald font-mono">{params.foodSpawnRate}</span>
                    </div>
                    <input 
                        type="range" min={1} max={60} step={1} 
                        value={params.foodSpawnRate} 
                        onChange={(e) => setParams({...params, foodSpawnRate: parseInt(e.target.value)})} 
                    />
                </div>

                {/* World Size */}
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center text-xs text-zinc-300 font-bold uppercase tracking-widest">
                        <div className="flex items-center gap-2">
                            <Maximize size={16} className="text-zinc-500" />
                            World Size
                        </div>
                        <span className="text-zinc-500 font-mono">{params.worldWidth}px</span>
                    </div>
                    <input 
                        type="range" min={500} max={3000} step={100} 
                        value={params.worldWidth} 
                        onChange={(e) => setParams({...params, worldWidth: parseInt(e.target.value), worldHeight: parseInt(e.target.value)})} 
                    />
                </div>

                {/* Creation Lab */}
                <div className="flex flex-col gap-3 pt-6 border-t border-white/5">
                    <SpeciesEditor onSpawn={onSpawnSpecies} />
                </div>
            </div>

            {/* Toggles / Actions at bottom */}
            <div className="mt-auto flex flex-col gap-5 pt-6 border-t border-white/5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                        {paused ? <Play size={14} /> : <Pause size={14} />}
                        Simulation State
                    </div>
                    <button 
                        onClick={() => setPaused(!paused)}
                        className={`w-10 h-5 rounded-full relative transition-all duration-300 ${paused ? 'bg-zinc-700' : 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]'}`}
                    >
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 ${paused ? 'left-1' : 'left-6 shadow-sm'}`} />
                    </button>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                        <RotateCcw size={14} />
                        Reset Canvas
                    </div>
                    <button 
                        onClick={onReset}
                        className="w-10 h-5 bg-zinc-800 rounded-full relative hover:bg-red-500/30 border border-white/5 transition-all group"
                    >
                        <div className="absolute top-1 left-1 w-3 h-3 bg-white/80 rounded-full group-hover:bg-white transition-colors" />
                    </button>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                    <input 
                        type="text" 
                        value={seed}
                        onChange={(e) => setSeed(e.target.value)}
                        placeholder="Type a seed phrase..."
                        className="bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-accent-cyan/30 transition-all placeholder:text-zinc-600 font-medium"
                    />
                </div>
            </div>
        </aside>
    );
};
