/**
 * Mulberry32 PRNG for seeded random generation.
 */
export function mulberry32(a: number) {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

/**
 * Hash a string to a safe number for the PRNG seed.
 */
export function xmur3(str: string) {
    for(var i = 0, h = 1779033703 ^ str.length; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = h << 13 | h >>> 19;
    }
    return function() {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return (h ^= h >>> 16) >>> 0;
    }
}

export const TerrainType = {
    Water: 0,
    Dirt: 1,
    Fertile: 2,
    Mountain: 3,
    Beach: 4
} as const;

export type TerrainType = typeof TerrainType[keyof typeof TerrainType];

/**
 * Procedural Terrain Map generating Water, Dirt, and Fertile patches.
 */
export class TerrainGrid {
    public width: number;
    public height: number;
    private cellSize: number;
    
    public gridWidth: number;
    public gridHeight: number;
    
    public cells: TerrainType[] = [];

    // Pre-computed rendering image to save drawing time
    public cachedCanvas: HTMLCanvasElement | null = null;

    constructor(width: number, height: number, cellSize: number, seedString: string) {
        this.width = width;
        this.height = height;
        this.cellSize = cellSize;
        this.gridWidth = Math.ceil(width / cellSize);
        this.gridHeight = Math.ceil(height / cellSize);
        
        this.generate(seedString);
    }

    private generate(seedString: string) {
        const seedVal = xmur3(seedString)();
        const rand = mulberry32(seedVal);

        // Generate base noise using a simple midpoint approach or just low-res white noise 
        // upscaled with Cellular Automata for smoothed organic blobs.
        
        // 1. Initial random scatter
        let buffer1: number[] = new Array(this.gridWidth * this.gridHeight).fill(0);
        let buffer2: number[] = new Array(this.gridWidth * this.gridHeight).fill(0);

        for (let i = 0; i < buffer1.length; i++) {
            const v = rand();
            // Distribution: 20% water, 30% fertile, 40% dirt, 10% mountain
            if (v < 0.20) buffer1[i] = 0; // Water
            else if (v < 0.50) buffer1[i] = 2; // Fertile
            else if (v < 0.90) buffer1[i] = 1; // Dirt
            else buffer1[i] = 3; // Mountain
        }

        // 2. Cellular Automata smoothing (3 passes) to blob things up
        for (let pass = 0; pass < 3; pass++) {
            for (let y = 0; y < this.gridHeight; y++) {
                for (let x = 0; x < this.gridWidth; x++) {
                    const counts = [0, 0, 0, 0];
                    // Look at 3x3 neighborhood (with wrap around optionally, or walls. Let's do walls)
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            let nx = x + dx;
                            let ny = y + dy;
                            // Bounds check
                            if (nx < 0) nx = 0;
                            if (ny < 0) ny = 0;
                            if (nx >= this.gridWidth) nx = this.gridWidth - 1;
                            if (ny >= this.gridHeight) ny = this.gridHeight - 1;

                            counts[buffer1[ny * this.gridWidth + nx]]++;
                        }
                    }
                    
                    // The tile becomes whichever type had the most presence
                    let maxVal = 0;
                    let maxIndex = buffer1[y * this.gridWidth + x]; // Default to self
                    for (let c = 0; c < 4; c++) {
                        if (counts[c] > maxVal) {
                            maxVal = counts[c];
                            maxIndex = c;
                        }
                    }
                    buffer2[y * this.gridWidth + x] = maxIndex;
                }
            }
            // Swap buffers
            let temp = buffer1;
            buffer1 = buffer2;
            buffer2 = temp;
        }

        // 3. Add Beach transitions
        for (let y = 0; y < this.gridHeight; y++) {
            for (let x = 0; x < this.gridWidth; x++) {
                if (buffer1[y * this.gridWidth + x] === 1) { // Dirt
                    // If neighbor is water, turn to beach
                    let hasWaterNeighbor = false;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            let nx = (x + dx + this.gridWidth) % this.gridWidth;
                            let ny = (y + dy + this.gridHeight) % this.gridHeight;
                            if (buffer1[ny * this.gridWidth + nx] === 0) hasWaterNeighbor = true;
                        }
                    }
                    if (hasWaterNeighbor) buffer1[y * this.gridWidth + x] = 4;
                }
            }
        }

        this.cells = buffer1 as TerrainType[];
        this.cacheImage();
    }

    public getTerrainAt(x: number, y: number): TerrainType {
        let gx = Math.floor(x / this.cellSize);
        let gy = Math.floor(y / this.cellSize);
        
        if (gx < 0) gx = 0;
        if (gy < 0) gy = 0;
        if (gx >= this.gridWidth) gx = this.gridWidth - 1;
        if (gy >= this.gridHeight) gy = this.gridHeight - 1;

        return this.cells[gy * this.gridWidth + gx];
    }

    public getRandomFertileLocation(randFunc: () => number = Math.random): {x: number, y: number} {
        // Find all fertile cells
        const fertileIndicies: number[] = [];
        for (let i = 0; i < this.cells.length; i++) {
            if (this.cells[i] === TerrainType.Fertile) {
                fertileIndicies.push(i);
            }
        }
        
        if (fertileIndicies.length === 0) {
            return { x: randFunc() * this.width, y: randFunc() * this.height };
        }

        const chosenIndex = fertileIndicies[Math.floor(randFunc() * fertileIndicies.length)];
        const gx = chosenIndex % this.gridWidth;
        const gy = Math.floor(chosenIndex / this.gridWidth);

        return {
            x: (gx + randFunc()) * this.cellSize,
            y: (gy + randFunc()) * this.cellSize
        };
    }

    private cacheImage() {
        if (typeof document === 'undefined') return; // Ensure SSR safety

        const canvas = document.createElement('canvas');
        canvas.width = this.width;
        canvas.height = this.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        for (let y = 0; y < this.gridHeight; y++) {
            for (let x = 0; x < this.gridWidth; x++) {
                const type = this.cells[y * this.gridWidth + x];
                if (type === TerrainType.Water) {
                    ctx.fillStyle = '#1e293b'; // Deep Navy
                } else if (type === TerrainType.Fertile) {
                    ctx.fillStyle = '#064e3b'; // Deep Moss
                } else if (type === TerrainType.Mountain) {
                    ctx.fillStyle = '#332721'; // Charcoal Brown
                } else if (type === TerrainType.Beach) {
                    ctx.fillStyle = '#d97706'; // Warm Amber/Sand
                } else {
                    ctx.fillStyle = '#451a03'; // Dark Earth
                }
                ctx.fillRect(x * this.cellSize, y * this.cellSize, this.cellSize, this.cellSize);
            }
        }
        this.cachedCanvas = canvas;
    }
}
