
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Force Grant Items (Backfill) ---');

    // Find ALL characters
    const characters = await prisma.character.findMany();
    console.log(`Found ${characters.length} characters.`);

    const allItems = await prisma.item.findMany();
    console.log(`Found ${allItems.length} items to award.`);

    for (const char of characters) {
        console.log(`Awarding items to ${char.name}...`);

        await prisma.$transaction(async (tx) => {
            for (const item of allItems) {
                await tx.inventoryItem.upsert({
                    where: { characterId_itemId: { characterId: char.id, itemId: item.id } },
                    update: { quantity: { increment: 100 } },
                    create: { characterId: char.id, itemId: item.id, quantity: 100 }
                });
            }
        });
        console.log(`... Done for ${char.name}`);
    }

    console.log('--- Backfill Complete ---');
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect());
