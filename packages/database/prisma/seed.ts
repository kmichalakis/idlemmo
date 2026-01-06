import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // --- 1. Base Locations (Upsert) ---
    const town = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 0 } },
        update: {},
        create: {
            mapId: 'world_map',
            name: 'Town Center',
            description: 'A bustling hub of trade and rest.',
            type: 'town',
            x: 0,
            y: 0,
        },
    });

    const forest = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 1, y: 0 } },
        update: {},
        create: {
            mapId: 'world_map',
            name: 'Oak Forest',
            description: 'A dense forest filled with oak trees.',
            type: 'resource',
            x: 1,
            y: 0,
            resourceType: 'oak_wood',
            skillRequired: { woodcutting: 1 }
        },
    });

    const mine = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 1 } },
        update: {},
        create: {
            mapId: 'world_map',
            name: 'Copper Mine',
            description: 'A dark cave rich in copper ore.',
            type: 'resource',
            x: 0,
            y: 1,
            resourceType: 'copper_ore',
            skillRequired: { mining: 1 }
        },
    });

    const slateQuarry = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 2 } },
        update: {
            name: 'Slate Quarry',
            description: 'A quarry rich in slate.',
            type: 'resource',
            resourceType: 'slate',
            skillRequired: { stonequarry: 1 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
        create: {
            mapId: 'world_map',
            name: 'Slate Quarry',
            description: 'A quarry rich in slate.',
            type: 'resource',
            x: 0,
            y: 2,
            resourceType: 'slate',
            skillRequired: { stonequarry: 1 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
    });

    const sandstoneQuarry = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 1, y: 2 } },
        update: {
            name: 'Sandstone Quarry',
            description: 'Layers of sandstone.',
            type: 'resource',
            resourceType: 'sandstone',
            skillRequired: { stonequarry: 2 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
        create: {
            mapId: 'world_map',
            name: 'Sandstone Quarry',
            description: 'Layers of sandstone.',
            type: 'resource',
            x: 1,
            y: 2,
            resourceType: 'sandstone',
            skillRequired: { stonequarry: 2 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
    });

    const shaleQuarry = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 2, y: 2 } },
        update: {
            name: 'Shale Quarry',
            description: 'Fragile shale formations.',
            type: 'resource',
            resourceType: 'shale',
            skillRequired: { stonequarry: 3 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
        create: {
            mapId: 'world_map',
            name: 'Shale Quarry',
            description: 'Fragile shale formations.',
            type: 'resource',
            x: 2,
            y: 2,
            resourceType: 'shale',
            skillRequired: { stonequarry: 3 },
            secondaryResourceType: 'amethyst',
            secondaryResourceChance: 0.05
        },
    });

    // --- 2. Enemies (Upsert) ---
    const chicken = await prisma.enemy.upsert({
        where: { slug: 'chicken' },
        update: { minGold: 1, maxGold: 2 },
        create: {
            slug: 'chicken',
            name: 'Chicken',
            level: 1,
            minHp: 5, maxHp: 10,
            minAtk: 1, maxAtk: 1,
            minDef: 0, maxDef: 0,
            speed: 1,
            minGold: 1, maxGold: 2
        }
    });

    const rat = await prisma.enemy.upsert({
        where: { slug: 'rat' },
        update: { minGold: 1, maxGold: 3 },
        create: {
            slug: 'rat',
            name: 'Rat',
            level: 2,
            minHp: 10, maxHp: 15,
            minAtk: 1, maxAtk: 2,
            minDef: 0, maxDef: 1,
            speed: 1,
            minGold: 1, maxGold: 3
        }
    });

    // --- 3. Battle Locations & Spawns ---

    // Helper to create battle location
    const createBattleLoc = async (x: number, y: number, name: string, spawns: { enemyId: string, rate: number }[]) => {
        const loc = await prisma.location.upsert({
            where: { mapId_x_y: { mapId: 'world_map', x, y } },
            update: {},
            create: {
                mapId: 'world_map',
                name,
                description: 'A dangerous place.',
                type: 'wild',
                x,
                y,
            }
        });

        // Add Spawns (Clear existing for this location first? No, just upsert)
        for (const spawn of spawns) {
            await prisma.locationEnemy.upsert({
                where: { locationId_enemyId: { locationId: loc.id, enemyId: spawn.enemyId } },
                update: { spawnRate: spawn.rate },
                create: { locationId: loc.id, enemyId: spawn.enemyId, spawnRate: spawn.rate }
            });
        }
    };

    // Location 1: 100% Chicken
    await createBattleLoc(5, 0, 'Chicken Core', [{ enemyId: chicken.id, rate: 1.0 }]);

    // Location 2: 80% Chicken, 20% Rat
    await createBattleLoc(5, 1, 'Rat Outskirts', [{ enemyId: chicken.id, rate: 0.8 }, { enemyId: rat.id, rate: 0.2 }]);

    // Location 3: 40% Chicken, 60% Rat
    await createBattleLoc(5, 2, 'Rat King Domain', [{ enemyId: chicken.id, rate: 0.4 }, { enemyId: rat.id, rate: 0.6 }]);

    // --- 4. Items (Upsert) ---
    // --- 4. Items (Upsert) ---
    const createItem = async (slug: string, name: string, type: string, price: number = 0, stats: any = {}) => {
        return await prisma.item.upsert({
            where: { slug },
            update: { type, price, stats },
            create: { slug, name, type, price, stats }
        });
    };

    // Resources
    await createItem('oak_wood', 'Oak Wood', 'wood', 1);
    await createItem('copper_ore', 'Copper Ore', 'ore', 2);
    await createItem('slate', 'Slate', 'stone', 1);
    await createItem('sandstone', 'Sandstone', 'stone', 2);
    await createItem('shale', 'Shale', 'stone', 3);
    await createItem('amethyst', 'Amethyst', 'gem', 50);

    // Potions
    // Tiny Attack Potion: +2 Atk for 10 battles
    await createItem('tiny_attack_potion', 'Tiny Attack Potion', 'potion', 10, { buff: { stat: 'attack', val: 2, duration: 10 } });
    // Tiny Defense Potion: +2 Def for 10 battles
    await createItem('tiny_defense_potion', 'Tiny Defense Potion', 'potion', 10, { buff: { stat: 'defense', val: 2, duration: 10 } });
    // Tiny Speed Potion: +2 Speed for 10 battles
    await createItem('tiny_speed_potion', 'Tiny Speed Potion', 'potion', 10, { buff: { stat: 'speed', val: 2, duration: 10 } });

    // Monster Drops
    const feathers = await createItem('feathers', 'Feathers', 'monster_drop', 1);
    const chickenBone = await createItem('chicken_bone', 'Chicken Bone', 'monster_drop', 5);
    const ratTail = await createItem('rat_tail', 'Rat Tail', 'monster_drop', 2);
    const ratBody = await createItem('rat_body', 'Rat Body', 'monster_drop', 10);
    const ratSkin = await createItem('rat_skin', 'Rat Skin', 'monster_drop', 50);

    // --- 5. Loot Tables (Enemy Drops) ---
    const addDrop = async (enemyId: string, itemId: string, chance: number, min: number, max: number, rarity: string) => {
        await prisma.enemyDrop.upsert({
            where: { enemyId_itemId: { enemyId, itemId } },
            update: { chance, minQuantity: min, maxQuantity: max, rarity },
            create: { enemyId, itemId, chance, minQuantity: min, maxQuantity: max, rarity }
        });
    };

    // Chicken Drops
    // 1-2 feathers 100% common, 1 chicken bone 5% uncommon
    await addDrop(chicken.id, feathers.id, 1.0, 1, 2, 'common');
    await addDrop(chicken.id, chickenBone.id, 0.05, 1, 1, 'uncommon');

    // Rat Drops
    // 1 rat tail 100% common, 1 rat body 10% uncommon, 1 rat skin 1% rare
    await addDrop(rat.id, ratTail.id, 1.0, 1, 1, 'common');
    await addDrop(rat.id, ratBody.id, 0.1, 1, 1, 'uncommon');
    await addDrop(rat.id, ratSkin.id, 0.01, 1, 1, 'rare');

    // --- NEW SKILL ITEMS ---
    await createItem('soft_meat', 'Soft Meat', 'resource', 5);
    await createItem('hare_tooth', 'Hare Tooth', 'resource', 20);
    await createItem('wool', 'Wool', 'resource', 10);
    await createItem('fillet', 'Fish Fillet', 'resource', 5);
    await createItem('soft_oil', 'Soft Oil', 'resource', 15);
    await createItem('berries', 'Berries', 'resource', 3);
    await createItem('twig', 'Twig', 'resource', 1);
    await createItem('leaf', 'Leaf', 'resource', 1);
    await createItem('herbs', 'Herbs', 'resource', 10);
    await createItem('flax', 'Flax', 'resource', 8);


    // --- NEW LOCATIONS ---

    // 1. HUNTING
    // Hare (Lvl 1): 1-3 soft_meat, 1 hare_tooth 5%
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 3 } },
        update: {
            name: 'Hare Burrow', description: 'A field full of hares.', type: 'resource', resourceType: 'hare',
            minYield: 1, maxYield: 3, skillRequired: { hunting: 1 },
            secondaryResourceType: 'hare_tooth', secondaryResourceChance: 0.05, secondaryMinYield: 1, secondaryMaxYield: 1
        },
        create: {
            mapId: 'world_map', x: 0, y: 3, name: 'Hare Burrow', description: 'A field full of hares.', type: 'resource', resourceType: 'hare',
            minYield: 1, maxYield: 3, skillRequired: { hunting: 1 },
            secondaryResourceType: 'hare_tooth', secondaryResourceChance: 0.05, secondaryMinYield: 1, secondaryMaxYield: 1
        }
    });

    // Sheep (Lvl 2): 2-4 soft_meat, 1-2 wool 50%
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 1, y: 3 } },
        update: {
            name: 'Sheep Pasture', description: 'Fluffy sheep grazing.', type: 'resource', resourceType: 'sheep',
            minYield: 2, maxYield: 4, skillRequired: { hunting: 2 },
            secondaryResourceType: 'wool', secondaryResourceChance: 0.50, secondaryMinYield: 1, secondaryMaxYield: 2
        },
        create: {
            mapId: 'world_map', x: 1, y: 3, name: 'Sheep Pasture', description: 'Fluffy sheep grazing.', type: 'resource', resourceType: 'sheep',
            minYield: 2, maxYield: 4, skillRequired: { hunting: 2 },
            secondaryResourceType: 'wool', secondaryResourceChance: 0.50, secondaryMinYield: 1, secondaryMaxYield: 2
        }
    });

    // 2. FISHING
    // Minnow (Lvl 1): 1-3 fillet, 1 soft_oil 20%
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 4 } },
        update: {
            name: 'Minnow Pond', description: 'Small fish swimming.', type: 'resource', resourceType: 'minnow',
            minYield: 1, maxYield: 3, skillRequired: { fishing: 1 },
            secondaryResourceType: 'soft_oil', secondaryResourceChance: 0.20, secondaryMinYield: 1, secondaryMaxYield: 1
        },
        create: {
            mapId: 'world_map', x: 0, y: 4, name: 'Minnow Pond', description: 'Small fish swimming.', type: 'resource', resourceType: 'minnow',
            minYield: 1, maxYield: 3, skillRequired: { fishing: 1 },
            secondaryResourceType: 'soft_oil', secondaryResourceChance: 0.20, secondaryMinYield: 1, secondaryMaxYield: 1
        }
    });

    // Perch (Lvl 2): 2-4 fillet, 1 soft_oil 30%
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 1, y: 4 } },
        update: {
            name: 'Perch Lake', description: 'Lively perch waters.', type: 'resource', resourceType: 'perch',
            minYield: 2, maxYield: 4, skillRequired: { fishing: 2 },
            secondaryResourceType: 'soft_oil', secondaryResourceChance: 0.30, secondaryMinYield: 1, secondaryMaxYield: 1
        },
        create: {
            mapId: 'world_map', x: 1, y: 4, name: 'Perch Lake', description: 'Lively perch waters.', type: 'resource', resourceType: 'perch',
            minYield: 2, maxYield: 4, skillRequired: { fishing: 2 },
            secondaryResourceType: 'soft_oil', secondaryResourceChance: 0.30, secondaryMinYield: 1, secondaryMaxYield: 1
        }
    });

    // 3. FORAGING
    // Berries (Lvl 1): 1-3 berries, 1-2 twig (100%), 1 leaf (50%)
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 0, y: 5 } },
        update: {
            name: 'Berry Bushes', description: 'Sweet berries.', type: 'resource', resourceType: 'berries',
            minYield: 1, maxYield: 3, skillRequired: { foraging: 1 },
            secondaryResourceType: 'twig', secondaryResourceChance: 1.0, secondaryMinYield: 1, secondaryMaxYield: 2,
            tertiaryResourceType: 'leaf', tertiaryResourceChance: 0.50, tertiaryMinYield: 1, tertiaryMaxYield: 1
        },
        create: {
            mapId: 'world_map', x: 0, y: 5, name: 'Berry Bushes', description: 'Sweet berries.', type: 'resource', resourceType: 'berries',
            minYield: 1, maxYield: 3, skillRequired: { foraging: 1 },
            secondaryResourceType: 'twig', secondaryResourceChance: 1.0, secondaryMinYield: 1, secondaryMaxYield: 2,
            tertiaryResourceType: 'leaf', tertiaryResourceChance: 0.50, tertiaryMinYield: 1, tertiaryMaxYield: 1
        }
    });

    // Herbs (Lvl 2): 1-3 Herbs, 2-4 Flax (100%)
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'world_map', x: 1, y: 5 } },
        update: {
            name: 'Herb Garden', description: 'Aromatic herbs.', type: 'resource', resourceType: 'herbs',
            minYield: 1, maxYield: 3, skillRequired: { foraging: 2 },
            secondaryResourceType: 'flax', secondaryResourceChance: 1.0, secondaryMinYield: 2, secondaryMaxYield: 4
        },
        create: {
            mapId: 'world_map', x: 1, y: 5, name: 'Herb Garden', description: 'Aromatic herbs.', type: 'resource', resourceType: 'herbs',
            minYield: 1, maxYield: 3, skillRequired: { foraging: 2 },
            secondaryResourceType: 'flax', secondaryResourceChance: 1.0, secondaryMinYield: 2, secondaryMaxYield: 4
        }
    });

    // --- CHEATER NPC (DEV TOOL) ---
    const cheater = await prisma.npc.upsert({
        where: { slug: 'cheater' },
        update: { name: 'Cheater' },
        create: { slug: 'cheater', name: 'Cheater', text: 'Psst... want some hacks?' }
    });

    const devAidQuest = await prisma.quest.upsert({
        where: { slug: 'dev_aid' },
        update: { title: 'Dev Aid', description: 'A request for magical aid.', requirements: { oak_wood: 1 }, rewards: { xp: 1 } },
        create: { slug: 'dev_aid', title: 'Dev Aid', description: 'A request for magical aid.', requirements: { oak_wood: 1 }, rewards: { xp: 1 } }
    });

    // Link Quest to NPC
    const cheaterNpc = await prisma.npc.update({
        where: { id: cheater.id },
        data: { questSlug: devAidQuest.slug }
    });

    // Dark Alley (Town Location) - Cheater Moved to 0, -2
    const darkAlley = await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'town', x: 0, y: -2 } },
        update: {
            name: 'Dark Alley', description: 'A shady corner of the town.', type: 'npc',
            // Ensure we link the NPC
            npcs: {
                connectOrCreate: {
                    where: { locationId_npcId: { locationId: 'temp_id_placeholder', npcId: cheater.id } },
                    create: { npcId: cheater.id }
                }
            }
        },
        create: {
            mapId: 'town', x: 0, y: -2, name: 'Dark Alley', description: 'A shady corner of the town.', type: 'npc',
            npcs: {
                create: { npcId: cheater.id }
            }
        }
    });

    // Fix existing update logic for Dark Alley to handle NPC link cleanly if already exists
    const alleyLoc = await prisma.location.findUnique({ where: { mapId_x_y: { mapId: 'town', x: 0, y: -2 } } });
    if (alleyLoc) {
        await prisma.locationNpc.upsert({
            where: { locationId_npcId: { locationId: alleyLoc.id, npcId: cheater.id } },
            update: {},
            create: { locationId: alleyLoc.id, npcId: cheater.id }
        });
    }

    // --- RESTORE CLOTHIER (0, -1) ---
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'town', x: 0, y: -1 } },
        update: {
            name: 'Clothier',
            description: 'Fine garments and accessories.',
            type: 'merchant'
        },
        create: {
            mapId: 'town',
            x: 0,
            y: -1,
            name: 'Clothier',
            description: 'Fine garments and accessories.',
            type: 'merchant'
        }
    });

    console.log('Seeding completed.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
