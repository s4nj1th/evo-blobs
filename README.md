# evo-blobs: Procedural Evolution Simulator

A high-performance, browser-based evolution simulation built with React, TypeScript, and HTML5 Canvas. Observe emergent behaviors as species adapt to a procedurally generated world through mutation and natural selection.

![Evo-Blobs Preview](./screenshots/01.png)

## Core Features

- **Procedural World Generation**: Enter any seed string to generate unique terrain with water bodies, barren dirt, and fertile zones.
- **Genetic Evolution**: Organisms carry genes for speed, size, vision radius, metabolism, and lifespan.
- **Natural Selection**: Species thrive or die based on their ability to find food and navigate the environment.
- **Dynamic Speciation**: Tracking genetic distance to visualize new species branching out with distinct colors.
- **High Performance**: Optimized with a Spatial Grid for `O(1)` neighbor lookups and Object Pooling to handle up to 1000 organisms at 60 FPS.

## Simulation Parameters

| Parameter                | Impact                                                                    |
| ------------------------ | ------------------------------------------------------------------------- |
| **Mutation Rate**        | Controls how fast genetic diversity drifts between generations.           |
| **Food Spawn Rate**      | Determines how frequently plants grow in fertile zones.                   |
| **World Size**           | Adjustable world boundaries with toroidal (wrap-around) edges.            |
| **Time Scale**           | Fast-forward the simulation (1x, 5x, 20x) to observe long-term evolution. |
| **Speciation Threshold** | Determines how much genetic drift is required to register a new species.  |

## Technical Implementation

- **Framework**: Next.js 16 (App Router) + React 19.
- **Rendering**: Directly manipulated HTML5 Canvas for ultra-fast entity drawing.
- **Simulation Engine**: Decoupled from React's render loop for consistent physics regardless of UI state.
- **Styling**: Vanilla CSS / Tailwind CSS 4 for a sleek dark-mode aesthetic.
- **Object Pooling**: Memory-efficient management of organisms and food to avoid Garbage Collection lag.
- **Spatial Grid**: Discrete spatial partitioning to optimize collision and vision checks.

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the development server:

   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Controls

- **Space**: Pause / Resume the simulation.
- **Seed Input**: Type any text to instantly regenerate the terrain map.
- **Hover**: Move your mouse over any organism to view its exact genetic profile.

## License

MIT
