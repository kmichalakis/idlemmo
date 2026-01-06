import { View, Text, Button, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { ProgressBar } from '../shared/ProgressBar';

export const BattleModal = ({ modal, onClose }: any) => {
    if (!modal || !modal.visible) return null;
    const { logs, winner, player, enemy } = modal.data || {};

    if (!logs) return null;

    const [visibleLogs, setVisibleLogs] = useState<any[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    // HP State
    const [playerHp, setPlayerHp] = useState(player?.maxHp || 10);
    const [enemyHp, setEnemyHp] = useState(enemy?.maxHp || 10);

    useEffect(() => {
        // Reset state on new battle
        setPlayerHp(player?.maxHp || 10);
        setEnemyHp(enemy?.maxHp || 10);
        setCurrentIndex(0);
        setVisibleLogs([]);

        const interval = setInterval(() => {
            setCurrentIndex(prev => {
                if (prev >= logs.length) {
                    clearInterval(interval);
                    return prev;
                }
                return prev + 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [modal.data]);

    useEffect(() => {
        if (logs && currentIndex > 0) {
            setVisibleLogs(logs.slice(0, currentIndex));

            const currentLog = logs[currentIndex - 1];
            if (currentLog && currentLog.defenderHp !== undefined) {
                if (currentLog.defender === player.name) {
                    setPlayerHp(currentLog.defenderHp);
                } else {
                    setEnemyHp(currentLog.defenderHp);
                }
            }
        }
    }, [currentIndex, logs]);

    const handleSkip = () => {
        if (logs) {
            setCurrentIndex(logs.length);
            if (player?.currentHp !== undefined) setPlayerHp(player.currentHp);
            if (enemy?.currentHp !== undefined) setEnemyHp(enemy.currentHp);
        }
    };

    const isFinished = logs && currentIndex >= logs.length;

    return (
        <View className="absolute inset-0 z-50 bg-black/80 items-center justify-center p-4">
            <View className="bg-medieval-paper w-full max-w-md border-4 border-red-900 rounded p-4 h-[90%]">
                <Text className="text-2xl font-bold text-red-900 mb-2 text-center">⚔️ Combat ⚔️</Text>

                <View className="flex-row justify-between mb-2 px-2 items-center">
                    <View className="w-[40%] items-center">
                        <View className="w-10 h-10 mb-1 rounded-full bg-blue-900 border border-medieval-gold mx-auto" />
                        <Text className="font-bold text-medieval-wood text-xs mb-1 text-center" numberOfLines={1}>{player?.name}</Text>
                        <ProgressBar current={playerHp} max={player?.maxHp || 10} label="" color="bg-green-600" suffix="HP" />
                        {player?.stats && (
                            <Text className="text-[10px] text-medieval-stone mt-1 text-center">
                                Atk: {player.stats.attack} | Def: {player.stats.defense} | Spd: {player.stats.speed}
                            </Text>
                        )}
                    </View>

                    <Text className="font-bold text-xl text-red-900 mb-4">VS</Text>

                    <View className="w-[40%] items-center">
                        <View className="w-10 h-10 mb-1 rounded-full bg-red-900 border border-medieval-gold mx-auto" />
                        <Text className="font-bold text-medieval-wood text-xs mb-1 text-center" numberOfLines={1}>{enemy?.name}</Text>
                        {enemy?.level && <Text className="font-bold text-medieval-stone text-[10px] mb-1 text-center">Lvl {enemy.level}</Text>}
                        <ProgressBar current={enemyHp} max={enemy?.maxHp || 10} label="" color="bg-red-600" suffix="HP" />
                        {enemy?.stats && (
                            <Text className="text-[10px] text-medieval-stone mt-1 text-center">
                                Atk: {enemy.stats.attack} | Def: {enemy.stats.defense} | Spd: {enemy.stats.speed}
                            </Text>
                        )}
                    </View>
                </View>

                <Text className="text-medieval-stone text-xs font-bold mb-1 ml-1">Battle Log:</Text>
                <ScrollView className="flex-1 bg-white/50 p-2 mb-4 rounded border border-medieval-stone/30"
                    ref={ref => ref?.scrollToEnd({ animated: true })}
                >
                    {visibleLogs.map((log: any, i: number) => (
                        <View key={i} className="mb-2 border-b border-medieval-stone/10 pb-1">
                            <Text className="text-[10px] text-medieval-stone font-bold uppercase">Turn {log.turn}</Text>
                            <Text className={`text-xs ${log.damage > 0 ? 'text-red-700' : 'text-medieval-wood'}`}>
                                {log.message}
                            </Text>
                        </View>
                    ))}
                    {isFinished && (
                        <View className="mt-4 p-2 bg-medieval-gold/20 rounded items-center">
                            <Text className="font-bold text-lg text-medieval-dark">
                                {winner === 'player' ? '🏆 VICTORY!' : '💀 DEFEAT!'}
                            </Text>
                        </View>
                    )}
                </ScrollView>

                <View className="flex-row justify-center space-x-4">
                    {!isFinished && <Button title="Skip" onPress={handleSkip} color="#d97706" />}
                    {!isFinished && <Button title="Flee" onPress={onClose} color="#ef4444" />}

                    {isFinished && <Button title="Close" onPress={onClose} color="#4b5563" />}
                </View>
            </View>
        </View>
    );
};
