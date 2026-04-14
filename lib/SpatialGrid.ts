export interface Point {
    x: number;
    y: number;
}
  
/**
 * A simple Spatial Partition Grid to quickly find nearby entities.
 * The world is divided into discrete cells. Entities register themselves
 * into cells based on their coordinates.
 */
export class SpatialGrid<T extends Point> {
  private cells: Map<string, T[]> = new Map();
  private cellSize: number;
  private width: number;
  private height: number;

  constructor(width: number, height: number, cellSize: number) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
  }

  public updateSize(width: number, height: number) {
      this.width = width;
      this.height = height;
  }

  private getCellKey(x: number, y: number): string {
    // Handle wrap-around gracefully
    let cx = Math.floor(x / this.cellSize);
    let cy = Math.floor(y / this.cellSize);
    
    // Normalize to handle pure torodial wrap just in case
    const maxCx = Math.ceil(this.width / this.cellSize);
    const maxCy = Math.ceil(this.height / this.cellSize);
    
    cx = (cx % maxCx + maxCx) % maxCx;
    cy = (cy % maxCy + maxCy) % maxCy;

    return `${cx},${cy}`;
  }

  /**
   * Clears the grid at the start of a simulation frame.
   */
  public clear(): void {
    // We can just clear the map or reuse arrays. 
    // To minimize GC, we could keep the arrays and set length to 0.
    for (const arr of this.cells.values()) {
        arr.length = 0;
    }
  }

  /**
   * Insert an entity into the grid.
   */
  public insert(entity: T): void {
    const key = this.getCellKey(entity.x, entity.y);
    let cell = this.cells.get(key);
    if (!cell) {
        cell = [];
        this.cells.set(key, cell);
    }
    cell.push(entity);
  }

  /**
   * Find entities within a specific radius of a point.
   */
  public query(x: number, y: number, radius: number): T[] {
    const results: T[] = [];
    const maxCx = Math.ceil(this.width / this.cellSize);
    const maxCy = Math.ceil(this.height / this.cellSize);

    // Bounding box of cells to check
    const startX = Math.floor((x - radius) / this.cellSize);
    const endX = Math.floor((x + radius) / this.cellSize);
    const startY = Math.floor((y - radius) / this.cellSize);
    const endY = Math.floor((y + radius) / this.cellSize);

    const radiusSq = radius * radius;

    for (let cy = startY; cy <= endY; cy++) {
        for (let cx = startX; cx <= endX; cx++) {
            // Apply toroidal wrapping on querying
            const wrapCx = (cx % maxCx + maxCx) % maxCx;
            const wrapCy = (cy % maxCy + maxCy) % maxCy;
            
            const cell = this.cells.get(`${wrapCx},${wrapCy}`);
            if (cell) {
                for (const entity of cell) {
                    // Quick distance squared check. 
                    // Note: This naive distance check doesn't handle torodial wrap distance perfectly
                    // for the actual distance sorting. So we need toroidal distance calculation.
                    
                    let dx = Math.abs(x - entity.x);
                    let dy = Math.abs(y - entity.y);

                    if (dx > this.width / 2) dx = this.width - dx;
                    if (dy > this.height / 2) dy = this.height - dy;

                    const distSq = dx * dx + dy * dy;

                    if (distSq <= radiusSq && (entity.x !== x || entity.y !== y)) {
                        results.push(entity);
                    }
                }
            }
        }
    }

    return results;
  }
}
