import { View, Text, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { getXpForNextLevel } from '../../utils/gameHelpers';
import { ProgressBar } from '../shared/ProgressBar';
import { TabBar } from '../shared/TabBar';
import GameMap from '../GameMap';
import { ActionButtons } from '../game/ActionButtons';
import { JournalView } from './JournalView';
import { QuestsView } from './QuestsView';
import { InventoryView } from './InventoryView';
import { GearView } from './GearView';
import { SkillsView } from './SkillsView';
import { StatsView } from './StatsView';
import { LogsView } from './LogsView';

export const CharacterView = ({
    character, currentLocation, locations, actionTimers, activeQuests, recipes,
    onMove, onAction, onTeleport, onEquip, onOpenGear, onOpenEquip, onOpenQuest, onOpenMerchant, onUse, onDrop, onOpenCrafting, onBuildHome, onEnterHome,
    onHireOpen, onAssignWorker, onCollectWorker, onRecallWorker
}: any) => {
    const [activeTab, setActiveTab] = useState('logs'); // 'map' | 'quests'

    const handleQuestTeleport = (x: number, y: number) => {
        onTeleport(character.id, undefined, x, y);
        setActiveTab('map');
    };

    // Completed Quests for Journal
    const completedQuests = character.quests ? character.quests.filter((q: any) => q.isCompleted) : [];

    return (
        <View className="mb-6 flex-1">
            {/* Header Profile */}
            <View className="bg-medieval-paper p-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-medieval-wood flex-row justify-between items-start shadow-sm">
                <View>
                    <Text className="text-xl font-bold text-medieval-wood">{character.name}</Text>
                    <Text className="text-sm text-medieval-stone italic">Lvl {character.level} Adventurer</Text>
                    <View className="w-32 mt-1">
                        <ProgressBar
                            current={character.experience}
                            max={getXpForNextLevel(character.level)}
                            label=""
                            height="h-1"
                        />
                    </View>
                </View>
                <View className="items-end">
                    <Text className="text-medieval-wood font-bold">Gold: {character.gold}</Text>
                </View>
            </View>



            {/* Map Actions (only visible on map tab) */}
            {/* Action Buttons */}
            <View className="mb-4">
                <ActionButtons
                    character={character}
                    currentLocation={currentLocation}
                    actionTimers={actionTimers}
                    onAction={onAction}
                    onTeleport={onTeleport}
                    onOpenQuest={onOpenQuest}
                    onOpenMerchant={onOpenMerchant}
                    onOpenCrafting={onOpenCrafting}
                    onBuildHome={onBuildHome}
                    onEnterHome={onEnterHome}
                    onHireOpen={onHireOpen}
                    onAssignWorker={onAssignWorker}
                    onCollectWorker={onCollectWorker}
                    onRecallWorker={onRecallWorker}
                />
            </View>

            {/* Tabs */}
            <TabBar activeTab={activeTab} onTabChange={setActiveTab} />

            {/* Tab Content */}
            <View className="flex-1 bg-medieval-paper/50 p-2 rounded-b-lg border-l-2 border-r-2 border-b-2 border-medieval-wood min-h-[300px]">
                {activeTab === 'map' && (
                    <View>
                        <GameMap
                            character={character}
                            locations={locations}
                            onMove={onMove}
                        />
                        <View className="mt-4 p-4 bg-medieval-paper border border-medieval-wood rounded">
                            <Text className="font-bold text-lg text-medieval-wood mb-2 border-b border-medieval-stone/20 pb-1">
                                {currentLocation ? `${currentLocation.name} (${character.x}, ${character.y})` : `Wilderness (${character.x}, ${character.y})`}
                            </Text>
                            {currentLocation?.description && <Text className="text-medieval-stone italic mb-4">{currentLocation.description}</Text>}
                        </View>
                    </View>
                )}

                {activeTab === 'quests' && <QuestsView quests={activeQuests} inventory={character.inventory} onTeleport={handleQuestTeleport} />}
                {activeTab === 'inventory' && <InventoryView inventory={character.inventory} onEquip={onEquip} onUse={onUse} onDrop={onDrop} />}
                {activeTab === 'gear' && <GearView inventory={character.inventory} onOpenGear={onOpenGear} onOpenEquip={onOpenEquip} character={character} />}
                {activeTab === 'skills' && <SkillsView skills={character.skills} inventory={character.inventory} buffs={character.buffs} character={character} />}
                {activeTab === 'stats' && <StatsView character={character} />}
                {activeTab === 'journal' && <JournalView completedQuests={completedQuests} />}
                {activeTab === 'logs' && <LogsView logs={character.logs} />}
            </View>
        </View>
    );
};
