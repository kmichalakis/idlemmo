
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('Updating Copper Ingot type...');

    await prisma.item.update({
        where: { slug: 'copper_ingot' },
        data: { type: { connect: { slug: 'ingot' } } }
    });

    console.log('✅ Updated to "ingot"');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
