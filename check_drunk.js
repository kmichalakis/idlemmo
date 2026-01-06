
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const drunk = await prisma.npc.findUnique({ where: { slug: 'drunk' } });
    console.log('Drunk NPC:', drunk);

    const inn = await prisma.location.findFirst({ where: { name: 'The Inn' } });
    console.log('Inn Location:', inn);

    if (inn && drunk) {
        const link = await prisma.locationNpc.findUnique({
            where: { locationId_npcId: { locationId: inn.id, npcId: drunk.id } }
        });
        console.log('Dimensions Link:', link);
    }
}

check()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
