"use client";
import React, { useEffect, useState } from 'react';
import { SPECIES_REGISTRY } from '../lib/Evolution';

export const SpeciesLegend: React.FC<{ tick: number }> = ({ tick }) => {
    const [species, setSpecies] = useState<{ id: number; colorHue: number; count: number }[]>([]);

    useEffect(() => {
        const activeSpecies = Object.values(SPECIES_REGISTRY)
            .filter(s => s.count > 0)
            .sort((a, b) => b.count - a.count);
        setSpecies(activeSpecies);
    }, [tick]);

    if (species.length === 0) return null;

    return (
        <div className="absolute top-4 right-4 max-h-[300px] w-48 overflow-y-auto glass-panel p-4 rounded-xl z-30 flex flex-col gap-3">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-1">Dominant Species</h3>
            <div className="flex flex-col gap-2.5">
                {species.slice(0, 20).map(s => (
                    <div key={s.id} className="flex items-center gap-3 group">
                        <div 
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-black/20 group-hover:scale-125 transition-transform" 
                            style={{ backgroundColor: `hsl(${s.colorHue}, 80%, 60%)`, boxShadow: `0 0 10px hsla(${s.colorHue}, 80%, 60%, 0.3)` }} 
                        />
                        <span className="text-zinc-300 text-[10px] font-bold flex-1 truncate uppercase tracking-wider">Specimen {s.id}</span>
                        <span className="text-zinc-500 font-mono text-[10px]">{s.count}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};
