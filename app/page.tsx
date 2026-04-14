"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SimulationEngine, SimulationParams, SimulationStats } from '../lib/SimulationEngine';
import { SimulationCanvas } from '../components/SimulationCanvas';
import { ControlPanel } from '../components/ControlPanel';
import { StatsPanel } from '../components/StatsPanel';
import { SpeciesLegend } from '../components/SpeciesLegend';
import { Genes } from '../lib/Evolution';

export default function Home() {
    const defaultParams: SimulationParams = {
        mutationRate: 0.1,
        foodSpawnRate: 10,
        worldWidth: 1200,
        worldHeight: 1200,
        speciationThreshold: 1.0,
        seed: 'genesis'
    };

    const engineRef = useRef<SimulationEngine | null>(null);
    const [engineReady, setEngineReady] = useState(false);

    const [params, setParams] = useState<SimulationParams>(defaultParams);
    const [timeScale, setTimeScale] = useState<number>(1);
    const [paused, setPaused] = useState<boolean>(false);
    const [showVisionRadius, setShowVisionRadius] = useState<boolean>(false);
    const [seed, setSeed] = useState<string>('genesis');

    const [stats, setStats] = useState<SimulationStats>({
        population: 0,
        speciesCount: 0,
        extinctionCount: 0,
        fps: 0
    });
    
    const [history, setHistory] = useState<{time: number, population: number}[]>([]);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        engineRef.current = new SimulationEngine(defaultParams);
        engineRef.current.init(60);
        setEngineReady(true);
        
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                e.preventDefault();
                setPaused(p => !p);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        if (engineRef.current) {
            engineRef.current.params = params;
        }
    }, [params]);

    const handleReset = useCallback(() => {
        if (engineRef.current) {
            engineRef.current.params = { ...params, seed };
            engineRef.current.init(60);
            setHistory([]);
            setStats({ population: 0, speciesCount: 0, extinctionCount: 0, fps: 0 });
            setTick(0);
        }
    }, [params, seed]);

    useEffect(() => {
        if (engineReady) handleReset();
    }, [seed]);

    const handleStatsUpdate = useCallback((newStats: SimulationStats) => {
        setStats(newStats);
        setTick(t => t + 1);
        
        if (paused) return; // Don't update graphs when paused

        setHistory(prev => {
            const newHistory = [...prev, { time: Date.now(), population: newStats.population }];
            if (newHistory.length > 100) return newHistory.slice(newHistory.length - 100);
            return newHistory;
        });
    }, [paused]);

    const handleSpawnSpecies = useCallback((genes: Genes) => {
        if (engineRef.current) {
            engineRef.current.spawnCustomSpecies(genes);
        }
    }, []);

    if (!engineReady) return (
        <div className="h-screen w-screen flex items-center justify-center bg-[#0a0c10] text-accent-cyan font-mono animate-pulse uppercase tracking-[0.3em] text-xs">
            Initializing evo-blobs kernel...
        </div>
    );

    return (
        <div className="h-screen w-screen flex flex-col bg-[#0a0c10] text-foreground font-sans selection:bg-accent-cyan/30 overflow-hidden">

            <div className="flex flex-1 overflow-hidden">
                <ControlPanel 
                    params={params}
                    setParams={setParams}
                    timeScale={timeScale}
                    setTimeScale={setTimeScale}
                    seed={seed}
                    setSeed={setSeed}
                    paused={paused}
                    setPaused={setPaused}
                    onReset={handleReset}
                    onSpawnSpecies={handleSpawnSpecies}
                    showVisionRadius={showVisionRadius}
                    setShowVisionRadius={setShowVisionRadius}
                />
                
                <div className="relative flex-1 flex flex-col">
                    <SimulationCanvas 
                        engineRef={engineRef}
                        timeScale={timeScale}
                        paused={paused}
                        showVisionRadius={showVisionRadius}
                        onStatsUpdate={handleStatsUpdate}
                    />
                    <SpeciesLegend tick={tick} />
                </div>

                <StatsPanel 
                    stats={stats}
                    history={history}
                />
            </div>
        </div>
    );
}
