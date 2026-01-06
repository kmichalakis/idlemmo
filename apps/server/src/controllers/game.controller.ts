import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';
import { LevelingService } from '../services/leveling.service';


const calculateStats = (character: any) => {
    const baseStats = {
        vitality: character.vitality || 1,
        attack: character.attack || 1,
        defense: character.defense || 1,
        luck: character.luck || 1,
        speed: character.speed || 1,
        maxHp: character.maxHp || 15
    };

    // Add Gear Bonuses
    if (character.inventory) {
        character.inventory.forEach((i: any) => {
            if (i.isEquipped && i.item.stats) {
                const s = i.item.stats;
                if (s.vitality) baseStats.vitality += s.vitality;
                if (s.attack) baseStats.attack += s.attack;
                if (s.defense) baseStats.defense += s.defense;
                if (s.luck) baseStats.luck += s.luck;
                if (s.speed) baseStats.speed += s.speed;
            }
        });
    }

    // Add Active Buffs
    if (character.buffs && Array.isArray(character.buffs)) {
        character.buffs.forEach((buff: any) => {
            if (buff.stat && buff.val) {
                if ((baseStats as any)[buff.stat] !== undefined) {
                    (baseStats as any)[buff.stat] += buff.val;
                }
            }
        });
    }

    return baseStats;
};

export const startAction = async (req: Request, res: Response) => {
    try {
        const { characterId, action } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findUnique({
            where: { id: characterId },
            include: {
                skills: true,
                inventory: { include: { item: true } }
            }
        });

        if (!character || character.userId !== userId) return res.status(404).json({ error: 'Character not found' });

        // Validate Location (Proximity Check ~1.5 units)
        const locations = await prisma.$queryRaw`
            SELECT * FROM "Location"
            WHERE "mapId" = ${character.mapId}
            AND sqrt(power("x" - ${character.x}, 2) + power("y" - ${character.y}, 2)) <= 0.2
            LIMIT 1
        `;
        const location = (locations as any[])[0];

        if (!location) return res.status(400).json({ error: 'There is nothing here to interact with.' });

        // Check for Workers
        const workerAtLoc = await prisma.worker.findFirst({
            where: { characterId, jobLocationId: location.id }
        });
        if (workerAtLoc) {
            return res.status(400).json({ error: `Worker ${workerAtLoc.name} is already working here.` });
        }

        // Map resources for legacy checking
        let requiredResource = '';
        if (action === 'woodcutting') {
            if (location.resourceType && location.resourceType.includes('wood')) requiredResource = location.resourceType;
            else requiredResource = 'wood_error';
        }
        if (action === 'mining') {
            if (location.resourceType && location.resourceType.includes('ore')) requiredResource = location.resourceType;
            else requiredResource = 'ore_error';
        }
        if (action === 'stonequarry') {
            if (location.resourceType && ['slate', 'sandstone', 'shale'].includes(location.resourceType)) requiredResource = location.resourceType;
            else requiredResource = 'stone_error';
        }
        if (action === 'hunting') {
            if (location.resourceType && ['hare', 'sheep'].includes(location.resourceType)) requiredResource = location.resourceType;
            else requiredResource = 'hunt_error';
        }
        if (action === 'fishing') {
            if (location.resourceType && ['minnow', 'perch'].includes(location.resourceType)) requiredResource = location.resourceType;
            else requiredResource = 'fish_error';
        }
        if (action === 'foraging') {
            if (location.resourceType && ['berries', 'herbs'].includes(location.resourceType)) requiredResource = location.resourceType;
            else requiredResource = 'forage_error';
        }

        if (requiredResource.includes('error') || (location.resourceType && location.resourceType !== requiredResource)) {
            // Check if action is finding enemies
            if (action === 'find_enemy') {
                // Allow if location has enemies? For now just allow, collect will validate.
                // Or validate here:
                /* const hasEnemies = await prisma.locationEnemy.count({ where: { locationId: location.id } });
                   if (!hasEnemies) return res.status(400).json({ error: "No enemies here." }); */
            } else {
                const isWood = action === 'woodcutting' && location.resourceType?.includes('wood');
                const isOre = action === 'mining' && location.resourceType?.includes('ore');
                const isStone = action === 'stonequarry' && ['slate', 'sandstone', 'shale'].includes(location.resourceType || '');
                const isHunting = action === 'hunting' && ['hare', 'sheep'].includes(location.resourceType || '');
                const isFishing = action === 'fishing' && ['minnow', 'perch'].includes(location.resourceType || '');
                const isForaging = action === 'foraging' && ['berries', 'herbs'].includes(location.resourceType || '');

                if (!isWood && !isOre && !isStone && !isHunting && !isFishing && !isForaging) return res.status(400).json({ error: 'You cannot do that here.' });
            }
        }

        // --- SKILL CHECK START ---
        if (location.skillRequired) {
            const reqs = location.skillRequired as Record<string, number>;
            const requiredLevel = reqs[action];

            if (requiredLevel) {
                // 1. Base Skill Level
                const skill = character.skills.find(s => s.type === action);
                const baseLevel = skill ? skill.level : 0; // 0 if skill not unlocked (should be via seeding though)

                // 2. Gear Bonus (All Slots)
                const equippedItems = character.inventory.filter(i => i.isEquipped);
                let gearBonus = 0;
                for (const eq of equippedItems) {
                    const stats = eq.item.stats as Record<string, number>;
                    if (stats && stats[action]) {
                        gearBonus += stats[action];
                    }
                }

                // 3. Buff Bonus
                let buffBonus = 0;
                const buffs = character.buffs as any[];
                if (buffs) {
                    for (const buff of buffs) {
                        if (buff.stat === action) {
                            buffBonus += buff.val;
                        }
                    }
                }

                const effectiveLevel = baseLevel + gearBonus + buffBonus;

                if (effectiveLevel < requiredLevel) {
                    return res.status(400).json({
                        error: `Level ${requiredLevel} ${action} required. (You have ${effectiveLevel})`
                    });
                }
            }
        }
        // --- SKILL CHECK END ---

        // Check Cooldown using Resource Type if available (e.g., 'oak_wood')
        // We use the location's resourceType as the key, or fallback to action
        const cooldownKey = location.resourceType || action;

        const cooldown = await prisma.characterCooldown.findUnique({
            where: { characterId_type: { characterId, type: cooldownKey } }
        });

        if (cooldown && new Date(cooldown.expiresAt) > new Date()) {
            const remaining = Math.ceil((new Date(cooldown.expiresAt).getTime() - new Date().getTime()) / 1000);
            return res.status(400).json({ error: `Cooldown active for ${cooldownKey.replace('_', ' ')}. Wait ${remaining}s.` });
        }

        if (location.type === 'town' && action !== 'resting') {
            return res.status(400).json({ error: 'You can only rest here.' });
        }

        const updatedCharacter = await prisma.character.update({
            where: { id: characterId },
            data: {
                currentAction: action,
                actionStartTime: new Date()
            }
        });

        res.json(updatedCharacter);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to start action' });
    }
};

export const collectRewards = async (req: Request, res: Response) => {
    try {
        const { characterId } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: {
                skills: true,
                inventory: { include: { item: true } }
            }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });
        if (!character.currentAction || !character.actionStartTime) {
            return res.status(400).json({ error: 'No action in progress' });
        }

        const now = new Date();
        const startTime = new Date(character.actionStartTime);
        const durationMs = now.getTime() - startTime.getTime();

        // Enforce 2s duration (allow some wiggle room)
        if (durationMs < 2000) {
            return res.status(400).json({ error: 'Action not finished yet' });
        }

        // Proximity Check for Collection
        const locations = await prisma.$queryRaw`
            SELECT * FROM "Location"
            WHERE "mapId" = ${character.mapId}
            AND sqrt(power("x" - ${character.x}, 2) + power("y" - ${character.y}, 2)) <= 0.2
            LIMIT 1
        `;
        let location = (locations as any[])[0];

        // Need to fetch relations manually since queryRaw returns plain objects
        if (location) {
            const locWithRelations = await prisma.location.findUnique({
                where: { id: location.id },
                include: { enemies: { include: { enemy: true } } }
            });
            location = locWithRelations;
        }

        if (character.currentAction === 'find_enemy') {
            // Logic for finding enemy
            if (!location || !location.enemies || location.enemies.length === 0) {
                return res.status(400).json({ error: 'No enemies here.' });
            }

            // Random Roll
            const roll = Math.random();
            let cumulative = 0;
            let selectedEnemy = null;

            // Normalize rates if needed, or assume they sum to 1.0. 
            // Logic: Sort by rate? Or just iterate.
            // Provided example: Loc 1 (100% chicken). Loc 2 (80% chick, 20% rat).
            // We can just iterate.
            for (const spawn of location.enemies) {
                cumulative += spawn.spawnRate;
                if (roll <= cumulative) {
                    selectedEnemy = spawn.enemy;
                    break;
                }
            }
            // Fallback to last if rounding errors
            if (!selectedEnemy) selectedEnemy = location.enemies[location.enemies.length - 1].enemy;

            // Reset Action
            await prisma.character.update({
                where: { id: characterId },
                data: { currentAction: null, actionStartTime: null }
            });

            // In future: Create "Battle" record. Phase 15 just wants valid feedback.
            return res.json({
                success: true,
                battle: true,
                enemy: selectedEnemy,
                message: `Battle started with ${selectedEnemy.name}!`
            });
        }

        const rewardItemSlug = location?.resourceType || 'oak_wood'; // Fallback
        const skillType = character.currentAction;

        // 1. Calculate Yield
        const minYield = location?.minYield || 1;
        const maxYield = location?.maxYield || 1;
        const quantity = Math.floor(Math.random() * (maxYield - minYield + 1)) + minYield;

        // 2. Calculate XP
        let baseXp = 10;
        let reqLevel = 1;

        if (location?.skillRequired) {
            const reqs = location.skillRequired as Record<string, number>;
            if (reqs[skillType]) reqLevel = reqs[skillType];
        }

        // New Formula: 10 * (reqLevel)^2
        baseXp = 10 * Math.pow(reqLevel, 2);

        let xpAmount = baseXp;

        // Apply Scaling based on Level Difference
        const skill = character.skills.find(s => s.type === skillType);
        const playerBaseLevel = skill ? skill.level : 0;

        if (playerBaseLevel >= reqLevel) {
            // Penalty: 20% less per level difference
            const diff = playerBaseLevel - reqLevel;
            const penaltyFactor = diff * 0.20;
            // If diff >= 5, penalty is 100% -> 0 XP. 
            xpAmount = Math.max(0, Math.floor(baseXp * (1 - penaltyFactor)));
        } else {
            // Bonus: +100% per level difference (Underskilled but capable via gear)
            const diff = reqLevel - playerBaseLevel;
            const bonusFactor = diff * 1.0;
            const finalFactor = Math.min(5, 1 + bonusFactor);
            xpAmount = Math.floor(baseXp * finalFactor);
        }

        const stats = calculateStats(character);
        const luckDelta = Math.max(0, (stats.luck || 1) - reqLevel);
        const additionalDrops: { slug: string, name: string, quantity: number }[] = [];

        // Transaction to update Inventory, Skill, and Character state
        await prisma.$transaction(async (tx) => {
            // 1. Give Item
            const item = await tx.item.findUnique({ where: { slug: rewardItemSlug } });
            if (item) {
                // Update Gather Stats
                const gatherCounts = (character.gatherCounts as any) || {};
                gatherCounts[rewardItemSlug] = (gatherCounts[rewardItemSlug] || 0) + 1;

                await tx.character.update({
                    where: { id: characterId },
                    data: { gatherCounts }
                });

                await tx.inventoryItem.upsert({
                    where: { characterId_itemId: { characterId, itemId: item.id } },
                    create: { characterId, itemId: item.id, quantity },
                    update: { quantity: { increment: quantity } }
                });
            }

            let secondaryDropMsg = '';
            if (location && location.secondaryResourceType && location.secondaryResourceChance) {
                const chance = location.secondaryResourceChance + (luckDelta * 0.05);
                if (Math.random() <= chance) {
                    const secItem = await tx.item.findUnique({ where: { slug: location.secondaryResourceType } });
                    if (secItem) {
                        const min = location.secondaryMinYield || 1;
                        const max = location.secondaryMaxYield || 1;
                        const qty = Math.floor(Math.random() * (max - min + 1)) + min;

                        await tx.inventoryItem.upsert({
                            where: { characterId_itemId: { characterId, itemId: secItem.id } },
                            create: { characterId, itemId: secItem.id, quantity: qty },
                            update: { quantity: { increment: qty } }
                        });
                        secondaryDropMsg += ` + ${qty} ${secItem.name}`;
                        additionalDrops.push({ slug: secItem.slug, name: secItem.name, quantity: qty });
                    }
                }
            }

            // 1c. Tertiary Drop
            if (location && location.tertiaryResourceType && location.tertiaryResourceChance) {
                const chance = location.tertiaryResourceChance + (luckDelta * 0.05);
                if (Math.random() <= chance) {
                    const tertItem = await tx.item.findUnique({ where: { slug: location.tertiaryResourceType } });
                    if (tertItem) {
                        const min = location.tertiaryMinYield || 1;
                        const max = location.tertiaryMaxYield || 1;
                        const qty = Math.floor(Math.random() * (max - min + 1)) + min;

                        await tx.inventoryItem.upsert({
                            where: { characterId_itemId: { characterId, itemId: tertItem.id } },
                            create: { characterId, itemId: tertItem.id, quantity: qty },
                            update: { quantity: { increment: qty } }
                        });
                        secondaryDropMsg += ` + ${qty} ${tertItem.name}`;
                        additionalDrops.push({ slug: tertItem.slug, name: tertItem.name, quantity: qty });
                    }
                }
            }

            // 2. Give Skill XP
            if (xpAmount > 0) {
                await LevelingService.addSkillXp(characterId, skillType, xpAmount, tx);
            }

            // 3. Reset Character Action
            await tx.character.update({
                where: { id: characterId },
                data: { currentAction: null, actionStartTime: null }
            });

            // 4. Set Cooldown (Dynamic)
            const durationMs = (location?.cooldown || 300) * 1000;
            const expiresAt = new Date(Date.now() + durationMs);
            const cooldownKey = rewardItemSlug; // Use resource type as key (e.g. 'oak_wood')

            await tx.characterCooldown.upsert({
                where: { characterId_type: { characterId, type: cooldownKey } },
                create: { characterId, type: cooldownKey, expiresAt },
                update: { expiresAt }
            });

            // 5. Add Log
            await tx.actionLog.create({
                data: {
                    characterId,
                    message: `Collected ${quantity} ${rewardItemSlug.replace('_', ' ')} (+${xpAmount} XP)${secondaryDropMsg}`
                }
            });
        });

        res.json({
            success: true,
            rewards: { item: rewardItemSlug, quantity, xp: xpAmount, skill: skillType, additionalDrops }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to collect rewards' });
    }
};

export const getMapLocations = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        // Ideally we pass characterId in query, but for now we find the first character
        const character = await prisma.character.findFirst({
            where: { userId },
            include: { home: true }
        });

        const mapId = character?.mapId || 'world_map';
        const locations = await prisma.location.findMany({
            where: { mapId },
            include: {
                enemies: {
                    include: {
                        enemy: {
                            include: {
                                drops: { include: { item: true } }
                            }
                        }
                    }
                },
                npcs: { include: { npc: { include: { quests: true } } } }
            }
        });

        // Add User's Home if present
        if (character?.home && character.home.mapId === mapId) {
            (locations as any[]).push({
                id: character.home.id,
                mapId: character.home.mapId,
                x: character.home.x,
                y: character.home.y,
                name: "My Home",
                description: `A Level ${character.home.level} Home.`,
                type: 'home',
                home: character.home // Pass full home object if needed
            });
        }

        res.json(locations);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch map' });
    }
};

export const teleport = async (req: Request, res: Response) => {
    try {
        const { characterId, targetMap: targetMapBody, mapId, x, y } = req.body;
        const targetMap = targetMapBody || mapId;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({ where: { id: characterId, userId } });
        if (!character) return res.status(404).json({ error: 'Character not found' });

        if (character.currentAction) {
            return res.status(400).json({ error: 'Cannot travel while busy.' });
        }

        const updateData: any = {};

        // 1. Map Switch Mode
        if (targetMap) {
            updateData.mapId = targetMap;
            // Default spawn points if not provided
            if (targetMap === 'world_map') {
                updateData.x = 0;
                updateData.y = 0;
            } else if (targetMap === 'town') {
                updateData.x = 0;
                updateData.y = 0;
            }
        }

        // 2. Coordinate Mode (overrides defaults if provided)
        if (x !== undefined && y !== undefined) {
            updateData.x = x;
            updateData.y = y;
            // Force World Map if not specified, assuming coords are for world
            if (!targetMap) {
                updateData.mapId = 'world_map';
            }
        }

        const updated = await prisma.character.update({
            where: { id: characterId },
            data: updateData
        });

        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Teleport failed' });
    }
};

export const useItem = async (req: Request, res: Response) => {
    try {
        const { characterId, itemId } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: { inventory: { include: { item: true } } }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });

        const inventoryItem = character.inventory.find(i => i.itemId === itemId);
        if (!inventoryItem || inventoryItem.quantity < 1) {
            return res.status(400).json({ error: 'Item not found in inventory' });
        }

        const item = inventoryItem.item;
        if (item.typeSlug !== 'consumable' && item.typeSlug !== 'potion') {
            return res.status(400).json({ error: 'This item cannot be used.' });
        }

        const stats = item.stats as Record<string, any>;
        if (!stats) {
            return res.status(400).json({ error: 'Invalid item data.' });
        }

        const xpAmount = stats.xp;
        const skillType = stats.skill;
        const buffData = stats.buff; // { stat: 'attack', val: 2, duration: 10 }

        if (item.typeSlug === 'potion' && !buffData) return res.status(400).json({ error: 'Invalid potion.' });

        await prisma.$transaction(async (tx) => {
            // 1. Consume Item
            if (inventoryItem.quantity === 1) {
                await tx.inventoryItem.delete({ where: { id: inventoryItem.id } });
            } else {
                await tx.inventoryItem.update({
                    where: { id: inventoryItem.id },
                    data: { quantity: { decrement: 1 } }
                });
            }

            let logMsg = '';

            // 2. Effect
            if (item.typeSlug === 'potion') {
                // Add Buff
                let currentBuffs = (character.buffs as any[]) || [];
                // Remove existing buff of same stat type to prevent stacking
                currentBuffs = currentBuffs.filter((b: any) => b.stat !== buffData.stat);

                // Add new instance
                currentBuffs.push({ ...buffData, name: item.name });

                await tx.character.update({
                    where: { id: characterId },
                    data: { buffs: currentBuffs }
                });
                logMsg = `Used ${item.name} (+${buffData.val} ${buffData.stat} for ${buffData.duration} battles)`;
            } else {
                // XP Item
                if (skillType === 'hero') {
                    await LevelingService.addCharacterXp(characterId, xpAmount, tx);
                    logMsg = `Used ${item.name} (+${xpAmount} Hero XP)`;
                } else if (stats.effect === 'timewarp') {
                    // TIMEWARP LOGIC
                    const timeShiftSeconds = stats.value || 300;
                    const shiftMs = timeShiftSeconds * 1000;
                    logMsg = `Used Timewarp! Time advanced by ${timeShiftSeconds / 60} minutes.`;

                    // 1. Advance Crafting
                    const craftChar = await tx.character.findUnique({ where: { id: characterId } });
                    if (craftChar?.activeCrafting) {
                        const craft = craftChar.activeCrafting as any;
                        if (craft.startTime) {
                            const newStart = new Date(new Date(craft.startTime).getTime() - shiftMs);
                            await tx.character.update({
                                where: { id: characterId },
                                data: { activeCrafting: { ...craft, startTime: newStart } }
                            });
                        }
                    }

                    // 2. Advance Workers
                    const workers = await tx.worker.findMany({ where: { characterId, jobStartedAt: { not: null } } });
                    for (const w of workers) {
                        const newStart = new Date(new Date(w.jobStartedAt!).getTime() - shiftMs);
                        await tx.worker.update({
                            where: { id: w.id },
                            data: { jobStartedAt: newStart }
                        });
                    }

                    // 3. Advance Cooldowns
                    const cooldowns = await tx.characterCooldown.findMany({ where: { characterId } });
                    for (const cd of cooldowns) {
                        const newExpires = new Date(new Date(cd.expiresAt).getTime() - shiftMs);
                        // If newExpires is in past, it's fine.
                        await tx.characterCooldown.update({
                            where: { id: cd.id },
                            data: { expiresAt: newExpires }
                        });
                    }

                } else {
                    await LevelingService.addSkillXp(characterId, skillType, xpAmount, tx);
                    logMsg = `Used ${item.name} (+${xpAmount} ${skillType.charAt(0).toUpperCase() + skillType.slice(1)} XP)`;
                }
            }

            // 3. Log
            await tx.actionLog.create({
                data: {
                    characterId,
                    message: logMsg
                }
            });
        });

        res.json({ success: true, message: 'Item used!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to use item' });
    }
};

export const moveCharacter = async (req: Request, res: Response) => {
    try {
        const { characterId, x, y } = req.body;
        const userId = (req as any).user.userId;

        // Verify character ownership
        const character = await prisma.character.findFirst({
            where: { id: characterId, userId }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });

        if (character.currentAction) {
            return res.status(400).json({ error: 'Cannot move while performing an action.' });
        }

        // Update position
        const updated = await prisma.character.update({
            where: { id: characterId },
            data: { x, y }
        });

        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to move' });
    }
};



// Battle Logic
import { BattleService } from '../services/battle.service';




export const startBattle = async (req: Request, res: Response) => {
    try {
        const { characterId, enemyId } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId },
            include: { inventory: { include: { item: true } } }
        });

        if (!character) return res.status(404).json({ error: 'Character not found' });

        const enemy = await prisma.enemy.findUnique({
            where: { id: enemyId },
            include: { drops: { include: { item: true } } }
        });
        if (!enemy) return res.status(404).json({ error: 'Enemy not found' });

        // Calculate Player Stats
        const stats = calculateStats(character);
        const player = { ...character, ...stats, currentHp: stats.maxHp };

        const result = BattleService.simulateBattle(player, enemy);

        // Apply Results
        let logMessage = '';
        const droppedItems: string[] = [];

        if (result.winner === 'player') {
            // XP Calculation
            const baseXp = 10 * Math.pow(enemy.level, 2);
            let xpAmount = baseXp;

            if (player.level >= enemy.level) {
                const diff = player.level - enemy.level;
                const penaltyFactor = diff * 0.20;
                xpAmount = Math.max(0, Math.floor(baseXp * (1 - penaltyFactor)));
            } else {
                const diff = enemy.level - player.level;
                const bonusFactor = diff * 1.0;
                const finalFactor = Math.min(5, 1 + bonusFactor);
                xpAmount = Math.floor(baseXp * finalFactor);
            }

            // Grant Loot & XP
            await prisma.$transaction(async (tx) => {
                // Update Kill Stats
                const killCounts = (character.killCounts as any) || {};
                killCounts[enemy.slug] = (killCounts[enemy.slug] || 0) + 1;

                // Gold Drop
                let goldDrop = 0;
                if (enemy.minGold > 0 || enemy.maxGold > 0) {
                    const min = enemy.minGold || 0;
                    const max = enemy.maxGold || 0;
                    goldDrop = Math.floor(Math.random() * (max - min + 1)) + min;
                }
                if (goldDrop > 0) droppedItems.push(`${goldDrop} Gold`);

                await tx.character.update({
                    where: { id: characterId },
                    data: {
                        killCounts,
                        gold: { increment: goldDrop }
                    }
                });

                // Grant XP
                if (xpAmount > 0) {
                    await LevelingService.addCharacterXp(characterId, xpAmount, tx);
                }

                for (const drop of enemy.drops) {
                    // Luck Logic
                    // (Luck - Level) * 5% ADDITIVE increase to DROP CHANCE (Capped at 100%)
                    // (Luck - Level) * 20% increase to MAX QUANTITY CHANCE
                    const luckDelta = Math.max(0, (player.luck || 1) - enemy.level);

                    // Additive Bonus: 0.05 per point
                    const additiveBonus = luckDelta * 0.05;
                    const finalChance = Math.min(1.0, drop.chance + additiveBonus);

                    if (Math.random() <= finalChance) {
                        let quantity = 0;
                        const maxBonusChance = luckDelta * 0.20; // 20% per point diff

                        // Roll for Max Quantity
                        if (Math.random() < maxBonusChance) {
                            quantity = drop.maxQuantity;
                        } else {
                            quantity = Math.floor(Math.random() * (drop.maxQuantity - drop.minQuantity + 1)) + drop.minQuantity;
                        }

                        // Ensure at least 1 if it dropped
                        quantity = Math.max(1, quantity);

                        await tx.inventoryItem.upsert({
                            where: { characterId_itemId: { characterId, itemId: drop.itemId } },
                            create: { characterId, itemId: drop.itemId, quantity },
                            update: { quantity: { increment: quantity } }
                        });

                        droppedItems.push(`${quantity}x ${drop.item.name}`);
                    }
                }
                // Mark Location as Cleared
                const locs = await prisma.$queryRaw`
                    SELECT * FROM "Location"
                    WHERE "mapId" = ${character.mapId}
                    AND sqrt(power("x" - ${character.x}, 2) + power("y" - ${character.y}, 2)) <= 0.2
                    LIMIT 1
                `;
                const loc = (locs as any[])[0];

                if (loc) {
                    const charWithCleared = await tx.character.findUnique({ where: { id: characterId }, select: { clearedLocationIds: true } });
                    const alreadyCleared = charWithCleared?.clearedLocationIds.includes(loc.id);
                    if (!alreadyCleared) {
                        await tx.character.update({
                            where: { id: characterId },
                            data: { clearedLocationIds: { push: loc.id } }
                        });
                    }
                }
            });

            const dropStr = droppedItems.length > 0 ? ` Drops: ${droppedItems.join(', ')}` : ' No loot.';
            const xpStr = xpAmount > 0 ? ` (+${xpAmount} XP)` : '';
            logMessage = `Defeated ${enemy.name} (Lvl ${enemy.level})!${xpStr}${dropStr}`;

            // Append drops to the last battle log for immediate UI feedback
            if (result.logs.length > 0) {
                result.logs[result.logs.length - 1].message += `${xpStr}${dropStr}`;
            }
        } else {
            logMessage = `Defeated by ${enemy.name} (Lvl ${enemy.level}).`;
            // Death Penalty?
        }

        // Update Buffs (Decrement Duration)
        const currentBuffs = (character.buffs as any[]) || [];
        const updatedBuffs = currentBuffs.map((b: any) => ({ ...b, duration: b.duration - 1 })).filter((b: any) => b.duration > 0);

        await prisma.character.update({
            where: { id: characterId },
            data: { buffs: updatedBuffs }
        });

        // Log the result
        await prisma.actionLog.create({
            data: {
                characterId,
                message: logMessage
            }
        });

        // Return logs
        res.json({ success: true, result });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Battle failed' });
    }
};

export const discoverLocation = async (req: Request, res: Response) => {
    try {
        const { characterId, locationId } = req.body;

        const character = await prisma.character.findUnique({ where: { id: characterId } });
        if (!character) return res.status(404).json({ error: 'Character not found' });

        // If already visited, do nothing
        if (character.visitedLocationIds.includes(locationId)) {
            return res.json({ message: 'Already discovered' });
        }

        // Add to visited
        await prisma.character.update({
            where: { id: characterId },
            data: {
                visitedLocationIds: {
                    push: locationId
                }
            }
        });

        return res.json({ message: 'Location discovered' });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: 'Failed to discover location' });
    }
};
