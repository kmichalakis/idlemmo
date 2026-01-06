
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    // 1. Dev Aid Quest
    console.log('Upserting Dev Aid Quest...');
    const qDev = await prisma.quest.upsert({
        where: { slug: 'dev_aid' },
        update: {
            title: "Dev Aid",
            description: "Psst. Want some gear? Bring me 1 Oak Wood.",
            requirements: { oak_wood: 1 },
            rewards: { xp: 1 },
            prerequisiteSlug: null
        },
        create: {
            slug: 'dev_aid',
            title: "Dev Aid",
            description: "Psst. Want some gear? Bring me 1 Oak Wood.",
            requirements: { oak_wood: 1 },
            rewards: { xp: 1 },
            prerequisiteSlug: null
        }
    });

    // 2. Cheater NPC
    console.log('Upserting Cheater NPC...');
    const cheater = await prisma.npc.upsert({
        where: { slug: 'cheater' },
        update: {
            name: 'The Cheater',
            text: 'I have friends in high places.',
            questSlug: 'dev_aid'
        },
        create: {
            slug: 'cheater',
            name: 'The Cheater',
            text: 'I have friends in high places.',
            questSlug: 'dev_aid'
        }
    });

    // 3. Find Dark Alley
    console.log('Finding Dark Alley...');
    const da = await prisma.location.findFirst({ where: { name: 'Dark Alley' } });
    if (da) {
        console.log(`Found Dark Alley at ${da.x}, ${da.y}. Linking Cheater...`);
        await prisma.locationNpc.upsert({
            where: { locationId_npcId: { locationId: da.id, npcId: cheater.id } },
            update: {},
            create: { locationId: da.id, npcId: cheater.id }
        });
        console.log('Success! Cheater is in the Dark Alley.');
    } else {
        console.error('Dark Alley location not found! Is the map seeded?');
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
