
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Debugging Joker Quest ---');

    // 1. Check NPC
    const joker = await prisma.npc.findUnique({ where: { slug: 'joker' } });
    console.log('Joker NPC:', joker);

    // 2. Check Quest
    const quest = await prisma.quest.findUnique({ where: { slug: 'jokers_gift' } });
    console.log('Joker Quest:', quest);

    // 3. Check Character Progress
    const allChars = await prisma.character.findMany({
        include: {
            quests: { include: { quest: true } }
        }
    });

    for (const c of allChars) {
        console.log(`Character: ${c.name} (${c.id})`);
        const jq = c.quests.find(q => q.quest.slug === 'jokers_gift');
        console.log('  - Joker Quest Progress:', jq);
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
