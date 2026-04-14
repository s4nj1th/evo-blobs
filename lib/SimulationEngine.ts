import { Organism, Food } from './Organism';
import { SpatialGrid, Point } from './SpatialGrid';
import { ObjectPool } from './ObjectPool';
import { generateRandomGenes, mutateGenes, calculateGeneticDistance, registerNewSpecies, resetSpecies, SPECIES_REGISTRY, Genes } from './Evolution';
import { TerrainGrid, xmur3, mulberry32 } from './Terrain';

export type SimulationParams = {
    mutationRate: number;
    foodSpawnRate: number;
    speciationThreshold: number;
    worldWidth: number;
    worldHeight: number;
    seed: string;
};

export type SimulationStats = {
    population: number;
    speciesCount: number;
    extinctionCount: number;
    fps: number;
};

type SpeciesTracking = {
    id: number;
    representativeGenes: Genes;
};

export class SimulationEngine {
    params: SimulationParams;
    stats: SimulationStats;
    
    organisms: Organism[] = [];
    foods: Food[] = [];
    
    private orgPool: ObjectPool<Organism>;
    private foodPool: ObjectPool<Food>;
    
    // Grids for O(1) neighbor lookups
    private orgGrid: SpatialGrid<Organism>;
    private foodGrid: SpatialGrid<Food>;
    
    public terrain!: TerrainGrid;
    
    private activeSpeciesList: SpeciesTracking[] = [];
    private foodSpawnTimer: number = 0;
    
    constructor(params: SimulationParams) {
        this.params = params;
        this.stats = {
            population: 0,
            speciesCount: 0,
            extinctionCount: 0,
            fps: 0
        };

        this.orgPool = new ObjectPool(() => new Organism(), (org) => { org.dead = false; }, 2000);
        this.foodPool = new ObjectPool(() => new Food(), (food) => { food.active = true; }, 5000);
        
        // Cell size 50 offers decent coarse partitioning
        this.orgGrid = new SpatialGrid<Organism>(params.worldWidth, params.worldHeight, 50);
        this.foodGrid = new SpatialGrid<Food>(params.worldWidth, params.worldHeight, 50);
    }

    public init(numOrganisms: number) {
        this.terrain = new TerrainGrid(this.params.worldWidth, this.params.worldHeight, 20, this.params.seed);
        
        this.organisms.forEach(o => this.orgPool.release(o));
        this.foods.forEach(f => this.foodPool.release(f));
        this.organisms = [];
        this.foods = [];
        this.activeSpeciesList = [];
        resetSpecies();

        this.stats.extinctionCount = 0;
        
        // Use a PRNG from the seed to ensure species start points are identical
        const randFunc = mulberry32(xmur3(this.params.seed)());

        // Spawn multiple distinct initial herbivore species globally
        const initialSpeciesCount = 5;
        for (let s = 0; s < initialSpeciesCount; s++) {
            let baseGenes = generateRandomGenes(randFunc);
            // Force completely diverse random hues
            baseGenes.colorHue = Math.floor(randFunc() * 360);
            const speciesId = registerNewSpecies(baseGenes.colorHue);
            this.activeSpeciesList.push({ id: speciesId, representativeGenes: { ...baseGenes } });
            
            for (let i = 0; i < Math.floor(numOrganisms/initialSpeciesCount); i++) {
                const loc = this.terrain.getRandomFertileLocation(randFunc);
                this.spawnOrganism(loc.x, loc.y, { ...baseGenes }, speciesId);
            }
        }

        for (let i = 0; i < numOrganisms * 2; i++) {
            this.spawnFood();
        }
    }

    public spawnCustomSpecies(genes: Genes) {
        const speciesId = registerNewSpecies(genes.colorHue);
        this.activeSpeciesList.push({ id: speciesId, representativeGenes: { ...genes } });
        
        // Spawn 10 initial members
        for (let i = 0; i < 10; i++) {
            const loc = this.terrain.getRandomFertileLocation();
            this.spawnOrganism(loc.x, loc.y, { ...genes }, speciesId);
        }
    }

    private spawnOrganism(x: number, y: number, genes: Genes, speciesId: number) {
        const org = this.orgPool.acquire();
        org.init(x, y, genes, speciesId);
        this.organisms.push(org);
        
        if (SPECIES_REGISTRY[speciesId]) {
             SPECIES_REGISTRY[speciesId].count++;
        }
    }

    private spawnFood() {
        const f = this.foodPool.acquire();
        // Spawns explicitly in fertile zones only (or completely random if none exist)
        const loc = this.terrain.getRandomFertileLocation();
        f.x = loc.x;
        f.y = loc.y;
        f.energy = 30 + Math.random() * 20;
        this.foods.push(f);
    }

    public update(dt: number) {
        // Adjust grid bounds dynamically if user changes sliders
        this.orgGrid.updateSize(this.params.worldWidth, this.params.worldHeight);
        this.foodGrid.updateSize(this.params.worldWidth, this.params.worldHeight);

        // 1. Spatially partition current state
        this.orgGrid.clear();
        this.foodGrid.clear();

        for (const org of this.organisms) {
            if (!org.dead) this.orgGrid.insert(org);
        }
        for (const f of this.foods) {
            if (f.active) this.foodGrid.insert(f);
        }

        // 2. Spawn food based on rate
        this.foodSpawnTimer += dt;
        const foodSpawnInterval = 1.0 / this.params.foodSpawnRate;
        while (this.foodSpawnTimer >= foodSpawnInterval) {
            this.spawnFood();
            this.foodSpawnTimer -= foodSpawnInterval;
        }

        // 3. Process entities
        for (let i = 0; i < this.organisms.length; i++) {
            const org = this.organisms[i];
            if (org.dead) continue;

            // Behavior and logic loop
            this.runBrain(org, dt);
            
            // Movement and baseline energy drain (incorporating terrain)
            org.update(dt, this.params.worldWidth, this.params.worldHeight, this.terrain);

            // Reproduction check
            if (org.energy > org.genes.fertilityThreshold) {
                this.reproduce(org);
            }
        }

        // 4. Cleanup dead entities
        this.cleanup();
    }

    private runBrain(org: Organism, dt: number) {
        let nearestFood: Food | null = null;
        let minFoodDist = Infinity;

        // Visual radius check
        const visionRad = org.genes.visionRadius;
        
        // Herbivores look for food
        const nearbyFoods = this.foodGrid.query(org.x, org.y, visionRad);
        for (const f of nearbyFoods) {
            if (!f.active) continue;
            const distSq = this.distSqWrapped(org.x, org.y, f.x, f.y);
            
            // Eat collision
            if (distSq < org.genes.size * org.genes.size) {
                org.energy += f.energy;
                f.active = false;
            } else if (distSq < visionRad * visionRad && distSq < minFoodDist) {
                minFoodDist = distSq;
                nearestFood = f;
            }
        }

        // Simplified pure herbivore logic priority
        if (nearestFood) {
            // Go to Food
            org.state = 'foraging';
            org.targetX = nearestFood.x;
            org.targetY = nearestFood.y;
        } else {
            // Wander state
            if(org.state !== 'wandering') {
                org.targetX = null;
                org.targetY = null;
                org.state = 'wandering';
            }
        }
    }

    private reproduce(parent: Organism) {
        // Costs half of current energy to reproduce
        const energyCost = parent.energy / 2;
        parent.energy -= energyCost;
        
        let mutatedGenes = mutateGenes(parent.genes, this.params.mutationRate);
        let assignedSpeciesId = parent.speciesId;
        
        // Speciation Check against tracking list
        const parentSpeciesData = this.activeSpeciesList.find(s => s.id === parent.speciesId);
        
        if (parentSpeciesData) {
            const dist = calculateGeneticDistance(mutatedGenes, parentSpeciesData.representativeGenes);
            if (dist > this.params.speciationThreshold) {
                // Determine new hue based on offset
                const newHue = (parentSpeciesData.representativeGenes.colorHue + 60) % 360;
                mutatedGenes.colorHue = newHue; // Force visible color shift
                assignedSpeciesId = registerNewSpecies(newHue);
                this.activeSpeciesList.push({ id: assignedSpeciesId, representativeGenes: { ...mutatedGenes } });
            }
        }

        // Spawn nearby
        const offsetMag = parent.genes.size * 2;
        const angle = Math.random() * Math.PI * 2;
        const spawnX = (parent.x + Math.cos(angle) * offsetMag + this.params.worldWidth) % this.params.worldWidth;
        const spawnY = (parent.y + Math.sin(angle) * offsetMag + this.params.worldHeight) % this.params.worldHeight;
        
        this.spawnOrganism(spawnX, spawnY, mutatedGenes, assignedSpeciesId);
    }

    private cleanup() {
        // Collect active
        const aliveOrgs: Organism[] = [];
        let curSpeciesCount = new Set<number>();
        
        for (let org of this.organisms) {
            if (org.dead) {
                this.orgPool.release(org);
                if (SPECIES_REGISTRY[org.speciesId]) {
                    SPECIES_REGISTRY[org.speciesId].count--;
                    if(SPECIES_REGISTRY[org.speciesId].count <= 0) {
                        this.stats.extinctionCount++;
                        delete SPECIES_REGISTRY[org.speciesId];
                    }
                }
            } else {
                aliveOrgs.push(org);
                curSpeciesCount.add(org.speciesId);
            }
        }
        this.organisms = aliveOrgs;

        const remainFoods: Food[] = [];
        for (let f of this.foods) {
            if (!f.active) {
                this.foodPool.release(f);
            } else {
                remainFoods.push(f);
            }
        }
        this.foods = remainFoods;

        // Cleanup empty tracking
        this.activeSpeciesList = this.activeSpeciesList.filter(s => curSpeciesCount.has(s.id));

        this.stats.population = this.organisms.length;
        this.stats.speciesCount = curSpeciesCount.size;
    }

    // --- Helpers ---
    private distSqWrapped(x1: number, y1: number, x2: number, y2: number): number {
        let dx = Math.abs(x1 - x2);
        let dy = Math.abs(y1 - y2);
        if (dx > this.params.worldWidth / 2) dx = this.params.worldWidth - dx;
        if (dy > this.params.worldHeight / 2) dy = this.params.worldHeight - dy;
        return dx * dx + dy * dy;
    }

    private normalizeAndWrap(dx: number, dy: number): void {
        if (dx > this.params.worldWidth / 2) dx -= this.params.worldWidth;
        if (dx < -this.params.worldWidth / 2) dx += this.params.worldWidth;
        if (dy > this.params.worldHeight / 2) dy -= this.params.worldHeight;
        if (dy < -this.params.worldHeight / 2) dy += this.params.worldHeight;
    }
}
