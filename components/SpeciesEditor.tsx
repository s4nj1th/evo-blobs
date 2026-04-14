"use client";
import React, { useState } from 'react';
import { Genes, CLAMPS } from '../lib/Evolution';
import { Plus, Beaker, X } from 'lucide-react';

interface SpeciesEditorProps {
    onSpawn: (genes: Genes) => void;
}

export const SpeciesEditor: React.FC<SpeciesEditorProps> = ({ onSpawn }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [genes, setGenes] = useState<Genes>({
        speed: 3,
        size: 4,
        visionRadius: 60,
        metabolism: 0.5,
        fertilityThreshold: 80,
        lifespan: 30,
        dietType: 0,
        colorHue: Math.floor(Math.random() * 360)
    });

    const handleChange = (key: keyof Genes, val: number) => {
        setGenes(prev => ({ ...prev, [key]: val }));
    };

    if (!isOpen) return (
        <button 
            onClick={() => setIsOpen(true)}
            className="flex items-center justify-center gap-2 p-3 bg-accent-cyan/10 border border-accent-cyan/20 rounded-xl text-accent-cyan text-xs font-bold hover:bg-accent-cyan/20 transition-all uppercase tracking-widest"
        >
            <Beaker size={14} />
            Open Creation Lab
        </button>
    );

    return (
        <div className="flex flex-col gap-4 p-4 bg-zinc-900/50 border border-white/5 rounded-2xl animate-in fade-in slide-in-from-top-2">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-black text-accent-cyan uppercase tracking-[0.2em] flex items-center gap-2">
                    <Beaker size={12} />
                    Creation Lab
                </span>
                <button onClick={() => setIsOpen(false)} className="text-zinc-500 hover:text-white">
                    <X size={14} />
                </button>
            </div>

            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-2">
                <GeneSlider label="Speed" value={genes.speed} min={CLAMPS.speed.min} max={CLAMPS.speed.max} onChange={v => handleChange('speed', v)} />
                <GeneSlider label="Size" value={genes.size} min={CLAMPS.size.min} max={CLAMPS.size.max} onChange={v => handleChange('size', v)} />
                <GeneSlider label="Vision" value={genes.visionRadius} min={CLAMPS.visionRadius.min} max={CLAMPS.visionRadius.max} onChange={v => handleChange('visionRadius', v)} />
                <GeneSlider label="Metabolism" value={genes.metabolism} min={CLAMPS.metabolism.min} max={CLAMPS.metabolism.max} onChange={v => handleChange('metabolism', v)} />
                
                <div className="flex flex-col gap-2">
                    <label className="text-[8px] font-bold text-zinc-500 uppercase">Hue (Color)</label>
                    <input 
                        type="range" min="0" max="360" 
                        value={genes.colorHue} 
                        className="hue-slider"
                        onChange={e => handleChange('colorHue', parseInt(e.target.value))} 
                        style={{ background: `linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)` }}
                    />
                </div>
            </div>

            <button 
                onClick={() => onSpawn(genes)}
                className="mt-2 flex items-center justify-center gap-2 p-3 bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-[0_4px_15px_rgba(16,185,129,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
                <Plus size={14} />
                Spawn Custom Species
            </button>
        </div>
    );
};

const GeneSlider: React.FC<{ label: string, value: number, min: number, max: number, onChange: (v: number) => void }> = ({ label, value, min, max, onChange }) => (
    <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-[8px] font-bold text-zinc-500 uppercase tracking-wider">
            <span>{label}</span>
            <span className="text-zinc-300">{value.toFixed(1)}</span>
        </div>
        <input 
            type="range" min={min} max={max} step={(max - min) / 50}
            value={value} 
            onChange={e => onChange(parseFloat(e.target.value))} 
        />
    </div>
);
