import { View, Text, TouchableOpacity } from 'react-native';
import { getEffectiveStats } from '../../utils/gameHelpers';

// Define worker skills config (could be moved to types/constants later)
const WORKER_SKILLS: any = {
    'lumberjack': { woodcutting: 1 },
    'experienced_lumberjack': { woodcutting: 5 },
    'miner': { mining: 1 },
    'worker': { woodcutting: 1 }, // Fallback
    'dummy': { battle: 1 },
};

const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const sDisplay = Number.isInteger(s) ? s : s.toFixed(1);

    // Tiny format for very short durations? 
    // User requested XXhrXXminXXsec.
    // If h=0, m=0, just XXsec.

    return `${h > 0 ? h + 'hr' : ''}${m > 0 ? m + 'min' : ''}${sDisplay}sec`;
};

export const ActionButtons = ({ character, currentLocation, actionTimers, onAction, onTeleport, onOpenQuest, onOpenMerchant, onOpenCrafting, onBuildHome, onEnterHome, onHireOpen, onAssignWorker, onCollectWorker, onRecallWorker, onEnterDungeon }: any) => {
    // Check Cooldowns
    const checkCooldown = (type: string) => {
        const cd = character.cooldowns?.find((c: any) => c.type === type);
        if (cd) {
            const expiry = new Date(cd.expiresAt).getTime();
            const now = new Date().getTime();
            if (expiry > now) {
                const remainingSec = Math.max(0, (expiry - now) / 1000);
                return { active: true, label: `Cooldown: ${formatTime(remainingSec)}` };
            }
        }
        return { active: false, label: '' };
    };

    const remainingMs = actionTimers[character.id] || 0;
    const isActing = !!character.currentAction;
    const secondsLeftVal = Math.max(0, remainingMs / 1000);

    // Normalize location for empty tiles
    const isImplicitWild = !currentLocation;
    const locationType = isImplicitWild ? 'wild' : currentLocation.type;
    const isWild = locationType === 'wild' || locationType === 'wilderness';

    // Helper to determine Job Type
    const getJobType = () => {
        if (!currentLocation) return null;
        if (isWild) return 'battle';
        if (currentLocation.resourceType?.includes('wood')) return 'woodcutting';
        if (currentLocation.resourceType?.includes('ore')) return 'mining';
        if (['slate', 'sandstone', 'shale'].includes(currentLocation.resourceType)) return 'stonequarry';
        if (['hare', 'sheep'].includes(currentLocation.resourceType)) return 'hunting';
        if (['minnow', 'perch'].includes(currentLocation.resourceType)) return 'fishing';
        if (['berries', 'herbs'].includes(currentLocation.resourceType)) return 'foraging';
        return null; // unsupported
    };

    const possibleJob = getJobType();

    // 1. Home Logic (Check First)
    // ...

    // Town Handling
    if (locationType === 'town' && character.mapId !== 'town') {
        return (
            <View>
                <Text className="text-medieval-stone mb-2 italic">You are in a safe town.</Text>
                <TouchableOpacity
                    onPress={() => onTeleport(character.id, 'town')}
                    className="bg-medieval-wood p-2 rounded border border-medieval-dark mb-2"
                >
                    <Text className="text-white text-center font-bold">Enter Town</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // 2. Inside Town
    if (character.mapId === 'town') {
        if (!currentLocation) return <Text>Town Map Error</Text>;

        const buttons = [];

        if (currentLocation.type === 'town_exit' || (currentLocation.x === 0 && currentLocation.y === 0)) {
            buttons.push(
                <TouchableOpacity
                    key="exit"
                    onPress={() => onTeleport(character.id, 'world_map')}
                    className="bg-medieval-wood p-2 rounded border border-medieval-dark mb-2"
                >
                    <Text className="text-white text-center font-bold">Leave Town</Text>
                </TouchableOpacity>
            );
        }

        if (currentLocation.type === 'merchant') {
            buttons.push(
                <TouchableOpacity
                    key="merchant"
                    onPress={() => onOpenMerchant(character.id)}
                    className="bg-medieval-gold p-2 rounded border border-medieval-wood mb-2"
                >
                    <Text className="text-medieval-dark text-center font-bold">Trade</Text>
                </TouchableOpacity>
            );
        }

        if (currentLocation.type === 'inn') {
            buttons.push(
                <TouchableOpacity
                    key="inn"
                    onPress={() => onHireOpen()}
                    className="bg-purple-800 p-2 rounded border border-medieval-wood mb-2"
                >
                    <Text className="text-white text-center font-bold">Hire Workers</Text>
                </TouchableOpacity>
            );
        }

        if (currentLocation.type === 'crafting') {
            const skill = currentLocation.resourceType;
            buttons.push(
                <TouchableOpacity
                    key="crafting"
                    onPress={() => onOpenCrafting(character.id, skill)}
                    className="bg-orange-800 p-2 rounded border border-medieval-wood mb-2"
                >
                    <Text className="text-white text-center font-bold capitalize">Open {skill}</Text>
                </TouchableOpacity>
            );
        }

        // NPC Handling
        if (currentLocation.npcs && currentLocation.npcs.length > 0) {
            currentLocation.npcs.forEach((npcLink: any) => {
                const npc = npcLink.npc;
                const quests = npc.quests || [];
                if (npc.quest) quests.push(npc.quest);

                const uniqueQuests = [...new Map(quests.map((q: any) => [q.id, q])).values()];

                if (uniqueQuests.length > 0) {
                    uniqueQuests.forEach((q: any) => {
                        const isCompleted = character.quests && character.quests.some((cq: any) =>
                            cq.quest.slug === q.slug && cq.isCompleted
                        );
                        if (isCompleted) return;

                        const isStarted = character.quests && character.quests.some((cq: any) =>
                            cq.quest.slug === q.slug
                        );

                        const label = isStarted ? `Continue ${q.title}` : `Start ${q.title}`;

                        buttons.push(
                            <TouchableOpacity
                                key={`quest-${q.id}`}
                                onPress={() => onOpenQuest(character.id, q.slug)}
                                className="bg-blue-800 p-2 rounded border border-medieval-wood mb-2"
                            >
                                <Text className="text-white text-center font-bold">{label}</Text>
                            </TouchableOpacity>
                        );
                    });
                } else {
                    if (npc.questSlug) {
                        buttons.push(
                            <TouchableOpacity
                                key={`quest-legacy-${npc.id}`}
                                onPress={() => onOpenQuest(character.id, npc.questSlug)}
                                className="bg-blue-800 p-2 rounded border border-medieval-wood mb-2"
                            >
                                <Text className="text-white text-center font-bold">Talk to {npc.name}</Text>
                            </TouchableOpacity>
                        );
                    }
                }
            });
        }
        if (currentLocation.type === 'dungeon') {
            const cooldownType = `dungeon_${currentLocation.id}`;
            const cd = checkCooldown(cooldownType);
            const disabled = cd.active;

            buttons.push(
                <TouchableOpacity
                    key="dungeon"
                    disabled={disabled}
                    onPress={() => onEnterDungeon(character.id, currentLocation.id)}
                    className={`${disabled ? 'bg-purple-900/50 border-purple-900' : 'bg-purple-900 border-medieval-wood'} p-2 rounded border mb-2`}
                >
                    <Text className={`${disabled ? 'text-gray-400' : 'text-white'} text-center font-bold`}>
                        {disabled ? cd.label : "Enter Dungeon"}
                    </Text>
                </TouchableOpacity>
            );
        }
        return <View>{buttons}</View>;
    }

    // --- WORKER CHECK (For Resource/Wilderness) ---
    const activeWorker = character.workers?.find((w: any) => w.jobLocationId === currentLocation?.id);
    if (activeWorker) {
        // Calculate Output So Far
        const startTime = new Date(activeWorker.jobStartedAt).getTime();
        const now = new Date().getTime();
        const diffSeconds = (now - startTime) / 1000;

        // Estimate Yield (Similar to Worker List logic)
        // Note: activeWorker.jobType should match possibleJob/skillName
        const skillName = activeWorker.jobType;

        let estimatedTotal = 0;
        if (skillName && skillName !== 'battle') { // Battle yield is complex (kills), harder to estimate linearly
            const min = currentLocation.minYield || 1;
            const max = currentLocation.maxYield || 1;
            const cooldown = currentLocation.cooldown || 300;
            const avgYield = (min + max) / 2;

            const cycles = diffSeconds / cooldown; // Can be fractional for "progress"
            const baseOutput = avgYield * cycles;

            const workerSkills = WORKER_SKILLS[activeWorker.type] || {};
            const workerLevel = workerSkills[skillName] || 0;

            const reqs = currentLocation.skillRequired || {};
            const reqLevel = reqs[skillName] || 1;

            const diff = workerLevel - reqLevel;
            const eff = 0.5 + (diff * 0.10);

            // Multi-Drop Estimation
            const estimates: string[] = [];

            // Primary
            const primaryAvg = (min + max) / 2;
            const primaryTotal = Math.floor(primaryAvg * cycles * eff);
            if (primaryTotal > 0) estimates.push(`~${primaryTotal} ${currentLocation.resourceType?.replace(/_/g, ' ')}`);

            // Secondary
            if (currentLocation.secondaryResourceType && currentLocation.secondaryResourceChance) {
                const secAvg = ((currentLocation.secondaryMinYield || 1) + (currentLocation.secondaryMaxYield || 1)) / 2;
                const secTotal = Math.floor(secAvg * cycles * eff * currentLocation.secondaryResourceChance);
                if (secTotal > 0 || (currentLocation.secondaryResourceChance >= 0.10 && cycles > 10)) {
                    // Show if total > 0 OR chance is decent
                    if (secTotal > 0) estimates.push(`~${secTotal} ${currentLocation.secondaryResourceType.replace(/_/g, ' ')}`);
                }
            }

            // Tertiary
            if (currentLocation.tertiaryResourceType && currentLocation.tertiaryResourceChance) {
                const terAvg = ((currentLocation.tertiaryMinYield || 1) + (currentLocation.tertiaryMaxYield || 1)) / 2;
                const terTotal = Math.floor(terAvg * cycles * eff * currentLocation.tertiaryResourceChance);
                if (terTotal > 0) estimates.push(`~${terTotal} ${currentLocation.tertiaryResourceType.replace(/_/g, ' ')}`);
            }

            if (estimates.length > 0) estimatedTotal = estimates.join(', ') as any;
            else estimatedTotal = 0;
        } else if (skillName === 'battle' && currentLocation.enemies) {
            // Battle Estimation
            const enemies = currentLocation.enemies;
            const totalWeight = enemies.reduce((acc: number, e: any) => acc + (e.spawnRate || 0), 0);

            const workerSkills = WORKER_SKILLS[activeWorker.type] || {};
            const workerLevel = workerSkills['battle'] || 0;

            const cooldown = 60; // Fixed 1 min
            const cycles = diffSeconds / cooldown;

            const estimates: Record<string, number> = {};

            enemies.forEach((spawn: any) => {
                const spawnChance = (spawn.spawnRate || 0) / totalWeight;
                const enemy = spawn.enemy;

                // Win Chance
                const diff = workerLevel - enemy.level;
                const winChance = Math.min(1.0, Math.max(0.0, 0.5 + (diff * 0.10)));

                // Drops
                if (enemy.drops) {
                    enemy.drops.forEach((d: any) => {
                        const dropChance = d.chance;
                        const avgQty = (d.minQuantity + d.maxQuantity) / 2;

                        // Effective Chance per Cycle
                        const effectiveChance = spawnChance * winChance * dropChance;

                        // Threshold: 10% chance to happen in a cycle? 
                        // User: "calculate all different outputs that have at >=10% drops"
                        // Interpretation: If effective drop chance is >= 10%? 
                        // Or if effective output per hour is significant?
                        // "For more rare drops, dont show estimates"
                        // Let's use effectiveChance >= 0.10 (10%)

                        if (effectiveChance >= 0.10) {
                            const yieldPerCycle = effectiveChance * avgQty;
                            const total = Math.floor(yieldPerCycle * cycles);
                            if (total > 0) {
                                estimates[d.item.name] = (estimates[d.item.name] || 0) + total;
                            }
                        }
                    });
                }
            });

            // Format string
            // "Est: ~5 Bone, ~2 Gold"
            const parts = Object.entries(estimates).map(([name, qty]) => `~${qty} ${name}`);
            if (parts.length > 0) estimatedTotal = parts.join(', ') as any;
            else estimatedTotal = 0;
        }

        // Clamp to 0
        if (estimatedTotal < 0) estimatedTotal = 0;

        return (
            <View className="bg-medieval-wood/10 p-4 rounded border-2 border-medieval-wood">
                <Text className="text-medieval-wood font-bold text-lg mb-2 text-center">
                    Worker Active
                </Text>
                <Text className="text-medieval-stone text-center mb-4">
                    {activeWorker.name} (Lvl {activeWorker.level || 1}) is working here.
                </Text>

                <View className="flex-row justify-center space-x-4 mb-4">
                    <Text className="text-center font-bold text-green-800">
                        Time: {formatTime(diffSeconds)}
                    </Text>
                    {skillName !== 'battle' ? (
                        <Text className="text-center font-bold text-medieval-wood capitalize">
                            Est. Output: ~{estimatedTotal} {currentLocation.resourceType?.replace(/_/g, ' ')}
                        </Text>
                    ) : (
                        <Text className="text-center font-bold text-medieval-wood capitalize">
                            Est: {estimatedTotal || 'calculating...'}
                        </Text>
                    )}
                </View>

                <TouchableOpacity
                    onPress={() => onCollectWorker(activeWorker.id)}
                    className={`bg-green-700 p-3 rounded border border-green-900 mb-2 ${diffSeconds < 60 ? 'opacity-50' : ''}`}
                    disabled={diffSeconds < 60}
                >
                    <Text className="text-white text-center font-bold">Collect Rewards</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => onRecallWorker(activeWorker.id)}
                    className="bg-red-800 p-3 rounded border border-red-950"
                >
                    <Text className="text-white text-center font-bold">Recall Worker</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // 3. Home Logic
    const isAtHome = character.home && character.home.mapId === character.mapId && character.home.x === character.x && character.home.y === character.y;

    if (isAtHome) {
        return (
            <View>
                <Text className="text-medieval-stone mb-2 italic">You are at your home.</Text>
                <TouchableOpacity
                    onPress={() => onEnterHome(character.id)}
                    className="bg-medieval-wood p-2 rounded border border-medieval-dark mb-2"
                >
                    <Text className="text-white text-center font-bold">Enter Home</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Build Home (Only if tile is empty/wild and user has NO home)
    if (isWild && !character.home && (!currentLocation || !currentLocation.name)) {
        return (
            <View>
                <Text className="text-medieval-stone mb-2 italic">This land is unclaimed.</Text>
                <TouchableOpacity
                    onPress={() => onBuildHome(character.id)}
                    className="bg-green-800 p-2 rounded border border-medieval-wood mb-2"
                >
                    <Text className="text-white text-center font-bold">Build Home</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Multi-Action (Wilderness + NPCs)
    if (isWild) {
        const action = 'find_enemy';
        const actionLabel = 'Battle';
        const isActive = character.currentAction === action;
        const disabled = (isActing && !isActive) || isActive;

        const stats = getEffectiveStats(character);
        const effectiveLuck = stats.luck;

        let label = 'Find Enemies';
        if (isActive) label = `Searching... ${formatTime(secondsLeftVal)}`;

        return (
            <View>
                {/* Fallback text if implicit wild */}
                {isImplicitWild && <Text className="text-medieval-stone italic mb-2">Exploring the wild...</Text>}

                <TouchableOpacity
                    disabled={disabled}
                    onPress={() => onAction(character.id, action)}
                    className={`p-3 rounded border-b-4 ${disabled ? 'bg-medieval-stone/50 border-medieval-stone' : 'bg-red-700 border-red-900'} mb-2`}
                >
                    <Text className="text-white text-center font-bold text-lg">{label}</Text>
                </TouchableOpacity>

                {/* WORKER ASSIGNMENT (Wilderness) */}
                {!isImplicitWild && possibleJob && (
                    <View className="mt-4 border-t border-medieval-stone/20 pt-2">
                        <Text className="text-medieval-wood font-bold mb-2">Idle Workers</Text>
                        {(() => {
                            // GATING CHECK (Request A)
                            const isBattle = possibleJob === 'battle';
                            const isCleared = !isBattle || (character.clearedLocationIds || []).includes(currentLocation.id);

                            return character.workers
                                ?.filter((w: any) => w.jobLocationId !== currentLocation.id) // Exclude if already handling THIS job
                                .map((w: any) => {
                                    const workerLevel = WORKER_SKILLS[w.type]?.[possibleJob] || 0;
                                    if (workerLevel === 0) return null;

                                    const isBusy = !!w.jobLocationId;
                                    const isLocked = !isCleared;

                                    // Estimates (Simplified for brevity, or keep existing if complex)
                                    // I will revert to the previous "Estimates" logic I wrote in Step 4867 if possible, or just basic.
                                    // Let's keep it robust.
                                    const enemies = currentLocation.enemies || [];
                                    let estimateStr = "";
                                    if (isBattle && enemies.length > 0) {
                                        // Quick calc or simple Text
                                        estimateStr = "Hover for details";
                                    }

                                    return (
                                        <View key={w.id} className="flex-row items-center justify-between mb-2">
                                            <View>
                                                <Text className="text-medieval-text font-bold text-lg">{w.name}</Text>
                                                <Text className="text-medieval-text-muted text-xs">
                                                    Lvl {workerLevel} {possibleJob}
                                                </Text>
                                                {isBusy && <Text className="text-amber-500 text-xs font-bold">Working elsewhere</Text>}
                                                {isLocked && <Text className="text-red-600 text-xs font-bold">Locked: Must clear manually first</Text>}
                                            </View>
                                            <TouchableOpacity
                                                disabled={isLocked}
                                                className={`px-3 py-1 rounded border-2 ${isLocked ? 'bg-gray-400 border-gray-600' : isBusy ? 'bg-amber-900 border-amber-700' : 'bg-medieval-wood border-medieval-stone'}`}
                                                onPress={() => onAssignWorker(w.id, currentLocation.id, possibleJob)}
                                            >
                                                <Text className="text-medieval-parchment font-bold text-sm">
                                                    {isLocked ? 'Locked' : isBusy ? 'Transfer' : 'Assign'}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    );
                                });
                        })()}

                    </View >
                )}

                {/* NPCs */}
                {
                    currentLocation?.npcs && currentLocation.npcs.map((npcLink: any) => {
                        const questSlug = npcLink.npc.questSlug;
                        const isCompleted = character.quests && character.quests.some((cq: any) =>
                            cq.quest.slug === questSlug && cq.isCompleted
                        );

                        if (isCompleted) return null;

                        return (
                            <TouchableOpacity
                                key={npcLink.npc.id}
                                onPress={() => onOpenQuest(character.id, npcLink.npc.questSlug)}
                                className="bg-purple-800 p-3 rounded border-b-4 border-purple-900 mb-2"
                            >
                                <Text className="text-white text-center font-bold text-lg">
                                    Talk to {npcLink.npc.name}
                                </Text>
                            </TouchableOpacity>

                        );
                    })
                }

                {
                    currentLocation?.enemies && currentLocation.enemies.length > 0 && (
                        <View className="bg-medieval-stone/10 p-2 rounded border border-medieval-stone/20">
                            <Text className="text-xs font-bold text-medieval-wood mb-1">Possible Enemies:</Text>
                            {currentLocation.enemies.map((spawn: any) => {
                                const luckDelta = Math.max(0, effectiveLuck - spawn.enemy.level);
                                const dropBonus = Math.round(luckDelta * 5); // %
                                const maxBonus = Math.round(luckDelta * 20); // %

                                return (
                                    <View key={spawn.enemy.id} className="mb-1">
                                        <Text className="text-xs text-medieval-stone capitalize font-bold">
                                            - {spawn.enemy.name} (Lvl {spawn.enemy.level}) <Text className="text-[10px] font-normal italic">[{Math.round(spawn.spawnRate * 100)}% chance]</Text>
                                        </Text>
                                        {/* Luck Info */}
                                        {luckDelta > 0 && (
                                            <Text className="text-[10px] text-green-700 ml-2 italic">
                                                🍀 Luck: +{dropBonus}% Drop Rate, +{maxBonus}% Max Qty Chance
                                            </Text>
                                        )}
                                        {/* XP Info */}
                                        {(() => {
                                            const baseXp = 10 * Math.pow(spawn.enemy.level, 2);
                                            let xpAmount = baseXp;
                                            if (character.level >= spawn.enemy.level) {
                                                const diff = character.level - spawn.enemy.level;
                                                xpAmount = Math.max(0, Math.floor(baseXp * (1 - (diff * 0.20))));
                                            } else {
                                                const diff = spawn.enemy.level - character.level;
                                                const finalFactor = Math.min(5, 1 + (diff * 1.0));
                                                xpAmount = Math.floor(baseXp * finalFactor);
                                            }
                                            return (
                                                <Text className="text-[10px] text-blue-700 ml-2">
                                                    ✨ {xpAmount} XP
                                                </Text>
                                            );
                                        })()}
                                        {/* Gold Info */}
                                        {(spawn.enemy.minGold > 0 || spawn.enemy.maxGold > 0) && (
                                            <Text className="text-[10px] text-medieval-gold ml-2">
                                                💰 {spawn.enemy.minGold}-{spawn.enemy.maxGold} Gold
                                            </Text>
                                        )}
                                        {/* Drop Info */}
                                        {spawn.enemy.drops && [...spawn.enemy.drops].sort((a: any, b: any) => b.chance - a.chance).map((d: any) => {
                                            const baseChance = Math.round(d.chance * 100);
                                            const boostedChance = Math.min(100, baseChance + dropBonus);
                                            return (
                                                <Text key={d.id} className="text-[10px] text-medieval-stone ml-2">
                                                    🎲 {d.item.name}: {d.minQuantity === d.maxQuantity ? d.minQuantity : `${d.minQuantity}-${d.maxQuantity}`}
                                                    <Text className={dropBonus > 0 ? 'text-green-700' : ''}>
                                                        ({boostedChance}%)
                                                    </Text>
                                                </Text>
                                            );
                                        })}
                                    </View>
                                );
                            })}
                        </View>
                    )
                }
            </View >
        );
    }

    // Dynamic Resource Handling
    if (currentLocation?.resourceType) {
        let action = '';
        let actionLabel = '';
        let cooldownKey = currentLocation.resourceType;

        /* --- Updated Mapping Logic Start --- */
        if (currentLocation.resourceType.includes('wood')) {
            action = 'woodcutting';
            actionLabel = 'Chop Wood';
            if (currentLocation.resourceType === 'pine_wood') actionLabel = 'Chop Pine';
            if (currentLocation.resourceType === 'yew_wood') actionLabel = 'Chop Yew';
        }
        else if (currentLocation.resourceType.includes('ore')) {
            action = 'mining';
            actionLabel = 'Mine Ore';
            if (currentLocation.resourceType === 'iron_ore') actionLabel = 'Mine Iron';
            if (currentLocation.resourceType === 'gold_ore') actionLabel = 'Mine Gold';
        }
        else if (['slate', 'sandstone', 'shale'].includes(currentLocation.resourceType)) {
            action = 'stonequarry';
            actionLabel = 'Quarry Stone';
        }
        else if (['hare', 'sheep'].includes(currentLocation.resourceType)) {
            action = 'hunting';
            actionLabel = `Hunt ${currentLocation.resourceType.replace(/_/g, ' ')}`;
        }
        else if (['minnow', 'perch'].includes(currentLocation.resourceType)) {
            action = 'fishing';
            actionLabel = `Fish ${currentLocation.resourceType.replace(/_/g, ' ')}`;
        }
        else if (['berries', 'herbs'].includes(currentLocation.resourceType)) {
            action = 'foraging';
            actionLabel = `Forage ${currentLocation.resourceType.replace(/_/g, ' ')}`;
        }
        /* --- Updated Mapping Logic End --- */

        if (action) {
            const isActive = character.currentAction === action;
            const cd = checkCooldown(cooldownKey) || checkCooldown(action);
            const disabled = (isActing && !isActive) || (isActive) || cd.active;

            const stats = getEffectiveStats(character);
            const effectiveLuck = stats.luck;

            let reqLevel = 1;
            if (currentLocation.skillRequired && currentLocation.skillRequired[action]) {
                reqLevel = currentLocation.skillRequired[action];
            }

            const playerSkill = character.skills?.find((s: any) => s.type === action)?.level || 1;
            const reqMet = playerSkill >= reqLevel;

            const luckDelta = Math.max(0, effectiveLuck - reqLevel);
            const dropBonus = luckDelta * 0.05; // 5% per point

            let label = actionLabel;
            if (isActive) label = `Working... ${formatTime(secondsLeftVal)}`;
            if (cd.active) label = cd.label;

            return (
                <View>
                    <View className="bg-medieval-stone/10 p-2 rounded border border-medieval-stone/20 mb-2">
                        <Text className={`text-xs font-bold mb-2 capitalize ${reqMet ? 'text-green-700' : 'text-red-700'}`}>
                            Requires: {action} Lvl {reqLevel}
                        </Text>
                        <Text className="text-xs font-bold text-medieval-wood mb-1">Resource Drops:</Text>

                        {/* Luck Info Display */}
                        {luckDelta > 0 && (
                            <Text className="text-[10px] text-green-700 ml-2 italic mb-1">
                                🍀 Luck: +{Math.round(dropBonus * 100)}% Drop Chance (vs Lvl {reqLevel})
                            </Text>
                        )}

                        <Text className="text-xs text-medieval-stone ml-2">
                            - {currentLocation.minYield || 1}-{currentLocation.maxYield || 1} {currentLocation.resourceType?.replace(/_/g, ' ') || 'Resource'} <Text className="text-green-700">(100%)</Text>
                        </Text>

                        {currentLocation.secondaryResourceType && (
                            <Text className="text-xs text-medieval-stone ml-2 capitalize">
                                - {currentLocation.secondaryMinYield || 1}-{currentLocation.secondaryMaxYield || 1} {currentLocation.secondaryResourceType.replace(/_/g, ' ')}
                                <Text className="text-green-700"> ({Math.min(100, Math.round(((currentLocation.secondaryResourceChance || 0) + dropBonus) * 100))}%)</Text>
                            </Text>
                        )}

                        {currentLocation.tertiaryResourceType && (
                            <Text className="text-xs text-medieval-stone ml-2 capitalize">
                                - {currentLocation.tertiaryMinYield || 1}-{currentLocation.tertiaryMaxYield || 1} {currentLocation.tertiaryResourceType.replace(/_/g, ' ')}
                                <Text className="text-green-700"> ({Math.min(100, Math.round(((currentLocation.tertiaryResourceChance || 0) + dropBonus) * 100))}%)</Text>
                            </Text>
                        )}
                    </View>
                    <TouchableOpacity
                        disabled={disabled}
                        onPress={() => onAction(character.id, action)}
                        className={`p-3 rounded border-b-4 ${disabled ? 'bg-medieval-stone/50 border-medieval-stone' : 'bg-green-700 border-green-900'}`}
                    >
                        <Text className="text-white text-center font-bold text-lg">{label}</Text>
                    </TouchableOpacity>

                    {/* WORKER ASSIGNMENT (Resource) */}
                    {possibleJob && (
                        <View className="mt-4 border-t border-medieval-stone/20 pt-2">
                            <Text className="text-medieval-wood font-bold mb-2">Idle Workers</Text>
                            {character.workers?.filter((w: any) => !w.jobLocationId).map((w: any) => {
                                const skillName = possibleJob;
                                const workerSkills = WORKER_SKILLS[w.type] || {};
                                const workerLevel = workerSkills[skillName] || 0;

                                // Calculate Estimate
                                const min = currentLocation.minYield || 1;
                                const max = currentLocation.maxYield || 1;
                                const cooldown = currentLocation.cooldown || 300;

                                const cyclesPerHour = 3600 / cooldown;
                                const avgYield = (min + max) / 2;
                                const baseOutput = avgYield * cyclesPerHour;

                                // Efficiency
                                const reqs = currentLocation.skillRequired || {};
                                const reqLevel = reqs[skillName] || 1;

                                const diff = workerLevel - reqLevel;
                                const eff = 0.5 + (diff * 0.10);
                                const totalPerHour = Math.floor(baseOutput * eff);

                                // Filter: STRICTLY hide if level is 0
                                if (workerLevel === 0) return null;

                                return (
                                    <TouchableOpacity
                                        key={w.id}
                                        onPress={() => onAssignWorker(w.id, currentLocation.id, possibleJob)}
                                        className="bg-medieval-wood/20 p-2 rounded mb-1 flex-row justify-between items-center"
                                    >
                                        <View>
                                            <Text className="text-medieval-dark font-bold">
                                                {w.name} <Text className="text-xs font-normal italic">({skillName} {workerLevel})</Text>
                                            </Text>
                                            {(() => {
                                                const estimates: string[] = [];

                                                // Primary
                                                const primaryTotal = Math.floor(baseOutput * eff);
                                                estimates.push(`~${primaryTotal} ${currentLocation.resourceType?.replace(/_/g, ' ')}`);

                                                // Secondary
                                                if (currentLocation.secondaryResourceType && currentLocation.secondaryResourceChance) {
                                                    const secMin = currentLocation.secondaryMinYield || 1;
                                                    const secMax = currentLocation.secondaryMaxYield || 1;
                                                    const secAvg = (secMin + secMax) / 2;
                                                    const secHourly = Math.floor(secAvg * cyclesPerHour * eff * currentLocation.secondaryResourceChance);
                                                    if (secHourly > 0 || currentLocation.secondaryResourceChance >= 0.10) {
                                                        estimates.push(`~${secHourly} ${currentLocation.secondaryResourceType.replace(/_/g, ' ')}`);
                                                    }
                                                }

                                                // Tertiary
                                                if (currentLocation.tertiaryResourceType && currentLocation.tertiaryResourceChance) {
                                                    const terMin = currentLocation.tertiaryMinYield || 1;
                                                    const terMax = currentLocation.tertiaryMaxYield || 1;
                                                    const terAvg = (terMin + terMax) / 2;
                                                    const terHourly = Math.floor(terAvg * cyclesPerHour * eff * currentLocation.tertiaryResourceChance);
                                                    if (terHourly > 0 || currentLocation.tertiaryResourceChance >= 0.10) {
                                                        estimates.push(`~${terHourly} ${currentLocation.tertiaryResourceType.replace(/_/g, ' ')}`);
                                                    }
                                                }

                                                return (
                                                    <Text className="text-xs text-green-700 font-bold">Est: {estimates.join(', ')}/hr</Text>
                                                );
                                            })()}
                                        </View>
                                        <Text className="text-xs text-medieval-stone">Assign to {actionLabel}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                            {(!character.workers || character.workers.filter((w: any) => !w.jobLocationId).length === 0) && (
                                <Text className="text-medieval-stone italic text-xs">No idle workers available.</Text>
                            )}
                        </View>
                    )}
                </View>
            );
        }
    }
    // Fallback
    return <Text className="text-medieval-stone">Nothing to do here ({currentLocation.x}, {currentLocation.y}).</Text>;
};
