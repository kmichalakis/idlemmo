import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';

export const equipItem = async (req: Request, res: Response) => {
    try {
        const { characterId, itemId } = req.body;
        // Verify item exists in inventory and is equipable
        const invItem = await prisma.inventoryItem.findUnique({
            where: { characterId_itemId: { characterId, itemId } },
            include: { item: true }
        });

        if (!invItem || invItem.quantity < 1) return res.status(400).json({ error: 'Item not found' });
        // Old check: item.type === 'equipment'
        // New check: does it have a slot?
        if (!invItem.item.slot) {
            return res.status(400).json({ error: 'Cannot equip this' });
        }

        const slot = invItem.item.slot;

        await prisma.$transaction(async (tx) => {
            // Unequip existing in same slot
            const equipped = await tx.inventoryItem.findMany({
                where: { characterId, isEquipped: true },
                include: { item: true }
            });

            // Special Logic: Tools
            if (slot === 'tool') {
                // Allow up to 2 tools
                const tools = equipped.filter(e => e.item.slot === 'tool');
                if (tools.length >= 2) {
                    await tx.inventoryItem.update({
                        where: { id: tools[0].id }, // FIFO unequip
                        data: { isEquipped: false }
                    });
                }
            } else if (slot === 'ring') {
                // Allow 2 rings? User didn't specify. Assuming 1 ring for now based on "ring" singular in list.
                // Actually common conventions allow 2. But user said "ring" singular "create 1 item for each item_type ... connect to specific body positions".
                // "Necklace, Pendant, Ring" -> singular. I will enforce 1 ring for now.
                const sameSlot = equipped.filter(e => e.item.slot === slot);
                for (const e of sameSlot) {
                    await tx.inventoryItem.update({ where: { id: e.id }, data: { isEquipped: false } });
                }
            } else {
                // Determine conflicting slots. 
                // e.g. if we have specific 'left_hand' vs 'right_hand' logic.
                // Currently user uses exact slot names. 
                const sameSlot = equipped.filter(e => e.item.slot === slot);
                for (const e of sameSlot) {
                    await tx.inventoryItem.update({
                        where: { id: e.id },
                        data: { isEquipped: false }
                    });
                }
            }

            // Equip new
            await tx.inventoryItem.update({
                where: { id: invItem.id },
                data: { isEquipped: true }
            });
        });

        res.json({ success: true, message: 'Equipped' });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to equip' });
    }
};

export const unequipItem = async (req: Request, res: Response) => {
    try {
        const { characterId, itemId } = req.body;
        await prisma.inventoryItem.update({
            where: { characterId_itemId: { characterId, itemId } },
            data: { isEquipped: false }
        });
        res.json({ success: true, message: 'Unequipped' });
    } catch (e) {
        res.status(500).json({ error: 'Failed' });
    }
};

export const dropItem = async (req: Request, res: Response) => {
    try {
        const { characterId, itemId, amount = 1 } = req.body;

        const invItem = await prisma.inventoryItem.findUnique({
            where: { characterId_itemId: { characterId, itemId } },
            include: { item: true }
        });

        if (!invItem || invItem.quantity < amount) {
            return res.status(400).json({ error: 'Not enough items to drop' });
        }

        // Drop Logic
        await prisma.$transaction(async (tx) => {
            if (invItem.quantity === amount) {
                // Delete if dropping all
                await tx.inventoryItem.delete({
                    where: { id: invItem.id }
                });
            } else {
                // Decrement
                await tx.inventoryItem.update({
                    where: { id: invItem.id },
                    data: { quantity: { decrement: amount } }
                });
            }

            // Create Log
            await tx.actionLog.create({
                data: {
                    characterId,
                    message: `Dropped ${amount}x ${invItem.item.name}`
                }
            });
        });

        res.json({ success: true, message: `Dropped ${amount} items` });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to drop' });
    }
};
