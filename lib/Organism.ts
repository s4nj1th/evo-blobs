import { Genes, calculateGeneticDistance } from './Evolution';
import { Point } from './SpatialGrid';
import { TerrainGrid, TerrainType } from './Terrain';

export class Food implements Point {
    x: number = 0;
    y: number = 0;
    energy: number = 50;
    active: boolean = false;
}

export class Organism implements Point {
    x: number = 0;
    y: number = 0;
    vx: number = 0;
    vy: number = 0;
    
    genes!: Genes;
    speciesId: number = 0;
    
    energy: number = 0;
    age: number = 0;
    dead: boolean = false;
    
    // AI state
    targetX: number | null = null;
    targetY: number | null = null;
    state: 'wandering' | 'foraging' = 'wandering';

    // Traits derived from genes
    colorHue: number = 0;
    movementSpeed: number = 0;
    energyDrainRate: number = 0;

    init(x: number, y: number, genes: Genes, speciesId: number) {
        this.x = x;
        this.y = y;
        this.genes = genes;
        this.speciesId = speciesId;
        
        // Initial energy is high enough to survive a bit
        this.energy = genes.fertilityThreshold * 0.5 + 40;
        this.age = 0;
        this.dead = false;
        
        this.targetX = null;
        this.targetY = null;
        this.state = 'wandering';

        // Set traits based on genes
        this.colorHue = genes.colorHue;
        this.movementSpeed = genes.speed * 20; // Scale for pixel units per second
        
        // Larger size = more energy drain. 
        // Faster metabolism = more energy drain.
        // Base drain + size cost + speed cost
        let baseDrain = 5;
        let sizeCost = Math.pow(genes.size / 5, 2); 
        let speedCost = Math.pow(genes.speed / 5, 2);
        
        this.energyDrainRate = (baseDrain + sizeCost + speedCost) * genes.metabolism;
    }

    update(dt: number, worldWidth: number, worldHeight: number, terrain: TerrainGrid) {
        if (this.dead) return;

        this.age += dt;
        
        // Base drain calculation + standing around drain
        let currentDrain = this.energyDrainRate;
        
        const currentTerrain = terrain.getTerrainAt(this.x, this.y);
        let actualSpeedMag = this.movementSpeed;
        
        if (currentTerrain === TerrainType.Water) {
            actualSpeedMag *= 0.2; // 80% slower in water
            currentDrain *= 3; // 3x energy drain in water (drowning)
        }

        this.energy -= currentDrain * dt;

        if (this.energy <= 0 || this.age >= this.genes.lifespan) {
            this.dead = true;
            return;
        }

        // Apply velocity (calculate potential next position)
        let nextVx = this.vx;
        let nextVy = this.vy;

        // Move towards target
        if (this.targetX !== null && this.targetY !== null) {
            let dx = this.targetX - this.x;
            let dy = this.targetY - this.y;
            
            if (dx > worldWidth / 2) dx -= worldWidth;
            if (dx < -worldWidth / 2) dx += worldWidth;
            if (dy > worldHeight / 2) dy -= worldHeight;
            if (dy < -worldHeight / 2) dy += worldHeight;

            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 1) {
                nextVx = (dx / dist) * actualSpeedMag;
                nextVy = (dy / dist) * actualSpeedMag;
            } else {
                this.targetX = null;
                this.targetY = null;
                this.state = 'wandering';
            }
        } else {
            // Wander
            if (Math.random() < 0.05) {
                const angle = Math.random() * Math.PI * 2;
                nextVx = Math.cos(angle) * actualSpeedMag * 0.5;
                nextVy = Math.sin(angle) * actualSpeedMag * 0.5;
            }
        }

        // Collision Check: Mountains are impassability
        const futureX = (this.x + nextVx * dt + worldWidth) % worldWidth;
        const futureY = (this.y + nextVy * dt + worldHeight) % worldHeight;
        const futureTerrain = terrain.getTerrainAt(futureX, futureY);

        if (futureTerrain === TerrainType.Mountain) {
            // Bounce/Stop
            this.vx = -this.vx * 0.5;
            this.vy = -this.vy * 0.5;
            this.targetX = null; // Give up on target if mountain blocks
            this.targetY = null;
        } else {
            this.vx = nextVx;
            this.vy = nextVy;
            
            // Check if next step is water, and optionally turn around if we are just wandering
            if (this.state === 'wandering' && currentTerrain !== TerrainType.Water) {
                const nextTerrain = terrain.getTerrainAt(futureX, futureY);
                if (nextTerrain === TerrainType.Water && Math.random() < 0.8) {
                    this.vx *= -1;
                    this.vy *= -1;
                }
            }
            
            this.x = futureX;
            this.y = futureY;
        }
    }
}
