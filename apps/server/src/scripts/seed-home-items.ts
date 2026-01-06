
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    console.log('🛌 Seeding Home Items...');

    const bed = await prisma.item.upsert({
        where: { slug: 'beginner_bed' },
        update: {},
        create: {
            slug: 'beginner_bed',
            name: 'Beginner Bed',
            type: { connectOrCreate: { where: { slug: 'bed' }, create: { slug: 'bed', name: 'Bed' } } },
            price: 100,
            stats: { comfort: 1 }
        }
    });

    console.log('✅ Created/Updated Beginner Bed');

    // Add to Merchant (NPC ID 'merchant_1' typically, let's look it up or find by slug 'merchant')
    // Actually, merchant items are usually just items. The merchant controller fetches ALL items that are just "purchasable"?
    // Or is there a relationship?
    // Looking at MerchantModal.tsx -> /merchant/items endpoint.
    // Let's assume for now we just need to confirm we have the item.
    // If there is a helper to link items to NPC, we should use it.
    // Checking NpcItem model? No, merchant controller usually filters by something.
    // Let's check merchant.controller.ts later. For now, creating the item is key.
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
