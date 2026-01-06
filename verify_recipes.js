
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const characters = await prisma.character.findMany({
        include: { recipes: { include: { recipe: true } } }
    });

    if (characters.length === 0) {
        console.log('No characters found.');
        return;
    }

    const char = characters[0];
    console.log(`Checking character: ${char.name} (${char.id})`);

    console.log('Unlocked Recipes:');
    for (const cr of char.recipes) {
        console.log(`- ${cr.recipe.name} (${cr.recipe.slug}) [Discovered: ${cr.isDiscovered}]`);
    }

    const allQuests = await prisma.characterQuest.findMany({
        where: { characterId: char.id },
        include: { quest: true }
    });
    console.log('All Quests:', allQuests.map(q => `${q.quest.slug}: ${q.isCompleted}`));

    const logs = await prisma.actionLog.findMany({
        where: { characterId: char.id },
        orderBy: { createdAt: 'desc' },
        take: 5
    });
    console.log('Recent Logs:', logs);
}

check()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
