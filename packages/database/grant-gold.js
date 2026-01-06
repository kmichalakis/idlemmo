
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Granting 1000 Gold to everyone...');

    const chars = await prisma.character.findMany({});
    for (const c of chars) {
        await prisma.character.update({
            where: { id: c.id },
            data: { gold: { increment: 1000 } }
        });
        console.log(`Granted 1000 gold to ${c.name}`);
    }

    console.log('Done.');
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
