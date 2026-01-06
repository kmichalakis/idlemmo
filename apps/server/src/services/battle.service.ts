export class BattleService {
    static simulateBattle(character: any, enemy: any) {
        const logs: any[] = [];
        let turn = 1;

        // Clone stats to modify HP during battle
        const player = { ...character, hp: character.currentHp || character.maxHp };
        const target = { ...enemy, hp: enemy.maxHp || enemy.minHp }; // Enemy might have range, assume fixed for now or pre-rolled

        // Randomize Enemy Stats within range if not fixed
        if (enemy.minAtk !== undefined) {
            target.attack = Math.floor(Math.random() * (enemy.maxAtk - enemy.minAtk + 1)) + enemy.minAtk;
            target.defense = Math.floor(Math.random() * (enemy.maxDef - enemy.minDef + 1)) + enemy.minDef;
            target.hp = Math.floor(Math.random() * (enemy.maxHp - enemy.minHp + 1)) + enemy.minHp;
        }

        logs.push({ turn: 0, message: `Battle Started! ${character.name} (HP: ${player.hp}) vs ${target.name} (HP: ${target.hp})` });

        // Speed Logic
        const playerSpeed = player.speed || 1;
        const enemySpeed = target.speed || 1;

        const initialPlayerHp = player.hp;
        const initialEnemyHp = target.hp;

        while (player.hp > 0 && target.hp > 0 && turn <= 50) {
            // Determine turn order and frequency
            // ... (keep existing logic inside loop if I can, but I am replacing the block) ...

            // Simple logic: Higher speed goes first.
            // Frequency: If Speed A >= 2 * Speed B, A attacks floor(Speed A / Speed B) times.

            const playerAttacks = playerSpeed >= enemySpeed ? Math.floor(playerSpeed / enemySpeed) : 1;
            const enemyAttacks = enemySpeed > playerSpeed ? Math.floor(enemySpeed / playerSpeed) : 1;

            // Player Turn
            if (playerSpeed >= enemySpeed) {
                for (let i = 0; i < playerAttacks; i++) {
                    if (target.hp <= 0) break;
                    this.performAttack(player, target, logs, turn, character.name, target.name);
                }
                // Enemy Return Attack (if alive)
                if (target.hp > 0) {
                    for (let i = 0; i < enemyAttacks; i++) {
                        if (player.hp <= 0) break;
                        this.performAttack(target, player, logs, turn, target.name, character.name);
                    }
                }
            } else {
                // Enemy Turn First
                for (let i = 0; i < enemyAttacks; i++) {
                    if (player.hp <= 0) break;
                    this.performAttack(target, player, logs, turn, target.name, character.name);
                }
                // Player Return Attack (if alive)
                if (player.hp > 0) {
                    for (let i = 0; i < playerAttacks; i++) {
                        if (target.hp <= 0) break;
                        this.performAttack(player, target, logs, turn, character.name, target.name);
                    }
                }
            }

            turn++;
        }

        // If enemy is still alive, player loses (even if player is alive - timeout)
        const winner = target.hp <= 0 ? 'player' : 'enemy';
        const reason = (turn > 50 && target.hp > 0) ? ' (Max Rounds)' : '';
        logs.push({ turn, message: `Battle Ended! Winner: ${winner === 'player' ? character.name : target.name}${reason}` });

        return {
            winner,
            logs,
            player: {
                name: character.name,
                maxHp: initialPlayerHp,
                currentHp: Math.max(0, player.hp),
                stats: { attack: player.attack, defense: player.defense, speed: playerSpeed }
            },
            enemy: {
                name: target.name,
                level: enemy.level,
                maxHp: initialEnemyHp,
                currentHp: Math.max(0, target.hp),
                stats: { attack: target.attack, defense: target.defense, speed: enemySpeed }
            }
        };
    }

    private static performAttack(attacker: any, defender: any, logs: any[], turn: number, attackerName: string, defenderName: string) {
        // Damage Formula: (Atk - Def). Min 1 damage. 
        // 5% Critical chance for 1.5x damage? Keep simple for now.

        const damage = Math.max(0, attacker.attack - defender.defense);
        defender.hp -= damage;

        logs.push({
            turn,
            attacker: attackerName,
            defender: defenderName,
            damage,
            defenderHp: Math.max(0, defender.hp),
            message: damage > 0
                ? `${attackerName} hits ${defenderName} for ${damage} damage!`
                : `${attackerName} attacks ${defenderName} but it is blocked!`
        });
    }
}
