import { Request, Response } from 'express';
import { DungeonService, DungeonTile } from '../services/dungeon.service';

export class DungeonController {

    static async start(req: Request, res: Response) {
        try {
            const { characterId, locationId } = req.body;
            const dungeon: any = await DungeonService.startDungeon(characterId, locationId || "");

            // Radius
            const recall = dungeon.character?.dungeonRecall || 1;
            const level = dungeon.level || 1;
            const radius = Math.max(1, recall - level);

            // Mask Grid
            const grid: DungeonTile[][] = JSON.parse(dungeon.grid);
            const masked = DungeonService.maskGrid(grid, dungeon.currentX, dungeon.currentY, radius);

            res.json({
                dungeon: { ...dungeon, grid: masked },
                message: "You entered the dungeon."
            });
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }

    static async move(req: Request, res: Response) {
        try {
            const { characterId, x, y } = req.body;
            const result: any = await DungeonService.move(characterId, x, y);

            // Radius
            const recall = result.dungeon.character?.dungeonRecall || 1;
            const level = result.dungeon.level || 1;
            const radius = Math.max(1, recall - level);

            // Mask Grid
            const grid: DungeonTile[][] = JSON.parse(result.dungeon.grid);
            const masked = DungeonService.maskGrid(grid, result.dungeon.currentX, result.dungeon.currentY, radius);

            res.json({
                dungeon: { ...result.dungeon, grid: masked },
                message: result.message
            });
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }

    static async flee(req: Request, res: Response) {
        try {
            const { characterId } = req.body;
            const result = await DungeonService.flee(characterId);
            res.json(result);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }

    static async exit(req: Request, res: Response) {
        try {
            const { characterId } = req.body;
            const result = await DungeonService.exit(characterId);
            res.json(result);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }
}
