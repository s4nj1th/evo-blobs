/**
 * A generic Object Pool to reduce Garbage Collection overhead.
 * Instead of creating and destroying Organisms or Food continuously,
 * we reuse memory blocks.
 */
export class ObjectPool<T> {
  private pool: T[] = [];
  private factory: () => T;
  private resetFunc: (obj: T, ...args: any[]) => void;

  constructor(factory: () => T, resetFunc: (obj: T, ...args: any[]) => void, initialCapacity: number = 0) {
    this.factory = factory;
    this.resetFunc = resetFunc;
    
    for (let i = 0; i < initialCapacity; i++) {
        this.pool.push(this.factory());
    }
  }

  /**
   * Acquire an object from the pool, initializing it with the specific arguments.
   */
  public acquire(...args: any[]): T {
    const obj = this.pool.length > 0 ? this.pool.pop()! : this.factory();
    this.resetFunc(obj, ...args);
    return obj;
  }

  /**
   * Return an object to the pool so it can be reused later.
   */
  public release(obj: T): void {
    this.pool.push(obj);
  }

  /**
   * Clears out excess pool objects so memory isn't leaked permanently 
   * if a huge spike occurred. (Optional usage)
   */
  public trim(maxKeep: number): void {
      if (this.pool.length > maxKeep) {
          this.pool.length = maxKeep;
      }
  }
}
