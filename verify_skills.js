
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const recipes = await prisma.recipe.findMany({
        where: { slug: { in: ['oak_plank', 'slate_wall', 'copper_nail'] } }
    });

    recipes.forEach(r => {
        console.log(`${r.slug}: Skill = ${r.skill}`);
    });
}

check()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
