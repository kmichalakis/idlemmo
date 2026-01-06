export type CollisionZone = {
    x: number; // Top-Left X %
    y: number; // Top-Left Y %
    width: number; // Width %
    height: number; // Height %
    type: 'water' | 'mountain' | 'wall';
};

// Map ID -> List of Zones
export const MAP_COLLISIONS: Record<string, CollisionZone[]> = {
    // Based on User Mapping: Safe Zone x[40-73] y[28-56]
    town: [
        // Top Block
        { x: 0, y: 0, width: 100, height: 28, type: 'water' },
        // Bottom Block
        { x: 0, y: 56, width: 100, height: 44, type: 'water' },
        // Left Block (Middle Band)
        { x: 0, y: 28, width: 38, height: 28, type: 'water' },
        // Right Block (Middle Band)
        { x: 73, y: 28, width: 27, height: 28, type: 'water' },
    ],
    // Add other maps here
    world_map: []
};

export const isLocationBlocked = (mapId: string, x: number, y: number): string | null => {
    const zones = MAP_COLLISIONS[mapId];
    if (!zones) return null;

    for (const zone of zones) {
        if (
            x >= zone.x &&
            x <= zone.x + zone.width &&
            y >= zone.y &&
            y <= zone.y + zone.height
        ) {
            return zone.type;
        }
    }

    return null;
};
