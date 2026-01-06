export const BASE_XP = 100;
export const GROWTH_FACTOR = 1.5;

export const getXpForNextLevel = (level: number) => level * 100;

export const getEffectiveStats = (character: any) => {
    const baseStats = {
        vitality: character.vitality || 1,
        attack: character.attack || 1,
        defense: character.defense || 1,
        luck: character.luck || 1,
        speed: character.speed || 1,
        maxHp: character.maxHp || 15
    };

    const bonusStats: any = { vitality: 0, attack: 0, defense: 0, luck: 0, speed: 0 };

    // Gear Bonuses
    if (character.inventory) {
        character.inventory.forEach((inv: any) => {
            if (inv.isEquipped && inv.item.stats) {
                Object.entries(inv.item.stats).forEach(([key, val]) => {
                    if (bonusStats[key] !== undefined) bonusStats[key] += (val as number);
                });
            }
        });
    }

    // Buff Bonuses
    if (character.buffs) {
        character.buffs.forEach((buff: any) => {
            if (buff.stat && buff.val) {
                if (bonusStats[buff.stat] !== undefined) bonusStats[buff.stat] += buff.val;
            }
        });
    }

    return {
        vitality: baseStats.vitality + bonusStats.vitality,
        attack: baseStats.attack + bonusStats.attack,
        defense: baseStats.defense + bonusStats.defense,
        luck: baseStats.luck + bonusStats.luck,
        speed: baseStats.speed + bonusStats.speed,
        maxHp: baseStats.maxHp // MaxHP doesn't scale with vitality yet in this simple calc, usually handled by server
    };
};

export const getItemIcon = (item: any) => {
    if (item.slug.includes('sword') || item.stats?.attack) return '⚔️';
    if (item.slug.includes('shield') || item.stats?.defense) return '🛡️';
    if (item.slug.includes('potion')) return '🧪';
    if (item.slug.includes('wood') || item.slug.includes('plank')) return '🪵';
    if (item.slug.includes('ore') || item.slug.includes('stone') || item.slug.includes('slate') || item.slug.includes('shale')) return '🪨';
    if (item.slug.includes('wall')) return '🧱';
    if (item.slug.includes('nail')) return '🔩';
    if (item.slug.includes('gem') || item.slug.includes('emerald') || item.slug.includes('amethyst')) return '💎';
    if (item.slug.includes('feather')) return '🪶';
    if (item.slug.includes('meat') || item.slug.includes('egg')) return '🍖';
    if (item.slug.includes('hat') || item.slug.includes('helm')) return '⛑️';
    if (item.slug.includes('boot') || item.slug.includes('sandal')) return '🥾';
    if (item.slug.includes('glove')) return '🧤';
    if (item.slug.includes('ring')) return '💍';
    if (item.slug.includes('necklace') || item.slug.includes('pendant')) return '📿';
    return '📦';
};
