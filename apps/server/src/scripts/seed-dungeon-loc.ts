
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Dungeon Entrance...');

    // Find users/chars? No, generic location.
    // Add to 'town' map.
    // Location: x: 50, y: 30 (Top center?)
    // Type: 'dungeon'

    await prisma.location.upsert({
        where: {
            mapId_x_y: { mapId: 'town', x: 55, y: 35 } // Near center but distinct
        },
        update: {
            type: 'dungeon',
            name: 'Dark Labyrinth',
            description: 'A dangerous maze. Enter at your own risk.',
        },
        create: {
            mapId: 'town',
            x: 55,
            y: 35,
            name: 'Dark Labyrinth',
            type: 'dungeon',
            description: 'A dangerous maze. Enter at your own risk.',
            level: 5,
        }
    });

    console.log('Done.');
}

main()
    .catch((e) => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
