
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('🔄 Starting Item Refactor Migration...');

    // 1. Resources
    const updates = [
        { suffix: '_wood', type: 'wood' },
        { suffix: '_ore', type: 'ore' },
        { suffix: 'stone', type: 'stone' }, // sandstone
        { suffix: 'slate', type: 'stone' },
        { suffix: 'shale', type: 'stone' },
        { suffix: '_meat', type: 'meat' },
        { names: ['minnow', 'perch'], type: 'food' }, // or meat? User said 'food' is a type
        { names: ['berries', 'herbs'], type: 'vegetation' },
        { names: ['chicken_feather', 'rat_tail', 'wolf_fur'], type: 'monster_drop' },
        { names: ['small_health_potion', 'tiny_xp_potion'], type: 'potion' }
    ];

    for (const up of updates) {
        if (up.suffix) {
            await prisma.item.updateMany({
                where: { slug: { endsWith: up.suffix } },
                data: { typeSlug: up.type, slot: null } // Resources have no slot
            });
        }
        if (up.names) {
            await prisma.item.updateMany({
                where: { slug: { in: up.names } },
                data: { typeSlug: up.type, slot: null }
            });
        }
    }

    // Manual overrides for specific mismatches
    await prisma.item.updateMany({ where: { slug: 'stone' }, data: { typeSlug: 'stone', slot: null } });

    // 2. Gear & Tools
    // Helper to update specific items
    const updateGear = async (slug: string, newType: string, newSlot: string, name?: string) => {
        const item = await prisma.item.findUnique({ where: { slug } });
        if (item) {
            await prisma.item.update({
                where: { slug },
                data: {
                    typeSlug: newType,
                    slot: newSlot,
                    // Optional: update name if needed to match type for clarity? No, keep flavor names.
                }
            });
            console.log(`Updated ${slug} -> Type: ${newType}, Slot: ${newSlot}`);
        }
    };

    // Tools
    await updateGear('bronze_axe', 'tool', 'tool');
    await updateGear('bronze_pickaxe', 'tool', 'tool');
    await updateGear('bronze_hammer', 'tool', 'tool');
    await updateGear('fishing_rod', 'tool', 'tool');

    // Weapons
    await updateGear('wooden_sword', 'weapon', 'right_hand');
    await updateGear('rusty_dagger', 'weapon', 'right_hand');
    await updateGear('iron_sword', 'weapon', 'right_hand');

    // Armor
    // Head
    await updateGear('leather_cap', 'helmet', 'head');
    await updateGear('straw_hat', 'hat', 'head');

    // Torso
    await updateGear('tattered_robe', 'tunic', 'torso');
    await updateGear('leather_tunic', 'tunic', 'torso');
    await updateGear('iron_breastplate', 'cuirass', 'torso');

    // Legs
    await updateGear('linen_pants', 'breeches', 'legs');
    await updateGear('iron_leggings', 'greaves', 'legs');

    // Feet
    await updateGear('worn_boots', 'boots', 'feet');
    await updateGear('leather_boots', 'boots', 'feet');

    // Hands
    await updateGear('gloves', 'gloves', 'hands'); // Assuming we have generic gloves
    await updateGear('leather_gloves', 'gloves', 'hands');

    // Offhand
    await updateGear('wooden_shield', 'shield', 'left_hand');

    console.log('✅ Migration Complete');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
