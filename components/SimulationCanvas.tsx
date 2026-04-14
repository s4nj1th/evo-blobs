"use client";
import React, { useEffect, useRef, useState } from 'react';
import { SimulationEngine } from '../lib/SimulationEngine';
import { Organism, Food } from '../lib/Organism';

interface SimulationCanvasProps {
    engineRef: React.MutableRefObject<SimulationEngine | null>;
    timeScale: number;
    showVisionRadius: boolean;
    onStatsUpdate: (stats: any) => void;
    paused: boolean;
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({ 
    engineRef, timeScale, showVisionRadius, onStatsUpdate, paused 
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const lastTimeRef = useRef<number>(0);
    const frameCountRef = useRef<number>(0);
    const lastFpsTimeRef = useRef<number>(0);

    const [hoveredOrg, setHoveredOrg] = useState<Organism | null>(null);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        let animationFrameId: number;

        const render = (time: number) => {
            if (!lastTimeRef.current) {
                lastTimeRef.current = time;
                lastFpsTimeRef.current = time;
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            const dtRaw = (time - lastTimeRef.current) / 1000.0;
            const dt = Math.min(dtRaw, 0.1) * timeScale;
            lastTimeRef.current = time;

            if (!paused && engineRef.current) {
                engineRef.current.update(dt);
            }

            const canvas = canvasRef.current;
            if (canvas && engineRef.current) {
                const ctx = canvas.getContext('2d', { alpha: false });
                if (ctx) {
                    drawSimulation(ctx, engineRef.current, canvas.width, canvas.height, showVisionRadius);
                    
                    if (mousePos.x !== 0 || mousePos.y !== 0) {
                        const hovered = engineRef.current.organisms.find(o => {
                            const dx = o.x - mousePos.x;
                            const dy = o.y - mousePos.y;
                            return (dx * dx + dy * dy) < (o.genes.size * o.genes.size * 2); // Larger hover hit area
                        });
                        setHoveredOrg(hovered || null);
                    }
                }
            }

            frameCountRef.current++;
            if (time - lastFpsTimeRef.current > 1000) {
                if (engineRef.current) {
                    onStatsUpdate({ ...engineRef.current.stats, fps: frameCountRef.current });
                }
                frameCountRef.current = 0;
                lastFpsTimeRef.current = time;
            }

            animationFrameId = requestAnimationFrame(render);
        };

        animationFrameId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(animationFrameId);
    }, [engineRef, timeScale, paused, showVisionRadius, mousePos]);

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
            setMousePos({
                x: (e.clientX - rect.left) * (canvasRef.current!.width / rect.width),
                y: (e.clientY - rect.top) * (canvasRef.current!.height / rect.height)
            });
        }
    };

    return (
        <div ref={containerRef} className="flex-1 h-full bg-[#0a0c10] relative overflow-hidden flex items-center justify-center p-8">
            <canvas 
                ref={canvasRef}
                width={engineRef.current?.params.worldWidth || 1200}
                height={engineRef.current?.params.worldHeight || 1200}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHoveredOrg(null)}
                className="rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/5 cursor-crosshair max-w-full max-h-full object-contain"
            />
            {hoveredOrg && (
                <div 
                    className="absolute pointer-events-none bg-black/80 backdrop-blur-xl text-[10px] text-white p-3 rounded-xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-1.5 min-w-[140px]"
                    style={{ left: mousePos.x / (engineRef.current?.params.worldWidth || 1200) * 100 + "%", top: mousePos.y / (engineRef.current?.params.worldHeight || 1200) * 100 + "%", transform: 'translate(15px, 15px)' }}
                >
                    <div className="flex items-center gap-2 mb-1 border-b border-white/10 pb-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: `hsl(${hoveredOrg.colorHue}, 80%, 60%)`, boxShadow: `0 0 10px hsla(${hoveredOrg.colorHue}, 80%, 60%, 0.5)` }} />
                        <span className="font-bold uppercase tracking-[0.2em] text-zinc-400">Specimen {hoveredOrg.speciesId}</span>
                    </div>
                    <div className="flex justify-between items-center text-zinc-500">
                        <span>Energy</span>
                        <span className="text-accent-emerald font-mono font-bold">{hoveredOrg.energy.toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between items-center text-zinc-500">
                        <span>Generation</span>
                        <span className="text-white font-mono font-medium">#{hoveredOrg.speciesId}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

function drawSimulation(ctx: CanvasRenderingContext2D, engine: SimulationEngine, w: number, h: number, showVision: boolean) {
    if (engine.terrain && engine.terrain.cachedCanvas) {
        ctx.drawImage(engine.terrain.cachedCanvas, 0, 0, w, h);
    } else {
        ctx.fillStyle = '#0a0c10';
        ctx.fillRect(0, 0, w, h);
    }

    // Food (Plants) - soft points
    ctx.fillStyle = '#10b981';
    for (const f of engine.foods) {
        if (!f.active) continue;
        ctx.beginPath();
        // Slightly fuzzy plant drawing
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 3);
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.8)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Organisms
    for (const org of engine.organisms) {
        if (org.dead) continue;

        const hue = org.colorHue;
        const size = org.genes.size;

        // Tapered Comet Trail
        const speed = Math.sqrt(org.vx * org.vx + org.vy * org.vy);
        if (speed > 2) {
            const tailLen = speed * 0.25;
            const normVx = org.vx / speed;
            const normVy = org.vy / speed;
            
            ctx.beginPath();
            const grad = ctx.createLinearGradient(org.x, org.y, org.x - normVx * tailLen, org.y - normVy * tailLen);
            grad.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.4)`);
            grad.addColorStop(1, `hsla(${hue}, 80%, 60%, 0)`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = size * 1.5;
            ctx.lineCap = 'round';
            ctx.moveTo(org.x, org.y);
            ctx.lineTo(org.x - normVx * tailLen, org.y - normVy * tailLen);
            ctx.stroke();
        }

        // Body with inner glow effect simulated by scaling circles
        ctx.shadowBlur = 10;
        ctx.shadowColor = `hsla(${hue}, 80%, 60%, 0.4)`;
        
        ctx.fillStyle = `hsl(${hue}, 90%, 65%)`;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 0.5;
        
        ctx.beginPath();
        ctx.arc(org.x, org.y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.shadowBlur = 0; // Reset shadow for next elements

        if (showVision && speed < 10) { // Only show if not moving too fast to reduce noise
            ctx.strokeStyle = `hsla(${hue}, 80%, 60%, 0.05)`;
            ctx.beginPath();
            ctx.arc(org.x, org.y, org.genes.visionRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}
