
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    // Fix Oak Plank
    await prisma.recipe.update({
        where: { slug: 'oak_plank' },
        data: { skill: 'carpentry' }
    });
    console.log('Fixed Oak Plank -> carpentry');

    // Fix Slate Wall
    await prisma.recipe.update({
        where: { slug: 'slate_wall' },
        data: { skill: 'masonry' }
    });
    console.log('Fixed Slate Wall -> masonry');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
