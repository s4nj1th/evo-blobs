export interface Genes {
  speed: number;              // 0 to 10
  size: number;               // 2 to 20
  visionRadius: number;       // 10 to 200
  metabolism: number;         // 0.1 to 2
  fertilityThreshold: number; // 20 to 200
  lifespan: number;           // 5 to 60 (seconds/equivalent logic cycles)
  colorHue: number;           // 0 to 360
}

export const CLAMPS = {
  speed: { min: 0.5, max: 10 },
  size: { min: 1.5, max: 8 },
  visionRadius: { min: 10, max: 150 },
  metabolism: { min: 0.1, max: 2 },
  fertilityThreshold: { min: 20, max: 150 },
  lifespan: { min: 5, max: 60 }
};

let NEXT_SPECIES_ID = 1;
export const SPECIES_REGISTRY: Record<number, { id: number, colorHue: number, count: number, name: string }> = {};

function clamp(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val));
}

// Box-Muller transform for gaussian noise
function gaussianRandom(mean: number, std: number): number {
    let u = 0, v = 0;
    while(u === 0) u = Math.random();
    while(v === 0) v = Math.random();
    let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return num * std + mean;
}

export function generateRandomGenes(randFunc: () => number = Math.random): Genes {
    return {
        speed: randFunc() * (CLAMPS.speed.max - CLAMPS.speed.min) + CLAMPS.speed.min,
        size: randFunc() * (CLAMPS.size.max - CLAMPS.size.min) + CLAMPS.size.min,
        visionRadius: randFunc() * (CLAMPS.visionRadius.max - CLAMPS.visionRadius.min) + CLAMPS.visionRadius.min,
        metabolism: randFunc() * 0.5 + 0.5,
        fertilityThreshold: randFunc() * 100 + 50,
        lifespan: randFunc() * 30 + 15,
        colorHue: Math.floor(randFunc() * 360)
    };
}

export function mutateGenes(parent: Genes, mutationRate: number): Genes {
    const isRareMutation = Math.random() < 0.01; // 1% chance
    
    // Scale standard deviation by mutation Rate and if it's a rare mutation event
    const scale = isRareMutation ? 3 * mutationRate : mutationRate;

    const newGenes = { ...parent };

    // Standard gaussian mutation
    newGenes.speed = clamp(gaussianRandom(parent.speed, 2 * scale), CLAMPS.speed.min, CLAMPS.speed.max);
    newGenes.size = clamp(gaussianRandom(parent.size, 3 * scale), CLAMPS.size.min, CLAMPS.size.max);
    newGenes.visionRadius = clamp(gaussianRandom(parent.visionRadius, 20 * scale), CLAMPS.visionRadius.min, CLAMPS.visionRadius.max);
    newGenes.metabolism = clamp(gaussianRandom(parent.metabolism, 0.2 * scale), CLAMPS.metabolism.min, CLAMPS.metabolism.max);
    newGenes.fertilityThreshold = clamp(gaussianRandom(parent.fertilityThreshold, 20 * scale), CLAMPS.fertilityThreshold.min, CLAMPS.fertilityThreshold.max);
    newGenes.lifespan = clamp(gaussianRandom(parent.lifespan, 5 * scale), CLAMPS.lifespan.min, CLAMPS.lifespan.max);

    // Color drifts slightly
    newGenes.colorHue = (parent.colorHue + gaussianRandom(0, 30 * scale) + 360) % 360;

    return newGenes;
}

export function calculateGeneticDistance(a: Genes, b: Genes): number {
    let diff = 0;
    
    diff += Math.pow((a.speed - b.speed) / (CLAMPS.speed.max - CLAMPS.speed.min), 2);
    diff += Math.pow((a.size - b.size) / (CLAMPS.size.max - CLAMPS.size.min), 2);
    diff += Math.pow((a.visionRadius - b.visionRadius) / (CLAMPS.visionRadius.max - CLAMPS.visionRadius.min), 2);
    diff += Math.pow((a.metabolism - b.metabolism) / (CLAMPS.metabolism.max - CLAMPS.metabolism.min), 2);
    diff += Math.pow((a.lifespan - b.lifespan) / (CLAMPS.lifespan.max - CLAMPS.lifespan.min), 2);

    return Math.sqrt(diff); // Euclidean-like distance normalized
}

export function registerNewSpecies(hue: number): number {
    const id = NEXT_SPECIES_ID++;
    SPECIES_REGISTRY[id] = { id, colorHue: hue, count: 0, name: `Species ${id}` };
    return id;
}

export function resetSpecies() {
    for (const key in SPECIES_REGISTRY) delete SPECIES_REGISTRY[key];
    NEXT_SPECIES_ID = 1;
}
