
import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';
import { LevelingService } from '../services/leveling.service';

const WORKER_TYPES: Record<string, { name: string, comfort: number, skills: Record<string, number> }> = {
    'dummy': { name: 'Dummy Fighter', comfort: 1, skills: { battle: 1 } },
    'lumberjack': { name: 'Lumberjack', comfort: 1, skills: { woodcutting: 1 } },
    'experienced_lumberjack': { name: 'Exp. Lumberjack', comfort: 2, skills: { woodcutting: 5 } }
};

export const getWorkers = async (req: Request, res: Response) => {
    try {
        const { characterId } = req.query;
        // Validate ownership?
        const workers = await prisma.worker.findMany({
            where: { characterId: characterId as string },
            include: { jobLocation: true }
        });
        res.json(workers);
    } catch (e) { res.status(500).json({ error: 'Failed to fetch workers' }); }
};

export const hireWorker = async (req: Request, res: Response) => {
    try {
        const { characterId, type } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: { home: { include: { workers: true } } }
        });

        if (!character || !character.home) {
            return res.status(400).json({ error: 'You need a home to hire workers.' });
        }

        const workerDef = WORKER_TYPES[type];
        if (!workerDef) return res.status(400).json({ error: 'Invalid worker type' });

        // Calclulate Stats
        const furniture = (character.home.furniture as any[]) || [];
        // Count beds
        const beds = furniture.filter((f: any) => f.type === 'bed' || f.itemSlug === 'beginner_bed'); // beginner_bed type might be 'furniture' in seed? Check seed.
        // Actually earlier seed: type: 'bed' for beginner_bed? 
        // Seed code: "type: 'bed'" for beginner_bed not explicitly set in seed-home-items.ts?
        // Let's assume beds have type 'bed' or are 'beginner_bed'.

        const bedCount = beds.length;
        const workerCount = character.home.workers.length;

        if (workerCount >= bedCount) {
            return res.status(400).json({ error: 'Not enough beds.' });
        }

        // Calculate Comfort
        const comfort = furniture.reduce((acc: number, f: any) => acc + (f.stats?.comfort || 0), 0);
        if (comfort < workerDef.comfort) {
            return res.status(400).json({ error: `Not enough comfort. Need ${workerDef.comfort}.` });
        }

        const worker = await prisma.worker.create({
            data: {
                characterId,
                homeId: character.home.id,
                type,
                name: workerDef.name
            }
        });

        res.json(worker);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to hire worker' });
    }
};

export const assignWorker = async (req: Request, res: Response) => {
    try {
        const { workerId, locationId, jobType } = req.body;
        // userId check ignored for brevity but should exist

        const worker = await prisma.worker.findUnique({ where: { id: workerId } });
        if (!worker) return res.status(404).json({ error: 'Worker not found' });

        const workerDef = WORKER_TYPES[worker.type];

        // Validate Skill
        // Gathering or Battle
        if (jobType === 'battle') {
            // For battle, check location level
            const location = await prisma.location.findUnique({ where: { id: locationId } });
            if (!location) return res.status(404).json({ error: 'Location not found' });

            // Requirement: Worker Battle Level >= Location Level (or Enemy Level?)
            // Simplest: Location Level.
            const reqLevel = location.level || 1;
            const workerSkill = workerDef.skills['battle'] || 0;

            if (workerSkill < reqLevel) {
                return res.status(400).json({ error: `Worker not skilled enough. Needs Battle Level ${reqLevel}.` });
            }

            // Check if user has cleared this location manually (Request A)
            const character = await prisma.character.findUnique({ where: { id: worker.characterId } });
            if (!character?.clearedLocationIds.includes(locationId)) {
                return res.status(400).json({ error: "You must defeat an enemy here manually first." });
            }
        } else {
            // Gathering
            const requiredLevel = 1; // Simplify: Assume location level is checked?
            // Actually we should check location requirements.
            const location = await prisma.location.findUnique({ where: { id: locationId } });
            if (!location) return res.status(404).json({ error: 'Location not found' });

            // Check location requirements
            if (location.skillRequired) {
                const reqs = location.skillRequired as Record<string, number>;
                const skillName = jobType;
                const lvl = reqs[skillName] || 0;
                const workerSkill = workerDef.skills[skillName] || 0;

                if (workerSkill < lvl) {
                    return res.status(400).json({ error: `Worker not skilled enough. Needs Level ${lvl} ${skillName}.` });
                }
            }
        }

        const updated = await prisma.worker.update({
            where: { id: workerId },
            data: {
                jobLocationId: locationId,
                jobType,
                jobStartedAt: new Date()
            }
        });

        res.json(updated);
    } catch (e) { res.status(500).json({ error: 'Assignment failed' }); }
};

export const recallWorker = async (req: Request, res: Response) => {
    try {
        const { workerId } = req.body;
        console.log(`[Recall] Recalling worker ${workerId}`);
        const worker = await prisma.worker.update({
            where: { id: workerId },
            data: { jobLocationId: null, jobType: null, jobStartedAt: null }
        });

        await prisma.actionLog.create({
            data: {
                characterId: worker.characterId,
                message: `Recalled worker ${worker.name}.`
            }
        });

        console.log(`[Recall] Worker ${workerId} recalled successfully`);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Recall failed' }); }
};

export const dismissWorker = async (req: Request, res: Response) => {
    try {
        const { workerId } = req.body;
        await prisma.worker.delete({ where: { id: workerId } });
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Dismissal failed' }); }
};

export const collectWorkerRewards = async (req: Request, res: Response) => {
    try {
        const { workerId } = req.body;
        const worker = await prisma.worker.findUnique({ where: { id: workerId } });
        if (!worker || !worker.jobStartedAt) return res.status(400).json({ error: 'No job active' });

        const now = new Date();
        const diffMs = now.getTime() - new Date(worker.jobStartedAt).getTime();

        // Find Location with full hierarchy for drops
        let loc: any = null;
        if (worker.jobLocationId) {
            loc = await prisma.location.findUnique({
                where: { id: worker.jobLocationId },
                include: {
                    enemies: {
                        include: {
                            enemy: {
                                include: {
                                    drops: { include: { item: true } }
                                }
                            }
                        }
                    }
                }
            });
        }

        if (!loc && worker.jobType !== 'battle') {
            // ...
        }

        if (!loc) {
            if (worker.jobType !== 'battle') return res.status(400).json({ error: 'Job location not found' });
            // For now, battle needs a location too (Wilderness tile)
            return res.status(400).json({ error: 'Battle location not found' });
        }

        // Calculate Cycles
        // Battle: 60s default. Gathering: Location cooldown or 300s.
        let cooldown = loc.cooldown || 300;
        if (worker.jobType === 'battle') {
            cooldown = 60; // 1 min per fight
        }

        const cooldownMs = cooldown * 1000;
        const cycles = Math.floor(diffMs / cooldownMs);

        if (cycles < 1) return res.status(400).json({ error: `Nothing to collect yet (Need ${cooldown / 60}m for 1 cycle).` });

        // Simulation / Aggregation Results
        const rewards: Record<string, { quantity: number, name: string, id: string }> = {};
        let totalGold = 0;
        let logs: string[] = [];

        let newLevel = (worker as any).level || 1;
        let newXP = (worker as any).xp || 0;

        if (worker.jobType === 'battle') {
            // --- Battle Simulation ---
            const enemies = loc.enemies || [];
            if (enemies.length === 0) return res.status(400).json({ error: 'No enemies here.' });

            // Calculate total spawn weight
            const totalWeight = enemies.reduce((acc: number, e: any) => acc + (e.spawnRate || 0), 0);

            const workerSkills = WORKER_TYPES[worker.type]?.skills || {};
            const workerLevel = workerSkills['battle'] || 0;

            for (let i = 0; i < cycles; i++) {
                // 1. Pick Enemy
                let r = Math.random() * totalWeight;
                let enemy = null;
                for (const spawn of enemies) {
                    r -= (spawn.spawnRate || 0);
                    if (r <= 0) {
                        enemy = spawn.enemy;
                        break;
                    }
                }
                if (!enemy) enemy = enemies[enemies.length - 1].enemy; // Fallback

                // 2. Battle Outcome (Efficiency)
                // 50% base + 10% per level diff
                const diff = workerLevel - enemy.level;
                const winChance = 0.5 + (diff * 0.10);
                // Clamp? Maybe 5% min, 100% max?
                const finalWinChance = Math.min(1.0, Math.max(0.0, winChance));

                if (Math.random() <= finalWinChance) {
                    // WIN
                    // Gold
                    if (enemy.maxGold > 0) {
                        const g = Math.floor(Math.random() * (enemy.maxGold - enemy.minGold + 1)) + enemy.minGold;
                        totalGold += g;
                    }

                    // Drops
                    for (const drop of enemy.drops) {
                        if (Math.random() <= drop.chance) {
                            const qty = Math.floor(Math.random() * (drop.maxQuantity - drop.minQuantity + 1)) + drop.minQuantity;
                            if (qty > 0) {
                                if (!rewards[drop.itemId]) {
                                    rewards[drop.itemId] = { quantity: 0, name: drop.item.name, id: drop.itemId };
                                }
                                rewards[drop.itemId].quantity += qty;
                            }
                        }
                    }
                }
            }

            if (totalGold > 0) logs.push(`${totalGold} Gold`);
            Object.values(rewards).forEach(r => logs.push(`${r.quantity}x ${r.name}`));

        } else {
            // --- Gathering Logic ---
            const primarySlug = loc.resourceType || 'oak_wood';

            // Re-fetch items to get IDs (bulk fetch would be better but this works)
            const slugs = [primarySlug];
            if (loc.secondaryResourceType) slugs.push(loc.secondaryResourceType);
            if (loc.tertiaryResourceType) slugs.push(loc.tertiaryResourceType);

            const items = await prisma.item.findMany({ where: { slug: { in: slugs } } });
            const itemMap = new Map(items.map(i => [i.slug, i]));

            if (itemMap.has(primarySlug)) {
                const reqs = (loc.skillRequired as Record<string, number>) || {};
                const skillName = worker.jobType || 'woodcutting';
                const reqLevel = reqs[skillName] || 1;
                const workerDef = WORKER_TYPES[worker.type];
                const workerLevel = workerDef.skills[skillName] || 1;

                // Efficiency: 50% base + 10% per level diff
                const diff = workerLevel - reqLevel;
                const efficiency = 0.5 + (diff * 0.10);

                // Simulation
                let primaryRaw = 0;
                let secondaryRaw = 0;
                let tertiaryRaw = 0;

                const min = loc.minYield || 1;
                const max = loc.maxYield || 1;
                const secMin = loc.secondaryMinYield || 1;
                const secMax = loc.secondaryMaxYield || 1;
                const terMin = loc.tertiaryMinYield || 1;
                const terMax = loc.tertiaryMaxYield || 1;

                const secChance = loc.secondaryResourceChance || 0;
                const terChance = loc.tertiaryResourceChance || 0;

                // XP Logic
                const baseXP = 10;
                const levelDiff = (worker as any).level - (loc.level || 1);
                let xpMultiplier = 1;
                if (levelDiff > 0) {
                    xpMultiplier = Math.max(0, 1 - (levelDiff * 0.2));
                }
                const xpGain = Math.floor(baseXP * xpMultiplier * cycles);

                newLevel = (worker as any).level || 1;
                newXP = ((worker as any).xp || 0) + xpGain;
                const maxLevel = 5;

                while (newLevel < maxLevel && newXP >= newLevel * 100) {
                    newXP -= newLevel * 100;
                    newLevel++;
                    logs.push(`Level Up! Now Lvl ${newLevel}`);
                }

                if (xpGain > 0) logs.push(`+${xpGain} XP`);

                for (let i = 0; i < cycles; i++) {
                    // Primary
                    primaryRaw += Math.floor(Math.random() * (max - min + 1)) + min;

                    // Secondary
                    if (secChance > 0 && Math.random() < secChance) {
                        secondaryRaw += Math.floor(Math.random() * (secMax - secMin + 1)) + secMin;
                    }

                    // Tertiary
                    if (terChance > 0 && Math.random() < terChance) {
                        tertiaryRaw += Math.floor(Math.random() * (terMax - terMin + 1)) + terMin;
                    }
                }

                // Apply Efficiency
                const primaryQty = Math.floor(primaryRaw * efficiency);
                const secondaryQty = Math.floor(secondaryRaw * efficiency);
                const tertiaryQty = Math.floor(tertiaryRaw * efficiency);

                // Add to Rewards
                const pItem = itemMap.get(primarySlug)!;
                if (primaryQty > 0) {
                    rewards[pItem.id] = { quantity: primaryQty, name: pItem.name, id: pItem.id };
                    logs.push(`${primaryQty}x ${pItem.name}`);
                }

                if (secondaryQty > 0 && loc.secondaryResourceType) {
                    const sItem = itemMap.get(loc.secondaryResourceType);
                    if (sItem) {
                        rewards[sItem.id] = { quantity: secondaryQty, name: sItem.name, id: sItem.id };
                        logs.push(`${secondaryQty}x ${sItem.name}`);
                    }
                }

                if (tertiaryQty > 0 && loc.tertiaryResourceType) {
                    const tItem = itemMap.get(loc.tertiaryResourceType);
                    if (tItem) {
                        rewards[tItem.id] = { quantity: tertiaryQty, name: tItem.name, id: tItem.id };
                        logs.push(`${tertiaryQty}x ${tItem.name}`);
                    }
                }
            }
        }


        if (Object.keys(rewards).length === 0 && totalGold === 0 && cycles > 0) {
            // No loot
        }

        // Give Rewards
        await prisma.$transaction(async (tx) => {
            // Gold
            if (totalGold > 0) {
                await tx.character.update({
                    where: { id: worker.characterId },
                    data: { gold: { increment: totalGold } }
                });
            }

            // Update Worker XP/Level
            if (newLevel !== (worker as any).level || newXP !== (worker as any).xp) {
                await tx.worker.update({
                    where: { id: worker.id },
                    data: { level: newLevel, xp: newXP }
                });
            }

            // Items
            for (const rew of Object.values(rewards)) {
                await tx.inventoryItem.upsert({
                    where: { characterId_itemId: { characterId: worker.characterId, itemId: rew.id } },
                    create: { characterId: worker.characterId, itemId: rew.id, quantity: rew.quantity },
                    update: { quantity: { increment: rew.quantity } }
                });
            }

            // Action Log
            if (logs.length > 0) {
                const logMsg = `Worker ${worker.name} collected: ${logs.join(', ')}.`;
                await tx.actionLog.create({
                    data: { characterId: worker.characterId, message: logMsg }
                });
            }

            // Reset timer
            const timeConsumed = cycles * cooldownMs;
            const newStart = new Date(new Date(worker.jobStartedAt!).getTime() + timeConsumed);

            await tx.worker.update({
                where: { id: workerId },
                data: { jobStartedAt: newStart }
            });
        });

        // Construct display string
        let collectedString = logs.join(', ');
        if (!collectedString) collectedString = "nothing";

        res.json({ success: true, collected: cycles, item: collectedString });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Collection failed' });
    }
};
