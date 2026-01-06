
import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';
import { Prisma } from '@prisma/client';


export const getHome = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId } = req.query;

        const character = await prisma.character.findFirst({
            where: { id: characterId as string, userId },
            include: { home: { include: { workers: { include: { jobLocation: true } } } } }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });

        // If they are physically AT their home location, we might return "visitingHome: true" too?
        // But the primary use is to check if they own one and its details.

        res.json(character.home || null);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to fetch home' });
    }
};

export const createHome = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId } = req.body;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: { home: true, inventory: { include: { item: true } } }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });
        if (character.home) return res.status(400).json({ error: 'You already have a home!' });

        // Check if location is occupied by a Location entity
        const location = await prisma.location.findFirst({
            where: { mapId: character.mapId, x: character.x, y: character.y }
        });

        if (location) return res.status(400).json({ error: 'Cannot build here. Location is not empty.' });

        // Check for Deed
        const deed = character.inventory.find(i => i.item.slug === 'deed');
        if (!deed || deed.quantity < 1) {
            return res.status(400).json({ error: 'You need a Land Deed (from the Mayor) to build a home.' });
        }

        // Removed "existingHome" check to allow multiple players on same tile

        // Create Home
        const home = await prisma.playerHome.create({
            data: {
                characterId: character.id,
                mapId: character.mapId,
                x: character.x,
                y: character.y,
                level: 1,
                furniture: []
            }
        });

        // Consume Deed
        await prisma.inventoryItem.update({
            where: { id: deed.id },
            data: { quantity: { decrement: 1 } }
        });

        res.json(home);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to create home' });
    }
};

export const buildFurniture = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId, itemSlug } = req.body;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: { home: true, inventory: true }
        });

        if (!character || !character.home) return res.status(404).json({ error: 'Character or home not found' });

        // Check if character is AT home? (Optional, but realistic)
        if (character.mapId !== character.home.mapId || character.x !== character.home.x || character.y !== character.home.y) {
            return res.status(400).json({ error: 'You must be at your home to build.' });
        }

        // Check Inventory
        const inventoryItem = await prisma.inventoryItem.findFirst({
            where: { characterId, item: { slug: itemSlug } }
        });

        if (!inventoryItem || inventoryItem.quantity < 1) {
            return res.status(400).json({ error: `You do not have this item (${itemSlug}).` });
        }

        // Logic check: Bed limit
        // Retrieve item info to know type?
        const item = await prisma.item.findUnique({ where: { slug: itemSlug } });
        if (!item || item.typeSlug !== 'bed') {
            // For now only beds? 
            // User said "item_type bed".
            // If type is bed, check limit
        }

        if (item?.typeSlug === 'bed') {
            const currentFurniture = (character.home.furniture as any[]) || [];
            const bedCount = currentFurniture.filter((f: any) => f.itemSlug === 'beginner_bed' || f.type === 'bed').length;
            // But wait, we store what in JSON? 
            // Let's store { id: uuid, itemSlug: ..., type: ... }

            const limit = character.home.level * 2;
            if (bedCount >= limit) {
                return res.status(400).json({ error: `Home Level ${character.home.level} can only have ${limit} bed(s). Upgrade house to add more!` });
            }
        }

        // Remove from inventory
        await prisma.$transaction(async (tx) => {
            await tx.inventoryItem.update({
                where: { id: inventoryItem.id },
                data: { quantity: { decrement: 1 } }
            });
            // Add to furniture
            const newFurniture = {
                id: crypto.randomUUID(),
                itemSlug: itemSlug,
                type: item?.typeSlug || 'furniture',
                stats: item?.stats,
                placedAt: new Date()
            };

            const current = (character.home!.furniture as any[]) || [];
            current.push(newFurniture);

            await tx.playerHome.update({
                where: { id: character.home!.id },
                data: { furniture: current }
            });
        });

        // Return updated home
        const updatedHome = await prisma.playerHome.findUnique({ where: { id: character.home.id } });
        res.json(updatedHome);

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to build furniture' });
    }
};

export const upgradeHome = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId } = req.body;

        await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({
                where: { id: characterId },
                include: { home: true, inventory: { include: { item: true } } }
            });

            if (!character || !character.home) throw new Error('Home not found');
            if (character.home.activeUpgrade) throw new Error('Upgrade already in progress');

            const nextLevel = character.home.level + 1;

            // Define Costs
            // Level 2: 2 Oak Planks, 2 Slate Walls
            // Level 3+: Not implemented
            let costs: Record<string, number> = {};
            let duration = 120; // seconds

            if (nextLevel === 2) {
                costs = { 'oak_plank': 2, 'slate_wall': 2 };
                duration = 120;
            } else if (nextLevel === 3) {
                costs = { 'pine_plank': 500, 'sandstone_wall': 500 };
                duration = 3600; // 1 hour
            } else {
                throw new Error(`Upgrade to Level ${nextLevel} not yet available.`);
            }

            // Check & Deduct Costs
            for (const [slug, amount] of Object.entries(costs)) {
                const invItem = character.inventory.find(i => i.item.slug === slug);
                if (!invItem || invItem.quantity < amount) {
                    throw new Error(`Not enough ${slug} (Need ${amount})`);
                }

                await tx.inventoryItem.update({
                    where: { id: invItem.id },
                    data: { quantity: { decrement: amount } }
                });
            }

            // Start Upgrade
            const activeUpgrade = {
                startTime: new Date().toISOString(),
                duration: duration * 1000, // ms
                targetLevel: nextLevel
            };

            await tx.playerHome.update({
                where: { id: character.home.id },
                data: { activeUpgrade }
            });
        });

        res.json({ success: true, message: 'Upgrade started' });
    } catch (e: any) {
        res.status(400).json({ error: e.message });
    }
};

export const finishUpgrade = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId } = req.body;

        const home = await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({
                where: { id: characterId },
                include: { home: true }
            });

            if (!character || !character.home) throw new Error('Home not found');
            if (!character.home.activeUpgrade) throw new Error('No active upgrade');

            const upgrade = character.home.activeUpgrade as any;
            const now = new Date().getTime();
            const start = new Date(upgrade.startTime).getTime();

            if (now < start + upgrade.duration) {
                throw new Error('Upgrade not finished yet');
            }

            // Apply Upgrade
            const updatedHome = await tx.playerHome.update({
                where: { id: character.home.id },
                data: {
                    level: upgrade.targetLevel,
                    activeUpgrade: Prisma.JsonNull
                }
            });

            return updatedHome;
        });

        res.json({ success: true, home });
    } catch (e: any) {
        res.status(400).json({ error: e.message });
    }
};

export const removeFurniture = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const { characterId, furnitureId } = req.body;

        await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({
                where: { id: characterId },
                include: { home: { include: { workers: true } } }
            });

            if (!character || !character.home) throw new Error('Home not found');

            const currentFurniture = (character.home.furniture as any[]) || [];
            const furnitureIndex = currentFurniture.findIndex((f: any) => f.id === furnitureId);

            if (furnitureIndex === -1) throw new Error('Furniture not found');

            const furniture = currentFurniture[furnitureIndex];

            // Validation: Ensure enough beds for workers
            if (furniture.type === 'bed' || furniture.itemSlug === 'beginner_bed') {
                const bedCount = currentFurniture.filter((f: any) => f.type === 'bed' || f.itemSlug === 'beginner_bed').length;
                const workerCount = character.home.workers.length;
                if (bedCount - 1 < workerCount) {
                    throw new Error(`Cannot remove bed. You have ${workerCount} workers needing beds.`);
                }
            }

            // Remove from array
            currentFurniture.splice(furnitureIndex, 1);

            // Add back to inventory
            const item = await tx.item.findUnique({ where: { slug: furniture.itemSlug } });
            if (!item) throw new Error('Item type definition missing');

            await tx.inventoryItem.upsert({
                where: { characterId_itemId: { characterId, itemId: item.id } },
                update: { quantity: { increment: 1 } },
                create: { characterId, itemId: item.id, quantity: 1 }
            });

            // Update Home
            await tx.playerHome.update({
                where: { id: character.home.id },
                data: { furniture: currentFurniture }
            });
        });

        const updatedHome = await prisma.playerHome.findFirst({ where: { characterId } });
        res.json(updatedHome);

    } catch (e: any) {
        console.error(e);
        res.status(400).json({ error: e.message || 'Failed to remove furniture' });
    }
};
