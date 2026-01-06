
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Starting content update...');

    // 1. Items
    const items = [
        { slug: 'pine_wood', name: 'Pine Wood', type: 'resource', price: 2 },
        { slug: 'pine_plank', name: 'Pine Plank', type: 'material', price: 5 },
        { slug: 'sandstone', name: 'Sandstone', type: 'resource', price: 2 },
        { slug: 'sandstone_wall', name: 'Sandstone Wall', type: 'material', price: 5 },
        { slug: 'deed', name: 'Land Deed', type: 'special', price: 100, description: 'Grants the right to build a home.' }
    ];

    for (const item of items) {
        await prisma.item.upsert({
            where: { slug: item.slug },
            update: { name: item.name, type: item.type, price: item.price },
            create: { slug: item.slug, name: item.name, type: item.type, price: item.price }
        });
        console.log(`Upserted item: ${item.slug}`);
    }

    // 2. Recipes
    // Pine Plank (Carpentry)
    await prisma.recipe.upsert({
        where: { slug: 'pine_plank' },
        update: { skill: 'carpentry', ingredients: { pine_wood: 1 } },
        create: {
            slug: 'pine_plank',
            name: 'Pine Plank',
            description: 'Refined pine wood.',
            skill: 'carpentry',
            level: 5, // A bit harder?
            xp: 20,
            craftTime: 5,
            resultItemSlug: 'pine_plank',
            resultQuantity: 1,
            ingredients: { pine_wood: 1 }
        }
    });
    console.log('Upserted recipe: pine_plank');

    // Sandstone Wall (Masonry)
    await prisma.recipe.upsert({
        where: { slug: 'sandstone_wall' },
        update: { skill: 'masonry', ingredients: { sandstone: 1 } },
        create: {
            slug: 'sandstone_wall',
            name: 'Sandstone Wall',
            description: 'Solid sandstone block.',
            skill: 'masonry',
            level: 5,
            xp: 20,
            craftTime: 5,
            resultItemSlug: 'sandstone_wall',
            resultQuantity: 1,
            ingredients: { sandstone: 1 }
        }
    });
    console.log('Upserted recipe: sandstone_wall');

    // 3. Quest: Citizenship
    await prisma.quest.upsert({
        where: { slug: 'citizenship' },
        update: {
            title: 'Citizenship',
            description: 'Talk to the Mayor to become a recognized citizen and claim your land.',
            requirements: {}, // Free
            rewards: { xp: 50, items: { deed: 1 } }
        },
        create: {
            slug: 'citizenship',
            title: 'Citizenship',
            description: 'Talk to the Mayor to become a recognized citizen and claim your land.',
            requirements: {},
            rewards: { xp: 50, items: { deed: 1 } },
            prerequisiteSlug: null
        }
    });
    console.log('Upserted quest: citizenship');

    // 4. NPC: Mayor
    const mayor = await prisma.npc.upsert({
        where: { slug: 'mayor' },
        update: {
            name: 'Mayor McCheese',
            text: 'Welcome to our fine town! Here is your land deed.',
            questSlug: 'citizenship'
        },
        create: {
            slug: 'mayor',
            name: 'Mayor McCheese',
            text: 'Welcome to our fine town! Here is your land deed.',
            questSlug: 'citizenship'
        }
    });
    console.log('Upserted NPC: mayor');

    // 5. Location: Town Hall
    // Find map 'town'
    // Use coords (0, 2)
    await prisma.location.upsert({
        where: { id: 'town_hall' }, // Using ID if possible, but upsert needs unique. Location ID is UUID usually.
        // We'll search by unique constraint if exists... Location doesn't have unique slug/name.
        // We'll use findFirst to check coordinates or name.
        update: {
            description: 'The seat of local government.',
            type: 'npc',
        },
        create: {
            id: 'town_hall', // Hardcoded UUID-like string for stability
            mapId: 'town',
            name: 'Town Hall',
            description: 'The seat of local government.',
            type: 'npc',
            x: 0,
            y: 2,
        }
    });

    // Link Mayor to Town Hall
    // First get Town Hall ID (in case we didn't use 'town_hall' logic effectively above if it fails UUID check, but string is valid ID if set manually)
    const townHall = await prisma.location.findUnique({ where: { id: 'town_hall' } }) || await prisma.location.findFirst({ where: { name: 'Town Hall' } });

    if (townHall) {
        // Clear existing NPCs for location? Or just add.
        await prisma.locationNpc.create({
            data: {
                locationId: townHall.id,
                npcId: mayor.id
            }
        }).catch(() => console.log('Link already exists probably'));
        console.log('Linked Mayor to Town Hall');
    }

    console.log('Done.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
