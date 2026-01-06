
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('🧪 Brewing Tiny XP Potions...');

    // 1. Create/Ensure the Potion Item Exists
    const potion = await prisma.item.upsert({
        where: { slug: 'tiny_xp_potion' },
        create: {
            slug: 'tiny_xp_potion',
            name: 'Tiny XP Potion',
            type: { connectOrCreate: { where: { slug: 'consumable' }, create: { slug: 'consumable', name: 'Consumable' } } },
            price: 10,
            stats: { xp: 100, skill: 'hero' } // 'hero' skill type targets character level
        },
        update: {
            stats: { xp: 100, skill: 'hero' }
        }
    });

    console.log(`✅ Potion ready: ${potion.name} (${potion.slug})`);

    // 2. Find All Characters
    const characters = await prisma.character.findMany();
    console.log(`found ${characters.length} characters.`);

    // 3. Distribute Potions
    for (const char of characters) {
        console.log(`🎁 Giving potions to ${char.name}...`);

        await prisma.inventoryItem.upsert({
            where: { characterId_itemId: { characterId: char.id, itemId: potion.id } },
            create: {
                characterId: char.id,
                itemId: potion.id,
                quantity: 100
            },
            update: {
                quantity: { increment: 100 }
            }
        });
    }

    console.log('🎉 All potions distributed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
