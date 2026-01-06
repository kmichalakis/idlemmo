import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';
import { LevelingService } from '../services/leveling.service';

export const getQuests = async (req: Request, res: Response) => {
    try {
        const { characterId, type } = req.query;
        if (!characterId) return res.status(400).json({ error: 'Character ID required' });

        if (type === 'active') {
            const activeCQs = await prisma.characterQuest.findMany({
                where: {
                    characterId: String(characterId),
                    isCompleted: false
                },
                include: {
                    quest: {
                        include: {
                            npc: {
                                include: {
                                    locations: { include: { location: true } }
                                }
                            }
                        }
                    }
                }
            });
            return res.json(activeCQs);
        }

        const quests = await prisma.quest.findMany({
            include: {
                characterQuests: {
                    where: { characterId: String(characterId) }
                }
            }
        });

        // Filter for valid quests
        const validQuests = quests.filter(q => {
            // 1. If already completed, maybe hide it? (Or show as completed)
            // User asked: "if a quest is completed, it should not be shown at all"
            const myProg = q.characterQuests[0];
            if (myProg?.isCompleted) return false;

            // If already accepted (but not completed), we SHOULD still return it so the OpenQuest modal can find it (to complete it)
            // if (myProg) return false;

            // 2. Prerequisite Check
            if (q.prerequisiteSlug) {
                const prereq = quests.find(p => p.slug === q.prerequisiteSlug);
                // We need to know if prereq is completed.
                // Ideally we fetch all quests for char to check history
                // But since we fetched all quests here, we can check prereq's characterQuests
                const prereqProg = prereq?.characterQuests[0];
                if (!prereqProg?.isCompleted) return false;
            }

            return true;
        });

        res.json(validQuests);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed' });
    }
};

export const acceptQuest = async (req: Request, res: Response) => {
    try {
        const { characterId, questId } = req.body;
        // Verify duplicate
        const existing = await prisma.characterQuest.findUnique({
            where: { characterId_questId: { characterId, questId } }
        });
        if (existing) return res.status(400).json({ error: 'Already accepted' });

        await prisma.characterQuest.create({
            data: { characterId, questId }
        });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to accept' });
    }
};

export const completeQuest = async (req: Request, res: Response) => {
    try {
        const { characterId, questId } = req.body;

        const cq = await prisma.characterQuest.findUnique({
            where: { characterId_questId: { characterId, questId } },
            include: { quest: true }
        });

        if (!cq) return res.status(404).json({ error: 'Quest not started' });
        if (cq.isCompleted) return res.status(400).json({ error: 'Already completed' });

        const requirements = cq.quest.requirements as any;
        const rewards = cq.quest.rewards as any;

        let successMsg = 'Quest Complete!';

        // Verify Inventory Steps inside Transaction
        await prisma.$transaction(async (tx) => {
            // 1. Requirements Check (Consumer)
            if (requirements) {
                // Fetch fresh character
                const char = await tx.character.findUnique({ where: { id: characterId }, include: { skills: { include: { skill: true } } } });
                if (!char) throw new Error('Character missing');

                // Items / Gold / Skills check
                // Expected format: { "items": { "slug": qty }, "gold": qty, "skills": { "woodcutting": 5 } }
                // Legacy: flat { "slug": qty }

                // Normalized checking
                const reqItems = (requirements.items || {}) as Record<string, number>;
                const reqGold = (requirements.gold || 0) as number;
                const reqSkills = (requirements.skills || {}) as Record<string, number>;

                // Handle Flat Legacy (if no "items" key, assume whole obj is items except specific keys)
                if (!requirements.items && !requirements.gold && !requirements.skills && !requirements.type) {
                    // Assume legacy flat format: { "wood": 5, "gold": 10 }
                    for (const [k, v] of Object.entries(requirements)) {
                        if (k === 'gold') {
                            if (char.gold < (v as number)) throw new Error('Not enough gold');
                            await tx.character.update({ where: { id: char.id }, data: { gold: { decrement: (v as number) } } });
                        } else {
                            // Item check
                            const item = await tx.item.findUnique({ where: { slug: k } });
                            if (item) {
                                const inv = await tx.inventoryItem.findUnique({ where: { characterId_itemId: { characterId, itemId: item.id } } });
                                if (!inv || inv.quantity < (v as number)) throw new Error(`Missing ${k}`);
                                await tx.inventoryItem.update({ where: { id: inv.id }, data: { quantity: { decrement: (v as number) } } });
                            }
                        }
                    }
                } else {
                    // Structured Format
                    if (reqGold > 0) {
                        if (char.gold < reqGold) throw new Error('Not enough gold');
                        await tx.character.update({ where: { id: char.id }, data: { gold: { decrement: reqGold } } });
                    }

                    for (const [slug, qty] of Object.entries(reqItems)) {
                        const item = await tx.item.findUnique({ where: { slug } });
                        if (!item) throw new Error(`Item missing: ${slug}`);
                        const inv = await tx.inventoryItem.findUnique({ where: { characterId_itemId: { characterId, itemId: item.id } } });
                        if (!inv || inv.quantity < qty) throw new Error(`Missing ${slug}`);
                        await tx.inventoryItem.update({ where: { id: inv.id }, data: { quantity: { decrement: qty } } });
                    }

                    for (const [slug, lvl] of Object.entries(reqSkills)) {
                        const cSkill = char.skills.find((s: any) => s.skill.slug === slug);
                        if (!cSkill || cSkill.level < lvl) throw new Error(`Skill ${slug} level ${lvl} required`);
                    }
                }
            }

            // 2. Grant Rewards
            if (rewards) {
                // Gold
                if (rewards.gold) {
                    await tx.character.update({ where: { id: characterId }, data: { gold: { increment: rewards.gold } } });
                }
                // Global XP
                if (rewards.xp) {
                    await LevelingService.addCharacterXp(characterId, rewards.xp, tx);
                }
                // Skill XP
                const skillXpRewards = (rewards.skillXp || {}) as Record<string, number>;
                for (const [slug, amount] of Object.entries(skillXpRewards)) {
                    await LevelingService.addSkillXp(characterId, slug, amount, tx);
                }

                // Item Rewards
                // Support both legacy flat (if not structured) and structured
                let itemRewards = (rewards.items || {}) as Record<string, number>;
                // Legacy support partial: if no known keys, assume items? Nah, stick to structured or specific legacy keys.
                // Assuming Admin UI will write structured.

                if (itemRewards) {
                    for (const [slug, qty] of Object.entries(itemRewards)) {
                        const item = await tx.item.findUnique({ where: { slug } });
                        if (item) {
                            await tx.inventoryItem.upsert({
                                where: { characterId_itemId: { characterId, itemId: item.id } },
                                update: { quantity: { increment: qty } },
                                create: { characterId, itemId: item.id, quantity: qty }
                            });
                        }
                    }
                }

                // Recipe Rewards
                const recipeRewards = rewards.recipes as string[]; // e.g. ["copper_ingot"]
                if (recipeRewards && Array.isArray(recipeRewards)) {
                    for (const recipeSlug of recipeRewards) {
                        const recipe = await tx.recipe.findUnique({ where: { slug: recipeSlug } });
                        if (recipe) {
                            await tx.characterRecipe.upsert({
                                where: { characterId_recipeId: { characterId, recipeId: recipe.id } },
                                create: { characterId, recipeId: recipe.id, isDiscovered: true },
                                update: { isDiscovered: true }
                            });
                        }
                    }
                }
                successMsg += `, Items received!`;
            }

            // DEV AID CHEAT
            if (cq.quest.slug === 'dev_aid') {
                console.log('--- DEV AID TRIGGERED ---');
                const allItems = await tx.item.findMany();
                const allSkills = await tx.skill.findMany();

                // Grant Items
                for (const item of allItems) {
                    await tx.inventoryItem.upsert({
                        where: { characterId_itemId: { characterId, itemId: item.id } },
                        update: { quantity: { increment: 100 } },
                        create: { characterId, itemId: item.id, quantity: 100 }
                    });
                }
                // Grant Skills
                for (const skill of allSkills) {
                    await LevelingService.addSkillXp(characterId, skill.slug, 500, tx);
                }

                console.log('--- DEV AID DONE ---');
                successMsg = 'Cheat Activated! Items & Skill XP Granted!';
            }

            // Mark Complete
            await tx.characterQuest.update({
                where: { id: cq.id },
                data: { isCompleted: true, completedAt: new Date() }
            });

            // Log
            await tx.actionLog.create({
                data: { characterId, message: `Completed Quest: ${cq.quest.title}` }
            });
        });

        res.json({ success: true, message: successMsg });

    } catch (e: any) {
        console.error(e);
        res.status(400).json({ error: e.message || 'Failed to complete' });
    }
};
