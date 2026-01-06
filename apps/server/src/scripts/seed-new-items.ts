
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

const RESOURCES = [
    { slug: 'silver_ore', name: 'Silver Ore', type: 'ore', price: 20 },
    { slug: 'granite_stone', name: 'Granite Stone', type: 'stone', price: 15 },
    { slug: 'maple_wood', name: 'Maple Wood', type: 'wood', price: 10 },
    { slug: 'wolf_meat', name: 'Wolf Meat', type: 'meat', price: 5 },
    { slug: 'apple', name: 'Apple', type: 'food', price: 3 },
    { slug: 'lavender', name: 'Lavender', type: 'vegetation', price: 8 },
    { slug: 'ruby', name: 'Ruby', type: 'gem', price: 100 },
    { slug: 'olive_oil', name: 'Olive Oil', type: 'oil', price: 25 },
    { slug: 'slime_goo', name: 'Slime Goo', type: 'monster_drop', price: 2 },
];

const GEAR = [
    { slug: 'iron_helmet', name: 'Iron Helmet', type: 'helmet', slot: 'head', stats: { defense: 3 } },
    { slug: 'leather_hat', name: 'Leather Hat', type: 'hat', slot: 'head', stats: { defense: 1, luck: 1 } },
    { slug: 'chain_cuirass', name: 'Chain Cuirass', type: 'cuirass', slot: 'torso', stats: { defense: 5 } },
    { slug: 'silk_tunic', name: 'Silk Tunic', type: 'tunic', slot: 'torso', stats: { defense: 1, speed: 2 } },
    { slug: 'steel_gauntlets', name: 'Steel Gauntlets', type: 'gauntlets', slot: 'hands', stats: { defense: 2, attack: 1 } },
    { slug: 'wool_gloves', name: 'Wool Gloves', type: 'gloves', slot: 'hands', stats: { defense: 1 } },
    { slug: 'plate_greaves', name: 'Plate Greaves', type: 'greaves', slot: 'legs', stats: { defense: 4 } },
    { slug: 'linen_breeches', name: 'Linen Breeches', type: 'breeches', slot: 'legs', stats: { defense: 1, speed: 1 } },
    { slug: 'iron_boots', name: 'Iron Boots', type: 'boots', slot: 'feet', stats: { defense: 2, speed: -1 } },
    { slug: 'cloth_shoes', name: 'Cloth Shoes', type: 'shoes', slot: 'feet', stats: { speed: 3 } },
    { slug: 'golden_necklace', name: 'Golden Necklace', type: 'necklace', slot: 'necklace', stats: { luck: 5 } },
    { slug: 'silver_pendant', name: 'Silver Pendant', type: 'pendant', slot: 'pendant', stats: { vitality: 5 } },
    { slug: 'emerald_ring', name: 'Emerald Ring', type: 'ring', slot: 'ring', stats: { attack: 2 } },
    { slug: 'steel_shield', name: 'Steel Shield', type: 'shield', slot: 'left_hand', stats: { defense: 8, speed: -2 } },
    { slug: 'longsword', name: 'Longsword', type: 'weapon', slot: 'right_hand', stats: { attack: 10 } },
    { slug: 'iron_pickaxe', name: 'Iron Pickaxe', type: 'tool', slot: 'tool', stats: { mining: 2 } }
];

async function main() {
    console.log('🌱 Seeding New Items...');

    const allItems = [];

    // 1. Create Resources
    for (const r of RESOURCES) {
        const item = await prisma.item.upsert({
            where: { slug: r.slug },
            create: {
                slug: r.slug,
                name: r.name,
                type: { connectOrCreate: { where: { slug: r.type }, create: { slug: r.type, name: r.type } } },
                price: r.price,
                slot: null
            },
            update: {
                type: { connectOrCreate: { where: { slug: r.type }, create: { slug: r.type, name: r.type } } },
                name: r.name,
                slot: null
            }
        });
        allItems.push(item);
    }

    // 2. Create Gear
    for (const g of GEAR) {
        const item = await prisma.item.upsert({
            where: { slug: g.slug },
            create: {
                slug: g.slug,
                name: g.name,
                type: { connectOrCreate: { where: { slug: g.type }, create: { slug: g.type, name: g.type } } },
                price: 50,
                slot: g.slot,
                stats: g.stats
            },
            update: {
                type: { connectOrCreate: { where: { slug: g.type }, create: { slug: g.type, name: g.type } } },
                slot: g.slot,
                stats: g.stats
            }
        });
        allItems.push(item);
    }

    // 3. Distribute to all characters
    const characters = await prisma.character.findMany();
    console.log(`🎁 Gift wrapping for ${characters.length} characters...`);

    for (const char of characters) {
        for (const item of allItems) {
            await prisma.inventoryItem.upsert({
                where: { characterId_itemId: { characterId: char.id, itemId: item.id } },
                create: { characterId: char.id, itemId: item.id, quantity: 1, isEquipped: false },
                update: { quantity: { increment: 1 } } // If already exists, just add another
            });
        }
    }

    console.log('✅ All items seeded and distributed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
