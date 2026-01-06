
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Debug Cheat Logic ---');
    const character = await prisma.character.findFirst();
    if (!character) {
        console.log('No character found.');
        return;
    }
    console.log(`Testing on Character: ${character.name} (${character.id})`);

    const allItems = await prisma.item.findMany();
    console.log(`Found ${allItems.length} items.`);

    // Simulate transaction
    await prisma.$transaction(async (tx) => {
        for (const item of allItems) {
            console.log(`Upserting ${item.slug}...`);
            await tx.inventoryItem.upsert({
                where: { characterId_itemId: { characterId: character.id, itemId: item.id } },
                update: { quantity: { increment: 100 } },
                create: { characterId: character.id, itemId: item.id, quantity: 100 }
            });
        }
    });

    console.log('--- Done ---');

    // Verify
    const inventory = await prisma.inventoryItem.findMany({ where: { characterId: character.id } });
    console.log(`Character has ${inventory.length} items in inventory.`);
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect());
