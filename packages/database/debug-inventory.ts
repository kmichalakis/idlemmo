
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const characters = await prisma.character.findMany({
        include: {
            inventory: {
                include: { item: true }
            }
        }
    });

    console.log('--- Character Inventory Dump ---');
    for (const char of characters) {
        console.log(`Character: ${char.name} (${char.id})`);
        for (const inv of char.inventory) {
            console.log(` - Item: ${inv.item.name} | Slug: '${inv.item.slug}' | Qty: ${inv.quantity}`);
        }
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
