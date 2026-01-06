import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export type TileType = 'wall' | 'floor' | 'unknown';
export type TileContent = 'none' | 'loot' | 'enemy' | 'apple' | 'start' | 'exit';

export interface DungeonTile {
    x: number;
    y: number;
    type: TileType;
    content: TileContent;
    visited: boolean;
    visible?: boolean;
}

export class DungeonService {

    // Fixed 10x10 Layout
    static generateGrid(width: number, height: number): DungeonTile[][] {
        // 0123456789
        // ########## 0
        // #S.......# 1
        // ###.####.# 2
        // #...#....# 3
        // #.###.##.# 4
        // #.#...#..# 5
        // #.#.###.## 6
        // #...#....# 7
        // #######E## 8
        // ########## 9

        const plainMap = [
            "##########",
            "#S.......#",
            "###.####.#",
            "#...#....#",
            "#.###.##.#",
            "#.#...#..#",
            "#.#.###.##",
            "#...#....#",
            "#######E##",
            "##########"
        ];

        const grid: DungeonTile[][] = [];
        for (let y = 0; y < 10; y++) {
            const row: DungeonTile[] = [];
            for (let x = 0; x < 10; x++) {
                const char = plainMap[y][x];
                let type: TileType = char === '#' ? 'wall' : 'floor';
                let content: TileContent = 'none';
                if (char === 'S') { type = 'floor'; content = 'start'; }
                if (char === 'E') { type = 'floor'; content = 'exit'; }

                // Add some apples/loot/enemies randomly on '.'
                if (char === '.') {
                    const rnd = Math.random();
                    if (rnd < 0.1) content = 'apple';
                    else if (rnd < 0.2) content = 'loot';
                    else if (rnd < 0.3) content = 'enemy';
                }

                row.push({ x, y, type, content, visited: char === 'S' });
            }
            grid.push(row);
        }
        return grid;
    }

    static async startDungeon(characterId: string, locationId: string) {
        // Check Cooldown
        if (locationId) {
            const cooldownType = `dungeon_${locationId}`;
            const cooldown = await prisma.characterCooldown.findUnique({
                where: { characterId_type: { characterId, type: cooldownType } }
            });
            if (cooldown && cooldown.expiresAt > new Date()) {
                throw new Error("Dungeon is on cooldown!");
            }
        }

        // Check if existing
        const existing = await prisma.dungeonInstance.findUnique({ where: { characterId } });
        if (existing) {
            if (existing.status === 'active') return existing;
            await prisma.dungeonInstance.delete({ where: { id: existing.id } });
        }

        const character = await prisma.character.findUnique({ where: { id: characterId } });
        if (!character) throw new Error("Character not found");

        const width = 10;
        const height = 10;
        const grid = this.generateGrid(width, height);

        // Calculate Stats
        const endurance = character.dungeonEndurance || 1;
        const spirit = character.dungeonSpirit || 1;
        const capacity = character.dungeonCapacity || 1;

        const stamina = 20 + (endurance * 2);
        const battlePoints = 5 + (spirit * 2);
        const maxWeight = 5 + (capacity * 2);

        // Find Start
        let startX = 1, startY = 1;
        grid.forEach(row => row.forEach(t => {
            if (t.content === 'start') { startX = t.x; startY = t.y; }
        }));

        let exitX = 1, exitY = 1;
        grid.forEach(row => row.forEach(t => {
            if (t.content === 'exit') { exitX = t.x; exitY = t.y; }
        }));

        return prisma.dungeonInstance.create({
            data: {
                characterId,
                locationId,
                width,
                height,
                grid: JSON.stringify(grid),
                currentX: startX,
                currentY: startY,
                exitX,
                exitY,
                stamina,
                battlePoints,
                maxWeight,
                currentWeight: 0,
                loot: JSON.stringify([]),
                status: 'active'
            },
            include: { character: true }
        });
    }

    static async move(characterId: string, x: number, y: number) {
        const dungeon = await prisma.dungeonInstance.findUnique({ where: { characterId } });
        if (!dungeon || dungeon.status !== 'active') throw new Error('No active dungeon');

        const grid: DungeonTile[][] = JSON.parse(dungeon.grid);

        // Validate Move
        if (Math.abs(dungeon.currentX - x) + Math.abs(dungeon.currentY - y) !== 1) {
            throw new Error('Invalid move distance');
        }
        const targetTile = grid[y][x];
        if (targetTile.type === 'wall') throw new Error('Cannot walk on walls');

        // Check content
        let message = "Moved.";
        let newStamina = dungeon.stamina - 1;
        let newBP = dungeon.battlePoints;
        let newWeight = dungeon.currentWeight;
        let lootUpdate: any[] = JSON.parse(dungeon.loot);
        let status = 'active';

        // Check BP for Enemies
        if (targetTile.content === 'enemy') {
            const bpCost = 2; // Fixed cost for now
            if (newBP < bpCost) {
                throw new Error("Not enough Battle Points (Spirit) to fight!");
            }
            newBP -= bpCost;
            newStamina -= 2;
            message = "Fought a Chicken! (-2 Stamina, -2 BP)";
            targetTile.content = 'none'; // Defeated
        }
        // Check Weight for Loot
        else if (targetTile.content === 'loot') {
            const lootWeight = 2; // Fixed weight per pile
            if (newWeight + lootWeight > dungeon.maxWeight) {
                message = "Moved. Loot too heavy to carry! (Capacity Full)";
                // Move is allowed, but Tile Content remains 'loot' (not cleared)
            } else {
                const gold = Math.floor(Math.random() * 50) + 10;
                lootUpdate.push({ slug: 'gold', quantity: gold });
                newWeight += lootWeight;
                message = `Found Treasure! (+${gold} Gold, +${lootWeight}kg)`;
                targetTile.content = 'none';
            }
        }
        else if (targetTile.content === 'apple') {
            newStamina += 5;
            message = "Found an Apple! (+5 Stamina)";
            targetTile.content = 'none'; // Consumed
        } else if (targetTile.content === 'exit') {
            message = "You found the exit! (Click to Leave)";
            status = 'completed';
        }

        // Reveal
        targetTile.visited = true;

        // Loss Condition
        if (newStamina <= 0) {
            status = 'failed';
            message = "Out of Stamina! You collapsed. (Tap to continue)";
        }

        const updatedDungeon = await prisma.dungeonInstance.update({
            where: { id: dungeon.id },
            data: {
                currentX: x,
                currentY: y,
                stamina: newStamina,
                battlePoints: newBP,
                currentWeight: newWeight,
                grid: JSON.stringify(grid),
                loot: JSON.stringify(lootUpdate),
                status
            },
            include: { character: true }
        });

        return { dungeon: updatedDungeon, message };
    }

    // Helper: Mask Grid for Fog of War
    static maskGrid(grid: DungeonTile[][], cx: number, cy: number, radius: number): DungeonTile[][] {
        return grid.map(row => row.map(tile => {
            if (tile.visited) return tile;

            // Visible if neighbor (within radius)
            const dx = Math.abs(tile.x - cx);
            const dy = Math.abs(tile.y - cy);
            if (dx <= radius && dy <= radius) return tile;

            // Return masked tile
            return { x: tile.x, y: tile.y, type: 'unknown', content: 'none', visited: false } as unknown as DungeonTile;
        }));
    }

    static async flee(characterId: string) {
        const dungeon = await prisma.dungeonInstance.findUnique({ where: { characterId } });
        if (!dungeon) return { success: true, message: "No dungeon to flee." };

        const locationId = dungeon.locationId;

        await prisma.dungeonInstance.delete({ where: { id: dungeon.id } });

        // Ensure character is safe
        await prisma.character.update({
            where: { id: characterId },
            data: { mapId: 'town', x: 0, y: 0 }
        });

        // Set Cooldown
        if (locationId) {
            const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
            await prisma.characterCooldown.upsert({
                where: { characterId_type: { characterId, type: `dungeon_${locationId}` } },
                update: { expiresAt },
                create: { characterId, type: `dungeon_${locationId}`, expiresAt }
            });
        }

        return { success: true, message: "You fled the dungeon in a panic!" };
    }

    static async exit(characterId: string) {
        const dungeon = await prisma.dungeonInstance.findUnique({ where: { characterId }, include: { character: true } });
        if (!dungeon || (dungeon.status !== 'active' && dungeon.status !== 'completed')) throw new Error('No active dungeon');

        // Check if at Exit
        if (dungeon.currentX !== dungeon.exitX || dungeon.currentY !== dungeon.exitY) {
            throw new Error('Not at exit');
        }

        // Success!
        const loot: any[] = JSON.parse(dungeon.loot);
        let goldGain = 0;

        // Process Loot
        for (const item of loot) {
            if (item.slug === 'gold') goldGain += item.quantity;
        }

        // Check if First Clear
        let firstClear = false;
        if (dungeon.locationId && !dungeon.character.clearedLocationIds.includes(dungeon.locationId)) {
            firstClear = true;
        }

        const updateData: any = {
            gold: { increment: goldGain },
        };

        if (firstClear) {
            updateData.dungeonEndurance = { increment: 1 };
            updateData.dungeonSpirit = { increment: 1 };
            updateData.dungeonRecall = { increment: 1 };
            updateData.dungeonCapacity = { increment: 1 };
            updateData.clearedLocationIds = { push: dungeon.locationId };
        }

        // Update Character
        await prisma.character.update({
            where: { id: characterId },
            data: updateData
        });

        // Set Cooldown
        if (dungeon.locationId) {
            const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
            await prisma.characterCooldown.upsert({
                where: { characterId_type: { characterId, type: `dungeon_${dungeon.locationId}` } },
                update: { expiresAt },
                create: { characterId, type: `dungeon_${dungeon.locationId}`, expiresAt }
            });
        }

        // Delete Dungeon
        await prisma.dungeonInstance.delete({ where: { id: dungeon.id } });

        return { success: true, loot };
    }
}
