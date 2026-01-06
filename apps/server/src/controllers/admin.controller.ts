import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';

// --- ITEM TYPES ---

export const getItemTypes = async (req: Request, res: Response) => {
    try {
        const types = await prisma.itemType.findMany({
            orderBy: { name: 'asc' },
            include: { parent: true, children: true }
        });
        res.json(types);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch types' });
    }
};

export const createItemType = async (req: Request, res: Response) => {
    try {
        const { slug, name, parentTypeSlug } = req.body;
        if (!slug || !name) return res.status(400).json({ error: 'Slug/Name required' });

        const type = await prisma.itemType.create({
            data: {
                slug,
                name,
                parentTypeSlug: parentTypeSlug || null
            }
        });
        res.json(type);
    } catch (e) {
        res.status(500).json({ error: 'Failed to create type' });
    }
};

export const updateItemType = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const { name, parentTypeSlug } = req.body;
        const type = await prisma.itemType.update({
            where: { slug: id },
            data: {
                name,
                parentTypeSlug: parentTypeSlug || null
            }
        });
        res.json(type);
    } catch (e) {
        res.status(500).json({ error: 'Failed to update type' });
    }
};

export const deleteItemType = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const protectedTypes = ['resource', 'equipment', 'consumable', 'currency', 'quest_item'];
        if (protectedTypes.includes(id)) {
            return res.status(403).json({ error: 'Cannot delete base types.' });
        }

        await prisma.itemType.delete({ where: { slug: id } });
        res.json({ success: true });
    } catch (e) {
        // Prisma error P2003 = FK (items exist)
        res.status(500).json({ error: 'Failed to delete type. Ensure no items or child types exist.' });
    }
};

// --- SKILLS ---

export const getSkills = async (req: Request, res: Response) => {
    try {
        const skills = await prisma.skill.findMany({ orderBy: { name: 'asc' } });
        res.json(skills);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createSkill = async (req: Request, res: Response) => {
    try {
        const { slug, name, type, maxLevel } = req.body;
        const skill = await prisma.skill.create({
            data: { slug, name, type, maxLevel: parseInt(maxLevel) || 99 }
        });
        res.json(skill);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateSkill = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const { name, type, maxLevel } = req.body;
        const skill = await prisma.skill.update({
            where: { slug: id },
            data: { name, type, maxLevel: parseInt(maxLevel) || 99 }
        });
        res.json(skill);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteSkill = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        await prisma.skill.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        if (e.code === 'P2003') {
            return res.status(400).json({ error: 'Cannot delete skill: It is assigned to characters.' });
        }
        res.status(500).json({ error: e.message });
    }
};

// --- ITEMS ---

export const getItems = async (req: Request, res: Response) => {
    try {
        const items = await prisma.item.findMany({
            include: { type: true },
            orderBy: { name: 'asc' }
        });
        res.json(items);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch items' });
    }
};

export const createItem = async (req: Request, res: Response) => {
    try {
        const { slug, name, typeSlug, price, slot, stats } = req.body;
        if (!slug || !name || !typeSlug) return res.status(400).json({ error: 'Missing defined fields' });

        const item = await prisma.item.create({
            data: {
                slug,
                name,
                typeSlug,
                price: Number(price || 0),
                slot: slot || null,
                stats: stats || {}
            }
        });
        res.json(item);
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message || 'Failed to create item' });
    }
};

export const updateItem = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, typeSlug, price, slot, stats } = req.body;

        const item = await prisma.item.update({
            where: { id },
            data: {
                name,
                typeSlug,
                price: Number(price || 0),
                slot: slot || null,
                stats: stats || {}
            }
        });
        res.json(item);
    } catch (e) {
        res.status(500).json({ error: 'Failed to update item' });
    }
};

// --- ENEMIES ---

export const getEnemies = async (req: Request, res: Response) => {
    try {
        const enemies = await prisma.enemy.findMany({
            orderBy: [{ level: 'asc' }, { name: 'asc' }],
            include: { drops: { include: { item: true } } }
        });
        res.json(enemies);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createEnemy = async (req: Request, res: Response) => {
    try {
        const { slug, name, level, xp, minHp, maxHp, minAtk, maxAtk, minDef, maxDef, speed, minGold, maxGold, drops } = req.body;

        // Handle drops: array of { itemSlug, chance, minQuantity, maxQuantity }
        const dropsData = (drops || []).map((d: any) => ({
            itemId: d.itemId, // Assuming logic passes itemId or we find it by slug? Let's assume UI sends itemId for simplicity or we look it up.
            // Actually, better to use connect if we have itemId.
            // But wait, EnemyDrop needs 'itemId'.
            // Let's assume UI sends `itemSlug` and we map it? Or UI sends `itemId`.
            // Let's rely on UI sending `itemSlug` and we look up items?
            // Actually, itemSlug is unique? Yes.
            // But EnemyDrop relates via `itemId` (uuid).
            // We need to find items by slug if UI sends slug.
            // Or UI sends full item object?
            // Let's assume UI sends `itemSlug` and we find the ID.
            // Efficient way:
            // For now, let's assume UI sends `itemSlug`.
        }));

        // Wait, to keep it simple and efficient, let's look up all items first if needed, or if UI sends `itemId` use that.
        // Let's assume UI sends `itemSlug`.

        // Actually, let's just accept `drops` as { itemSlug, chance, min, max }
        // We need to resolve slugs to IDs.

        let formattedDrops: any[] = [];
        if (drops && Array.isArray(drops)) {
            for (const d of drops) {
                const item = await prisma.item.findUnique({ where: { slug: d.itemSlug } });
                if (item) {
                    formattedDrops.push({
                        itemId: item.id,
                        chance: Number(d.chance) || 1.0,
                        minQuantity: Number(d.minQuantity) || 1,
                        maxQuantity: Number(d.maxQuantity) || 1,
                        rarity: d.rarity || 'common'
                    });
                }
            }
        }

        const enemy = await prisma.enemy.create({
            data: {
                slug,
                name,
                level: Number(level) || 1,
                xp: Number(xp) || 10,
                minHp: Number(minHp) || 10,
                maxHp: Number(maxHp) || 10,
                minAtk: Number(minAtk) || 1,
                maxAtk: Number(maxAtk) || 1,
                minDef: Number(minDef) || 0,
                maxDef: Number(maxDef) || 0,
                speed: Number(speed) || 1,
                minGold: Number(minGold) || 0,
                maxGold: Number(maxGold) || 0,
                drops: {
                    create: formattedDrops
                }
            },
            include: { drops: { include: { item: true } } }
        });
        res.json(enemy);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateEnemy = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const { name, level, xp, minHp, maxHp, minAtk, maxAtk, minDef, maxDef, speed, minGold, maxGold, drops } = req.body;

        let formattedDrops: any[] = [];
        if (drops && Array.isArray(drops)) {
            for (const d of drops) {
                // If ID is provided, use it, else lookup by slug
                let itemId = d.itemId;
                if (!itemId && d.itemSlug) {
                    const item = await prisma.item.findUnique({ where: { slug: d.itemSlug } });
                    if (item) itemId = item.id;
                }

                if (itemId) {
                    formattedDrops.push({
                        itemId,
                        chance: Number(d.chance) || 1.0,
                        minQuantity: Number(d.minQuantity) || 1,
                        maxQuantity: Number(d.maxQuantity) || 1,
                        rarity: d.rarity || 'common'
                    });
                }
            }
        }

        // Transaction to update enemy and replace drops
        const enemy = await prisma.$transaction(async (tx) => {
            const updated = await tx.enemy.update({
                where: { slug: id },
                data: {
                    name,
                    level: Number(level) || 1,
                    xp: Number(xp) || 10,
                    minHp: Number(minHp) || 10,
                    maxHp: Number(maxHp) || 10,
                    minAtk: Number(minAtk) || 1,
                    maxAtk: Number(maxAtk) || 1,
                    minDef: Number(minDef) || 0,
                    maxDef: Number(maxDef) || 0,
                    speed: Number(speed) || 1,
                    minGold: Number(minGold) || 0,
                    maxGold: Number(maxGold) || 0,
                }
            });

            if (drops) {
                // Delete existing drops
                // Note: we need 'id' of the enemy from the updated record? 'slug' is unique but 'id' is distinct.
                // The update returns the record.
                await tx.enemyDrop.deleteMany({ where: { enemyId: updated.id } });

                // Create new drops
                if (formattedDrops.length > 0) {
                    await tx.enemyDrop.createMany({
                        data: formattedDrops.map(d => ({ ...d, enemyId: updated.id }))
                    });
                }
            }

            return tx.enemy.findUnique({ where: { slug: id }, include: { drops: { include: { item: true } } } });
        });

        res.json(enemy);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteEnemy = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        await prisma.enemy.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        if (e.code === 'P2003') {
            return res.status(400).json({ error: 'Cannot delete enemy: Referenced by locations or drops.' });
        }
        res.status(500).json({ error: e.message });
    }
};

// --- LOCATIONS ---

export const getLocations = async (req: Request, res: Response) => {
    try {
        const { mapId } = req.query;
        const where = mapId ? { mapId: String(mapId) } : {};
        const locations = await prisma.location.findMany({
            where,
            orderBy: [{ mapId: 'asc' }, { x: 'asc' }, { y: 'asc' }],
            include: { enemies: { include: { enemy: true } } }
        });
        res.json(locations);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to fetch locations' });
    }
};

export const createLocation = async (req: Request, res: Response) => {
    try {
        const { name, mapId, x, y, type, level, description, resourceType, secondaryResourceType, tertiaryResourceType, skillRequired, portalMapId, portalX, portalY, craftingStation, dungeonSlug } = req.body;

        // Basic validation
        if (!name || !mapId || x === undefined || y === undefined) {
            return res.status(400).json({ error: 'Missing required fields (name, mapId, x, y)' });
        }

        const xNum = Number(x);
        const yNum = Number(y);
        if (isNaN(xNum) || isNaN(yNum)) return res.status(400).json({ error: 'Invalid coordinates' });

        const location = await prisma.location.create({
            data: {
                name,
                mapId,
                x: xNum,
                y: yNum,
                type: type || 'wild',
                level: Number(level || 1),
                description,
                // Resource details
                resourceType: resourceType || null,
                minYield: Number(req.body.minYield) || 1,
                maxYield: Number(req.body.maxYield) || 1,
                cooldown: Number(req.body.cooldown) || 300,

                secondaryResourceType: secondaryResourceType || null,
                secondaryResourceChance: req.body.secondaryResourceChance ? Number(req.body.secondaryResourceChance) : null,
                secondaryMinYield: Number(req.body.secondaryMinYield) || 1,
                secondaryMaxYield: Number(req.body.secondaryMaxYield) || 1,

                tertiaryResourceType: tertiaryResourceType || null,
                tertiaryResourceChance: req.body.tertiaryResourceChance ? Number(req.body.tertiaryResourceChance) : null,
                tertiaryMinYield: Number(req.body.tertiaryMinYield) || 1,
                tertiaryMaxYield: Number(req.body.tertiaryMaxYield) || 1,

                skillRequired: skillRequired || null,
                portalMapId: portalMapId || null,
                portalX: portalX !== undefined ? Number(portalX) : null,
                portalY: portalY !== undefined ? Number(portalY) : null,
                craftingStation: craftingStation || null,
                shopSlug: req.body.shopSlug || null,
                dungeonSlug: dungeonSlug || null,
                hireableWorkerSlugs: req.body.hireableWorkerSlugs || null,
            }
        });
        res.json(location);
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message || 'Failed to create location' });
    }
};

export const updateLocation = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;

        // Remove ID from update data just in case
        delete data.id;

        // Ensure numbers
        if (data.x !== undefined) {
            data.x = Number(data.x);
            if (isNaN(data.x)) return res.status(400).json({ error: 'Invalid X' });
        }
        if (data.y !== undefined) {
            data.y = Number(data.y);
            if (isNaN(data.y)) return res.status(400).json({ error: 'Invalid Y' });
        }
        if (data.level !== undefined) data.level = Number(data.level);
        if (data.portalX !== undefined) data.portalX = Number(data.portalX);
        if (data.portalY !== undefined) data.portalY = Number(data.portalY);

        // Resource numbers
        if (data.minYield !== undefined) data.minYield = Number(data.minYield);
        if (data.maxYield !== undefined) data.maxYield = Number(data.maxYield);
        if (data.cooldown !== undefined) data.cooldown = Number(data.cooldown);
        if (data.secondaryResourceChance !== undefined) data.secondaryResourceChance = Number(data.secondaryResourceChance);
        if (data.secondaryMinYield !== undefined) data.secondaryMinYield = Number(data.secondaryMinYield);
        if (data.secondaryMaxYield !== undefined) data.secondaryMaxYield = Number(data.secondaryMaxYield);
        if (data.tertiaryResourceChance !== undefined) data.tertiaryResourceChance = Number(data.tertiaryResourceChance);
        if (data.tertiaryMinYield !== undefined) data.tertiaryMinYield = Number(data.tertiaryMinYield);
        if (data.tertiaryMaxYield !== undefined) data.tertiaryMaxYield = Number(data.tertiaryMaxYield);

        // Ensure hireableWorkerSlugs is set correctly
        if (data.hireableWorkerSlugs) {
            // It's already passed as data, prisma will handle Json. 
            // Just ensure it's an array if not null.
        }

        const enemies = data.enemies; // Array of { enemyId, spawnRate }
        delete data.enemies;

        // Transaction for optional enemy update
        const location = await prisma.$transaction(async (tx) => {
            const updated = await tx.location.update({
                where: { id },
                data
            });

            if (enemies && Array.isArray(enemies)) {
                // Replace enemies
                await tx.locationEnemy.deleteMany({ where: { locationId: id } });
                if (enemies.length > 0) {
                    await tx.locationEnemy.createMany({
                        data: enemies.map((e: any) => ({
                            locationId: id,
                            enemyId: e.enemyId,
                            spawnRate: Number(e.spawnRate) || 0.1
                        }))
                    });
                }
            }
            return updated;
        });
        res.json(location);
    } catch (e: any) {
        console.error(e);
        res.status(500).json({ error: e.message || 'Failed to update location' });
    }
};

export const deleteLocation = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.location.delete({ where: { id } });
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to delete location' });
    }
};

// --- NPCS ---

export const getNpcs = async (req: Request, res: Response) => {
    try {
        const npcs = await prisma.npc.findMany({
            orderBy: { name: 'asc' },
            include: { quests: true, locations: true }
        });
        res.json(npcs);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createNpc = async (req: Request, res: Response) => {
    try {
        const { slug, name, text, locations } = req.body;
        const npc = await prisma.npc.create({
            data: {
                slug,
                name,
                text,
                locations: locations && Array.isArray(locations) ? {
                    create: locations.map((l: string) => ({ locationId: l }))
                } : undefined
            }
        });
        res.json(npc);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateNpc = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const { name, text, locations } = req.body; // locations = ["locId1", "locId2"]

        const npc = await prisma.$transaction(async (tx) => {
            const updated = await tx.npc.update({
                where: { slug: id },
                data: { name, text }
            });

            if (locations && Array.isArray(locations)) {
                // Sync locations
                // 1. Get current
                const current = await tx.locationNpc.findMany({ where: { npcId: updated.id } });
                const currentIds = current.map(c => c.locationId);

                // 2. Determine to add/remove
                const toAdd = locations.filter((l: string) => !currentIds.includes(l));
                const toRemove = currentIds.filter(c => !locations.includes(c));

                if (toRemove.length > 0) {
                    await tx.locationNpc.deleteMany({
                        where: { npcId: updated.id, locationId: { in: toRemove } }
                    });
                }

                if (toAdd.length > 0) {
                    await tx.locationNpc.createMany({
                        data: toAdd.map((l: string) => ({ npcId: updated.id, locationId: l }))
                    });
                }
            }
            return updated;
        });

        res.json(npc);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteNpc = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        await prisma.npc.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        if (e.code === 'P2003') {
            return res.status(400).json({ error: 'Cannot delete NPC: Referenced by quests or locations.' });
        }
        res.status(500).json({ error: e.message });
    }
};

// --- QUESTS ---

export const getQuests = async (req: Request, res: Response) => {
    try {
        const quests = await prisma.quest.findMany({
            orderBy: { title: 'asc' },
            include: { npc: true }
        });
        res.json(quests);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createQuest = async (req: Request, res: Response) => {
    try {
        const { slug, title, description, npcSlug, prerequisiteSlug, requirements, rewards } = req.body;

        const quest = await prisma.quest.create({
            data: {
                slug,
                title,
                description,
                npcSlug: npcSlug || null,
                prerequisiteSlug: prerequisiteSlug || null,
                requirements: requirements || {},
                rewards: rewards || {}
            }
        });
        res.json(quest);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateQuest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const { title, description, npcSlug, prerequisiteSlug, requirements, rewards } = req.body;

        const quest = await prisma.quest.update({
            where: { slug: id },
            data: {
                title,
                description,
                npcSlug: npcSlug || null,
                prerequisiteSlug: prerequisiteSlug || null,
                requirements: requirements || {},
                rewards: rewards || {}
            }
        });
        res.json(quest);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteQuest = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        await prisma.quest.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};
// --- RECIPES ---

export const getRecipes = async (req: Request, res: Response) => {
    try {
        const recipes = await prisma.recipe.findMany({ orderBy: { skill: 'asc' } });
        res.json(recipes);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createRecipe = async (req: Request, res: Response) => {
    try {
        const { slug, name, skill, level, xp, craftTime, ingredients, resultItemSlug, resultQuantity, isSecret } = req.body;

        const recipe = await prisma.recipe.create({
            data: {
                slug,
                name,
                skill,
                level: Number(level) || 1,
                xp: Number(xp) || 10,
                craftTime: Number(craftTime) || 2,
                ingredients: ingredients || {},
                resultItemSlug,
                resultQuantity: Number(resultQuantity) || 1,
                isSecret: Boolean(isSecret)
            }
        });
        res.json(recipe);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateRecipe = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        const data = req.body;
        delete data.id; // protect ID

        // Validate numbers
        if (data.level) data.level = Number(data.level);
        if (data.xp) data.xp = Number(data.xp);
        if (data.craftTime) data.craftTime = Number(data.craftTime);
        if (data.resultQuantity) data.resultQuantity = Number(data.resultQuantity);
        if (data.isSecret !== undefined) data.isSecret = Boolean(data.isSecret);

        const recipe = await prisma.recipe.update({
            where: { slug: id },
            data
        });
        res.json(recipe);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};


export const deleteRecipe = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // slug
        await prisma.recipe.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

// --- SHOPS ---

export const getShops = async (req: Request, res: Response) => {
    try {
        const shops = await prisma.shop.findMany({
            orderBy: { name: 'asc' },
            include: { locations: true }
        });
        res.json(shops);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createShop = async (req: Request, res: Response) => {
    try {
        const { slug, name, restockHours, items, locations } = req.body;

        const shop = await prisma.$transaction(async (tx) => {
            const newShop = await tx.shop.create({
                data: {
                    slug,
                    name,
                    restockHours: Number(restockHours) || 24,
                    items: items || []
                }
            });

            if (locations && Array.isArray(locations) && locations.length > 0) {
                await tx.location.updateMany({
                    where: { id: { in: locations } },
                    data: { shopSlug: slug }
                });
            }
            return newShop;
        });
        res.json(shop);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateShop = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const data = req.body;
        delete data.id;

        const locations = data.locations; // Array of location IDs
        delete data.locations;

        if (data.restockHours) data.restockHours = Number(data.restockHours);

        const shop = await prisma.$transaction(async (tx) => {
            const updated = await tx.shop.update({
                where: { slug: id },
                data
            });

            if (locations && Array.isArray(locations)) {
                // Reset old locations
                await tx.location.updateMany({
                    where: { shopSlug: id },
                    data: { shopSlug: null }
                });

                // Set new locations
                if (locations.length > 0) {
                    await tx.location.updateMany({
                        where: { id: { in: locations } },
                        data: { shopSlug: id }
                    });
                }
            }
            return updated;
        });
        res.json(shop);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteShop = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.shop.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

// --- WORKERS ---

export const getWorkers = async (req: Request, res: Response) => {
    try {
        const workers = await prisma.workerDefinition.findMany({
            orderBy: { level: 'asc' }
        });
        res.json(workers);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createWorker = async (req: Request, res: Response) => {
    try {
        const { slug, name, level, skills } = req.body;
        const worker = await prisma.workerDefinition.create({
            data: {
                slug,
                name,
                level: Number(level || 1),
                comfort: Number(req.body.comfort || 0),
                skills: skills || []
            }
        });
        res.json(worker);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateWorker = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, level, skills } = req.body;
        const worker = await prisma.workerDefinition.update({
            where: { slug: id },
            data: {
                name,
                level: Number(level || 1),
                comfort: Number(req.body.comfort || 0),
                skills: skills || []
            }
        });
        res.json(worker);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteWorker = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.workerDefinition.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

// --- MAPS ---

export const getMaps = async (req: Request, res: Response) => {
    try {
        const maps = await prisma.map.findMany({
            orderBy: { name: 'asc' }
        });
        res.json(maps);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const createMap = async (req: Request, res: Response) => {
    try {
        const { slug, name, imageUrl, defaultSpeed } = req.body;
        const map = await prisma.map.create({
            data: {
                slug,
                name,
                imageUrl: imageUrl || '',
                defaultSpeed: Number(defaultSpeed) || 1.0
            }
        });
        res.json(map);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const updateMap = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, imageUrl, defaultSpeed } = req.body;
        const map = await prisma.map.update({
            where: { slug: id },
            data: {
                name,
                imageUrl,
                defaultSpeed: Number(defaultSpeed) || 1.0
            }
        });
        res.json(map);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};

export const deleteMap = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.map.delete({ where: { slug: id } });
        res.json({ message: 'Deleted' });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
};
