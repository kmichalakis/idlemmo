import { prisma } from '@idlemmo/database';

const BASE_XP = 100;
const GROWTH_FACTOR = 1.5;

export const LevelingService = {
    // Calculate XP required for next level
    getXpForNextLevel: (currentLevel: number) => {
        return Math.floor(BASE_XP * Math.pow(GROWTH_FACTOR, currentLevel - 1));
    },

    // Add Character XP and handle Level Up
    addCharacterXp: async (characterId: string, amount: number, tx?: any) => {
        const db = tx || prisma;
        const char = await db.character.findUnique({ where: { id: characterId } });
        if (!char) return;

        let newXp = char.experience + amount;
        let newLevel = char.level;
        let xpNeeded = LevelingService.getXpForNextLevel(newLevel);

        // Initialize stat increases
        let atkBoost = 0;
        let defBoost = 0;
        let vitBoost = 0;
        let spdBoost = 0;
        let luckBoost = 0;

        // Level Up Loop
        while (newXp >= xpNeeded) {
            newXp -= xpNeeded;
            newLevel++;

            // Per Level Stats
            atkBoost++;
            defBoost++;
            vitBoost++;
            spdBoost++;

            // Every 2 Levels Stats
            if (newLevel % 2 === 0) {
                luckBoost++;
            }

            xpNeeded = LevelingService.getXpForNextLevel(newLevel);
        }

        await db.character.update({
            where: { id: characterId },
            data: {
                experience: newXp,
                level: newLevel,
                attack: { increment: atkBoost },
                defense: { increment: defBoost },
                vitality: { increment: vitBoost },
                speed: { increment: spdBoost },
                luck: { increment: luckBoost }
            }
        });

        return { leveledUp: newLevel > char.level, newLevel };
    },

    // Add Skill XP
    addSkillXp: async (characterId: string, skillType: string, amount: number, tx?: any) => {
        const db = tx || prisma;

        // Find or create skill
        let skill = await db.characterSkill.findFirst({
            where: { characterId, type: skillType }
        });

        if (!skill) {
            skill = await db.characterSkill.create({
                data: { characterId, type: skillType, experience: 0, level: 1 }
            });
        }

        let newXp = skill.experience + amount;
        let newLevel = skill.level;
        let xpNeeded = LevelingService.getXpForNextLevel(newLevel);

        while (newXp >= xpNeeded) {
            newXp -= xpNeeded;
            newLevel++;
            xpNeeded = LevelingService.getXpForNextLevel(newLevel);
        }

        await db.characterSkill.update({
            where: { id: skill.id },
            data: {
                experience: newXp,
                level: newLevel
            }
        });

        return { leveledUp: newLevel > skill.level, newLevel };
    }
};
