
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    // 1. Get Character
    const char = await prisma.character.findFirst();
    if (!char) {
        console.log('No character found.');
        return;
    }
    console.log(`Fixing quest for ${char.name}...`);

    // 2. Requirements & Rewards data
    const questSlug = 'drunk_secret';
    const recipes = ['copper_nail', 'oak_plank', 'slate_wall'];

    // 3. Complete Quest Record
    const quest = await prisma.quest.findUnique({ where: { slug: questSlug } });
    if (!quest) {
        console.log('Quest not found in DB!');
        return;
    }

    // Deduct Gold if not done (optional, but fair)
    if (char.gold >= 1) {
        await prisma.character.update({
            where: { id: char.id },
            data: { gold: { decrement: 1 } }
        });
        console.log('Deducted 1 gold.');
    }

    // Create/Update CharacterQuest
    await prisma.characterQuest.upsert({
        where: { characterId_questId: { characterId: char.id, questId: quest.id } },
        create: {
            characterId: char.id,
            questId: quest.id,
            isCompleted: true,
            completedAt: new Date()
        },
        update: {
            isCompleted: true,
            completedAt: new Date()
        }
    });
    console.log('Quest marked as completed.');

    // 4. Unlock Recipes
    for (const slug of recipes) {
        const recipe = await prisma.recipe.findUnique({ where: { slug } });
        if (recipe) {
            await prisma.characterRecipe.upsert({
                where: { characterId_recipeId: { characterId: char.id, recipeId: recipe.id } },
                create: { characterId: char.id, recipeId: recipe.id, isDiscovered: true },
                update: { isDiscovered: true }
            });
            console.log(`Unlocked recipe: ${slug}`);
        } else {
            console.log(`Warning: Recipe ${slug} not found.`);
        }
    }

    console.log('Fix complete! Refresh your app.');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
