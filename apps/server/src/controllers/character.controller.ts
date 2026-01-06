import { Request, Response } from 'express';
import { prisma } from '@idlemmo/database';

export const createCharacter = async (req: Request, res: Response) => {
    try {
        const { name } = req.body;
        const userId = (req as any).user.userId;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        console.log('Creating character for user:', userId, name);

        // Check for existing characters
        const existingCount = await prisma.character.count({ where: { userId } });
        if (existingCount > 0) {
            return res.status(400).json({ error: 'You can only have one character at a time.' });
        }

        const character = await prisma.character.create({
            data: {
                name,
                userId,
                skills: {
                    create: [
                        { type: 'woodcutting', level: 1, experience: 0 },
                        { type: 'mining', level: 1, experience: 0 },
                        { type: 'stonequarry', level: 1, experience: 0 },
                        { type: 'hunting', level: 1, experience: 0 },
                        { type: 'fishing', level: 1, experience: 0 },
                        { type: 'foraging', level: 1, experience: 0 },
                        // Crafting Skills
                        { type: 'tailoring', level: 1, experience: 0 },
                        { type: 'smithing', level: 1, experience: 0 },
                        { type: 'carpentry', level: 1, experience: 0 },
                        { type: 'cooking', level: 1, experience: 0 },
                        { type: 'masonry', level: 1, experience: 0 },
                        { type: 'transmutation', level: 1, experience: 0 },
                        { type: 'jewelry', level: 1, experience: 0 }
                    ]
                },
                // Default Attributes:
                vitality: 1,
                attack: 1,
                defense: 1,
                luck: 1,
                speed: 1,
                maxHp: 15,
                hp: 15
            },
        });

        console.log('Character created:', character.id);
        res.status(201).json(character);
    } catch (error: any) {
        console.error('Error creating character:', error);
        res.status(500).json({
            error: 'Failed to create character',
            details: error.message,
            code: error.code
        });
    }
};

import { DungeonService } from '../services/dungeon.service';

export const getCharacters = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.userId;
        const characters = await prisma.character.findMany({
            where: { userId },
            include: {
                inventory: {
                    include: { item: true },
                    orderBy: {
                        item: {
                            name: 'asc'
                        }
                    }
                },
                skills: true,
                cooldowns: true,
                quests: { include: { quest: true } },
                recipes: { include: { recipe: true } },
                home: {
                    include: { workers: { include: { jobLocation: true } } }
                },
                activeDungeon: true,
                workers: { include: { jobLocation: true } },
                logs: {
                    orderBy: { createdAt: 'desc' },
                    take: 50
                }
            }
        });

        // Mask Dungeons
        const maskedCharacters = characters.map((c: any) => {
            if (c.activeDungeon) {
                try {
                    const grid = typeof c.activeDungeon.grid === 'string' ? JSON.parse(c.activeDungeon.grid) : c.activeDungeon.grid;
                    // If returning array here, frontend must expect array. 
                    // Previous fix in DungeonView lines 18: typeof string ? parse : grid. It handles Array.
                    const recall = c.dungeonRecall || 1;
                    const level = c.activeDungeon.level || 1;
                    const radius = Math.max(1, recall - level);
                    c.activeDungeon.grid = DungeonService.maskGrid(grid, c.activeDungeon.currentX, c.activeDungeon.currentY, radius);
                } catch (e) {
                    console.error("Failed to mask dungeon grid for char", c.id, e);
                }
            }
            return c;
        });

        res.json(maskedCharacters);
    } catch (error) {
        console.error("Get Characters Error", error);
        res.status(500).json({ error: 'Failed to fetch characters' });
    }
};
