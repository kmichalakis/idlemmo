export type Point = { x: number; y: number };

// Mapping "mapId:x,y" to pixel coordinates { x: percentage, y: percentage }
// Using percentage (0-100) to be responsive-ish
export const MAP_COORDINATES: Record<string, Point> = {
    // Town Center (0,0)
    "town:0,0": { x: 50, y: 50 },

    // Town Grid (tight cluster around center)
    "town:1,0": { x: 55, y: 50 },  // General Store
    "town:-1,0": { x: 45, y: 50 }, // Blacksmith
    "town:0,1": { x: 50, y: 45 },  // Battle Gear (Up is usually negative Y in pixels, but grid Y might be positive Up? I'll assume standard cartesian: +Y is UP, -Y is DOWN. Screen: +Y is DOWN. So 0,1 => Screen Y < Center Y)
    "town:0,-1": { x: 50, y: 55 }, // Clothier

    "town:1,1": { x: 55, y: 45 },  // Jeweler
    "town:-1,-1": { x: 45, y: 55 },// Dark Alley
    "town:-1,1": { x: 45, y: 45 }, // Inn
    "town:0,2": { x: 50, y: 40 },  // Town Hall

    "town:-2,0": { x: 40, y: 50 }, // Forge
    "town:2,0": { x: 60, y: 50 },  // Carpentry
    "town:-2,1": { x: 40, y: 45 }, // Masonry

    // Wilderness (random estimates based on grid)
    // Assuming 'wild' mapId for wilderness if verified? 
    // Usually mapId is 'town' for town items. 
    // If mapId is 'wild', keys would be "wild:x,y".

    // Example outlying nodes
    "town:0,5": { x: 50, y: 20 },  // North Forest
    "town:0,-5": { x: 50, y: 80 }, // South Desert
    "town:5,0": { x: 80, y: 50 },  // East Coast
    "town:-5,0": { x: 20, y: 50 }, // West Mountains
};

export const getMapCoordinate = (mapId: string, x: number, y: number): Point => {
    const key = `${mapId}:${x},${y}`;
    if (MAP_COORDINATES[key]) return MAP_COORDINATES[key];

    // Fallback logic for unmapped coordinates:
    // Simply spread them out from center based on grid
    const scale = 5; // 5% per grid unit
    const centerX = 50;
    const centerY = 50;

    // Invert Y for screen coordinates (Grid +Y is Up, Screen +Y is Down)
    return {
        x: centerX + (x * scale),
        y: centerY - (y * scale)
    };
};
