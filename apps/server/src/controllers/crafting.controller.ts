
import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';
import { Prisma } from '@prisma/client';
import { LevelingService } from '../services/leveling.service';

export const startCraft = async (req: Request, res: Response) => {
    try {
        const { characterId, recipeSlug, quantity } = req.body;
        const qty = parseInt(quantity || '1', 10);

        if (qty < 1) return res.status(400).json({ error: 'Invalid quantity' });

        await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({
                where: { id: characterId },
                include: { inventory: { include: { item: true } } }
            });
            if (!character) throw new Error('Character not found');

            if (character.activeCrafting) {
                throw new Error('Already crafting something!');
            }

            const recipe = await tx.recipe.findUnique({ where: { slug: recipeSlug } });
            if (!recipe) throw new Error('Recipe not found');

            // 1. Check & Deduct Ingredients
            const ingredients = recipe.ingredients as Record<string, number>;
            for (const [slug, amount] of Object.entries(ingredients)) {
                const required = amount * qty;
                const invItem = character.inventory.find(i => i.item.slug === slug);

                if (!invItem || invItem.quantity < required) {
                    const itemName = invItem?.item.name || slug;
                    throw new Error(`Not enough ${itemName} (Need ${required})`);
                }

                await tx.inventoryItem.update({
                    where: { id: invItem.id },
                    data: { quantity: { decrement: required } }
                });
            }

            // 2. Set Active Craft
            const location = await tx.location.findFirst({
                where: { mapId: character.mapId, x: character.x, y: character.y }
            });

            const stationLevel = location?.level || 1;
            const recipeLevel = recipe.level;

            let craftTimePerItem = recipe.craftTime;

            if (stationLevel > recipeLevel) {
                // Determine reduction
                const diff = stationLevel - recipeLevel;
                // 10% reduction per level difference
                const reductionFactor = Math.min(1.0, diff * 0.10); // Cap at 100% (instant)

                craftTimePerItem = craftTimePerItem * (1 - reductionFactor);
                // Ensure at least 0 (if 100% reduction, time is 0)
                if (craftTimePerItem < 0) craftTimePerItem = 0;
            }

            const durationTotal = Math.floor(craftTimePerItem * qty * 1000); // ms
            const activeCrafting = {
                recipeSlug,
                recipeName: recipe.name,
                quantity: qty,
                startTime: new Date().toISOString(),
                durationTotal,
                xpPerItem: recipe.xp,
                resultItemSlug: recipe.resultItemSlug,
                resultQuantity: recipe.resultQuantity
            };

            await tx.character.update({
                where: { id: characterId },
                data: { activeCrafting }
            });
        });

        res.json({ success: true, message: 'Crafting started!' });
    } catch (e: any) {
        res.status(400).json({ error: e.message });
    }
};

export const cancelCraft = async (req: Request, res: Response) => {
    try {
        const { characterId } = req.body;

        await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({ where: { id: characterId } });
            if (!character || !character.activeCrafting) throw new Error('No active craft to cancel');

            const craft = character.activeCrafting as any;
            const recipe = await tx.recipe.findUnique({ where: { slug: craft.recipeSlug } });
            if (!recipe) throw new Error('Recipe invalid'); // Should not happen

            // Refund Ingredients
            const ingredients = recipe.ingredients as Record<string, number>;
            for (const [slug, amount] of Object.entries(ingredients)) {
                const totalRefund = amount * craft.quantity;
                const item = await tx.item.findUnique({ where: { slug } });

                if (item) {
                    await tx.inventoryItem.upsert({
                        where: { characterId_itemId: { characterId, itemId: item.id } },
                        update: { quantity: { increment: totalRefund } },
                        create: { characterId, itemId: item.id, quantity: totalRefund }
                    });
                }
            }

            // Clear state
            await tx.character.update({
                where: { id: characterId },
                data: { activeCrafting: Prisma.JsonNull } // Prisma JSON nullable support
            });
        });

        res.json({ success: true, message: 'Crafting canceled. Materials refunded.' });
    } catch (e: any) {
        res.status(400).json({ error: e.message });
    }
};

export const collectCraft = async (req: Request, res: Response) => {
    try {
        const { characterId } = req.body;

        const result = await prisma.$transaction(async (tx) => {
            const character = await tx.character.findUnique({ where: { id: characterId } });
            if (!character || !character.activeCrafting) throw new Error('No active craft');

            const craft = character.activeCrafting as any;
            const now = new Date().getTime();
            const start = new Date(craft.startTime).getTime();

            if (now < start + craft.durationTotal) {
                throw new Error('Not finished yet!');
            }

            // 1. Grant Items
            const resultItem = await tx.item.findUnique({ where: { slug: craft.resultItemSlug } });
            if (resultItem) {
                const totalQty = craft.quantity * (craft.resultQuantity || 1);

                // Add to inventory
                await tx.inventoryItem.upsert({
                    where: { characterId_itemId: { characterId, itemId: resultItem.id } },
                    update: { quantity: { increment: totalQty } },
                    create: { characterId, itemId: resultItem.id, quantity: totalQty }
                });
            }

            // 2. Grant XP
            // Fetch recipe again to get skill type and level
            const recipe = await tx.recipe.findUnique({ where: { slug: craft.recipeSlug } });

            let totalXp = 0;

            if (recipe) {
                const charSkill = await tx.characterSkill.findFirst({
                    where: { characterId, type: recipe.skill }
                });
                const currentLevel = charSkill?.level || 1;
                const reqLevel = recipe.level;
                const xpPerItem = craft.xpPerItem;

                let finalXpPerItem = xpPerItem;

                if (currentLevel >= reqLevel) {
                    // Penalty: 20% less per level difference
                    const diff = currentLevel - reqLevel;
                    const penaltyFactor = diff * 0.20;
                    // If diff >= 5, penalty is 100% -> 0 XP
                    finalXpPerItem = Math.max(0, Math.floor(xpPerItem * (1 - penaltyFactor)));
                } else {
                    // Bonus: +100% per level difference
                    const diff = reqLevel - currentLevel;
                    const bonusFactor = diff * 1.0;
                    const finalFactor = Math.min(5, 1 + bonusFactor); // Max 5x
                    finalXpPerItem = Math.floor(xpPerItem * finalFactor);
                }

                totalXp = craft.quantity * finalXpPerItem;

                if (totalXp > 0) {
                    await LevelingService.addSkillXp(characterId, recipe.skill, totalXp, tx);
                }
            }

            // 3. Clear State
            await tx.character.update({
                where: { id: characterId },
                data: { activeCrafting: Prisma.JsonNull } // Use JsonNull to clear
            });

            return { item: recipe?.resultItemSlug, qty: craft.quantity * (recipe?.resultQuantity || 1), xp: totalXp };
        });

        res.json({ success: true, message: 'Crafting complete!', result });
    } catch (e: any) {
        res.status(400).json({ error: e.message });
    }
};

export const getRecipes = async (req: Request, res: Response) => {
    try {
        const recipes = await prisma.recipe.findMany();
        res.json(recipes);
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch recipes' });
    }
};
