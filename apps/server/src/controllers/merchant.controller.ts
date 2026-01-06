import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';

export const getMerchantItems = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const characterId = req.query.characterId as string;

        if (!characterId) {
            // Fallback for legacy calls (should be updated in client)
            const items = await prisma.item.findMany({ where: { price: { gt: 0 } } });
            return res.json(items);
        }

        const character = await prisma.character.findFirst({ where: { id: characterId, userId } });
        if (!character) return res.status(404).json({ error: 'Character not found' });

        console.log(`[MerchantDebug] Char: ${character.name} (${character.id}) Map: ${character.mapId} X: ${character.x} Y: ${character.y}`);

        const location = await prisma.location.findFirst({
            where: { mapId: character.mapId, x: character.x, y: character.y }
        });

        console.log(`[MerchantDebug] Location Found:`, location);

        if (!location || location.type !== 'merchant') {
            return res.status(400).json({ error: 'No merchant here.' });
        }

        let itemSlugs: string[] = [];

        // Define Inventories
        if (location.name === 'General Store') {
            itemSlugs = ['rusty_axe', 'rusty_pickaxe', 'oak_wood', 'copper_ore', 'tiny_woodcutting_potion', 'tiny_mining_potion', 'small_woodcutting_potion', 'small_mining_potion', 'tiny_attack_potion', 'tiny_defense_potion', 'beginner_bed', 'timewarp', 'special_timewarp_4h'];
            // Note: General store sells basics + buybacks? For now just tools/potions.
            // Also user might want to buy back resources? For now just sell them tools/pots.
        } else if (location.name === 'Battle Gear') {
            itemSlugs = ['rusty_sword', 'rusty_shield'];
        } else if (location.name === 'Clothier') {
            itemSlugs = ['worn_tunic', 'worn_hat', 'worn_sandal', 'silver_ring', 'gold_necklace', 'emerald_pendant'];
        } else if (location.name === 'Jeweler') {
            itemSlugs = ['ring_of_valor', 'pendant_of_skill', 'necklace_of_luck'];
        } else {
            // Fallback or empty
            itemSlugs = [];
        }

        const items = await prisma.item.findMany({
            where: { slug: { in: itemSlugs } }
        });

        res.json(items);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch items' });
    }
};

export const buyItem = async (req: Request, res: Response) => {
    try {
        const { characterId, itemSlug } = req.body;
        const userId = (req as any).user.userId;

        const character = await prisma.character.findFirst({ where: { id: characterId, userId } });
        if (!character) return res.status(404).json({ error: 'Character not found' });

        const item = await prisma.item.findUnique({ where: { slug: itemSlug } });
        if (!item) return res.status(404).json({ error: 'Item not found' });

        if (character.gold < item.price) {
            return res.status(400).json({ error: 'Not enough gold' });
        }

        await prisma.$transaction(async (tx) => {
            // Deduct Gold
            await tx.character.update({
                where: { id: characterId },
                data: { gold: { decrement: item.price } }
            });

            // Add Item
            await tx.inventoryItem.upsert({
                where: { characterId_itemId: { characterId, itemId: item.id } },
                create: { characterId, itemId: item.id, quantity: 1 },
                update: { quantity: { increment: 1 } }
            });

            // Log
            await tx.actionLog.create({
                data: { characterId, message: `Bought ${item.name} for ${item.price}g` }
            });
        });

        res.json({ success: true, message: `Bought ${item.name}` });

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Transaction failed' });
    }
};
