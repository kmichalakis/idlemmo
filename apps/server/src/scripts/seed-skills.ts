
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

const SKILLS = [
    // Gathering
    { slug: 'woodcutting', name: 'Woodcutting', type: 'gathering' },
    { slug: 'mining', name: 'Mining', type: 'gathering' },
    { slug: 'stonequarry', name: 'Stone Quarrying', type: 'gathering' }, // Renamed from stonequarry for display? Or keep nice name
    { slug: 'hunting', name: 'Hunting', type: 'gathering' },
    { slug: 'fishing', name: 'Fishing', type: 'gathering' },
    { slug: 'foraging', name: 'Foraging', type: 'gathering' },

    // Crafting
    { slug: 'tailoring', name: 'Tailoring', type: 'crafting' },
    { slug: 'smithing', name: 'Smithing', type: 'crafting' },
    { slug: 'carpentry', name: 'Carpentry', type: 'crafting' },
    { slug: 'cooking', name: 'Cooking', type: 'crafting' },
    { slug: 'masonry', name: 'Masonry', type: 'crafting' },
    { slug: 'transmutation', name: 'Transmutation', type: 'crafting' },
    { slug: 'jewelry', name: 'Jewelry', type: 'crafting' },

    // Combat
    { slug: 'battle', name: 'Battle', type: 'combat' }
];

async function main() {
    console.log('Seeding Skills...');

    for (const s of SKILLS) {
        await prisma.skill.upsert({
            where: { slug: s.slug },
            create: s,
            update: s
        });
    }

    console.log('✅ Skills seeded!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
