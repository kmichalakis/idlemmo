import { DungeonService } from './services/dungeon.service';

const grid = DungeonService.generateGrid(10, 10);
console.log(`Grid Dimensions: ${grid[0].length}x${grid.length}`);
console.log('Row 0:', grid[0].map(t => t.type).join(''));
console.log('Row 1:', grid[1].map(t => t.content === 'none' ? t.type[0] : t.content[0]).join(''));
