
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('🔧 Fixing Town Locations...');

    // 1. Create Town Square (Exit)
    await prisma.location.upsert({
        where: { mapId_x_y: { mapId: 'town', x: 0, y: 0 } },
        create: {
            mapId: 'town',
            x: 0,
            y: 0,
            name: 'Town Square',
            type: 'town_exit', // Special type for exit logic
            description: 'The central square of the town. You can leave from here.',
        },
        update: {
            name: 'Town Square',
            type: 'town_exit',
            description: 'The central square of the town. You can leave from here.',
        }
    });

    console.log('✅ Town Square Created.');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
