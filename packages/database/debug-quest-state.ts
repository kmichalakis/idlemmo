
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Quest State Debug ---');

    const cqs = await prisma.characterQuest.findMany({
        include: { character: true, quest: true }
    });

    console.log(`Found ${cqs.length} quest entries.`);
    for (const cq of cqs) {
        console.log(`- Char: ${cq.character.name}, Quest: ${cq.quest.slug} (${cq.quest.title}), Completed: ${cq.isCompleted}`);
    }
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect());
