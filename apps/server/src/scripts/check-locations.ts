
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

// Load env from apps/server/src/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

async function main() {
    console.log('Checking locations...');
    const locations = await prisma.location.findMany();
    console.log(`Found ${locations.length} locations.`);

    locations.forEach(loc => {
        console.log(`ID: ${loc.id}, Name: ${loc.name}, X: ${loc.x} (${typeof loc.x}), Y: ${loc.y} (${typeof loc.y})`);
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
