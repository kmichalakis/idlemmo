
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

const NEW_SKILLS = [
    'tailoring', 'smithing', 'carpentry', 'cooking', 'masonry', 'transmutation', 'jewelry'
];

const LOCATIONS = [
    { name: 'Tailor Workshop', x: 2, y: 0, type: 'crafting', resourceType: 'tailoring', description: 'A workshop full of fabrics and threads.' },
    { name: 'Town Forge', x: 2, y: 1, type: 'crafting', resourceType: 'smithing', description: 'The heat of the forge is intense here.' },
    { name: 'Carpenter', x: 2, y: 2, type: 'crafting', resourceType: 'carpentry', description: 'Smells of sawdust and fresh wood.' },
    { name: 'Kitchen', x: 3, y: 0, type: 'crafting', resourceType: 'cooking', description: 'Delicious smells waft from the pots.' },
    { name: 'Masonry', x: 3, y: 1, type: 'crafting', resourceType: 'masonry', description: 'Stone cutting tools and heavy blocks lie around.' },
    { name: 'Alchemist', x: 3, y: 2, type: 'crafting', resourceType: 'transmutation', description: 'Strange bubbling potions and transmutation circles.' },
    { name: 'Jeweler', x: 4, y: 0, type: 'crafting', resourceType: 'jewelry', description: 'Sparkling gems and delicate tools.' }
];

async function main() {
    console.log('🔨 Seeding Crafting Update...');

    // 1. Create Locations in Town
    console.log('📍 Creating Locations...');
    for (const loc of LOCATIONS) {
        await prisma.location.upsert({
            where: { mapId_x_y: { mapId: 'town', x: loc.x, y: loc.y } },
            create: {
                mapId: 'town',
                x: loc.x,
                y: loc.y,
                name: loc.name,
                type: loc.type,
                resourceType: loc.resourceType,
                description: loc.description
            },
            update: {
                name: loc.name,
                type: loc.type,
                resourceType: loc.resourceType,
                description: loc.description
            }
        });
    }

    // 2. Backfill Skills
    console.log('🎓 Backfilling Skills...');
    const characters = await prisma.character.findMany({ include: { skills: true } });

    for (const char of characters) {
        const existingTypes = char.skills.map(s => s.type);
        const missing = NEW_SKILLS.filter(s => !existingTypes.includes(s));

        if (missing.length > 0) {
            console.log(`Adding ${missing.length} skills to ${char.name}...`);
            await prisma.characterSkill.createMany({
                data: missing.map(type => ({
                    characterId: char.id,
                    type,
                    level: 1,
                    experience: 0
                }))
            });
        }
    }

    console.log('✅ Crafting Update Complete!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
