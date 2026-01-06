
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('🔨 Seeding Recipes & Tutorial...');

    // 1. Create Items
    console.log('1. Creating Items...');
    const ingot = await prisma.item.upsert({
        where: { slug: 'copper_ingot' },
        create: {
            slug: 'copper_ingot',
            name: 'Copper Ingot',
            type: { connectOrCreate: { where: { slug: 'ingot' }, create: { slug: 'ingot', name: 'Ingot' } } },
            price: 10
        },
        update: {
            type: { connectOrCreate: { where: { slug: 'ingot' }, create: { slug: 'ingot', name: 'Ingot' } } },
            price: 10
        }
    });

    const sword = await prisma.item.upsert({
        where: { slug: 'copper_sword' },
        create: {
            slug: 'copper_sword', name: 'Copper Sword',
            type: { connect: { slug: 'equipment' } },
            price: 50, slot: 'right_hand',
            stats: { attack: 2 }
        },
        update: {
            type: { connect: { slug: 'equipment' } },
            price: 50, slot: 'right_hand',
            stats: { attack: 2 }
        }
    });

    // 2. Create Recipes
    console.log('2. Creating Recipes...');

    // Copper Ingot: 1x copper_ore -> 1x copper_ingot (Smithing 1, 10 XP, 5s)
    await prisma.recipe.upsert({
        where: { slug: 'copper_ingot' },
        create: {
            slug: 'copper_ingot',
            name: 'Copper Ingot',
            skill: 'smithing',
            level: 1,
            xp: 10,
            craftTime: 5,
            ingredients: { "copper_ore": 1 },
            resultItemSlug: 'copper_ingot',
            resultQuantity: 1
        },
        update: {
            skill: 'smithing', level: 1, xp: 10, craftTime: 5,
            ingredients: { "copper_ore": 1 },
            resultItemSlug: 'copper_ingot', resultQuantity: 1
        }
    });

    // Copper Sword: 5x copper_ingot -> 1x copper_sword (Smithing 1, 20 XP, 10s)
    await prisma.recipe.upsert({
        where: { slug: 'copper_sword' },
        create: {
            slug: 'copper_sword',
            name: 'Copper Sword',
            skill: 'smithing',
            level: 1,
            xp: 20,
            craftTime: 10,
            ingredients: { "copper_ingot": 5 },
            resultItemSlug: 'copper_sword',
            resultQuantity: 1
        },
        update: {
            skill: 'smithing', level: 1, xp: 20, craftTime: 10,
            ingredients: { "copper_ingot": 5 },
            resultItemSlug: 'copper_sword', resultQuantity: 1
        }
    });

    // 3. Create Tutorial Quest
    console.log('3. Creating Quest...');
    const quest = await prisma.quest.upsert({
        where: { slug: 'smithing_tutorial' },
        create: {
            slug: 'smithing_tutorial',
            title: 'Tutorial to Smithing',
            description: 'Learn the basics of smithing. Fetch me 5 Copper Ores and I will teach you the secrets.',
            requirements: { "copper_ore": 5 },
            rewards: {
                xp: 100,
                recipes: ['copper_ingot', 'copper_sword']
            }
        },
        update: {
            title: 'Tutorial to Smithing',
            description: 'Learn the basics of smithing. Fetch me 5 Copper Ores and I will teach you the secrets.',
            requirements: { "copper_ore": 5 },
            rewards: {
                xp: 100,
                recipes: ['copper_ingot', 'copper_sword']
            }
        }
    });

    // Ensure "smith_request" exists for linking
    const smithRequest = await prisma.quest.upsert({
        where: { slug: 'smith_request' },
        create: { slug: 'smith_request', title: 'Smith Request', description: 'Bring oak.', requirements: { oak_wood: 1 }, rewards: { gold: 10 } },
        update: {}
    });

    // 4. Link Quest to Blacksmith
    console.log('4. Linking to Blacksmith...');
    // We need to support Multi-Quest. We assume Schema migration allows npcs <-> quests M-N

    // Find Blacksmith
    let smithNpc = await prisma.npc.findUnique({ where: { slug: 'blacksmith' } });
    if (!smithNpc) {
        // Create if missing
        smithNpc = await prisma.npc.create({
            data: {
                slug: 'blacksmith', name: 'Blacksmith', text: 'Hello.',
            }
        });
    }

    // Connect both quests using the new relation
    // Note: Implicit M-N relation uses `update` with `connect`
    await prisma.npc.update({
        where: { id: smithNpc.id },
        data: {
            quests: {
                connect: [
                    { slug: 'smith_request' },
                    { slug: 'smithing_tutorial' }
                ]
            }
        }
    });

    // Link NPC to Town Location (0,1) "Town Forge"
    const forge = await prisma.location.findFirst({ where: { mapId: 'town', x: 2, y: 1 } }); // "Town Forge" from previous seed

    if (forge) {
        // Ensure blacksmith is there
        const alreadyThere = await prisma.locationNpc.findUnique({
            where: { locationId_npcId: { locationId: forge.id, npcId: smithNpc.id } }
        });

        if (!alreadyThere) {
            await prisma.locationNpc.create({ data: { locationId: forge.id, npcId: smithNpc.id } });
        }

        // Also ensure type is 'npc' so button shows up? 
        // Logic check: ActionButtons usually prioritizes types. 
        // If location is 'crafting', does it show NPC?
        // Current ActionButtons: checks 'crafting' then 'npc'. 
        // Placeholder - waiting for file viewturns "Open Smithing". It never reaches 'npc' block!
        // We need to fundamentally change ActionButtons or Location Type to allow BOTH.
        // Option: Change type to 'crafting_npc' or just handle both blocks.
        // We will enable 'npc' block handling inside 'crafting' block or allow fallthrough.
        // Wait, ActionButtons uses `return`, so it's exclusive.
        // I should update ActionButtons to allow rendering multiple blocks.
    }

    console.log('✅ Seeding Complete.');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
